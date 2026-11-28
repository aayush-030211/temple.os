use crate::build_detector::BuildEvent;
use crate::config::SynapseConfig;
use crate::protocol::{DistractionSeverity, HostileState, ServerEvent, ServerMessage};
use crate::window_monitor::ForegroundSnapshot;
use sha2::{Digest, Sha256};

#[derive(Debug, Clone, PartialEq, Eq)]
pub enum ActivityVerdict {
    Allow,
    Neutral,
    Distraction(String),
}

pub struct HostileStateMachine {
    state: HostileState,
    config: SynapseConfig,
    distracted_since_ms: Option<u64>,
    clear_since_ms: Option<u64>,
    recovering_since_ms: Option<u64>,
    last_tick_ms: Option<u64>,
    last_warn_emit_ms: Option<u64>,
    last_distraction_reason: Option<String>,
}

impl HostileStateMachine {
    pub fn new(config: SynapseConfig, armed: bool) -> Self {
        Self {
            state: if armed {
                HostileState::Focused
            } else {
                HostileState::Unarmed
            },
            config,
            distracted_since_ms: None,
            clear_since_ms: None,
            recovering_since_ms: None,
            last_tick_ms: None,
            last_warn_emit_ms: None,
            last_distraction_reason: None,
        }
    }

    pub fn state(&self) -> HostileState {
        self.state
    }

    pub fn update_config(&mut self, config: SynapseConfig) {
        self.config = config;
    }

    pub fn disarm(&mut self, now_ms: u64) -> Vec<ServerMessage> {
        if self.state == HostileState::Unarmed {
            return Vec::new();
        }
        let prev = self.state;
        self.state = HostileState::Unarmed;
        self.distracted_since_ms = None;
        self.clear_since_ms = None;
        self.recovering_since_ms = None;
        self.last_distraction_reason = None;
        vec![ServerMessage::new(ServerEvent::StateChanged {
            prev,
            next: HostileState::Unarmed,
            reason: Some("daemon_disarmed".into()),
            ts: now_ms,
        })]
    }

    pub fn arm(&mut self, now_ms: u64) -> Vec<ServerMessage> {
        if self.state != HostileState::Unarmed {
            return Vec::new();
        }
        self.state = HostileState::Focused;
        vec![ServerMessage::new(ServerEvent::StateChanged {
            prev: HostileState::Unarmed,
            next: HostileState::Focused,
            reason: Some("daemon_armed".into()),
            ts: now_ms,
        })]
    }

    pub fn evaluate_foreground(&self, snap: &ForegroundSnapshot) -> ActivityVerdict {
        // Elevated/UAC/System transitions never penalize the user.
        if snap.is_elevated_or_system || snap.process_name.trim().is_empty() {
            return ActivityVerdict::Neutral;
        }

        let proc_lower = snap.process_name.to_lowercase();
        let title_lower = snap.title.to_lowercase();
        let url_lower = snap.url.as_deref().unwrap_or("").to_lowercase();

        // 1. Explicit allow-listed developer tools
        if self
            .config
            .hostile_loop
            .allow_processes
            .iter()
            .any(|p| proc_lower == p.to_lowercase())
        {
            return ActivityVerdict::Allow;
        }

        // 2. Allow-listed research/docs keywords override browser title deny keywords
        if self
            .config
            .hostile_loop
            .allow_title_keywords
            .iter()
            .any(|kw| {
                let k = kw.to_lowercase();
                !k.is_empty() && (title_lower.contains(&k) || url_lower.contains(&k))
            })
        {
            return ActivityVerdict::Allow;
        }

        // 3. Explicit deny-listed processes
        if self
            .config
            .hostile_loop
            .deny_processes
            .iter()
            .any(|p| proc_lower == p.to_lowercase())
        {
            return ActivityVerdict::Distraction(format!("deny_process:{proc_lower}"));
        }

        // 4. Deny-listed window title / URL keywords
        for kw in &self.config.hostile_loop.deny_title_keywords {
            let k = kw.to_lowercase();
            if !k.is_empty() && (title_lower.contains(&k) || url_lower.contains(&k)) {
                return ActivityVerdict::Distraction(format!("deny_keyword:{k}"));
            }
        }

        ActivityVerdict::Neutral
    }

