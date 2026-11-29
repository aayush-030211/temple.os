import { create } from "zustand";
import { persist } from "zustand/middleware";
import { HostileState, SynapseServerEvent } from "@/lib/synapse/protocol";
import { ConnectionStatus } from "@/lib/synapse/synapseSocket";

export type OsMode = "temple" | "synapse";
export type HandPowerMode = "naruto" | "jjk" | "puzzle";
export type CameraStatus = "idle" | "starting" | "loading_model" | "ready" | "error";

export interface DistractionRecord {
  app: string;
  title: string;
  url?: string;
  severity: "warn" | "lock";
  ts: number;
}

export interface BuildRecord {
  tool: string;
  success: boolean;
  exitCode: number;
  durationMs: number;
  ts: number;
}

interface HostileStore {
  osMode: OsMode;
  autoSwitchOnArm: boolean;
  connectionStatus: ConnectionStatus;
  status: HostileState;
  lockdown: boolean;
  redIntensity: number;
  glitchIntensity: number;
  graceRemainingMs: number | null;
  lastDistraction: DistractionRecord | null;
  lastBuildResult: BuildRecord | null;
  lastError: string | null;
  rejectionPulseTick: number;

  daemonPort: number;
  pairingToken: string;

  cameraEnabled: boolean;
  cameraStatus: CameraStatus;
  cameraError: string | null;
  debugHands: boolean;
  fxEnabled: boolean;
  reactionsEnabled: boolean;
  powerMode: HandPowerMode;

  setOsMode: (mode: OsMode) => void;
  setAutoSwitchOnArm: (enabled: boolean) => void;
  setConnectionStatus: (conn: ConnectionStatus) => void;
  setDaemonConfig: (port: number, token: string) => void;
  setCameraEnabled: (enabled: boolean) => void;
  setCameraStatus: (status: CameraStatus) => void;
  setCameraError: (err: string | null) => void;
  setDebugHands: (debug: boolean) => void;
  setFxEnabled: (enabled: boolean) => void;
  setReactionsEnabled: (enabled: boolean) => void;
  setPowerMode: (mode: HandPowerMode) => void;
  triggerRejectionPulse: () => void;
  setOffline: () => void;
  applyServerEvent: (ev: SynapseServerEvent) => void;
}

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

export const useHostileStore = create<HostileStore>()(
  persist(
    (set, get) => ({
      osMode: "temple",
      autoSwitchOnArm: false,
      connectionStatus: "offline",
      status: "UNARMED",
      lockdown: false,
      redIntensity: 0,
      glitchIntensity: 0,
      graceRemainingMs: null,
      lastDistraction: null,
      lastBuildResult: null,
      lastError: null,
      rejectionPulseTick: 0,

      daemonPort: 7777,
      pairingToken: "",

      cameraEnabled: false,
      cameraStatus: "idle",
      cameraError: null,
      debugHands: false,
      fxEnabled: true,
      reactionsEnabled: true,
      powerMode: "jjk",

      setOsMode: (osMode) => set({ osMode }),
      setAutoSwitchOnArm: (autoSwitchOnArm) => set({ autoSwitchOnArm }),
      setConnectionStatus: (connectionStatus) => set({ connectionStatus }),
      setDaemonConfig: (port, token) =>
        set({
          daemonPort: Number.isFinite(port) && port > 0 && port <= 65535 ? port : 7777,
          pairingToken: token.trim(),
          lastError: null,
        }),
      setCameraEnabled: (cameraEnabled) =>
        set({
          cameraEnabled,
          cameraError: null,
          cameraStatus: cameraEnabled ? "starting" : "idle",
        }),
      setCameraStatus: (cameraStatus) => set({ cameraStatus }),
      setCameraError: (cameraError) =>
        set({
          cameraError,
          cameraEnabled: false,
          cameraStatus: cameraError ? "error" : "idle",
        }),
      setDebugHands: (debugHands) => set({ debugHands }),
      setFxEnabled: (fxEnabled) => set({ fxEnabled }),
      setReactionsEnabled: (reactionsEnabled) => set({ reactionsEnabled }),
      setPowerMode: (powerMode) => set({ powerMode }),
      triggerRejectionPulse: () =>
        set((s) => ({ rejectionPulseTick: s.rejectionPulseTick + 1 })),

      setOffline: () =>
        set({
          connectionStatus: "offline",
          status: "UNARMED",
          lockdown: false,
          redIntensity: 0,
          glitchIntensity: 0,
          graceRemainingMs: null,
          lastDistraction: null,
        }),

      applyServerEvent: (ev) => {
        const state = get();
        switch (ev.type) {
          case "hello": {
            const locked = ev.state === "LOCKED";
            const distracted = ev.state === "DISTRACTED";
            set({
              status: ev.state,
              lockdown: locked,
              redIntensity: locked ? 1 : distracted ? 0.45 : 0,
              glitchIntensity: locked ? 0.9 : distracted ? 0.35 : 0,
              graceRemainingMs: null,
              lastDistraction: distracted ? state.lastDistraction : null,
              lastError: null,
              osMode:
                state.autoSwitchOnArm && ev.state !== "UNARMED"
                  ? "synapse"
                  : state.osMode,
            });
            break;
          }
          case "state_changed": {
            const locked = ev.next === "LOCKED";
            const distracted = ev.next === "DISTRACTED";
            const recovering = ev.next === "RECOVERING";
            set({
              status: ev.next,
              lockdown: locked,
              redIntensity: locked ? 1 : distracted ? 0.5 : recovering ? 0.15 : 0,
              glitchIntensity: locked ? 0.95 : distracted ? 0.4 : recovering ? 0.2 : 0,
              graceRemainingMs: distracted ? state.graceRemainingMs : null,
            });
            break;
          }
          case "distraction_detected": {
            const isLock = ev.severity === "lock";
            const ratio = clamp01(1 - Math.min(1, ev.grace_remaining_ms / 8000));
            set({
              lastDistraction: {
                app: ev.app,
                title: ev.title,
                url: ev.url,
                severity: ev.severity,
                ts: ev.ts,
              },
              graceRemainingMs: ev.grace_remaining_ms,
              redIntensity: isLock ? 1 : clamp01(0.3 + ratio * 0.6),
              glitchIntensity: isLock ? 0.95 : clamp01(0.25 + ratio * 0.55),
            });
            break;
          }
          case "lock":
            set({
              status: "LOCKED",
              lockdown: true,
              redIntensity: 1,
              glitchIntensity: 1,
              graceRemainingMs: 0,
            });
            break;
          case "unlock":
            set({
              status: "RECOVERING",
              lockdown: false,
              redIntensity: 0.15,
              glitchIntensity: 0.2,
              graceRemainingMs: null,
            });
            break;
          case "build_result":
            set({
              lastBuildResult: {
                tool: ev.tool,
                success: ev.success,
                exitCode: ev.exit_code,
                durationMs: ev.duration_ms,
                ts: ev.ts,
              },
            });
            break;
          case "error":
            set({ lastError: `${ev.code}: ${ev.message}` });
            break;
          case "heartbeat":
            break;
        }
      },
    }),
    {
      name: "synapse-hostile-store",
      partialize: (state) => ({
        osMode: state.osMode,
        autoSwitchOnArm: state.autoSwitchOnArm,
        daemonPort: state.daemonPort,
        pairingToken: state.pairingToken,
        fxEnabled: state.fxEnabled,
        reactionsEnabled: state.reactionsEnabled,
        powerMode: state.powerMode,
      }),
    }
  )
);
