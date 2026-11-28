use crate::protocol::WrapperBuildReport;
use crate::window_monitor::now_ms;
use std::collections::HashSet;
use std::sync::Arc;
use subtle::ConstantTimeEq;
use sysinfo::{ProcessesToUpdate, System};
use tokio::io::AsyncReadExt;
use tokio::sync::{mpsc, Mutex};
use tracing::{debug, warn};

#[derive(Debug, Clone)]
pub struct BuildEvent {
    pub tool: String,
    pub success: bool,
    pub exit_code: i32,
    pub duration_ms: u64,
    pub wrapper_verified: bool,
    pub ts: u64,
}

const BUILD_PROC_NAMES: &[&str] = &[
    "cargo.exe",
    "rustc.exe",
    "gcc.exe",
    "clang.exe",
    "make.exe",
    "cmake.exe",
    "ninja.exe",
    "pytest.exe",
    "python.exe",
];

pub fn classify_build_tool(name_lower: &str, cmd_args: &[String]) -> Option<String> {
    let base = name_lower.trim_end_matches(".exe");
    if base == "python" || base == "python3" {
        let joined = cmd_args.join(" ").to_lowercase();
        let is_python_build = joined.contains("pytest")
            || joined.contains("unittest")
            || joined.contains("py_compile")
            || joined.contains("setup.py")
            || joined == "-m build"
            || joined.starts_with("-m build ")
            || joined.contains(" -m build");
        if is_python_build {
            return Some(if joined.contains("pytest") {
                "pytest".to_string()
            } else {
                "python-build".to_string()
            });
        }
        return None;
    }

    if BUILD_PROC_NAMES
        .iter()
        .any(|n| n.trim_end_matches(".exe") == base)
    {
        return Some(base.to_string());
    }

    None
}

/// Validates wrapper CLI invocations (`synapse-build <tool> [args...]`) to prevent trivial
/// version probes or arbitrary `python -c` no-ops from spoofing a real build/test pass.
pub fn validate_wrapper_command(
    tool_base: &str,
    cmd_args: &[String],
    build_tools: &[String],
) -> Result<String, String> {
    let normalized = tool_base.trim().trim_end_matches(".exe").to_lowercase();
    let is_allowed = build_tools
        .iter()
        .any(|t| t.trim().to_lowercase() == normalized);

    if !is_allowed {
        return Err(format!(
            "'{}' is not in allowed build_tools ({:?})",
            normalized, build_tools
        ));
    }

    if let Some(first) = cmd_args.first() {
        let f = first.trim();
        if matches!(f, "--version" | "-V" | "--help" | "-h") {
            return Err(format!(
                "Refusing informational flag '{}' as build proof",
                f
            ));
        }
    }

    if normalized == "python" || normalized == "python3" {
        return classify_build_tool(&normalized, cmd_args).ok_or_else(|| {
            "Python wrapper invocations must run pytest, unittest, py_compile, setup.py, or `-m build`".to_string()
        });
    }

    Ok(normalized)
}

#[cfg(windows)]
fn wait_for_process_exit(
    pid: u32,
    shutdown: &tokio::sync::watch::Receiver<bool>,
) -> Option<i32> {
    use windows::Win32::Foundation::{CloseHandle, HANDLE, WAIT_OBJECT_0, WAIT_TIMEOUT};
    use windows::Win32::System::Threading::{
        GetExitCodeProcess, OpenProcess, WaitForSingleObject,
        PROCESS_QUERY_LIMITED_INFORMATION, PROCESS_SYNCHRONIZE,
    };

    struct OwnedHandle(HANDLE);
    impl Drop for OwnedHandle {
        fn drop(&mut self) {
            if !self.0.is_invalid() {
                unsafe {
                    let _ = CloseHandle(self.0);
                }
            }
        }
    }

    unsafe {
        let Ok(handle) = OpenProcess(
            PROCESS_SYNCHRONIZE | PROCESS_QUERY_LIMITED_INFORMATION,
            false,
            pid,
        ) else {
            return None;
        };
        let _guard = OwnedHandle(handle);

        loop {
            if *shutdown.borrow() {
                return None;
            }
            let wait_res = WaitForSingleObject(handle, 400);
            if wait_res == WAIT_OBJECT_0 {
                break;
            }
            if wait_res != WAIT_TIMEOUT {
                return None;
            }
        }

        let mut exit_code: u32 = 1;
        if GetExitCodeProcess(handle, &mut exit_code).is_ok() {
            Some(exit_code as i32)
        } else {
            None
        }
    }
}

#[cfg(not(windows))]
fn wait_for_process_exit(
    _pid: u32,
    _shutdown: &tokio::sync::watch::Receiver<bool>,
) -> Option<i32> {
    None
}