    pub fn on_foreground(&mut self, snap: Option<&ForegroundSnapshot>, now_ms: u64) -> Vec<ServerMessage> {
        let mut out = Vec::new();

        // Guard against system sleep/hibernation jump (> 30s gap between ticks).
        if let Some(prev_tick) = self.last_tick_ms {
            if now_ms.saturating_sub(prev_tick) > 30_000 {
                self.distracted_since_ms = None;
                self.clear_since_ms = None;
            }
        }
        self.last_tick_ms = Some(now_ms);

        match self.state {
            HostileState::Unarmed => return out,
            HostileState::Locked => {
                // Locked state is sticky across alt-tab; only a verified build unlocks.
                return out;
            }
            HostileState::Recovering => {
                let cooldown_ms = self.config.hostile_loop.recovery_cooldown_seconds * 1000;
                if let Some(since) = self.recovering_since_ms {
                    if now_ms.saturating_sub(since) >= cooldown_ms {
                        self.state = HostileState::Focused;
                        self.recovering_since_ms = None;
                        out.push(ServerMessage::new(ServerEvent::StateChanged {
                            prev: HostileState::Recovering,
                            next: HostileState::Focused,
                            reason: Some("recovery_cooldown_complete".into()),
                            ts: now_ms,
                        }));
                    }
                }
                return out;
            }
            HostileState::Focused | HostileState::Distracted => {}
        }

        let Some(snapshot) = snap else {
            return out;
        };

        // Ignore empty / elevated / UAC windows without canceling or accelerating timers.
        if snapshot.is_elevated_or_system || snapshot.process_name.trim().is_empty() {
            return out;
        }

        let verdict = self.evaluate_foreground(snapshot);
        let grace_ms = self.config.hostile_loop.grace_seconds * 1000;
        let hysteresis_ms = self.config.hostile_loop.return_hysteresis_ms;

        match (self.state, verdict) {
            (HostileState::Focused, ActivityVerdict::Distraction(reason)) => {
                self.state = HostileState::Distracted;
                self.distracted_since_ms = Some(now_ms);
                self.clear_since_ms = None;
                self.last_warn_emit_ms = Some(now_ms);
                self.last_distraction_reason = Some(reason.clone());

                out.push(ServerMessage::new(ServerEvent::StateChanged {
                    prev: HostileState::Focused,
                    next: HostileState::Distracted,
                    reason: Some(reason.clone()),
                    ts: now_ms,
                }));
                out.push(self.build_distraction_event(
                    snapshot,
                    DistractionSeverity::Warn,
                    grace_ms,
                    now_ms,
                ));
            }
            (HostileState::Distracted, ActivityVerdict::Distraction(reason)) => {
                self.clear_since_ms = None;
                self.last_distraction_reason = Some(reason.clone());
                let since = self.distracted_since_ms.unwrap_or(now_ms);
                let elapsed = now_ms.saturating_sub(since);

                if elapsed >= grace_ms {
                    self.state = HostileState::Locked;
                    self.distracted_since_ms = None;
                    out.push(ServerMessage::new(ServerEvent::StateChanged {
                        prev: HostileState::Distracted,
                        next: HostileState::Locked,
                        reason: Some(reason.clone()),
                        ts: now_ms,
                    }));
                    out.push(self.build_distraction_event(
                        snapshot,
                        DistractionSeverity::Lock,
                        0,
                        now_ms,
                    ));
                    out.push(ServerMessage::new(ServerEvent::Lock {
                        reason,
                        ts: now_ms,
                    }));
                } else if self
                    .last_warn_emit_ms
                    .map(|t| now_ms.saturating_sub(t) >= 1000)
                    .unwrap_or(true)
                {
                    self.last_warn_emit_ms = Some(now_ms);
                    out.push(self.build_distraction_event(
                        snapshot,
                        DistractionSeverity::Warn,
                        grace_ms.saturating_sub(elapsed),
                        now_ms,
                    ));
                }
            }
            (HostileState::Distracted, ActivityVerdict::Allow | ActivityVerdict::Neutral) => {
                let clear_start = *self.clear_since_ms.get_or_insert(now_ms);
                if now_ms.saturating_sub(clear_start) >= hysteresis_ms {
                    self.state = HostileState::Focused;
                    self.distracted_since_ms = None;
                    self.clear_since_ms = None;
                    self.last_distraction_reason = None;
                    out.push(ServerMessage::new(ServerEvent::StateChanged {
                        prev: HostileState::Distracted,
                        next: HostileState::Focused,
                        reason: Some("returned_to_work".into()),
                        ts: now_ms,
                    }));
                }
            }
            _ => {}
        }

        out
    }

