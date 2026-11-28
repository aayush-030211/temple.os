use synapse_daemon::build_detector::{classify_build_tool, validate_wrapper_command, BuildEvent};
use synapse_daemon::config::SynapseConfig;
use synapse_daemon::protocol::{
    ClientCommand, ClientMessage, DistractionSeverity, HostileState, ServerEvent, ServerMessage,
    PROTOCOL_VERSION,
};
use synapse_daemon::state_machine::{ActivityVerdict, HostileStateMachine};
use synapse_daemon::window_monitor::{extract_url_hint, ForegroundSnapshot};
use synapse_daemon::ws_server::{is_host_loopback, is_origin_allowed};

fn snap(proc_name: &str, title: &str) -> ForegroundSnapshot {
    ForegroundSnapshot {
        process_name: proc_name.to_string(),
        title: title.to_string(),
        url: extract_url_hint(proc_name, title),
        is_elevated_or_system: false,
        pid: 1234,
    }
}

#[test]
fn state_machine_grace_lock_and_verified_build_unlock() {
    let mut cfg = SynapseConfig::default();
    cfg.hostile_loop.grace_seconds = 5;
    cfg.hostile_loop.return_hysteresis_ms = 500;
    cfg.hostile_loop.recovery_cooldown_seconds = 3;
    cfg.hostile_loop.min_build_duration_ms = 300;

    let mut sm = HostileStateMachine::new(cfg, true);
    assert_eq!(sm.state(), HostileState::Focused);

    // 1. Enter distraction -> DISTRACTED (warn)
    let evs = sm.on_foreground(Some(&snap("chrome.exe", "Funny Videos - YouTube")), 1000);
    assert_eq!(sm.state(), HostileState::Distracted);
    assert!(evs.iter().any(|e| matches!(
        e.event,
        ServerEvent::DistractionDetected {
            severity: DistractionSeverity::Warn,
            ..
        }
    )));

    // 2. Return briefly (< hysteresis) -> stays DISTRACTED
    let _ = sm.on_foreground(Some(&snap("code.exe", "main.rs")), 2000);
    assert_eq!(sm.state(), HostileState::Distracted);

    // 3. Stay in allowed app >= hysteresis -> returns to FOCUSED
    let _ = sm.on_foreground(Some(&snap("code.exe", "main.rs")), 2600);
    assert_eq!(sm.state(), HostileState::Focused);

    // 4. Distraction exceeds grace_seconds -> LOCKED
    let _ = sm.on_foreground(Some(&snap("discord.exe", "Discord")), 3000);
    assert_eq!(sm.state(), HostileState::Distracted);
    let lock_evs = sm.on_foreground(Some(&snap("discord.exe", "Discord")), 8200);
    assert_eq!(sm.state(), HostileState::Locked);
    assert!(lock_evs.iter().any(|e| matches!(e.event, ServerEvent::Lock { .. })));

    // 5. Alt-tabbing back to VS Code does NOT unlock when LOCKED
    let _ = sm.on_foreground(Some(&snap("code.exe", "main.rs")), 9000);
    assert_eq!(sm.state(), HostileState::Locked);

    // 6. Failed build does NOT unlock
    let _ = sm.on_build_result(&BuildEvent {
        tool: "cargo".into(),
        success: false,
        exit_code: 101,
        duration_ms: 800,
        wrapper_verified: true,
        ts: 9500,
    });
    assert_eq!(sm.state(), HostileState::Locked);

    // 7. Trivial unverified 5ms build does NOT unlock
    let _ = sm.on_build_result(&BuildEvent {
        tool: "cargo".into(),
        success: true,
        exit_code: 0,
        duration_ms: 5,
        wrapper_verified: false,
        ts: 9800,
    });
    assert_eq!(sm.state(), HostileState::Locked);

    // 8. Verified build unlocks -> RECOVERING -> FOCUSED after cooldown
    let unlock_evs = sm.on_build_result(&BuildEvent {
        tool: "cargo".into(),
        success: true,
        exit_code: 0,
        duration_ms: 420,
        wrapper_verified: true,
        ts: 10_000,
    });
    assert_eq!(sm.state(), HostileState::Recovering);
    assert!(unlock_evs.iter().any(|e| matches!(e.event, ServerEvent::Unlock { .. })));

    let _ = sm.on_foreground(Some(&snap("code.exe", "main.rs")), 13_100);
    assert_eq!(sm.state(), HostileState::Focused);
}

#[test]
fn allow_title_keyword_prevents_false_positive_on_docs() {
    let cfg = SynapseConfig::default();
    let sm = HostileStateMachine::new(cfg, true);

    // "youtube" is in deny_title_keywords, but "localhost" / "docs.rs" overrides
    let research = snap("chrome.exe", "youtube embed api - localhost:3000 - Google Chrome");
    assert_eq!(sm.evaluate_foreground(&research), ActivityVerdict::Allow);
}

