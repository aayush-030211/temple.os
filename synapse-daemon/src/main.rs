use std::collections::HashMap;
use std::path::PathBuf;
use std::sync::atomic::AtomicUsize;
use std::sync::Arc;
use synapse_daemon::build_detector::{spawn_build_detector, BuildEvent};
use synapse_daemon::config::{ensure_pairing_token, SynapseConfig};
use synapse_daemon::protocol::{HostileState, ServerEvent, ServerMessage};
use synapse_daemon::state_machine::HostileStateMachine;
use synapse_daemon::window_monitor::{now_ms, spawn_monitor, ForegroundSnapshot};
use synapse_daemon::ws_server::{start_ws_server, WsCommand, WsSharedState};
use tokio::net::TcpListener;
use tokio::sync::{broadcast, mpsc, watch, Mutex, RwLock};
use tracing::{error, info, warn};

#[tokio::main]
async fn main() {
    tracing_subscriber::fmt()
        .with_env_filter(
            tracing_subscriber::EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| tracing_subscriber::EnvFilter::new("info")),
        )
        .init();

    let args: Vec<String> = std::env::args().collect();
    let mut explicit_config: Option<PathBuf> = None;
    let mut show_token = false;
    let mut start_unarmed = false;

    let mut i = 1;
    while i < args.len() {
        match args[i].as_str() {
            "--config" if i + 1 < args.len() => {
                explicit_config = Some(PathBuf::from(&args[i + 1]));
                i += 1;
            }
            "--show-token" => show_token = true,
            "--unarmed" => start_unarmed = true,
            _ => {}
        }
        i += 1;
    }

    let (mut config, config_path) = SynapseConfig::load_or_default(explicit_config.as_deref());
    config.sanitize();
    let token_path = config.resolved_token_path();

    let token = match ensure_pairing_token(&token_path) {
        Ok(t) => t,
        Err(e) => {
            error!(error = %e, "Failed to initialize pairing token");
            std::process::exit(1);
        }
    };

    let bind_addr = format!("{}:{}", config.server.bind, config.server.port);
    let listener = match TcpListener::bind(&bind_addr).await {
        Ok(l) => l,
        Err(e) => {
            error!(%bind_addr, error = %e, "Failed to bind WebSocket server");
            std::process::exit(1);
        }
    };

    info!("Synapse.sh Daemon listening on ws://{}", bind_addr);
    info!("Token path: {}", token_path.display());
    if show_token {
        println!("\n=== SYNAPSE PAIRING TOKEN ===\n{}\n=============================\n", token);
    } else {
        info!("Pairing token ready (run with --show-token or read token_path to copy into HUD)");
    }

    let initial_state = if start_unarmed {
        HostileState::Unarmed
    } else {
        HostileState::Focused
    };

    let (shutdown_tx, shutdown_rx) = watch::channel(false);
    let (broadcast_tx, _) = broadcast::channel::<ServerMessage>(128);
    let (cmd_tx, mut cmd_rx) = mpsc::channel::<WsCommand>(32);
    let (fg_tx, mut fg_rx) = mpsc::channel::<Option<ForegroundSnapshot>>(64);
    let (build_tx, mut build_rx) = mpsc::channel::<BuildEvent>(32);

    let shared = WsSharedState {
        config: Arc::new(RwLock::new(config.clone())),
        token: Arc::new(RwLock::new(token.clone())),
        current_state: Arc::new(RwLock::new(initial_state)),
        broadcast_tx: broadcast_tx.clone(),
        cmd_tx,
        auth_failures: Arc::new(Mutex::new(HashMap::new())),
        active_clients: Arc::new(AtomicUsize::new(0)),
    };

    let ws_handle = start_ws_server(listener, shared.clone(), shutdown_rx.clone()).await;
    let mon_handle = spawn_monitor(
        config.monitor.poll_interval_ms,
        config.monitor.use_winevent_hook,
        fg_tx,
        shutdown_rx.clone(),
    );
    let build_handles = spawn_build_detector(
        config.server.pipe_name.clone(),
        token.clone(),
        build_tx,
        shutdown_rx.clone(),
    );

    let mut sm = HostileStateMachine::new(config.clone(), !start_unarmed);
    let mut heartbeat_tick = tokio::time::interval(std::time::Duration::from_secs(5));

    loop {
        tokio::select! {
            _ = tokio::signal::ctrl_c() => {
                info!("Ctrl+C received; initiating graceful shutdown");
                break;
            }
            Some(snap_opt) = fg_rx.recv() => {
                let log_titles = shared.config.read().await.monitor.log_titles;
                let events = sm.on_foreground(snap_opt.as_ref(), now_ms());
                *shared.current_state.write().await = sm.state();
                for ev in events {
                    if let ServerEvent::DistractionDetected { ref app, ref severity, .. } = ev.event {
                        if log_titles {
                            info!(%app, ?severity, title = ?snap_opt.as_ref().map(|s| &s.title), "Distraction event");
                        } else {
                            info!(%app, ?severity, "Distraction event (title redacted in logs)");
                        }
                    }
                    let _ = broadcast_tx.send(ev);
                }
            }
            Some(build_ev) = build_rx.recv() => {
                info!(tool = %build_ev.tool, success = build_ev.success, exit_code = build_ev.exit_code, duration_ms = build_ev.duration_ms, "Build detected");
                let events = sm.on_build_result(&build_ev);
                *shared.current_state.write().await = sm.state();
                for ev in events {
                    let _ = broadcast_tx.send(ev);
                }
            }
            Some(cmd) = cmd_rx.recv() => {
                match cmd {
                    WsCommand::ConfigReload => {
                        let (new_cfg, _) = SynapseConfig::load_or_default(config_path.as_deref());
                        *shared.config.write().await = new_cfg.clone();
                        sm.update_config(new_cfg);
                        info!("Configuration reloaded");
                    }
                }
            }
            _ = heartbeat_tick.tick() => {
                let _ = broadcast_tx.send(ServerMessage::new(ServerEvent::Heartbeat { ts: now_ms() }));
            }
        }
    }

    let _ = shutdown_tx.send(true);
    if let Err(e) = ws_handle.await {
        warn!(error = ?e, "WS task join error");
    }
    let _ = mon_handle.await;
    for h in build_handles {
        let _ = h.await;
    }
    info!("Synapse.sh Daemon stopped cleanly");
}
