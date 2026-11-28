export const PROTOCOL_VERSION = 1 as const;

export type HostileState =
  | "UNARMED"
  | "FOCUSED"
  | "DISTRACTED"
  | "LOCKED"
  | "RECOVERING";

export type DistractionSeverity = "warn" | "lock";

export type SynapseServerEvent =
  | {
      v: number;
      type: "hello";
      session_id: string;
      state: HostileState;
      daemon_version: string;
      ts: number;
    }
  | {
      v: number;
      type: "state_changed";
      prev: HostileState;
      next: HostileState;
      reason?: string;
      ts: number;
    }
  | {
      v: number;
      type: "distraction_detected";
      app: string;
      title: string;
      url?: string;
      severity: DistractionSeverity;
      grace_remaining_ms: number;
      ts: number;
    }
  | {
      v: number;
      type: "build_result";
      tool: string;
      success: boolean;
      exit_code: number;
      duration_ms: number;
      ts: number;
    }
  | {
      v: number;
      type: "lock";
      reason: string;
      ts: number;
    }
  | {
      v: number;
      type: "unlock";
      via_tool: string;
      ts: number;
    }
  | {
      v: number;
      type: "heartbeat";
      ts: number;
    }
  | {
      v: number;
      type: "error";
      code: string;
      message: string;
      ts: number;
    };

export type SynapseClientCommand =
  | {
      v: 1;
      type: "auth";
      token: string;
      client_version?: string;
    }
  | {
      v: 1;
      type: "ping";
      ts: number;
    }
  | {
      v: 1;
      type: "request_state";
    }
  | {
      v: 1;
      type: "config_reload";
    };

const VALID_STATES = new Set<HostileState>([
  "UNARMED",
  "FOCUSED",
  "DISTRACTED",
  "LOCKED",
  "RECOVERING",
]);

const VALID_TYPES = new Set<string>([
  "hello",
  "state_changed",
  "distraction_detected",
  "build_result",
  "lock",
  "unlock",
  "heartbeat",
  "error",
]);

export function parseServerMessage(raw: string): SynapseServerEvent | null {
  if (typeof raw !== "string" || raw.length === 0 || raw.length > 65536) {
    return null;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }

  if (!parsed || typeof parsed !== "object") {
    return null;
  }

  const obj = parsed as Record<string, unknown>;
  if (obj.v !== PROTOCOL_VERSION || typeof obj.type !== "string" || !VALID_TYPES.has(obj.type)) {
    return null;
  }

  switch (obj.type) {
    case "hello":
      if (typeof obj.session_id !== "string" || !VALID_STATES.has(obj.state as HostileState)) {
        return null;
      }
      return obj as unknown as SynapseServerEvent;
    case "state_changed":
      if (
        !VALID_STATES.has(obj.prev as HostileState) ||
        !VALID_STATES.has(obj.next as HostileState)
      ) {
        return null;
      }
      return obj as unknown as SynapseServerEvent;
    case "distraction_detected":
      if (
        typeof obj.app !== "string" ||
        typeof obj.title !== "string" ||
        (obj.severity !== "warn" && obj.severity !== "lock")
      ) {
        return null;
      }
      return obj as unknown as SynapseServerEvent;
    case "build_result":
      if (
        typeof obj.tool !== "string" ||
        typeof obj.success !== "boolean" ||
        typeof obj.exit_code !== "number"
      ) {
        return null;
      }
      return obj as unknown as SynapseServerEvent;
    case "lock":
      if (typeof obj.reason !== "string") return null;
      return obj as unknown as SynapseServerEvent;
    case "unlock":
      if (typeof obj.via_tool !== "string") return null;
      return obj as unknown as SynapseServerEvent;
    case "heartbeat":
      if (typeof obj.ts !== "number") return null;
      return obj as unknown as SynapseServerEvent;
    case "error":
      if (typeof obj.code !== "string" || typeof obj.message !== "string") return null;
      return obj as unknown as SynapseServerEvent;
    default:
      return null;
  }
}