#[test]
fn uac_or_elevated_window_is_neutral() {
    let cfg = SynapseConfig::default();
    let mut sm = HostileStateMachine::new(cfg, true);

    let elevated = ForegroundSnapshot {
        process_name: "elevated_system".into(),
        title: String::new(),
        url: None,
        is_elevated_or_system: true,
        pid: 44,
    };
    let evs = sm.on_foreground(Some(&elevated), 1000);
    assert!(evs.is_empty());
    assert_eq!(sm.state(), HostileState::Focused);
}

#[test]
fn protocol_serialization_round_trip() {
    let server_samples = vec![
        ServerMessage::new(ServerEvent::Hello {
            session_id: "s1".into(),
            state: HostileState::Focused,
            daemon_version: "0.1.0".into(),
            ts: 123,
        }),
        ServerMessage::new(ServerEvent::DistractionDetected {
            app: "chrome.exe".into(),
            title: "YouTube".into(),
            url: Some("https://www.youtube.com".into()),
            severity: DistractionSeverity::Warn,
            grace_remaining_ms: 5000,
            ts: 456,
        }),
        ServerMessage::new(ServerEvent::BuildResult {
            tool: "cargo".into(),
            success: true,
            exit_code: 0,
            duration_ms: 1200,
            ts: 789,
        }),
        ServerMessage::new(ServerEvent::Lock {
            reason: "deny_keyword:youtube".into(),
            ts: 900,
        }),
        ServerMessage::new(ServerEvent::Unlock {
            via_tool: "cargo".into(),
            ts: 950,
        }),
    ];

    for msg in server_samples {
        let json = serde_json::to_string(&msg).unwrap();
        let decoded: ServerMessage = serde_json::from_str(&json).unwrap();
        assert_eq!(msg, decoded);
    }

    let client_msg = ClientMessage {
        v: PROTOCOL_VERSION,
        command: ClientCommand::Auth {
            token: "abc123".into(),
            client_version: Some("1.0".into()),
        },
    };
    let c_json = serde_json::to_string(&client_msg).unwrap();
    let c_dec: ClientMessage = serde_json::from_str(&c_json).unwrap();
    assert_eq!(client_msg, c_dec);
}

#[test]
fn config_forces_loopback_and_validates_origins() {
    let raw = r#"
[server]
bind = "0.0.0.0"
port = 7777
allowed_origins = ["https://temple-os-kappa.vercel.app/", "http://localhost:3000"]
"#;
    let mut cfg: SynapseConfig = toml::from_str(raw).unwrap();
    cfg.sanitize();

    assert_eq!(cfg.server.bind, "127.0.0.1");
    assert!(is_origin_allowed(
        Some("https://temple-os-kappa.vercel.app"),
        &cfg.server.allowed_origins
    ));
    assert!(!is_origin_allowed(
        Some("https://evil.temple-os-kappa.vercel.app"),
        &cfg.server.allowed_origins
    ));
    assert!(!is_origin_allowed(None, &cfg.server.allowed_origins));
    assert!(is_host_loopback(Some("127.0.0.1:7777"), 7777));
    assert!(!is_host_loopback(Some("evil.com:7777"), 7777));
}

#[test]
fn wrapper_anti_bypass_and_exact_build_tool_matching() {
    let mut cfg = SynapseConfig::default();
    cfg.hostile_loop.grace_seconds = 1;
    cfg.hostile_loop.build_tools = vec!["go".into(), "python".into()];

    // Wrapper rejects arbitrary `python -c` and `--version` probes, accepts `-m build` / `-m pytest`
    assert!(validate_wrapper_command("python", &["-c".into(), "print(1)".into()], &cfg.hostile_loop.build_tools).is_err());
    assert!(validate_wrapper_command("cargo", &["--version".into()], &["cargo".into()]).is_err());
    assert_eq!(
        validate_wrapper_command("python", &["-m".into(), "build".into()], &cfg.hostile_loop.build_tools).unwrap(),
        "python-build"
    );
    assert_eq!(
        classify_build_tool("python3.exe", &["-m".into(), "pytest".into()]).as_deref(),
        Some("pytest")
    );

    // State machine must not match `"cargo"` against `"go"` via substring collision,
    // while still accepting `"python-build"` for configured `"python"`.
    let mut sm = HostileStateMachine::new(cfg, true);
    let _ = sm.on_foreground(Some(&snap("discord.exe", "Discord")), 1000);
    let _ = sm.on_foreground(Some(&snap("discord.exe", "Discord")), 2500);
    assert_eq!(sm.state(), HostileState::Locked);

    let _ = sm.on_build_result(&BuildEvent {
        tool: "cargo".into(),
        success: true,
        exit_code: 0,
        duration_ms: 900,
        wrapper_verified: true,
        ts: 3000,
    });
    assert_eq!(sm.state(), HostileState::Locked);

    let _ = sm.on_build_result(&BuildEvent {
        tool: "python-build".into(),
        success: true,
        exit_code: 0,
        duration_ms: 900,
        wrapper_verified: true,
        ts: 3500,
    });
    assert_eq!(sm.state(), HostileState::Recovering);
}
