use std::path::Path;
use std::process::{Command, Stdio};
use std::time::Instant;
use synapse_daemon::build_detector::validate_wrapper_command;
use synapse_daemon::config::SynapseConfig;
use synapse_daemon::protocol::WrapperBuildReport;
use synapse_daemon::window_monitor::now_ms;

#[tokio::main]
async fn main() {
    let args: Vec<String> = std::env::args().skip(1).collect();
    if args.is_empty() {
        eprintln!("Usage: synapse-build <compiler-or-test-command> [args...]");
        eprintln!("Example: synapse-build cargo check");
        std::process::exit(2);
    }

    let (config, _) = SynapseConfig::load_or_default(None);
    let tool_raw = &args[0];
    let tool_base = Path::new(tool_raw)
        .file_stem()
        .and_then(|s| s.to_str())
        .unwrap_or(tool_raw)
        .to_lowercase();

    let canonical_tool = match validate_wrapper_command(
        &tool_base,
        &args[1..],
        &config.hostile_loop.build_tools,
    ) {
        Ok(t) => t,
        Err(reason) => {
            eprintln!("[synapse-build] Rejected: {}", reason);
            std::process::exit(2);
        }
    };

    let started = Instant::now();
    let status = match Command::new(tool_raw)
        .args(&args[1..])
        .stdin(Stdio::inherit())
        .stdout(Stdio::inherit())
        .stderr(Stdio::inherit())
        .status()
    {
        Ok(s) => s,
        Err(e) => {
            eprintln!("[synapse-build] Failed to run '{}': {}", tool_raw, e);
            std::process::exit(1);
        }
    };

    let duration_ms = started.elapsed().as_millis() as u64;
    let exit_code = status.code().unwrap_or(1);
    let success = status.success();

    let token_path = config.resolved_token_path();
    let token = std::fs::read_to_string(&token_path)
        .unwrap_or_default()
        .trim()
        .to_string();

    if !token.is_empty() {
        let report = WrapperBuildReport {
            token,
            tool: canonical_tool,
            success,
            exit_code,
            duration_ms,
            ts: now_ms(),
        };
        send_report(&config.server.pipe_name, &report).await;
    } else {
        eprintln!(
            "[synapse-build] Warning: pairing token not found at {}; start synapse-daemon first.",
            token_path.display()
        );
    }

    std::process::exit(exit_code);
}

#[cfg(windows)]
async fn send_report(pipe_name: &str, report: &WrapperBuildReport) {
    use tokio::io::AsyncWriteExt;
    use tokio::net::windows::named_pipe::ClientOptions;

    if let Ok(mut client) = ClientOptions::new().open(pipe_name) {
        if let Ok(payload) = serde_json::to_vec(report) {
            let _ = client.write_all(&payload).await;
            let _ = client.flush().await;
        }
    }
}

#[cfg(not(windows))]
async fn send_report(_pipe_name: &str, _report: &WrapperBuildReport) {}
