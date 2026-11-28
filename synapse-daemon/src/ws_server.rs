use crate::config::SynapseConfig;
use crate::protocol::{ClientCommand, ClientMessage, HostileState, ServerEvent, ServerMessage, PROTOCOL_VERSION};
use crate::window_monitor::now_ms;
use futures_util::{SinkExt, StreamExt};
use std::collections::HashMap;
use std::net::SocketAddr;
use std::sync::Arc;
use std::time::{Duration, Instant};
use subtle::ConstantTimeEq;
use tokio::net::{TcpListener, TcpStream};
use tokio::sync::{broadcast, mpsc, Mutex, RwLock};
use tokio_tungstenite::accept_hdr_async;
use tokio_tungstenite::tungstenite::handshake::server::{ErrorResponse, Request, Response};
use tokio_tungstenite::tungstenite::http::{HeaderValue, StatusCode};
use tokio_tungstenite::tungstenite::Message;
use tracing::{debug, info, warn};

const MAX_FRAME_BYTES: usize = 16 * 1024;
const AUTH_TIMEOUT_SECS: u64 = 3;
const MAX_AUTH_FAILURES_PER_MIN: u32 = 6;
const MAX_CONCURRENT_CLIENTS: usize = 16;

#[derive(Debug, Clone)]
pub enum WsCommand {
    ConfigReload,
}

#[derive(Clone)]
pub struct WsSharedState {
    pub config: Arc<RwLock<SynapseConfig>>,
    pub token: Arc<RwLock<String>>,
    pub current_state: Arc<RwLock<HostileState>>,
    pub broadcast_tx: broadcast::Sender<ServerMessage>,
    pub cmd_tx: mpsc::Sender<WsCommand>,
    pub auth_failures: Arc<Mutex<HashMap<String, Vec<Instant>>>>,
    pub active_clients: Arc<std::sync::atomic::AtomicUsize>,
}

pub fn is_origin_allowed(origin: Option<&str>, allowed_origins: &[String]) -> bool {
    let Some(raw) = origin else {
        return false;
    };
    let normalized = raw.trim().trim_end_matches('/').to_lowercase();
    if normalized.is_empty() {
        return false;
    }
    allowed_origins.iter().any(|allowed| allowed == &normalized)
}

pub fn is_host_loopback(host: Option<&str>, port: u16) -> bool {
    let Some(raw) = host else {
        return false;
    };
    let lower = raw.trim().to_lowercase();
    lower == format!("127.0.0.1:{port}")
        || lower == format!("localhost:{port}")
        || lower == "127.0.0.1"
        || lower == "localhost"
}

pub async fn start_ws_server(
    listener: TcpListener,
    shared: WsSharedState,
    mut shutdown: tokio::sync::watch::Receiver<bool>,
) -> tokio::task::JoinHandle<()> {
    tokio::spawn(async move {
        let local_port = listener.local_addr().map(|a| a.port()).unwrap_or(7777);
        loop {
            tokio::select! {
                changed = shutdown.changed() => {
                    if changed.is_err() || *shutdown.borrow() {
                        info!("WebSocket server shutting down");
                        break;
                    }
                }
                accept_res = listener.accept() => {
                    match accept_res {
                        Ok((stream, addr)) => {
                            let active = shared.active_clients.load(std::sync::atomic::Ordering::SeqCst);
                            if active >= MAX_CONCURRENT_CLIENTS {
                                warn!(%addr, "Max concurrent WebSocket clients reached; dropping");
                                drop(stream);
                                continue;
                            }
                            let shared_conn = shared.clone();
                            let mut conn_shutdown = shutdown.clone();
                            tokio::spawn(async move {
                                handle_connection(stream, addr, local_port, shared_conn, &mut conn_shutdown).await;
                            });
                        }
                        Err(e) => {
                            warn!(error = %e, "TCP accept error");
                        }
                    }
                }
            }
        }
    })
}

