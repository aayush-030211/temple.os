use serde::{Deserialize, Serialize};

pub const PROTOCOL_VERSION: u32 = 1;
pub const DAEMON_VERSION: &str = env!("CARGO_PKG_VERSION");

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "SCREAMING_SNAKE_CASE")]
pub enum HostileState {
    Unarmed,
    Focused,
    Distracted,
    Locked,
    Recovering,
}

#[derive(Debug, Clone, Copy, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum DistractionSeverity {
    Warn,
    Lock,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct ServerMessage {
    pub v: u32,
    #[serde(flatten)]
    pub event: ServerEvent,
}

impl ServerMessage {
    pub fn new(event: ServerEvent) -> Self {
        Self {
            v: PROTOCOL_VERSION,
            event,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum ServerEvent {
    Hello {
        session_id: String,
        state: HostileState,
        daemon_version: String,
        ts: u64,
    },
    StateChanged {
        prev: HostileState,
        next: HostileState,
        #[serde(skip_serializing_if = "Option::is_none")]
        reason: Option<String>,
        ts: u64,
    },
    DistractionDetected {
        app: String,
        title: String,
        #[serde(skip_serializing_if = "Option::is_none")]
        url: Option<String>,
        severity: DistractionSeverity,
        grace_remaining_ms: u64,
        ts: u64,
    },
    BuildResult {
        tool: String,
        success: bool,
        exit_code: i32,
        duration_ms: u64,
        ts: u64,
    },
    Lock {
        reason: String,
        ts: u64,
    },
    Unlock {
        via_tool: String,
        ts: u64,
    },
    Heartbeat {
        ts: u64,
    },
    Error {
        code: String,
        message: String,
        ts: u64,
    },
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct ClientMessage {
    pub v: u32,
    #[serde(flatten)]
    pub command: ClientCommand,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum ClientCommand {
    Auth {
        token: String,
        #[serde(default)]
        client_version: Option<String>,
    },
    Ping {
        ts: u64,
    },
    RequestState,
    ConfigReload,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WrapperBuildReport {
    pub token: String,
    pub tool: String,
    pub success: bool,
    pub exit_code: i32,
    pub duration_ms: u64,
    pub ts: u64,
}
