"use client";

import React, { useState, useRef, useEffect } from "react";
import { Shield, RotateCcw, Image as ImageIcon, Info, X, Check } from "lucide-react";
import { useSystemStore } from "@/stores/useSystemStore";
import { useWindowStore } from "@/stores/useWindowStore";
import { WALLPAPERS } from "@/lib/constants";
import { appRegistry } from "@/lib/appRegistry";
import { soundManager } from "@/lib/sound";

interface SystemMenuProps {
  onRestart: () => void;
  onOpenAbout: () => void;
}

export const SystemMenu: React.FC<SystemMenuProps> = ({
  onRestart,
  onOpenAbout,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [showWallpaperModal, setShowWallpaperModal] = useState(false);
  const { wallpaperId, setWallpaper } = useSystemStore();
  const openWindow = useWindowStore((state) => state.openWindow);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    window.addEventListener("pointerdown", handleClickOutside);
    return () => window.removeEventListener("pointerdown", handleClickOutside);
  }, []);

  return (
    <div ref={menuRef} className="relative">
      <button
        onClick={() => {
          setIsOpen((prev) => !prev);
          soundManager.playClick();
        }}
        className="flex items-center space-x-2 px-3 py-1.5 rounded-[12px] border border-[rgba(255,210,125,0.25)] bg-[rgba(16,24,42,0.55)] hover:border-[rgba(255,210,125,0.6)] hover:bg-[rgba(22,34,58,0.7)] hover:text-[#ffd27d] transition-all text-[#F8F4EC]"
      >
        <Shield className="w-4 h-4 text-[#F8F4EC]" />
        <span className="font-whyte font-bold text-xs tracking-tight">
          temple<span className="text-[#ffd27d]">.os</span>
        </span>
      </button>

      {isOpen && (
        <div className="absolute left-0 top-11 w-64 smoked-glass-menu p-2 z-50 flex flex-col space-y-1 font-whyte text-xs text-[#F8F4EC] rounded-[16px]">
          {/* Applications list */}
          <div className="px-3 py-1.5 text-[10px] font-whyte-mono text-[#ffd27d]/80 uppercase tracking-[0.15em] border-b border-[rgba(255,210,125,0.2)] font-medium">
            APPLICATIONS
          </div>
          {Object.values(appRegistry).map((app) => {
            const Icon = app.icon;
            return (
              <button
                key={app.id}
                onClick={() => {
                  setIsOpen(false);
                  soundManager.playClick();
                  openWindow(app.id);
                }}
                className="flex items-center space-x-3 px-3 py-2 rounded-[10px] hover:bg-[rgba(255,210,125,0.15)] hover:text-[#ffd27d] transition-colors text-left text-[#F8F4EC]"
              >
                <Icon className="w-4 h-4 text-[#F8F4EC]" />
                <span className="font-medium">{app.title}</span>
              </button>
            );
          })}

          <div className="h-[1px] bg-[rgba(255,210,125,0.2)] my-1" />

          {/* System options */}
          <div className="px-3 py-1.5 text-[10px] font-whyte-mono text-[#ffd27d]/80 uppercase tracking-[0.15em] border-b border-[rgba(255,210,125,0.2)] font-medium">
            SYSTEM CONTROL
          </div>

          <button
            onClick={() => {
              setIsOpen(false);
              onOpenAbout();
              soundManager.playClick();
            }}
            className="flex items-center space-x-3 px-3 py-2 rounded-[10px] hover:bg-[rgba(255,210,125,0.15)] hover:text-[#ffd27d] transition-colors text-left text-[#F8F4EC]"
          >
            <Info className="w-4 h-4 text-[#F8F4EC]" />
            <span className="font-medium">ABOUT TEMPLE OS</span>
          </button>

          <button
            onClick={() => {
              setIsOpen(false);
              setShowWallpaperModal(true);
              soundManager.playClick();
            }}
            className="flex items-center space-x-3 px-3 py-2 rounded-[10px] hover:bg-[rgba(255,210,125,0.15)] hover:text-[#ffd27d] transition-colors text-left text-[#F8F4EC]"
          >
            <ImageIcon className="w-4 h-4 text-[#F8F4EC]" />
            <span className="font-medium">CANVAS THEMES</span>
          </button>

          <div className="h-[1px] bg-[rgba(255,210,125,0.2)] my-1" />

          <button
            onClick={() => {
              setIsOpen(false);
              onRestart();
            }}
            className="flex items-center space-x-3 px-3 py-2 rounded-[10px] hover:bg-[rgba(255,210,125,0.15)] hover:text-[#ffd27d] transition-colors text-left text-[#F8F4EC]"
          >
            <RotateCcw className="w-4 h-4 text-[#F8F4EC]" />
            <span className="font-medium">RESTART SYSTEM</span>
          </button>
        </div>
      )}

      {/* Canvas Background & Theme Modal */}
      {showWallpaperModal && (
        <div className="fixed inset-0 z-[9990] bg-black/50 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-[440px] smoked-glass-window rounded-[20px] p-6 flex flex-col space-y-4 font-whyte">
            <div className="flex items-center justify-between border-b border-[rgba(255,210,125,0.2)] pb-3">
              <h3 className="font-whyte-mono text-xs font-medium tracking-[0.15em] uppercase text-[#F8F4EC]">
                CANVAS THEME PRESETS
              </h3>
              <button
                onClick={() => setShowWallpaperModal(false)}
                className="p-1.5 hover:bg-[rgba(255,210,125,0.15)] text-[#F8F4EC] rounded-[8px] border border-[rgba(255,210,125,0.25)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {WALLPAPERS.map((wp) => {
                const isSelected = wallpaperId === wp.id;
                return (
                  <button
                    key={wp.id}
                    onClick={() => {
                      setWallpaper(wp.id);
                      soundManager.playClick();
                    }}
                    style={{ background: wp.previewGradient }}
                    className={`h-24 rounded-[16px] p-3 text-left flex flex-col justify-between transition-all ${
                      isSelected
                        ? "border-2 border-[#ffd27d] ring-2 ring-[#ffd27d]/40 gold-glow-sm"
                        : "border border-[rgba(255,210,125,0.25)] hover:border-[#ffd27d]"
                    }`}
                  >
                    <div className="flex justify-end">
                      {isSelected && (
                        <div className="w-5 h-5 rounded-full bg-[#ffd27d] text-near-black flex items-center justify-center">
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </div>
                      )}
                    </div>
                    <span className="font-whyte-mono text-[10px] uppercase tracking-[0.15em] font-medium bg-[rgba(12,18,32,0.85)] text-[#F8F4EC] px-2 py-0.5 rounded-[6px] border border-[rgba(255,210,125,0.25)] inline-block self-start">
                      {wp.name}
                    </span>
                  </button>
                );
              })}
            </div>

            <button
              onClick={() => setShowWallpaperModal(false)}
              className="w-full py-2.5 bg-[#ffd27d] text-near-black font-whyte text-xs font-semibold uppercase tracking-[0.15em] rounded-[14px] hover:bg-[#ffe5a8] transition-all gold-glow"
            >
              APPLY & CLOSE
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
