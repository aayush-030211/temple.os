"use client";

import React, { useRef } from "react";
import { motion, MotionValue } from "framer-motion";
import { AppDefinition } from "@/types/os.types";
import { useWindowStore } from "@/stores/useWindowStore";
import { useHostileStore } from "@/stores/useHostileStore";
import { useDockMagnification } from "@/hooks/useDockMagnification";
import { soundManager } from "@/lib/sound";

interface DockIconProps {
  appDef: AppDefinition;
  mouseX: MotionValue<number>;
}

export const DockIcon: React.FC<DockIconProps> = ({ appDef, mouseX }) => {
  const iconRef = useRef<HTMLDivElement>(null);
  const { scale, yOffset } = useDockMagnification(mouseX, iconRef);

  const windows = useWindowStore((state) => state.windows);
  const highestZ = useWindowStore((state) => state.highestZ);
  const openWindow = useWindowStore((state) => state.openWindow);
  const focusWindow = useWindowStore((state) => state.focusWindow);
  const minimizeWindow = useWindowStore((state) => state.minimizeWindow);
  const lockdown = useHostileStore((state) => state.lockdown);
  const triggerRejectionPulse = useHostileStore((state) => state.triggerRejectionPulse);

  // Check running state for this app
  const appWindows = windows.filter((w) => w.appId === appDef.id);
  const isOpen = appWindows.length > 0;
  const isFocused = appWindows.some(
    (w) => w.zIndex === highestZ && !w.isMinimized
  );

  const handleClick = () => {
    if (lockdown) {
      soundManager.playError();
      triggerRejectionPulse();
      return;
    }

    soundManager.playClick();

    if (!isOpen) {
      openWindow(appDef.id);
      return;
    }

    const activeWin = appWindows[0];
    if (activeWin.isMinimized) {
      focusWindow(activeWin.id);
    } else if (isFocused) {
      minimizeWindow(activeWin.id);
    } else {
      focusWindow(activeWin.id);
    }
  };

  const Icon = appDef.icon;

  return (
    <motion.div
      ref={iconRef}
      data-app-id={appDef.id}
      style={{ scale, y: yOffset }}
      whileTap={{ scale: 0.88 }}
      transition={{ type: "spring", stiffness: 400, damping: 25 }}
      onClick={handleClick}
      className="relative group flex flex-col items-center cursor-pointer select-none"
    >
      {/* Squircle button with hairline warm gold rim */}
      <div className={`w-12 h-12 rounded-[16px] flex items-center justify-center border transition-all relative overflow-hidden ${
        isFocused
          ? "bg-[rgba(255,210,125,0.22)] border-[rgba(255,210,125,0.7)] gold-glow-sm"
          : "bg-[rgba(16,24,42,0.55)] border-[rgba(255,210,125,0.25)] hover:border-[rgba(255,210,125,0.6)] hover:bg-[rgba(22,34,58,0.7)]"
      }`}>
        <Icon className="w-5 h-5 text-[#F8F4EC] transition-transform group-hover:scale-110" />

        {/* Samurai Blade Gleam on Hover */}
        <div className="absolute inset-0 pointer-events-none bg-gradient-to-tr from-transparent via-[rgba(255,210,125,0.3)] to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-500" />
      </div>

      {/* Tooltip in smoked navy squircle */}
      <div className="absolute -top-11 px-3 py-1 bg-[rgba(12,18,32,0.85)] backdrop-blur-md border border-[rgba(255,210,125,0.25)] text-[#F8F4EC] font-whyte-mono text-[10px] uppercase tracking-[0.15em] rounded-[10px] pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap shadow-xl">
        {appDef.title}
      </div>

      {/* Active window warm gold lantern beacon */}
      {isOpen && (
        <div
          className={`w-1.5 h-1.5 mt-1.5 rounded-full transition-all ${
            isFocused
              ? "bg-[#ffd27d] shadow-[0_0_8px_#ffd27d]"
              : "bg-[#F8F4EC]/50"
          }`}
        />
      )}
    </motion.div>
  );
};
