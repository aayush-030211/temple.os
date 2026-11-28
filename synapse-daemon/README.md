# Synapse.sh Daemon (`synapse-daemon`)

Local Windows Rust daemon powering **Synapse.sh** (the additive Hostile Productivity loop for `Temple_OS`).

## 1. Quick Start (Windows)

### Build & Run
Ensure Rust (`%USERPROFILE%\.cargo\bin`) is on `PATH`. If MSVC Build Tools (`link.exe`) is installed, build with the default target; if using MSYS2 UCRT64 (`C:\msys64\ucrt64\bin\gcc.exe`), pass `--target x86_64-pc-windows-gnu`:

```powershell
# Default MSVC target (Visual Studio C++ Build Tools installed)
cargo run --manifest-path synapse-daemon\Cargo.toml -- --show-token

# Or MSYS2 GNU target
$env:PATH = "$env:USERPROFILE\.cargo\bin;C:\msys64\ucrt64\bin;$env:PATH"
cargo run --manifest-path synapse-daemon\Cargo.toml --target x86_64-pc-windows-gnu -- --show-token
```

On first launch, `synapse-daemon`:
1. Generates a 256-bit CSPRNG pairing token at `%LOCALAPPDATA%\synapse-daemon\auth.token`.
2. Binds WebSocket strictly to `ws://127.0.0.1:7777`.
3. Prints the pairing token when `--show-token` is passed.

### Pair with Frontend (Vercel HTTPS or Local Dev)
1. Open Temple.OS (`https://temple-os-kappa.vercel.app` or `http://localhost:3000`).
2. Click the bottom-left **SYNAPSE · UNARMED** HUD pill → **Pair**.
3. Paste your token and click **Connect** (port `7777`).
4. In Chrome / Edge on HTTPS, approve the one-time **Private Network Access** prompt allowing connection to `127.0.0.1`.

### Verified Build Unlock (`synapse-build`)
When a distraction triggers `LOCKED`, alt-tabbing back to your editor will **not** unlock the UI. Run a real passing build using the wrapper binary (or an active `cargo` / `pytest` / `cmake` process lasting `>= min_build_duration_ms`):

```powershell
# Release build both binaries
cargo build --manifest-path synapse-daemon\Cargo.toml --release

# Wrap any configured build tool
.\synapse-daemon\target\release\synapse-build.exe cargo check
.\synapse-daemon\target\release\synapse-build.exe pytest
```

## 2. Configuration (`synapse.toml`)

Copy `synapse.example.toml` to `%APPDATA%\synapse-daemon\synapse.toml` (or pass `--config <path>`):

| Section | Key | Default | Notes |
| :--- | :--- | :--- | :--- |
| `[server]` | `bind` | `"127.0.0.1"` | Forced loopback; non-loopback values are rejected. |
| `[server]` | `port` | `7777` | Local WebSocket port. |
| `[server]` | `allowed_origins` | Vercel + `localhost:3000` | Exact `Origin` check on WS upgrade. |
| `[monitor]` | `poll_interval_ms` | `250` | Minimum `100ms`. |
| `[monitor]` | `use_winevent_hook` | `false` | Enables dedicated Win32 `SetWinEventHook` thread. |
| `[monitor]` | `log_titles` | `false` | Privacy default: raw window titles redacted in logs. |
| `[hostile_loop]` | `grace_seconds` | `8` | Countdown before `DISTRACTED` → `LOCKED`. |
| `[hostile_loop]` | `return_hysteresis_ms` | `1000` | Prevents flapping when returning to work apps. |
| `[hostile_loop]` | `allow_title_keywords` | `docs.rs`, `localhost`, ... | Evaluated **before** `deny_title_keywords` (protects research tabs). |

## 3. Protocol Specification (`v: 1`)

- **Client → Server**:
  - `{ "v": 1, "type": "auth", "token": "<hex>", "client_version": "0.1.1" }` *(must be first frame within 3s)*
  - `{ "v": 1, "type": "ping", "ts": 1732500000000 }`
  - `{ "v": 1, "type": "request_state" }`
  - `{ "v": 1, "type": "config_reload" }`
- **Server → Client**:
  - `hello`, `state_changed`, `distraction_detected`, `build_result`, `lock`, `unlock`, `heartbeat`, `error`.

## 4. Browser Support & Troubleshooting

| Browser | HTTPS → `ws://127.0.0.1` | Notes |
| :--- | :--- | :--- |
| Chrome / Edge | Supported | Approve Private Network Access prompt once. |
| Firefox | Supported | Exempts `127.0.0.1` from mixed-content blocking. |
| Safari | Unsupported over `ws://` | Blocks unencrypted `ws://` from HTTPS; frontend degrades cleanly to `UNARMED`. |

**Common Issues:**
- **`auth_failed` (code `4001`)**: Re-copy token from `%LOCALAPPDATA%\synapse-daemon\auth.token` into the Synapse HUD Pairing modal.
- **Port 7777 in use**: Change `[server].port` in `synapse.toml` and update Port in the HUD Pairing modal.
- **No webcam / denied**: Kinetic Hands cleanly falls back to standard mouse/touch without impacting Temple.OS.

## 5. Manual QA Checklist (Windows)

1. Boot Temple.OS without daemon running → HUD reads `SYNAPSE · UNARMED`, Temple Night 3D scene and all apps work identically.
2. Start `synapse-daemon --show-token`, paste token in HUD → transitions to `CONNECTED` / `FOCUSED`.
3. Toggle `3D Environment` from `Temple` to `Synapse` → monochrome point-cloud renders smoothly with radar sweep and pointer repulsion.
4. Switch foreground to a `deny` keyword/process (e.g., YouTube or Discord) → HUD enters `DISTRACTED`, crimson vignette + scanlines ramp up during grace countdown.
5. Return to VS Code / Terminal before grace ends → returns to `FOCUSED` after hysteresis; red/glitch decays smoothly.
6. Stay distracted past grace countdown → `LOCKED` triggers; dragging/opening/closing desktop windows triggers spring rejection shake.
7. Alt-tab back to editor while `LOCKED` → stays `LOCKED`.
8. Run `synapse-build cargo check` (exit 0) → `RECOVERING` → `unlock` emitted → UI unlocks cleanly.
9. Toggle `Kinetic Hands (Local)` → verify mirrored cursor, pinch-drag, spread-maximize, crush-close, and `Landmarks` debug overlay (plus mouse fallback if denied).