async fn handle_connection(
    stream: TcpStream,
    addr: SocketAddr,
    local_port: u16,
    shared: WsSharedState,
    shutdown: &mut tokio::sync::watch::Receiver<bool>,
) {
    let cfg_snapshot = shared.config.read().await.clone();
    let allowed_origins = cfg_snapshot.server.allowed_origins.clone();

    let mut origin_rejected = false;
    let mut host_rejected = false;

    let ws_stream = match accept_hdr_async(stream, |req: &Request, mut resp: Response| {
        let origin = req.headers().get("origin").and_then(|v| v.to_str().ok());
        let host = req.headers().get("host").and_then(|v| v.to_str().ok());

        if !is_host_loopback(host, local_port) {
            host_rejected = true;
            let mut err = ErrorResponse::new(Some("Forbidden host header".into()));
            *err.status_mut() = StatusCode::FORBIDDEN;
            return Err(err);
        }

        if !is_origin_allowed(origin, &allowed_origins) {
            origin_rejected = true;
            let mut err = ErrorResponse::new(Some("Origin not allow-listed".into()));
            *err.status_mut() = StatusCode::FORBIDDEN;
            return Err(err);
        }

        if req.headers().contains_key("access-control-request-private-network") {
            resp.headers_mut().insert(
                "Access-Control-Allow-Private-Network",
                HeaderValue::from_static("true"),
            );
        }
        Ok(resp)
    })
    .await
    {
        Ok(ws) => ws,
        Err(e) => {
            if origin_rejected || host_rejected {
                warn!(%addr, origin_rejected, host_rejected, "Blocked unauthorized WebSocket upgrade");
            } else {
                debug!(%addr, error = %e, "WebSocket handshake aborted");
            }
            return;
        }
    };

    shared
        .active_clients
        .fetch_add(1, std::sync::atomic::Ordering::SeqCst);
    let _guard = ActiveClientGuard(Arc::clone(&shared.active_clients));

    let ip_key = addr.ip().to_string();
    {
        let mut map = shared.auth_failures.lock().await;
        map.retain(|_, list| {
            list.retain(|t| t.elapsed() < Duration::from_secs(60));
            !list.is_empty()
        });
        if map
            .get(&ip_key)
            .map(|list| list.len() as u32 >= MAX_AUTH_FAILURES_PER_MIN)
            .unwrap_or(false)
        {
            warn!(%addr, "Rate-limited repeated auth failures");
            return;
        }
    }

    let (mut sink, mut source) = ws_stream.split();

    if *shutdown.borrow() {
        return;
    }

    // Gate 1: Require valid Auth command as the very first frame within AUTH_TIMEOUT_SECS
    let auth_frame = tokio::select! {
        _ = shutdown.changed() => {
            debug!(%addr, "Shutdown signaled before auth handshake completed");
            return;
        }
        res = tokio::time::timeout(Duration::from_secs(AUTH_TIMEOUT_SECS), source.next()) => res,
    };
    let first_msg = match auth_frame {
        Ok(Some(Ok(msg))) => msg,
        _ => {
            debug!(%addr, "Auth handshake timeout or closed");
            return;
        }
    };

    let Ok(first_text) = first_msg.into_text() else {
        return;
    };
    if first_text.len() > MAX_FRAME_BYTES {
        return;
    }

    let Ok(parsed_auth) = serde_json::from_str::<ClientMessage>(&first_text) else {
        let err_msg = ServerMessage::new(ServerEvent::Error {
            code: "malformed_auth".into(),
            message: "Invalid JSON auth payload".into(),
            ts: now_ms(),
        });
        let _ = sink
            .send(Message::Text(serde_json::to_string(&err_msg).unwrap_or_default()))
            .await;
        return;
    };

    if parsed_auth.v != PROTOCOL_VERSION {
        let err_msg = ServerMessage::new(ServerEvent::Error {
            code: "unsupported_version".into(),
            message: format!("Expected protocol v{PROTOCOL_VERSION}"),
            ts: now_ms(),
        });
        let _ = sink
            .send(Message::Text(serde_json::to_string(&err_msg).unwrap_or_default()))
            .await;
        return;
    }

    let ClientCommand::Auth { token, .. } = parsed_auth.command else {
        let err_msg = ServerMessage::new(ServerEvent::Error {
            code: "auth_required".into(),
            message: "First message must be auth".into(),
            ts: now_ms(),
        });
        let _ = sink
            .send(Message::Text(serde_json::to_string(&err_msg).unwrap_or_default()))
            .await;
        return;
    };

    let expected_token = shared.token.read().await.clone();
    let token_valid: bool = token.trim().as_bytes().ct_eq(expected_token.as_bytes()).into();
    if !token_valid {
        {
            let mut map = shared.auth_failures.lock().await;
            map.entry(ip_key).or_default().push(Instant::now());
        }
        warn!(%addr, "Rejected WebSocket client with invalid pairing token");
        let err_msg = ServerMessage::new(ServerEvent::Error {
            code: "unauthorized".into(),
            message: "Invalid pairing token".into(),
            ts: now_ms(),
        });
        let _ = sink
            .send(Message::Text(serde_json::to_string(&err_msg).unwrap_or_default()))
            .await;
        let _ = sink
            .send(Message::Close(Some(tokio_tungstenite::tungstenite::protocol::CloseFrame {
                code: tokio_tungstenite::tungstenite::protocol::frame::coding::CloseCode::Library(4001),
                reason: "Invalid pairing token".into(),
            })))
            .await;
        return;
    }

    // Authenticated! Send hello with current state snapshot
    let session_id = format!("sess-{}", now_ms());
    let cur_state = *shared.current_state.read().await;
    let hello = ServerMessage::new(ServerEvent::Hello {
        session_id,
        state: cur_state,
        daemon_version: crate::protocol::DAEMON_VERSION.to_string(),
        ts: now_ms(),
    });
    if sink
        .send(Message::Text(serde_json::to_string(&hello).unwrap_or_default()))
        .await
        .is_err()
    {
        return;
    }

    let mut rx = shared.broadcast_tx.subscribe();
    let mut msg_window_start = Instant::now();
    let mut msg_count: u32 = 0;

    loop {
        tokio::select! {
            changed = shutdown.changed() => {
                if changed.is_err() || *shutdown.borrow() {
                    let _ = sink.send(Message::Close(None)).await;
                    break;
                }
            }
            bcast = rx.recv() => {
                match bcast {
                    Ok(ev) => {
                        if let Ok(json) = serde_json::to_string(&ev) {
                            if sink.send(Message::Text(json)).await.is_err() {
                                break;
                            }
                        }
                    }
                    Err(broadcast::error::RecvError::Lagged(skipped)) => {
                        warn!(%addr, skipped, "WebSocket subscriber lagged; resyncing state");
                        let snap = *shared.current_state.read().await;
                        let sync_msg = ServerMessage::new(ServerEvent::StateChanged {
                            prev: snap,
                            next: snap,
                            reason: Some("resync".into()),
                            ts: now_ms(),
                        });
                        if let Ok(json) = serde_json::to_string(&sync_msg) {
                            let _ = sink.send(Message::Text(json)).await;
                        }
                    }
                    Err(broadcast::error::RecvError::Closed) => break,
                }
            }
            incoming = source.next() => {
                let Some(Ok(frame)) = incoming else {
                    break;
                };

                if msg_window_start.elapsed() >= Duration::from_secs(10) {
                    msg_window_start = Instant::now();
                    msg_count = 0;
                }
                msg_count += 1;
                if msg_count > 40 {
                    warn!(%addr, "Inbound WS message rate limit exceeded");
                    break;
                }

                match frame {
                    Message::Close(_) => break,
                    Message::Ping(p) => {
                        if sink.send(Message::Pong(p)).await.is_err() {
                            break;
                        }
                    }
                    Message::Text(txt) => {
                        if txt.len() > MAX_FRAME_BYTES {
                            warn!(%addr, "Dropped oversized WS frame");
                            break;
                        }
                        match serde_json::from_str::<ClientMessage>(&txt) {
                            Ok(cmd_msg) if cmd_msg.v == PROTOCOL_VERSION => {
                                match cmd_msg.command {
                                    ClientCommand::Ping { .. } => {
                                        let hb = ServerMessage::new(ServerEvent::Heartbeat { ts: now_ms() });
                                        if let Ok(json) = serde_json::to_string(&hb) {
                                            let _ = sink.send(Message::Text(json)).await;
                                        }
                                    }
                                    ClientCommand::RequestState => {
                                        let s = *shared.current_state.read().await;
                                        let st = ServerMessage::new(ServerEvent::StateChanged {
                                            prev: s,
                                            next: s,
                                            reason: Some("requested".into()),
                                            ts: now_ms(),
                                        });
                                        if let Ok(json) = serde_json::to_string(&st) {
                                            let _ = sink.send(Message::Text(json)).await;
                                        }
                                    }
                                    ClientCommand::ConfigReload => {
                                        let _ = shared.cmd_tx.send(WsCommand::ConfigReload).await;
                                    }
                                    ClientCommand::Auth { .. } => {}
                                }
                            }
                            _ => {
                                let err = ServerMessage::new(ServerEvent::Error {
                                    code: "invalid_command".into(),
                                    message: "Malformed or unsupported client command".into(),
                                    ts: now_ms(),
                                });
                                if let Ok(json) = serde_json::to_string(&err) {
                                    let _ = sink.send(Message::Text(json)).await;
                                }
                            }
                        }
                    }
                    _ => {}
                }
            }
        }
    }
}

struct ActiveClientGuard(Arc<std::sync::atomic::AtomicUsize>);
impl Drop for ActiveClientGuard {
    fn drop(&mut self) {
        self.0.fetch_sub(1, std::sync::atomic::Ordering::SeqCst);
    }
}
