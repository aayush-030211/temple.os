use directories::BaseDirs;
use rand::RngCore;
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::{Path, PathBuf};
use tracing::warn;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(default)]
pub struct SynapseConfig {
    pub server: ServerConfig,
    pub monitor: MonitorConfig,
    pub hostile_loop: HostileLoopConfig,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(default)]
pub struct ServerConfig {
    pub bind: String,
    pub port: u16,
    pub token_path: String,
    pub pipe_name: String,
    pub allowed_origins: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(default)]
pub struct MonitorConfig {
    pub poll_interval_ms: u64,
    pub use_winevent_hook: bool,
    pub log_titles: bool,
    pub redact_ws_titles: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(default)]
pub struct HostileLoopConfig {
    pub grace_seconds: u64,
    pub return_hysteresis_ms: u64,
    pub recovery_cooldown_seconds: u64,
    pub min_build_duration_ms: u64,
    pub allow_processes: Vec<String>,
    pub deny_processes: Vec<String>,
    pub allow_title_keywords: Vec<String>,
    pub deny_title_keywords: Vec<String>,
    pub build_tools: Vec<String>,
}

impl Default for SynapseConfig {
    fn default() -> Self {
        Self {
            server: ServerConfig::default(),
            monitor: MonitorConfig::default(),
            hostile_loop: HostileLoopConfig::default(),
        }
    }
}

impl Default for ServerConfig {
    fn default() -> Self {
        Self {
            bind: "127.0.0.1".to_string(),
            port: 7777,
            token_path: default_token_path().to_string_lossy().to_string(),
            pipe_name: r"\\.\pipe\synapse-build".to_string(),
            allowed_origins: vec![
                "https://temple-os-kappa.vercel.app".to_string(),
                "http://localhost:3000".to_string(),
                "http://127.0.0.1:3000".to_string(),
            ],
        }
    }
}

impl Default for MonitorConfig {
    fn default() -> Self {
        Self {
            poll_interval_ms: 250,
            use_winevent_hook: false,
            log_titles: false,
            redact_ws_titles: false,
        }
    }
}

impl Default for HostileLoopConfig {
    fn default() -> Self {
        Self {
            grace_seconds: 8,
            return_hysteresis_ms: 1000,
            recovery_cooldown_seconds: 5,
            min_build_duration_ms: 350,
            allow_processes: vec![
                "code.exe".into(),
                "cursor.exe".into(),
                "windowsterminal.exe".into(),
                "wezterm-gui.exe".into(),
                "alacritty.exe".into(),
                "pwsh.exe".into(),
                "powershell.exe".into(),
                "cmd.exe".into(),
                "devenv.exe".into(),
            ],
            deny_processes: vec![
                "discord.exe".into(),
                "steam.exe".into(),
                "spotify.exe".into(),
                "vlc.exe".into(),
                "epicgameslauncher.exe".into(),
            ],
            allow_title_keywords: vec![
                "localhost".into(),
                "127.0.0.1".into(),
                "docs.rs".into(),
                "developer.mozilla.org".into(),
                "github.com".into(),
                "stackoverflow".into(),
                "nextjs.org".into(),
                "doc.rust-lang.org".into(),
                "cppreference".into(),
            ],
            deny_title_keywords: vec![
                "youtube".into(),
                "reddit".into(),
                "twitter".into(),
                "x.com".into(),
                "instagram".into(),
                "tiktok".into(),
                "twitch".into(),
                "netflix".into(),
            ],
            build_tools: vec![
                "cargo".into(),
                "rustc".into(),
                "gcc".into(),
                "clang".into(),
                "make".into(),
                "cmake".into(),
                "ninja".into(),
                "pytest".into(),
                "python".into(),
            ],
        }
    }
}

pub fn default_config_path() -> PathBuf {
    if let Some(dirs) = BaseDirs::new() {
        return dirs.config_dir().join("synapse-daemon").join("synapse.toml");
    }
    PathBuf::from("synapse.toml")
}

pub fn default_token_path() -> PathBuf {
    if let Some(dirs) = BaseDirs::new() {
        return dirs.data_local_dir().join("synapse-daemon").join("auth.token");
    }
    PathBuf::from("auth.token")
}

pub fn expand_env_path(raw: &str) -> PathBuf {
    let mut s = raw.trim().to_string();
    for var in ["LOCALAPPDATA", "APPDATA", "USERPROFILE", "HOME"] {
        if let Ok(val) = std::env::var(var) {
            s = s.replace(&format!("%{}%", var), &val);
        }
    }
    if s.starts_with("~/") || s.starts_with("~\\") {
        if let Some(dirs) = BaseDirs::new() {
            let rest = &s[2..];
            return dirs.home_dir().join(rest);
        }
    }
    PathBuf::from(s)
}

impl SynapseConfig {
    pub fn load_or_default(explicit_path: Option<&Path>) -> (Self, Option<PathBuf>) {
        let candidate = explicit_path
            .map(PathBuf::from)
            .or_else(|| std::env::var_os("SYNAPSE_CONFIG").map(PathBuf::from))
            .unwrap_or_else(|| {
                let local = PathBuf::from("synapse.toml");
                if local.exists() {
                    local
                } else {
                    default_config_path()
                }
            });

        if candidate.exists() {
            match Self::from_file(&candidate) {
                Ok(cfg) => return (cfg, Some(candidate)),
                Err(err) => {
                    warn!(path = %candidate.display(), error = %err, "Failed to parse synapse.toml; falling back to defaults");
                }
            }
        }

        (Self::default(), Some(candidate))
    }

    pub fn from_file(path: &Path) -> Result<Self, String> {
        let raw = fs::read_to_string(path).map_err(|e| format!("read error: {e}"))?;
        let mut cfg: Self = toml::from_str(&raw).map_err(|e| format!("toml parse error: {e}"))?;
        cfg.sanitize();
        Ok(cfg)
    }

    pub fn sanitize(&mut self) {
        // Security boundary: force loopback-only binding so telemetry is never LAN-exposed.
        if self.server.bind != "127.0.0.1" && self.server.bind != "::1" {
            warn!(configured_bind = %self.server.bind, "Non-loopback bind rejected; forcing 127.0.0.1");
            self.server.bind = "127.0.0.1".to_string();
        }
        if self.monitor.poll_interval_ms < 100 {
            self.monitor.poll_interval_ms = 100;
        }
        if self.hostile_loop.grace_seconds == 0 {
            self.hostile_loop.grace_seconds = 1;
        }
        self.server.allowed_origins = self
            .server
            .allowed_origins
            .iter()
            .map(|o| o.trim().trim_end_matches('/').to_lowercase())
            .filter(|o| !o.is_empty())
            .collect();
    }

    pub fn resolved_token_path(&self) -> PathBuf {
        expand_env_path(&self.server.token_path)
    }
}

pub fn ensure_pairing_token(path: &Path) -> Result<String, String> {
    if path.exists() {
        if let Ok(existing) = fs::read_to_string(path) {
            let trimmed = existing.trim();
            if trimmed.len() >= 32 {
                return Ok(trimmed.to_string());
            }
        }
    }

    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| format!("create token dir error: {e}"))?;
    }

    let mut bytes = [0u8; 32];
    rand::rngs::OsRng.fill_bytes(&mut bytes);
    let token = hex::encode(bytes);
    fs::write(path, format!("{token}\n")).map_err(|e| format!("write token error: {e}"))?;
    Ok(token)
}
