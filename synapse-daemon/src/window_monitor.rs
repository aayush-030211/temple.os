use std::time::{SystemTime, UNIX_EPOCH};
use tokio::sync::mpsc;

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct ForegroundSnapshot {
    pub process_name: String,
    pub title: String,
    pub url: Option<String>,
    pub is_elevated_or_system: bool,
    pub pid: u32,
}

pub fn now_ms() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}

/// Extracts a domain or URL hint from browser window titles without heavy COM/UIA calls.
pub fn extract_url_hint(process_name: &str, title: &str) -> Option<String> {
    let proc_lower = process_name.to_lowercase();
    let is_browser = [
        "chrome.exe",
        "msedge.exe",
        "firefox.exe",
        "brave.exe",
        "opera.exe",
        "vivaldi.exe",
        "arc.exe",
    ]
    .iter()
    .any(|b| proc_lower == *b);

    if !is_browser {
        return None;
    }

    let lower = title.to_lowercase();
    let known_sites = [
        ("youtube", "https://www.youtube.com"),
        ("reddit", "https://www.reddit.com"),
        ("x.com", "https://x.com"),
        ("twitter", "https://twitter.com"),
        ("instagram", "https://www.instagram.com"),
        ("tiktok", "https://www.tiktok.com"),
        ("twitch", "https://www.twitch.tv"),
        ("netflix", "https://www.netflix.com"),
        ("github", "https://github.com"),
        ("stackoverflow", "https://stackoverflow.com"),
        ("docs.rs", "https://docs.rs"),
        ("localhost", "http://localhost"),
        ("127.0.0.1", "http://127.0.0.1"),
    ];

    for (needle, url) in known_sites {
        if lower.contains(needle) {
            return Some(url.to_string());
        }
    }

    // Check if an explicit domain-like token appears in the title
    for token in title.split_whitespace() {
        let clean = token.trim_matches(|c: char| !c.is_alphanumeric() && c != '.' && c != ':' && c != '/');
        if clean.starts_with("http://") || clean.starts_with("https://") {
            return Some(clean.to_string());
        }
    }

    None
}

#[cfg(windows)]
mod win32 {
    use super::{extract_url_hint, ForegroundSnapshot};
    use std::cell::RefCell;
    use std::path::Path;
    use std::sync::atomic::{AtomicU32, Ordering};
    use std::sync::Arc;
    use tokio::sync::mpsc;
    use windows::core::PWSTR;
    use windows::Win32::Foundation::{CloseHandle, HANDLE, HWND, LPARAM, WPARAM};
    use windows::Win32::System::Threading::{
        GetCurrentThreadId, OpenProcess, QueryFullProcessImageNameW, PROCESS_NAME_WIN32,
        PROCESS_QUERY_LIMITED_INFORMATION,
    };
    use windows::Win32::UI::Accessibility::{SetWinEventHook, UnhookWinEvent, HWINEVENTHOOK};
    use windows::Win32::UI::WindowsAndMessaging::{
        DispatchMessageW, GetForegroundWindow, GetMessageW, GetWindowTextLengthW, GetWindowTextW,
        GetWindowThreadProcessId, PostThreadMessageW, TranslateMessage, EVENT_OBJECT_NAMECHANGE,
        EVENT_SYSTEM_FOREGROUND, MSG, WINEVENT_OUTOFCONTEXT, WM_QUIT,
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

    thread_local! {
        static HOOK_TX: RefCell<Option<mpsc::Sender<()>>> = const { RefCell::new(None) };
    }

    unsafe extern "system" fn win_event_callback(
        _hook: HWINEVENTHOOK,
        event: u32,
        hwnd: HWND,
        id_object: i32,
        _id_child: i32,
        _id_event_thread: u32,
        _dwms_event_time: u32,
    ) {
        // Ignore non-window name changes (like caret/child text churn).
        if event == EVENT_OBJECT_NAMECHANGE && id_object != 0 {
            return;
        }
        if hwnd.0.is_null() {
            return;
        }
        HOOK_TX.with(|cell| {
            if let Some(tx) = cell.borrow().as_ref() {
                let _ = tx.try_send(());
            }
        });
    }

    pub fn capture_foreground() -> Option<ForegroundSnapshot> {
        unsafe {
            let hwnd = GetForegroundWindow();
            if hwnd.0.is_null() {
                return None;
            }

            let mut pid: u32 = 0;
            GetWindowThreadProcessId(hwnd, Some(&mut pid));
            if pid == 0 {
                return None;
            }

            let title_len = GetWindowTextLengthW(hwnd);
            let title = if title_len > 0 {
                let mut buf = vec![0u16; (title_len as usize) + 2];
                let copied = GetWindowTextW(hwnd, &mut buf);
                String::from_utf16_lossy(&buf[..copied as usize])
            } else {
                String::new()
            };

            let proc_handle = OpenProcess(PROCESS_QUERY_LIMITED_INFORMATION, false, pid);
            let Ok(handle) = proc_handle else {
                // UAC consent.exe or elevated admin window cannot be queried by un-elevated daemon.
                return Some(ForegroundSnapshot {
                    process_name: "elevated_system".to_string(),
                    title: String::new(),
                    url: None,
                    is_elevated_or_system: true,
                    pid,
                });
            };
            let _guard = OwnedHandle(handle);

            let mut path_buf = vec![0u16; 1024];
            let mut size = path_buf.len() as u32;
            let process_name = if QueryFullProcessImageNameW(
                handle,
                PROCESS_NAME_WIN32,
                PWSTR(path_buf.as_mut_ptr()),
                &mut size,
            )
            .is_ok()
            {
                let full = String::from_utf16_lossy(&path_buf[..size as usize]);
                Path::new(&full)
                    .file_name()
                    .and_then(|n| n.to_str())
                    .unwrap_or("unknown.exe")
                    .to_lowercase()
            } else {
                "unknown.exe".to_string()
            };

            let is_elevated_or_system = process_name == "consent.exe" || process_name == "lockapp.exe";
            let url = extract_url_hint(&process_name, &title);

            Some(ForegroundSnapshot {
                process_name,
                title,
                url,
                is_elevated_or_system,
                pid,
            })
        }
    }

    pub fn spawn_winevent_thread(notify_tx: mpsc::Sender<()>) -> Arc<AtomicU32> {
        let thread_id = Arc::new(AtomicU32::new(0));
        let thread_id_clone = Arc::clone(&thread_id);

        std::thread::Builder::new()
            .name("synapse-winevent".to_string())
            .spawn(move || unsafe {
                thread_id_clone.store(GetCurrentThreadId(), Ordering::SeqCst);
                HOOK_TX.with(|cell| {
                    *cell.borrow_mut() = Some(notify_tx);
                });

                let hook_fg = SetWinEventHook(
                    EVENT_SYSTEM_FOREGROUND,
                    EVENT_SYSTEM_FOREGROUND,
                    None,
                    Some(win_event_callback),
                    0,
                    0,
                    WINEVENT_OUTOFCONTEXT,
                );
                let hook_name = SetWinEventHook(
                    EVENT_OBJECT_NAMECHANGE,
                    EVENT_OBJECT_NAMECHANGE,
                    None,
                    Some(win_event_callback),
                    0,
                    0,
                    WINEVENT_OUTOFCONTEXT,
                );

                let mut msg = MSG::default();
                while GetMessageW(&mut msg, HWND(std::ptr::null_mut()), 0, 0).into() {
                    let _ = TranslateMessage(&msg);
                    DispatchMessageW(&msg);
                }

                if !hook_fg.is_invalid() {
                    let _ = UnhookWinEvent(hook_fg);
                }
                if !hook_name.is_invalid() {
                    let _ = UnhookWinEvent(hook_name);
                }
                HOOK_TX.with(|cell| {
                    *cell.borrow_mut() = None;
                });
            })
            .expect("spawn winevent thread");

        thread_id
    }

    pub fn stop_winevent_thread(thread_id: &AtomicU32) {
        let tid = thread_id.load(Ordering::SeqCst);
        if tid != 0 {
            unsafe {
                let _ = PostThreadMessageW(tid, WM_QUIT, WPARAM(0), LPARAM(0));
            }
        }
    }
}

#[cfg(not(windows))]
mod win32 {
    use super::ForegroundSnapshot;
    use std::sync::atomic::AtomicU32;
    use std::sync::Arc;
    use tokio::sync::mpsc;

