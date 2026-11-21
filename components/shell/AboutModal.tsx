"use client";

import React, { useEffect } from "react";
import { X, Shield, Cpu, Lock, Sparkles, Terminal } from "lucide-react";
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
      <div className="w-[520px] max-w-full smoked-glass-window rounded-[20px] p-6 space-y-5 font-whyte text-[#F8F4EC] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[rgba(255,210,125,0.2)] pb-3">
          <div className="flex items-center space-x-2.5">
            <Shield className="w-5 h-5 text-[#F8F4EC]" />
            <h3 className="font-whyte text-sm font-semibold tracking-wider uppercase text-[#F8F4EC]">
              SMOKED GLASSMORPHISM · RUNTIME
            </h3>
          </div>
          <button
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            className="p-1.5 rounded-[8px] border border-[rgba(255,210,125,0.25)] hover:bg-[rgba(255,210,125,0.15)] text-[#F8F4EC] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Hero */}
        <div className="space-y-1.5">
          <h2 className="text-2xl font-light text-[#F8F4EC]">
            <span className="text-[#ffd27d] pr-1.5 font-normal">Temple Night</span>
            Operating System
          </h2>
          <p className="text-xs text-[#ffd27d]/80 font-whyte-mono tracking-wider uppercase">
            Smoked Navy Squircles · Warm Gold Hairline · Warm Ivory Glyphs
          </p>
        </div>

        {/* Pillars List */}
        <div className="space-y-2 text-xs">
          <div className="p-3.5 smoked-glass-card rounded-[16px] flex items-start space-x-3">
            <Sparkles className="w-4 h-4 text-[#F8F4EC] shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold block uppercase tracking-wide text-[#F8F4EC]">
                Ambient Lantern Reflection
              </span>
              <span className="text-[#F8F4EC]/70 font-light text-[11px]">
                Hairline 1px border in soft warm gold catches ambient lantern lighting over the shrine steps.
              </span>
            </div>
          </div>

          <div className="p-3.5 smoked-glass-card rounded-[16px] flex items-start space-x-3">
            <Cpu className="w-4 h-4 text-[#F8F4EC] shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold block uppercase tracking-wide text-[#F8F4EC]">
                Monochrome Warm Ivory Glyphs
              </span>
              <span className="text-[#F8F4EC]/70 font-light text-[11px]">
                Minimalist #F8F4EC glyphs eliminate visual clutter over detailed trees and stone lanterns.
              </span>
            </div>
          </div>
        </div>

        {/* Specs Table */}
        <div className="pt-2 border-t border-[rgba(255,210,125,0.2)] text-[11px] font-whyte-mono text-[#ffd27d]/80 grid grid-cols-2 gap-2 uppercase tracking-wider">
          <div>Fill: Smoked Navy rgba(16,24,42,0.45)</div>
          <div>Border: 1px Warm Gold rgba(255,210,125,0.25)</div>
          <div>Blur: 16px Heavy Backdrop</div>
          <div>Glyphs: #F8F4EC Monochrome</div>
        </div>
      </div>
    </div>
  );
};
