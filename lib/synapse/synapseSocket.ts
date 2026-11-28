import {
  PROTOCOL_VERSION,
  SynapseClientCommand,
  SynapseServerEvent,
  parseServerMessage,
} from "./protocol";

export type ConnectionStatus =
  | "offline"
  | "connecting"
  | "authenticating"
  | "connected"
  | "auth_failed";

export interface SynapseSocketEvents {
  connection: ConnectionStatus;
  message: SynapseServerEvent;
  hello: Extract<SynapseServerEvent, { type: "hello" }>;
  state_changed: Extract<SynapseServerEvent, { type: "state_changed" }>;
  distraction_detected: Extract<SynapseServerEvent, { type: "distraction_detected" }>;
  build_result: Extract<SynapseServerEvent, { type: "build_result" }>;
  lock: Extract<SynapseServerEvent, { type: "lock" }>;
  unlock: Extract<SynapseServerEvent, { type: "unlock" }>;
  heartbeat: Extract<SynapseServerEvent, { type: "heartbeat" }>;
  error: Extract<SynapseServerEvent, { type: "error" }>;
}

type EventKey = keyof SynapseSocketEvents;
type Listener<K extends EventKey> = (payload: SynapseSocketEvents[K]) => void;

export interface SynapseSocketOptions {
  port?: number;
  token?: string;
  minReconnectMs?: number;
  maxReconnectMs?: number;
  pingIntervalMs?: number;
  heartbeatTimeoutMs?: number;
}

export class SynapseSocket {
  private ws: WebSocket | null = null;
  private status: ConnectionStatus = "offline";
  private port: number;
  private token: string;
  private manuallyStopped = false;
  private reconnectAttempts = 0;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  private lastMessageAt = 0;

  private readonly minReconnectMs: number;
  private readonly maxReconnectMs: number;
  private readonly pingIntervalMs: number;
  private readonly heartbeatTimeoutMs: number;

  private listeners = new Map<EventKey, Set<Listener<any>>>();
  private visibilityHandler: (() => void) | null = null;

  constructor(options: SynapseSocketOptions = {}) {
    this.port = options.port ?? 7777;
    this.token = options.token ?? "";
    this.minReconnectMs = options.minReconnectMs ?? 1000;
    this.maxReconnectMs = options.maxReconnectMs ?? 30000;
    this.pingIntervalMs = options.pingIntervalMs ?? 10000;
    this.heartbeatTimeoutMs = options.heartbeatTimeoutMs ?? 18000;

    if (typeof document !== "undefined") {
      this.visibilityHandler = () => {
        if (
          document.visibilityState === "visible" &&
          !this.manuallyStopped &&
          this.status === "offline" &&
          this.token.trim().length > 0
        ) {
          this.clearTimers();
          this.openConnection();
        }
      };
      document.addEventListener("visibilitychange", this.visibilityHandler);
    }
  }

