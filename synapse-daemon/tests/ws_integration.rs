use futures_util::{SinkExt, StreamExt};
use std::collections::HashMap;
use std::sync::atomic::AtomicUsize;
use std::sync::Arc;
use synapse_daemon::config::SynapseConfig;
use synapse_daemon::protocol::{
    ClientCommand, ClientMessage, HostileState, ServerEvent, ServerMessage, PROTOCOL_VERSION,
};
use synapse_daemon::ws_server::{start_ws_server, WsCommand, WsSharedState};
use tokio::net::TcpListener;
use tokio::sync::{broadcast, mpsc, watch, Mutex, RwLock};
use tokio_tungstenite::client_async;
use tokio_tungstenite::tungstenite::client::IntoClientRequest;
use tokio_tungstenite::tungstenite::http::HeaderValue;
use tokio_tungstenite::tungstenite::Message;

async fn spawn_test_server() -> (u16, String, watch::Sender<bool>) {
    let mut cfg = SynapseConfig::default();
    cfg.server.allowed_origins = vec!["http://localhost:3000".into()];
    let token = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef".to_string();

    let listener = TcpListener::bind("127.0.0.1:0").await.unwrap();
    let port = listener.local_addr().unwrap().port();

    let (shutdown_tx, shutdown_rx) = watch::channel(false);
    let (broadcast_tx, _) = broadcast::channel::<ServerMessage>(32);
    let (cmd_tx, _cmd_rx) = mpsc::channel::<WsCommand>(8);

    let shared = WsSharedState {
        config: Arc::new(RwLock::new(cfg)),
        token: Arc::new(RwLock::new(token.clone())),
        current_state: Arc::new(RwLock::new(HostileState::Focused)),
        broadcast_tx,
        cmd_tx,
        auth_failures: Arc::new(Mutex::new(HashMap::new())),
        active_clients: Arc::new(AtomicUsize::new(0)),
    };

    start_ws_server(listener, shared, shutdown_rx).await;
    (port, token, shutdown_tx)
}

#[tokio::test]
async fn rejects_disallowed_origin_and_bad_token_accepts_valid_client() {
    let (port, token, shutdown) = spawn_test_server().await;
    let url = format!("ws://127.0.0.1:{port}");

    // 1. Disallowed origin must be rejected on upgrade
    let mut bad_req = url.clone().into_client_request().unwrap();
    bad_req
        .headers_mut()
        .insert("Origin", HeaderValue::from_static("https://evil.example"));
    let stream_bad = tokio::net::TcpStream::connect(("127.0.0.1", port)).await.unwrap();
    let bad_res = client_async(bad_req, stream_bad).await;
    assert!(bad_res.is_err());

    // 2. Valid origin + bad token must receive unauthorized error & close
    let mut bad_tok_req = url.clone().into_client_request().unwrap();
    bad_tok_req
        .headers_mut()
        .insert("Origin", HeaderValue::from_static("http://localhost:3000"));
    let stream_tok = tokio::net::TcpStream::connect(("127.0.0.1", port)).await.unwrap();
    let (mut ws_bad_tok, _) = client_async(bad_tok_req, stream_tok).await.unwrap();
    let auth_bad = ClientMessage {
        v: PROTOCOL_VERSION,
        command: ClientCommand::Auth {
            token: "wrong_token".into(),
            client_version: None,
        },
    };
    ws_bad_tok
        .send(Message::Text(serde_json::to_string(&auth_bad).unwrap()))
        .await
        .unwrap();
    let resp = ws_bad_tok.next().await.unwrap().unwrap().into_text().unwrap();
    let parsed_err: ServerMessage = serde_json::from_str(&resp).unwrap();
    assert!(matches!(
        parsed_err.event,
        ServerEvent::Error { ref code, .. } if code == "unauthorized"
    ));

    // 3. Valid origin + valid token receives Hello and answers Ping with Heartbeat
    let mut good_req = url.into_client_request().unwrap();
    good_req
        .headers_mut()
        .insert("Origin", HeaderValue::from_static("http://localhost:3000"));
    let stream_good = tokio::net::TcpStream::connect(("127.0.0.1", port)).await.unwrap();
    let (mut ws_good, _) = client_async(good_req, stream_good).await.unwrap();
    let auth_good = ClientMessage {
        v: PROTOCOL_VERSION,
        command: ClientCommand::Auth {
            token,
            client_version: Some("test".into()),
        },
    };
    ws_good
        .send(Message::Text(serde_json::to_string(&auth_good).unwrap()))
        .await
        .unwrap();

    let hello_txt = ws_good.next().await.unwrap().unwrap().into_text().unwrap();
    let hello: ServerMessage = serde_json::from_str(&hello_txt).unwrap();
    assert!(matches!(
        hello.event,
        ServerEvent::Hello {
            state: HostileState::Focused,
            ..
        }
    ));

    let ping = ClientMessage {
        v: PROTOCOL_VERSION,
        command: ClientCommand::Ping { ts: 42 },
    };
    ws_good
        .send(Message::Text(serde_json::to_string(&ping).unwrap()))
        .await
        .unwrap();
    let hb_txt = ws_good.next().await.unwrap().unwrap().into_text().unwrap();
    let hb: ServerMessage = serde_json::from_str(&hb_txt).unwrap();
    assert!(matches!(hb.event, ServerEvent::Heartbeat { .. }));

    let _ = shutdown.send(true);
}
