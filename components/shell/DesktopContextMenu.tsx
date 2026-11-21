"use client";

import React, { useEffect, useRef } from "react";
import { Position } from "@/types/os.types";
import { RefreshCw, Info, Sparkles } from "lucide-react";
import { soundManager } from "@/lib/sound";

interface DesktopContextMenuProps {
  position: Position;
  onClose: () => void;
  onOpenAbout: () => void;
}

export const DesktopContextMenu: React.FC<DesktopContextMenuProps> = ({
  position,
  onClose,
  onOpenAbout,
}) => {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };

    window.addEventListener("pointerdown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("pointerdown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  const menuWidth = 210;
  const menuHeight = 160;
  const screenWidth = typeof window !== "undefined" ? window.innerWidth : 1200;
  const screenHeight = typeof window !== "undefined" ? window.innerHeight : 800;

  const adjustedX =
    position.x + menuWidth > screenWidth ? position.x - menuWidth : position.x;
  const adjustedY =
    position.y + menuHeight > screenHeight ? position.y - menuHeight : position.y;

  return (
    <div
      ref={menuRef}
      style={{ left: adjustedX, top: adjustedY }}
      className="fixed z-[9500] w-52 smoked-glass-menu p-1.5 font-whyte text-xs flex flex-col space-y-1 select-none text-[#F8F4EC] rounded-[16px] pointer-events-auto"
    >
      <button
        onClick={() => {
          soundManager.playClick();
          onClose();
        }}
        className="flex items-center space-x-2.5 px-3 py-2 rounded-[10px] hover:bg-[rgba(255,210,125,0.15)] hover:text-[#ffd27d] transition-colors text-left"
      >
        <RefreshCw className="w-3.5 h-3.5 text-[#F8F4EC] shrink-0" />
        <span className="font-medium">Refresh Workspace</span>
      </button>

      <button
        onClick={() => {
          soundManager.playClick();
          onClose();
          onOpenAbout();
        }}
        className="flex items-center space-x-2.5 px-3 py-2 rounded-[10px] hover:bg-[rgba(255,210,125,0.15)] hover:text-[#ffd27d] transition-colors text-left"
      >
        <Info className="w-3.5 h-3.5 text-[#F8F4EC] shrink-0" />
        <span className="font-medium">System Architecture</span>
      </button>

      <div className="border-t border-[rgba(255,210,125,0.2)] my-1" />

      <div className="px-3 py-1.5 text-[10px] font-whyte-mono text-[#ffd27d]/70 uppercase tracking-[0.15em]">
        SMOKED NAVY OS v2.6.0
      </div>
    </div>
  );
};
