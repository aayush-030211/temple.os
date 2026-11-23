"use client";

import React, { useState, useEffect } from "react";
import { appRegistry } from "@/lib/appRegistry";
import { DesktopIcon } from "./DesktopIcon";
import { DesktopContextMenu } from "./DesktopContextMenu";
import { WindowRenderer } from "../window-manager/WindowRenderer";
import { useSystemStore } from "@/stores/useSystemStore";
import { useWindowStore } from "@/stores/useWindowStore";
import { WALLPAPERS } from "@/lib/constants";
import { Position } from "@/types/os.types";

interface DesktopProps {
  onOpenAbout: () => void;
}

export const Desktop: React.FC<DesktopProps> = ({ onOpenAbout }) => {
  const [selectedAppId, setSelectedAppId] = useState<string | null>(null);
  const [contextMenuPos, setContextMenuPos] = useState<Position | null>(null);

  const wallpaperId = useSystemStore((state) => state.wallpaperId);
  const currentWallpaper =
    WALLPAPERS.find((wp) => wp.id === wallpaperId) || WALLPAPERS[0];

  useEffect(() => {
    // Automatically launch Oracle Browser on system boot (zero delay)
    const timer = setTimeout(() => {
      const { windows, openWindow } = useWindowStore.getState();
      if (windows.length === 0) {
        openWindow("browser");
      }
    }, 50);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const handleContextMenu = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      // If clicking inside a window, dock, top bar, or interactive control, skip desktop context menu
      if (
        target.closest(".smoked-glass-window") ||
        target.closest(".smoked-glass-dock") ||
        target.closest(".smoked-glass-nav") ||
        target.closest("button") ||
        target.closest("input")
      ) {
        return;
      }
      e.preventDefault();
      setContextMenuPos({ x: e.clientX, y: e.clientY });
    };

    window.addEventListener("contextmenu", handleContextMenu);
    return () => window.removeEventListener("contextmenu", handleContextMenu);
  }, []);

  const handleDesktopClick = () => {
    setSelectedAppId(null);
    setContextMenuPos(null);
  };

  const desktopApps = Object.values(appRegistry);

  return (
    <div
      onClick={handleDesktopClick}
      style={{
        background: "transparent",
      }}
      className="relative w-screen h-screen overflow-hidden select-none text-[#F8F4EC] font-whyte pointer-events-none"
    >
      {/* Subtle hairline runway grid background overlay */}
      <div className="absolute inset-0 opacity-[0.025] pointer-events-none bg-[linear-gradient(to_right,#ffd27d_1px,transparent_1px),linear-gradient(to_bottom,#ffd27d_1px,transparent_1px)] bg-[size:5rem_5rem] z-[1]" />

      {/* Discreet, soothing ambient footer badge (Never overlaps with windows) */}
      <div className="fixed bottom-4 right-6 pointer-events-none text-[#ffd27d]/70 font-whyte-mono text-[10px] uppercase tracking-[0.2em] select-none flex items-center space-x-2 z-[2] bg-[rgba(16,24,42,0.45)] backdrop-blur-md px-3.5 py-1.5 rounded-full border border-[rgba(255,210,125,0.2)]">
        <span className="w-1.5 h-1.5 rounded-full bg-[#ffd27d] animate-pulse shadow-[0_0_6px_#ffd27d]" />
        <span>TEMPLE NIGHT · 35.65° N, 139.74° E</span>
      </div>

      {/* Desktop shortcut grid layout — Well spaced with zero collision */}
      <div className="absolute top-20 left-8 grid grid-flow-col grid-rows-5 gap-5 pointer-events-auto z-10">
        {desktopApps.map((app) => (
          <DesktopIcon
            key={app.id}
            appDef={app}
            isSelected={selectedAppId === app.id}
            onSelect={() => setSelectedAppId(app.id)}
          />
        ))}
      </div>

      {/* Window Manager Layer */}
      <div className="pointer-events-auto">
        <WindowRenderer />
      </div>

      {/* Right-click Context Menu */}
      {contextMenuPos && (
        <DesktopContextMenu
          position={contextMenuPos}
          onClose={() => setContextMenuPos(null)}
          onOpenAbout={onOpenAbout}
        />
      )}
    </div>
  );
};