pub fn spawn_build_detector(
    pipe_name: String,
    pairing_token: String,
    tx: mpsc::Sender<BuildEvent>,
    mut shutdown: tokio::sync::watch::Receiver<bool>,
) -> Vec<tokio::task::JoinHandle<()>> {
    let mut handles = Vec::new();

    // 1. Authoritative Named Pipe listener for `synapse-build` CLI reports
    #[cfg(windows)]
    {
        let pipe_tx = tx.clone();
        let mut pipe_shutdown = shutdown.clone();
        let expected_token = pairing_token.clone();
        handles.push(tokio::spawn(async move {
            use tokio::net::windows::named_pipe::ServerOptions;

            let mut first = true;
            loop {
                let server = match ServerOptions::new()
                    .first_pipe_instance(first)
                    .create(&pipe_name)
                {
                    Ok(s) => s,
                    Err(e) => {
                        warn!(pipe = %pipe_name, error = %e, "Failed to bind synapse-build named pipe");
                        break;
                    }
                };
                first = false;

                tokio::select! {
                    changed = pipe_shutdown.changed() => {
                        if changed.is_err() || *pipe_shutdown.borrow() {
                            break;
                        }
                    }
                    accept_res = server.connect() => {
                        if let Err(e) = accept_res {
                            debug!(error = %e, "Named pipe accept error");
                            continue;
                        }
                        let tx_conn = pipe_tx.clone();
                        let tok = expected_token.clone();
                        tokio::spawn(async move {
                            let mut pipe = server;
                            let mut buf = vec![0u8; 8192];
                            let n = match pipe.read(&mut buf).await {
                                Ok(n) if n > 0 => n,
                                _ => return,
                            };
                            let Ok(report) = serde_json::from_slice::<WrapperBuildReport>(&buf[..n]) else {
                                warn!("Rejected malformed wrapper build report");
                                return;
                            };
                            let token_ok: bool = report
                                .token
                                .trim()
                                .as_bytes()
                                .ct_eq(tok.as_bytes())
                                .into();
                            if !token_ok {
                                warn!("Rejected unauthorized wrapper build report");
                                return;
                            }
                            let _ = tx_conn
                                .send(BuildEvent {
                                    tool: report.tool,
                                    success: report.success,
                                    exit_code: report.exit_code,
                                    duration_ms: report.duration_ms,
                                    wrapper_verified: true,
                                    ts: report.ts,
                                })
                                .await;
                        });
                    }
                }
            }
        }));
    }

    // 2. Passive Process Watcher (captures active cargo/gcc/cmake/ninja/pytest exits via Win32 handles)
    handles.push(tokio::spawn(async move {
        let mut sys = System::new();
        let tracked_pids = Arc::new(Mutex::new(HashSet::<u32>::new()));
        let mut ticker = tokio::time::interval(std::time::Duration::from_millis(250));

        loop {
            tokio::select! {
                changed = shutdown.changed() => {
                    if changed.is_err() || *shutdown.borrow() {
                        break;
                    }
                }
                _ = ticker.tick() => {
                    sys.refresh_processes(ProcessesToUpdate::All, true);
                    let mut new_targets: Vec<(u32, String)> = Vec::new();
                    {
                        let mut guard = tracked_pids.lock().await;
                        for (pid, proc_info) in sys.processes() {
                            let pid_u32 = pid.as_u32();
                            if guard.contains(&pid_u32) {
                                continue;
                            }
                            let name_lower = proc_info.name().to_string_lossy().to_lowercase();
                            let cmd_args: Vec<String> = proc_info
                                .cmd()
                                .iter()
                                .map(|s| s.to_string_lossy().to_string())
                                .collect();
                            if let Some(tool) = classify_build_tool(&name_lower, &cmd_args) {
                                guard.insert(pid_u32);
                                new_targets.push((pid_u32, tool));
                            }
                        }
                    }

                    for (pid_u32, tool) in new_targets {
                        let tx_proc = tx.clone();
                        let tracked = Arc::clone(&tracked_pids);
                        let proc_shutdown = shutdown.clone();
                        let started = std::time::Instant::now();
                        tokio::spawn(async move {
                            let exit_code = tokio::task::spawn_blocking(move || {
                                wait_for_process_exit(pid_u32, &proc_shutdown)
                            })
                            .await
                            .ok()
                            .flatten();
                            tracked.lock().await.remove(&pid_u32);

                            if let Some(code) = exit_code {
                                let duration_ms = started.elapsed().as_millis() as u64;
                                let _ = tx_proc
                                    .send(BuildEvent {
                                        tool,
                                        success: code == 0,
                                        exit_code: code,
                                        duration_ms,
                                        wrapper_verified: false,
                                        ts: now_ms(),
                                    })
                                    .await;
                            }
                        });
                    }
                }
            }
        }
    }));

    handles
}