    pub fn on_build_result(&mut self, build: &BuildEvent) -> Vec<ServerMessage> {
        let mut out = vec![ServerMessage::new(ServerEvent::BuildResult {
            tool: build.tool.clone(),
            success: build.success,
            exit_code: build.exit_code,
            duration_ms: build.duration_ms,
            ts: build.ts,
        })];

        let tool_lower = build.tool.to_lowercase();
        let allowed_tool = self
            .config
            .hostile_loop
            .build_tools
            .iter()
            .any(|t| {
                let target = t.trim().to_lowercase();
                !target.is_empty()
                    && (tool_lower == target || tool_lower.starts_with(&format!("{target}-")))
            });

        let meets_duration =
            build.wrapper_verified || build.duration_ms >= self.config.hostile_loop.min_build_duration_ms;

        if allowed_tool && build.success && build.exit_code == 0 && meets_duration {
            match self.state {
                HostileState::Locked => {
                    self.state = HostileState::Recovering;
                    self.recovering_since_ms = Some(build.ts);
                    self.distracted_since_ms = None;
                    self.clear_since_ms = None;
                    out.push(ServerMessage::new(ServerEvent::Unlock {
                        via_tool: build.tool.clone(),
                        ts: build.ts,
                    }));
                    out.push(ServerMessage::new(ServerEvent::StateChanged {
                        prev: HostileState::Locked,
                        next: HostileState::Recovering,
                        reason: Some(format!("build_verified:{}", build.tool)),
                        ts: build.ts,
                    }));
                }
                HostileState::Distracted => {
                    self.state = HostileState::Focused;
                    self.distracted_since_ms = None;
                    self.clear_since_ms = None;
                    out.push(ServerMessage::new(ServerEvent::StateChanged {
                        prev: HostileState::Distracted,
                        next: HostileState::Focused,
                        reason: Some(format!("build_verified:{}", build.tool)),
                        ts: build.ts,
                    }));
                }
                _ => {}
            }
        }

        out
    }

    fn build_distraction_event(
        &self,
        snap: &ForegroundSnapshot,
        severity: DistractionSeverity,
        grace_remaining_ms: u64,
        ts: u64,
    ) -> ServerMessage {
        let display_title = if self.config.monitor.redact_ws_titles {
            let mut hasher = Sha256::new();
            hasher.update(snap.title.as_bytes());
            let hash = hex::encode(hasher.finalize());
            format!("[redacted:{}]", &hash[..8])
        } else {
            snap.title.chars().take(120).collect()
        };

        ServerMessage::new(ServerEvent::DistractionDetected {
            app: snap.process_name.clone(),
            title: display_title,
            url: snap.url.clone(),
            severity,
            grace_remaining_ms,
            ts,
        })
    }
}
