"use client";

import React, { useEffect } from "react";
import { X, Shield, Layers, Sliders } from "lucide-react";
import { soundManager } from "@/lib/sound";

interface AboutModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AboutModal: React.FC<AboutModalProps> = ({ isOpen, onClose }) => {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[9995] bg-black/40 backdrop-blur-md flex items-center justify-center p-4 select-none pointer-events-auto">
      <div className="w-[440px] max-w-full smoked-glass-window rounded-[20px] p-6 space-y-4 font-whyte text-[#F8F4EC] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[rgba(255,210,125,0.2)] pb-3">
          <div className="flex items-center space-x-2.5">
            <Shield className="w-4 h-4 text-[#ffd27d]" />
            <h3 className="font-whyte-mono text-xs font-semibold tracking-wider uppercase text-[#F8F4EC]">
              About Temple.OS
            </h3>
          </div>
          <button
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            aria-label="Close System Info"
            className="p-1.5 rounded-[8px] border border-[rgba(255,210,125,0.25)] hover:bg-[rgba(255,210,125,0.15)] text-[#F8F4EC] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Identity */}
        <div className="space-y-1">
          <h2 className="text-2xl font-light text-[#F8F4EC]">
            <span className="text-[#ffd27d] pr-1.5 font-normal">Temple</span>
            OS
          </h2>
          <p className="text-[11px] text-[#F8F4EC]/60 font-whyte-mono tracking-wider uppercase">
            Version 2.6 · Spatial Desktop Environment
          </p>
        </div>

        {/* Summary Cards */}
        <div className="space-y-2 text-xs">
          <div className="p-3.5 smoked-glass-card rounded-[14px] flex items-start space-x-3">
            <Layers className="w-4 h-4 text-[#ffd27d] shrink-0 mt-0.5" />
            <div>
              <span className="font-medium block text-[#F8F4EC]">
                Workspace & Window Manager
              </span>
              <span className="text-[#F8F4EC]/65 text-[11px]">
                Multi-window desktop environment with real-time 3D scenes and built-in media tools.
              </span>
            </div>
          </div>

          <div className="p-3.5 smoked-glass-card rounded-[14px] flex items-start space-x-3">
            <Sliders className="w-4 h-4 text-[#ffd27d] shrink-0 mt-0.5" />
            <div>
              <span className="font-medium block text-[#F8F4EC]">
                Input & Privacy
              </span>
              <span className="text-[#F8F4EC]/65 text-[11px]">
                Supports keyboard, mouse, and optional on-device camera gesture control.
              </span>
            </div>
          </div>
        </div>

        {/* Clean Footer */}
        <div className="pt-2.5 border-t border-[rgba(255,210,125,0.18)] text-[10px] font-whyte-mono text-[#F8F4EC]/55 flex items-center justify-between uppercase tracking-wider">
          <span>Release 2.6.0</span>
          <span>Local Browser Session</span>
        </div>
      </div>
    </div>
  );
};
