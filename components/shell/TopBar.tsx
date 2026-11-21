"use client";

import React from "react";
import { SystemMenu } from "./SystemMenu";
import { SystemClock } from "./SystemClock";
import { StatusIcons } from "./StatusIcons";
import { appRegistry } from "@/lib/appRegistry";
import { useWindowStore } from "@/stores/useWindowStore";
import { soundManager } from "@/lib/sound";

interface TopBarProps {
  onRestart: () => void;
  onOpenAbout: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({ onRestart, onOpenAbout }) => {
  const openWindow = useWindowStore((state) => state.openWindow);

  return (
    <header className="fixed top-3 left-4 right-4 h-11 smoked-glass-nav z-[9000] px-4 flex items-center justify-between select-none pointer-events-auto rounded-[18px]">
      {/* Left Section: Brand & Workspace Indicator (Protected from collisions) */}
      <div className="flex items-center space-x-3 min-w-0">
        <SystemMenu onRestart={onRestart} onOpenAbout={onOpenAbout} />

        <div className="hidden md:flex items-center space-x-2 text-xs font-whyte text-[#F8F4EC]/60 border-l border-[rgba(255,210,125,0.2)] pl-3">
          <span className="w-1.5 h-1.5 rounded-full bg-[#ffd27d] animate-pulse shadow-[0_0_6px_#ffd27d]" />
          <span className="font-whyte-mono uppercase text-[11px] tracking-wider text-[#ffd27d]/90 font-medium">
            Temple Workspace
          </span>
        </div>
      </div>

      {/* Center Section: Serene Zen Clock & Date (Flex item, naturally centered, zero collision) */}
      <div className="flex items-center justify-center shrink-0 px-2">
        <SystemClock />
      </div>

      {/* Right Section: Status Indicators & System Info Button (shrink-0) */}
      <div className="flex items-center space-x-3 shrink-0">
        <StatusIcons />
        <button
          onClick={() => {
            soundManager.playClick();
            onOpenAbout();
          }}
          className="hidden sm:inline-flex items-center px-3.5 py-1.5 rounded-[12px] border border-[rgba(255,210,125,0.25)] bg-[rgba(16,24,42,0.55)] text-[#F8F4EC] text-xs font-whyte hover:border-[rgba(255,210,125,0.6)] hover:bg-[rgba(255,210,125,0.15)] hover:text-[#ffd27d] transition-all gold-glow-sm"
        >
          System Info
        </button>
      </div>
    </header>
  );
};
