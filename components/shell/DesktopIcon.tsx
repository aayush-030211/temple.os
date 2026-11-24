"use client";

import React from "react";
import { AppDefinition } from "@/types/os.types";
import { useWindowStore } from "@/stores/useWindowStore";
import { soundManager } from "@/lib/sound";

interface DesktopIconProps {
  appDef: AppDefinition;
  isSelected: boolean;
  onSelect: () => void;
}

export const DesktopIcon: React.FC<DesktopIconProps> = ({
  appDef,
  isSelected,
  onSelect,
}) => {
  const openWindow = useWindowStore((state) => state.openWindow);
  const Icon = appDef.icon;

  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    soundManager.playClick();
    onSelect();
    openWindow(appDef.id);
  };

  return (
    <div
      onClick={handleClick}
      className={`w-28 h-24 flex flex-col items-center justify-center p-2.5 space-y-2 pointer-events-auto select-none cursor-pointer group rounded-[18px] smoked-glass-icon transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
        isSelected
          ? "!border-[#ffd27d] !bg-[rgba(255,210,125,0.2)] gold-glow-sm scale-[1.03]"
          : "hover:scale-[1.02]"
      }`}
    >
      {/* Squircle badge with monochrome warm ivory glyph */}
      <div className={`w-11 h-11 rounded-[14px] border flex items-center justify-center transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
        isSelected
          ? "bg-[rgba(255,210,125,0.25)] border-[#ffd27d] text-[#ffd27d]"
          : "bg-[rgba(12,18,32,0.6)] border-[rgba(255,210,125,0.25)] text-[#F8F4EC] group-hover:border-[rgba(255,210,125,0.55)] group-hover:bg-[rgba(20,30,50,0.7)] group-hover:text-[#ffd27d]"
      }`}>
        <Icon className="w-5 h-5 transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:scale-110 drop-shadow-sm" />
      </div>

      {/* Crisp warm ivory text with generous letter spacing and clean truncate — never collides */}
      <span className={`text-[11px] font-whyte text-center tracking-wide font-normal max-w-[95px] truncate drop-shadow-md ${
        isSelected ? "text-[#ffd27d] font-medium" : "text-[#F8F4EC]"
      }`}>
        {appDef.title}
      </span>
    </div>
  );
};