    pub fn capture_foreground() -> Option<ForegroundSnapshot> {
        None
    }

    pub fn spawn_winevent_thread(_notify_tx: mpsc::Sender<()>) -> Arc<AtomicU32> {
        Arc::new(AtomicU32::new(0))
    }

    pub fn stop_winevent_thread(_thread_id: &AtomicU32) {}
}

pub fn capture_foreground() -> Option<ForegroundSnapshot> {
    win32::capture_foreground()
}

pub fn spawn_monitor(
    poll_interval_ms: u64,
    use_winevent_hook: bool,
    tx: mpsc::Sender<Option<ForegroundSnapshot>>,
    mut shutdown: tokio::sync::watch::Receiver<bool>,
) -> tokio::task::JoinHandle<()> {
    tokio::spawn(async move {
        if use_winevent_hook {
            let (event_tx, mut event_rx) = mpsc::channel::<()>(32);
            let tid = win32::spawn_winevent_thread(event_tx);
            let mut fallback_tick =
                tokio::time::interval(std::time::Duration::from_millis(poll_interval_ms.max(250)));

            loop {
                tokio::select! {
                    changed = shutdown.changed() => {
                        if changed.is_err() || *shutdown.borrow() {
                            win32::stop_winevent_thread(&tid);
                            break;
                        }
                    }
                    _ = event_rx.recv() => {
                        let snap = tokio::task::spawn_blocking(capture_foreground).await.ok().flatten();
                        let _ = tx.send(snap).await;
                    }
                    _ = fallback_tick.tick() => {
                        let snap = tokio::task::spawn_blocking(capture_foreground).await.ok().flatten();
                        let _ = tx.send(snap).await;
                    }
                }
            }
        } else {
            let mut ticker =
                tokio::time::interval(std::time::Duration::from_millis(poll_interval_ms.max(100)));
            loop {
                tokio::select! {
                    changed = shutdown.changed() => {
                        if changed.is_err() || *shutdown.borrow() {
                            break;
                        }
                    }
                    _ = ticker.tick() => {
                        let snap = tokio::task::spawn_blocking(capture_foreground).await.ok().flatten();
                        let _ = tx.send(snap).await;
                    }
                }
            }
        }
    })
}
