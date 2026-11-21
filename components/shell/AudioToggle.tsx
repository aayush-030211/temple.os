"use client";

import React, { useState, useRef, useEffect } from "react";
import { Volume2, VolumeX, Volume1 } from "lucide-react";
import { useSystemStore } from "@/stores/useSystemStore";
import { soundManager } from "@/lib/sound";

export const AudioToggle: React.FC = () => {
  const { masterVolume, isMuted, setMasterVolume, toggleMute } = useSystemStore();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    window.addEventListener("pointerdown", handleClickOutside);
    return () => window.removeEventListener("pointerdown", handleClickOutside);
  }, []);

  const getIcon = () => {
    if (isMuted || masterVolume === 0) return <VolumeX className="w-4 h-4 text-[#F8F4EC]" />;
    if (masterVolume < 0.5) return <Volume1 className="w-4 h-4 text-[#F8F4EC]" />;
    return <Volume2 className="w-4 h-4 text-[#F8F4EC]" />;
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        onClick={() => setIsOpen((prev) => !prev)}
        className="p-1.5 rounded-[8px] hover:bg-[rgba(255,210,125,0.15)] text-[#F8F4EC] border border-[rgba(255,210,125,0.2)] transition-colors"
        title="Volume & Audio Settings"
      >
        {getIcon()}
      </button>

      {isOpen && (
        <div className="absolute right-0 top-10 w-56 smoked-glass-menu p-3.5 z-50 flex flex-col space-y-3 font-whyte text-xs uppercase tracking-[0.1em] text-[#F8F4EC] rounded-[16px]">
          <div className="flex items-center justify-between border-b border-[rgba(255,210,125,0.2)] pb-1.5">
            <span className="font-medium text-[#ffd27d]">
              MASTER AUDIO
            </span>
            <button
              onClick={() => {
                toggleMute();
                soundManager.playClick();
              }}
              className="text-[10px] px-2 py-0.5 rounded-[6px] border border-[rgba(255,210,125,0.25)] hover:bg-[#ffd27d] hover:text-near-black transition-colors"
            >
              {isMuted ? "UNMUTE" : "MUTE"}
            </button>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-[10px] text-[#F8F4EC]/70 font-whyte-mono">
              <span>LEVEL</span>
              <span>{Math.round(masterVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={masterVolume}
              onChange={(e) => {
                const val = parseFloat(e.target.value);
                setMasterVolume(val);
              }}
              className="w-full h-1.5 bg-[rgba(255,210,125,0.15)] rounded-full appearance-none cursor-pointer accent-[#ffd27d]"
            />
          </div>
        </div>
      )}
    </div>
  );
};