  public on<K extends EventKey>(event: K, fn: Listener<K>): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    set.add(fn);
    return () => this.off(event, fn);
  }

  public off<K extends EventKey>(event: K, fn: Listener<K>): void {
    this.listeners.get(event)?.delete(fn);
  }

  private emit<K extends EventKey>(event: K, payload: SynapseSocketEvents[K]): void {
    const set = this.listeners.get(event);
    if (!set) return;
    for (const fn of Array.from(set)) {
      try {
        fn(payload);
      } catch (err) {
        console.error(`[SynapseSocket] Listener error for ${event}:`, err);
      }
    }
  }

  private setStatus(next: ConnectionStatus): void {
    if (this.status === next) return;
    this.status = next;
    this.emit("connection", next);
  }

  public getStatus(): ConnectionStatus {
    return this.status;
  }

  public configure(port: number, token: string): void {
    this.port = Number.isFinite(port) && port > 0 && port <= 65535 ? port : 7777;
    this.token = token.trim();
  }

  public connect(port?: number, token?: string): void {
    this.configure(port ?? this.port, token ?? this.token);

    this.manuallyStopped = false;
    this.reconnectAttempts = 0;

    if (!this.token) {
      this.setStatus("offline");
      return;
    }

    this.disconnectSocketOnly();
    this.clearTimers();
    this.openConnection();
  }

  public disconnect(): void {
    this.manuallyStopped = true;
    this.clearTimers();
    this.disconnectSocketOnly();
    this.setStatus("offline");
  }

  public dispose(): void {
    this.disconnect();
    if (typeof document !== "undefined" && this.visibilityHandler) {
      document.removeEventListener("visibilitychange", this.visibilityHandler);
      this.visibilityHandler = null;
    }
    this.listeners.clear();
  }

  public sendCommand(cmd: SynapseClientCommand): boolean {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      return false;
    }
    try {
      this.ws.send(JSON.stringify(cmd));
      return true;
    } catch {
      return false;
    }
  }

  public requestState(): boolean {
    return this.sendCommand({ v: PROTOCOL_VERSION, type: "request_state" });
  }

  public reloadDaemonConfig(): boolean {
    return this.sendCommand({ v: PROTOCOL_VERSION, type: "config_reload" });
  }

  private openConnection(): void {
    if (typeof WebSocket === "undefined") return;
    if (this.manuallyStopped || !this.token) return;

    // Security guarantee: always bind strictly to IPv4 loopback 127.0.0.1 (never send token externally).
    const endpoint = `ws://127.0.0.1:${this.port}`;
    this.setStatus("connecting");

    let socket: WebSocket;
    try {
      socket = new WebSocket(endpoint);
    } catch {
      this.setStatus("offline");
      this.scheduleReconnect();
      return;
    }

    this.ws = socket;

    socket.onopen = () => {
      if (this.ws !== socket) return;
      this.lastMessageAt = Date.now();
      this.setStatus("authenticating");
      const authMsg: SynapseClientCommand = {
        v: PROTOCOL_VERSION,
        type: "auth",
        token: this.token,
        client_version: "0.1.1",
      };
      try {
        socket.send(JSON.stringify(authMsg));
      } catch {
        socket.close();
      }
    };

    socket.onmessage = (evt: MessageEvent) => {
      if (this.ws !== socket || typeof evt.data !== "string") return;
      const msg = parseServerMessage(evt.data);
      if (!msg) return;

      this.lastMessageAt = Date.now();
      this.emit("message", msg);

      switch (msg.type) {
        case "hello":
          this.reconnectAttempts = 0;
          this.setStatus("connected");
          this.startHeartbeatMonitor();
          this.emit("hello", msg);
          break;
        case "error":
          this.emit("error", msg);
          if (msg.code === "unauthorized" || msg.code === "unsupported_version") {
            this.manuallyStopped = true;
            this.setStatus("auth_failed");
            socket.close();
          }
          break;
        case "state_changed":
          this.emit("state_changed", msg);
          break;
        case "distraction_detected":
          this.emit("distraction_detected", msg);
          break;
        case "build_result":
          this.emit("build_result", msg);
          break;
        case "lock":
          this.emit("lock", msg);
          break;
        case "unlock":
          this.emit("unlock", msg);
          break;
        case "heartbeat":
          this.emit("heartbeat", msg);
          break;
      }
    };

    socket.onclose = (ev: CloseEvent) => {
      if (this.ws !== socket) return;
      this.ws = null;
      this.clearHeartbeatMonitor();

      if (ev.code === 4001) {
        this.manuallyStopped = true;
        this.setStatus("auth_failed");
        return;
      }

      if (this.status !== "auth_failed") {
        this.setStatus("offline");
      }

      if (!this.manuallyStopped) {
        this.scheduleReconnect();
      }
    };

    socket.onerror = () => {
      // Browser fires onclose immediately after onerror; state handled there.
    };
  }

  private startHeartbeatMonitor(): void {
    this.clearHeartbeatMonitor();
    this.pingTimer = setInterval(() => {
      if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;

      const silenceMs = Date.now() - this.lastMessageAt;
      if (silenceMs > this.heartbeatTimeoutMs) {
        this.ws.close(4000, "Heartbeat timeout");
        return;
      }

      this.sendCommand({ v: PROTOCOL_VERSION, type: "ping", ts: Date.now() });
    }, this.pingIntervalMs);
  }

  private clearHeartbeatMonitor(): void {
    if (this.pingTimer) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  private scheduleReconnect(): void {
    if (this.manuallyStopped || this.reconnectTimer || !this.token) return;
    if (typeof document !== "undefined" && document.visibilityState === "hidden") {
      return;
    }

    const exp = Math.min(
      this.maxReconnectMs,
      this.minReconnectMs * Math.pow(2, this.reconnectAttempts)
    );
    const jitter = exp * (0.8 + Math.random() * 0.4);
    this.reconnectAttempts += 1;

    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      if (!this.manuallyStopped) {
        this.openConnection();
      }
    }, Math.round(jitter));
  }

  private clearTimers(): void {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.clearHeartbeatMonitor();
  }

  private disconnectSocketOnly(): void {
    if (this.ws) {
      const s = this.ws;
      this.ws = null;
      try {
        s.onopen = null;
        s.onmessage = null;
        s.onclose = null;
        s.onerror = null;
        if (s.readyState === WebSocket.OPEN || s.readyState === WebSocket.CONNECTING) {
          s.close();
        }
      } catch {
        // ignore close errors
      }
    }
  }
}
