"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ArrowLeftRight,
  ChevronUp,
  ChevronDown,
  Eye,
  KeyRound,
  Layers,
  Sparkles,
  X,
} from "lucide-react";
import { SynapseSocket } from "@/lib/synapse/synapseSocket";
import { useHostileStore } from "@/stores/useHostileStore";
import { PairingModal } from "./PairingModal";
import { soundManager } from "@/lib/sound";

export const SynapseHUD: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isPairingOpen, setIsPairingOpen] = useState(false);
  const socketRef = useRef<SynapseSocket | null>(null);

  const {
    osMode,
    autoSwitchOnArm,
    connectionStatus,
    status,
    lockdown,
    lastBuildResult,
    lastDistraction,
    daemonPort,
    pairingToken,
    cameraEnabled,
    cameraStatus,
    cameraError,
    debugHands,
    fxEnabled,
    reactionsEnabled,
    powerMode,
    setOsMode,
    setAutoSwitchOnArm,
    setDaemonConfig,
    setCameraEnabled,
    setCameraError,
    setDebugHands,
    setFxEnabled,
    setReactionsEnabled,
    setPowerMode,
  } = useHostileStore();

  useEffect(() => {
    const socket = new SynapseSocket();
    socketRef.current = socket;

    const unsubConn = socket.on("connection", (conn) => {
      const store = useHostileStore.getState();
      if (conn === "offline" || conn === "auth_failed") {
        store.setOffline();
        if (conn === "auth_failed") {
          store.setConnectionStatus("auth_failed");
        }
      } else {
        store.setConnectionStatus(conn);
      }
    });

    const unsubMsg = socket.on("message", (ev) => {
      useHostileStore.getState().applyServerEvent(ev);
    });

    return () => {
      unsubConn();
      unsubMsg();
      socket.dispose();
      socketRef.current = null;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!e.altKey || e.ctrlKey || e.metaKey) return;
      const key = e.key.toLowerCase();
      if (key === "p") {
        e.preventDefault();
        const store = useHostileStore.getState();
        store.setReactionsEnabled(!store.reactionsEnabled);
        soundManager.playClick();
      } else if (key === "j") {
        e.preventDefault();
        const store = useHostileStore.getState();
        store.setReactionsEnabled(true);
        const nextPack =
          store.powerMode === "jjk"
            ? "naruto"
            : store.powerMode === "naruto"
            ? "puzzle"
            : "jjk";
        store.setPowerMode(nextPack);
        soundManager.playClick();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const socket = socketRef.current;
    if (!socket) return;
    if (pairingToken.trim().length > 0) {
      socket.connect(daemonPort, pairingToken);
    } else {
      socket.disconnect();
    }
  }, [daemonPort, pairingToken]);

  const handleSaveAndConnect = (port: number, token: string) => {
    const trimmed = token.trim();
    const unchanged = port === daemonPort && trimmed === pairingToken;
    setDaemonConfig(port, trimmed);
    if (!trimmed) {
      socketRef.current?.disconnect();
    } else if (unchanged) {
      socketRef.current?.connect(port, trimmed);
    }
  };

  const stateBadgeColor =
    status === "LOCKED"
      ? "bg-red-500/20 border-red-400/70 text-red-200"
      : status === "DISTRACTED"
      ? "bg-amber-500/20 border-amber-400/70 text-amber-200"
      : status === "FOCUSED"
      ? "bg-emerald-500/20 border-emerald-400/60 text-emerald-200"
      : status === "RECOVERING"
      ? "bg-sky-500/20 border-sky-400/60 text-sky-200"
      : "bg-white/5 border-white/15 text-[#F8F4EC]/70";

  const connDot =
    connectionStatus === "connected"
      ? "bg-emerald-400 shadow-[0_0_8px_#34d399]"
      : connectionStatus === "connecting" || connectionStatus === "authenticating"
      ? "bg-amber-400 motion-safe:animate-pulse"
      : connectionStatus === "auth_failed"
      ? "bg-red-500"
      : "bg-slate-400/60";

  return (
    <>
      <div className="fixed bottom-4 left-6 z-[8900] pointer-events-auto select-none flex flex-col items-start space-y-2">
        {isOpen && (
          <div className="w-60 smoked-glass-menu rounded-[16px] p-3 space-y-2.5 text-[11px] font-whyte text-[#F8F4EC]/90 shadow-xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <div className="flex items-center space-x-2">
                <span className={`w-1.5 h-1.5 rounded-full ${connDot}`} />
                <span className="font-whyte-mono text-[10px] uppercase tracking-[0.14em] text-[#ffd27d]/90">
                  Synapse
                </span>
                <span className={`px-1.5 py-0.5 rounded-full border text-[9px] font-whyte-mono ${stateBadgeColor}`}>
                  {status}
                </span>
              </div>
              <button
                onClick={() => {
                  soundManager.playClick();
                  setIsOpen(false);
                }}
                aria-label="Close Synapse menu"
                title="Close menu"
                className="p-1 rounded-md text-[#F8F4EC]/55 hover:text-[#F8F4EC] hover:bg-white/10 transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Connection & Daemon */}
            <div className="flex items-center justify-between">
              <span className="font-whyte-mono uppercase text-[9.5px] text-[#F8F4EC]/55">
                Daemon · {connectionStatus}
              </span>
              <button
                onClick={() => {
                  soundManager.playClick();
                  setIsPairingOpen(true);
                }}
                className="px-2 py-0.5 rounded-md border border-white/12 bg-white/5 hover:bg-white/10 text-[10px] font-whyte-mono text-[#F8F4EC]/80 flex items-center space-x-1 transition-colors"
              >
                <KeyRound className="w-2.5 h-2.5 text-[#ffd27d]/80" />
                <span>Pair</span>
              </button>
            </div>

            {/* Live Build / Alert telemetry (hidden when idle & offline to keep desktop calm) */}
            {(lastBuildResult || lastDistraction || connectionStatus === "connected") && (
              <div className="px-2 py-1.5 rounded-lg bg-black/20 border border-white/8 text-[9.5px] font-whyte-mono space-y-1 text-[#F8F4EC]/70">
                <div className="flex items-center justify-between">
                  <span className="text-[#F8F4EC]/50">BUILD</span>
                  {lastBuildResult ? (
                    <span className={lastBuildResult.success ? "text-emerald-300/90" : "text-red-300/90"}>
                      {lastBuildResult.tool} · {lastBuildResult.success ? "PASS" : `EXIT ${lastBuildResult.exitCode}`}
                    </span>
                  ) : (
                    <span className="text-[#F8F4EC]/40">idle</span>
                  )}
                </div>
                {lastDistraction && (
                  <div className="flex items-center justify-between text-red-200/80 pt-0.5 border-t border-white/5">
                    <span className="text-red-300/70">ALERT</span>
                    <span className="truncate max-w-[120px]">{lastDistraction.app}</span>
                  </div>
                )}
              </div>
            )}

            {/* Scene & Input Controls */}
            <div className="space-y-2 pt-1.5 border-t border-white/10">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-whyte-mono text-[#F8F4EC]/65 flex items-center space-x-1.5">
                  <Layers className="w-3 h-3 text-[#ffd27d]/80" />
                  <span>Scene</span>
                </span>
                <div className="flex rounded-md overflow-hidden border border-white/12 text-[10px] font-whyte-mono">
                  <button
                    onClick={() => {
                      soundManager.playClick();
                      setOsMode("temple");
                    }}
                    className={`px-2 py-0.5 transition-colors ${
                      osMode === "temple"
                        ? "bg-[rgba(255,210,125,0.18)] text-[#ffd27d]"
                        : "bg-white/[0.03] text-[#F8F4EC]/60 hover:text-[#F8F4EC]"
                    }`}
                  >
                    Temple
                  </button>
                  <button
                    onClick={() => {
                      soundManager.playClick();
                      setOsMode("synapse");
                    }}
                    className={`px-2 py-0.5 transition-colors ${
                      osMode === "synapse"
                        ? "bg-[rgba(255,210,125,0.18)] text-[#ffd27d]"
                        : "bg-white/[0.03] text-[#F8F4EC]/60 hover:text-[#F8F4EC]"
                    }`}
                  >
                    Synapse
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-[10px] font-whyte-mono text-[#F8F4EC]/65">
                  Hand Control
                </span>
                <button
                  onClick={() => {
                    soundManager.unlockAudio();
                    soundManager.playClick();
                    setCameraEnabled(!cameraEnabled);
                  }}
                  className={`px-2 py-0.5 rounded-md border text-[10px] font-whyte-mono transition-colors ${
                    cameraEnabled
                      ? "bg-emerald-500/15 border-emerald-400/40 text-emerald-200"
                      : "bg-white/[0.04] border-white/12 text-[#F8F4EC]/65 hover:text-[#F8F4EC]"
                  }`}
                >
                  {cameraEnabled ? "ON" : "OFF"}
                </button>
              </div>

              {cameraError && (
                <div className="text-[9.5px] text-amber-200/85 font-whyte-mono bg-amber-500/10 border border-amber-400/25 rounded-md px-2 py-1">
                  {cameraError} — mouse active.
                </div>
              )}

              <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                <button
                  onClick={() => {
                    soundManager.playClick();
                    setDebugHands(!debugHands);
                  }}
                  className={`flex-1 py-0.5 rounded-md border text-[9.5px] font-whyte-mono flex items-center justify-center space-x-1 transition-colors ${
                    debugHands
                      ? "bg-[rgba(255,210,125,0.15)] border-[#ffd27d]/40 text-[#ffd27d]"
                      : "bg-white/[0.03] border-white/10 text-[#F8F4EC]/60 hover:text-[#F8F4EC]"
                  }`}
                >
                  <Eye className="w-2.5 h-2.5" />
                  <span>Tracker</span>
                </button>

                <button
                  onClick={() => {
                    soundManager.playClick();
                    setFxEnabled(!fxEnabled);
                  }}
                  className={`flex-1 py-0.5 rounded-md border text-[9.5px] font-whyte-mono flex items-center justify-center space-x-1 transition-colors ${
                    fxEnabled
                      ? "bg-[rgba(255,210,125,0.15)] border-[#ffd27d]/40 text-[#ffd27d]"
                      : "bg-white/[0.03] border-white/10 text-[#F8F4EC]/60 hover:text-[#F8F4EC]"
                  }`}
                >
                  <Sparkles className="w-2.5 h-2.5" />
                  <span>FX</span>
                </button>

                <button
                  onClick={() => {
                    soundManager.unlockAudio();
                    soundManager.playClick();
                    setReactionsEnabled(!reactionsEnabled);
                  }}
                  title="Toggle Powers ON/OFF (Alt+P) — Work safely when OFF"
                  className={`flex-1 py-0.5 rounded-md border text-[9.5px] font-whyte-mono transition-colors ${
                    reactionsEnabled
                      ? "bg-[rgba(255,210,125,0.15)] border-[#ffd27d]/40 text-[#ffd27d]"
                      : "bg-white/[0.03] border-white/10 text-[#F8F4EC]/60 hover:text-[#F8F4EC]"
                  }`}
                >
                  {reactionsEnabled ? "Powers: ON" : "Work Only"}
                </button>

                <button
                  onClick={() => {
                    soundManager.playClick();
                    setAutoSwitchOnArm(!autoSwitchOnArm);
                  }}
                  title="Auto-switch 3D scene to Synapse when daemon arms"
                  className={`flex-1 py-0.5 rounded-md border text-[9.5px] font-whyte-mono transition-colors ${
                    autoSwitchOnArm
                      ? "bg-[rgba(255,210,125,0.15)] border-[#ffd27d]/40 text-[#ffd27d]"
                      : "bg-white/[0.03] border-white/10 text-[#F8F4EC]/60 hover:text-[#F8F4EC]"
                  }`}
                >
                  Auto
                </button>
              </div>

              <div className="space-y-1.5 pt-0.5">
                <div className="flex items-center justify-between">
                  <span className="text-[9.5px] font-whyte-mono text-[#F8F4EC]/55">
                    Pack (Alt+J)
                  </span>
                  <div className="flex rounded-md overflow-hidden border border-white/12 text-[9.5px] font-whyte-mono">
                    <button
                      onClick={() => {
                        soundManager.unlockAudio();
                        soundManager.playClick();
                        setReactionsEnabled(true);
                        setPowerMode("naruto");
                      }}
                      className={`px-1.5 py-0.5 transition-colors ${
                        reactionsEnabled && powerMode === "naruto"
                          ? "bg-[rgba(255,210,125,0.18)] text-[#ffd27d]"
                          : "bg-white/[0.03] text-[#F8F4EC]/60 hover:text-[#F8F4EC]"
                      }`}
                    >
                      Naruto
                    </button>
                    <button
                      onClick={() => {
                        soundManager.unlockAudio();
                        soundManager.playClick();
                        setReactionsEnabled(true);
                        setPowerMode("jjk");
                      }}
                      className={`px-1.5 py-0.5 transition-colors ${
                        reactionsEnabled && powerMode === "jjk"
                          ? "bg-cyan-400/20 text-cyan-300"
                          : "bg-white/[0.03] text-[#F8F4EC]/60 hover:text-[#F8F4EC]"
                      }`}
                    >
                      JJK
                    </button>
                    <button
                      onClick={() => {
                        soundManager.unlockAudio();
                        soundManager.playClick();
                        setReactionsEnabled(true);
                        setPowerMode("puzzle");
                        if (!cameraEnabled) setCameraEnabled(true);
                      }}
                      className={`px-1.5 py-0.5 transition-colors ${
                        reactionsEnabled && powerMode === "puzzle"
                          ? "bg-emerald-400/20 text-emerald-300"
                          : "bg-white/[0.03] text-[#F8F4EC]/60 hover:text-[#F8F4EC]"
                      }`}
                    >
                      Puzzle
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Quiet Smoked-Glass HUD Pill + Direct Hand Pack Switch Badge */}
        <div className="flex items-center space-x-1.5">
          <button
            onClick={() => {
              soundManager.playClick();
              setIsOpen((p) => !p);
            }}
            className={`px-3 py-1 rounded-full border backdrop-blur-md flex items-center space-x-1.5 text-[10px] font-whyte-mono uppercase tracking-[0.14em] transition-all ${
              lockdown
                ? "bg-red-950/75 border-red-400/60 text-red-100"
                : "bg-[rgba(16,24,42,0.42)] border-[rgba(255,210,125,0.16)] hover:border-[rgba(255,210,125,0.4)] text-[#F8F4EC]/70 hover:text-[#ffd27d]"
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${connDot}`} />
            <span>SYNAPSE{status !== "UNARMED" ? ` · ${status}` : ""}</span>
            {lastBuildResult && (
              <span className={lastBuildResult.success ? "text-emerald-300/90 hidden sm:inline" : "text-red-300/90 hidden sm:inline"}>
                [{lastBuildResult.tool} {lastBuildResult.success ? "OK" : "FAIL"}]
              </span>
            )}
            {isOpen ? <ChevronDown className="w-3 h-3 opacity-70" /> : <ChevronUp className="w-3 h-3 opacity-70" />}
          </button>

          {(cameraEnabled || debugHands) && (
            <button
              onClick={() => {
                soundManager.unlockAudio();
                soundManager.playClick();
                if (!reactionsEnabled) {
                  setReactionsEnabled(true);
                  setPowerMode("naruto");
                } else if (powerMode === "naruto") {
                  setPowerMode("jjk");
                } else if (powerMode === "jjk") {
                  setPowerMode("puzzle");
                } else {
                  setReactionsEnabled(false);
                }
              }}
              title="Click to cycle Naruto / JJK / Puzzle / Work (Alt+J: Pack, Alt+P: Work)"
              className={`px-2.5 py-1 rounded-full border backdrop-blur-md flex items-center space-x-1 text-[9.5px] font-whyte-mono uppercase tracking-[0.1em] transition-all ${
                !reactionsEnabled
                  ? "bg-[rgba(16,24,42,0.42)] border-white/15 text-[#F8F4EC]/60 hover:text-[#F8F4EC]"
                  : powerMode === "jjk"
                  ? "bg-cyan-500/15 border-cyan-400/40 text-cyan-200 hover:border-cyan-300"
                  : powerMode === "puzzle"
                  ? "bg-emerald-500/15 border-emerald-400/40 text-emerald-200 hover:border-emerald-300"
                  : "bg-[rgba(255,210,125,0.14)] border-[rgba(255,210,125,0.38)] text-[#ffd27d] hover:border-[#ffd27d]"
              }`}
            >
              <ArrowLeftRight className="w-2.5 h-2.5 opacity-80" />
              <span>
                {cameraStatus === "starting"
                  ? "CAM…"
                  : cameraStatus === "loading_model"
                  ? "AI…"
                  : !reactionsEnabled
                  ? "WORK"
                  : powerMode === "jjk"
                  ? "JJK"
                  : powerMode === "puzzle"
                  ? "PUZZLE"
                  : "NARUTO"}
              </span>
            </button>
          )}

          {cameraError && (
            <div className="px-2.5 py-1 rounded-full border border-amber-400/45 bg-amber-950/75 backdrop-blur-md flex items-center space-x-2 text-[9.5px] font-whyte-mono text-amber-200 shadow-lg max-w-[320px]">
              <span className="truncate">{cameraError}</span>
              <button
                onClick={() => {
                  soundManager.unlockAudio();
                  soundManager.playClick();
                  setCameraEnabled(true);
                }}
                className="px-1.5 py-0.5 rounded bg-amber-400/20 hover:bg-amber-400/35 text-amber-100 uppercase tracking-wider shrink-0 transition-colors"
              >
                Retry
              </button>
              <button
                onClick={() => setCameraError(null)}
                aria-label="Dismiss camera error"
                className="text-amber-200/70 hover:text-white shrink-0"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>
      </div>

      <PairingModal
        isOpen={isPairingOpen}
        onClose={() => setIsPairingOpen(false)}
        onSaveAndConnect={handleSaveAndConnect}
      />
    </>
  );
};
