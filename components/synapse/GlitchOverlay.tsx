"use client";

import React from "react";
import { ShieldAlert, Terminal } from "lucide-react";
import { useHostileStore } from "@/stores/useHostileStore";

export const GlitchOverlay: React.FC = () => {
  const status = useHostileStore((s) => s.status);
  const lockdown = useHostileStore((s) => s.lockdown);
  const redIntensity = useHostileStore((s) => s.redIntensity);
  const glitchIntensity = useHostileStore((s) => s.glitchIntensity);
  const fxEnabled = useHostileStore((s) => s.fxEnabled);
  const lastDistraction = useHostileStore((s) => s.lastDistraction);
  const graceRemainingMs = useHostileStore((s) => s.graceRemainingMs);

  const showFx = fxEnabled && (redIntensity > 0.02 || glitchIntensity > 0.02 || lockdown);
  if (!showFx && !lockdown) return null;

  return (
    <div className="fixed inset-0 z-[8800] pointer-events-none select-none overflow-hidden">
      {/* Scanline overlay */}
      {showFx && (
        <div
          className="absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: Math.min(0.42, glitchIntensity * 0.38),
            backgroundImage:
              "repeating-linear-gradient(0deg, rgba(0,0,0,0.28) 0px, rgba(0,0,0,0.28) 1px, transparent 1px, transparent 3px)",
          }}
        />
      )}

      {/* Crimson bleed vignette */}
      {showFx && (
        <div
          className="absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: Math.min(0.85, redIntensity * 0.85),
            boxShadow: lockdown
              ? "inset 0 0 120px rgba(239, 68, 68, 0.55)"
              : "inset 0 0 80px rgba(239, 68, 68, 0.35)",
            background:
              "radial-gradient(circle at 50% 50%, transparent 48%, rgba(160, 12, 22, 0.28) 100%)",
          }}
        />
      )}

      {/* Warning banner during grace period */}
      {status === "DISTRACTED" && !lockdown && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 px-4 py-2 rounded-full bg-[rgba(38,10,14,0.88)] border border-red-400/60 text-red-200 text-xs font-whyte-mono flex items-center space-x-2 shadow-[0_8px_24px_rgba(239,68,68,0.25)]">
          <span className="w-2 h-2 rounded-full bg-red-400 motion-safe:animate-pulse" />
          <span>
            DISTRACTION DETECTED ({lastDistraction?.app || "unknown"}) · LOCKING IN{" "}
            {Math.max(1, Math.ceil((graceRemainingMs ?? 0) / 1000))}s
          </span>
        </div>
      )}

      {/* Full Hostile Lockdown banner */}
      {lockdown && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 px-5 py-2.5 rounded-2xl bg-[rgba(28,8,12,0.92)] border border-red-500/80 text-red-100 text-xs font-whyte-mono flex items-center space-x-3 shadow-[0_0_32px_rgba(239,68,68,0.4)]">
          <ShieldAlert className="w-4 h-4 text-red-400 shrink-0" />
          <div className="flex flex-col">
            <span className="font-bold tracking-wider uppercase text-red-300">
              SYNAPSE LOCKDOWN ACTIVE · NODES FROZEN
            </span>
            <span className="text-[10px] text-red-200/80 flex items-center space-x-1">
              <Terminal className="w-3 h-3" />
              <span>Run a passing build (`synapse-build cargo check` / `pytest`) to unlock</span>
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
