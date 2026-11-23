"use client";

import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { BootProgressBar } from "./BootProgressBar";
import { soundManager } from "@/lib/sound";
import { useSystemStore } from "@/stores/useSystemStore";
import {
  Volume2,
  VolumeX,
  Shield,
  ArrowRight,
  Sparkles,
  Cpu,
  Lock,
  Layers,
  Globe,
} from "lucide-react";

interface BootLoaderProps {
  onComplete: () => void;
}

const BOOT_MESSAGES = [
  "TEMPLE.OS CORE INITIALIZATION [KERNEL v2.6.0]...",
  "Probing WebGL hardware & Three.js shader pipeline... OK",
  "Initializing CyberShield Real-Time Firewall & Anti-SSRF sandbox... ACTIVE",
  "Calibrating AES-256-GCM Secure Credential Vault... ENCRYPTED",
  "Synthesizing Tenshu Pagoda & Kyoto Ambience Engine... READY",
  "Mounting Oracle Browser & Google Services Gateway... CONNECTED",
  "Awakening Shinobi Kage Companion & Audio Synthesizer... ONLINE",
  "Temple.OS Core Operational. System Ready for Entry.",
];

export const BootLoader: React.FC<BootLoaderProps> = ({ onComplete }) => {
  const [progress, setProgress] = useState(0);
  const [logIndex, setLogIndex] = useState(0);
  const [isReady, setIsReady] = useState(false);
  const { isMuted, toggleMute } = useSystemStore();

  // Progress acceleration: smoothly reaches 100% in ~1.7s
  useEffect(() => {
    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(timer);
          setIsReady(true);
          return 100;
        }
        const step = prev < 55 ? 3 : prev < 88 ? 4 : 2;
        return Math.min(100, prev + step);
      });
    }, 45);

    return () => clearInterval(timer);
  }, []);

  // Sync log messages with progress increments
  useEffect(() => {
    const targetIndex = Math.min(
      BOOT_MESSAGES.length - 1,
      Math.floor((progress / 100) * BOOT_MESSAGES.length)
    );
    if (targetIndex > logIndex) {
      setLogIndex(targetIndex);
    }
  }, [progress, logIndex]);

  // Seamless auto-entry 750ms after progress hits 100%
  useEffect(() => {
    if (isReady) {
      const autoTimer = setTimeout(() => {
        handleEnterSystem();
      }, 750);
      return () => clearTimeout(autoTimer);
    }
  }, [isReady]);

  const handleEnterSystem = () => {
    soundManager.unlockAudio();
    soundManager.playBootChime();
    onComplete();
  };

  const handleSkip = () => {
    soundManager.unlockAudio();
    onComplete();
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleSkip();
      } else if ((e.key === "Enter" || e.key === " ") && isReady) {
        handleEnterSystem();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isReady]);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.015 }}
      transition={{ duration: 0.45, ease: "easeInOut" }}
      className="fixed inset-0 z-[99999] flex flex-col items-center justify-between p-4 sm:p-6 md:p-8 font-whyte select-none text-[#F8F4EC] pointer-events-auto"
      style={{
        // Exactly 70% translucent smoked navy glass, letting the 3D scene assemble underneath
        background: "rgba(8, 14, 26, 0.70)",
        backdropFilter: "blur(20px)",
        WebkitBackdropFilter: "blur(20px)",
      }}
    >
      {/* Hairline runway grid overlay matching OS desktop */}
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none bg-[linear-gradient(to_right,#ffd27d_1px,transparent_1px),linear-gradient(to_bottom,#ffd27d_1px,transparent_1px)] bg-[size:5rem_5rem]" />

      {/* Top Floating Smoked Navigation Bar */}
      <header className="w-full max-w-5xl h-12 px-4 rounded-[18px] smoked-glass-nav flex items-center justify-between text-xs font-whyte-mono tracking-[0.1em] uppercase z-10 shadow-[0_8px_32px_rgba(0,0,0,0.5)]">
        <div className="flex items-center space-x-2.5 text-[#ffd27d]">
          <Shield className="w-4 h-4 text-[#ffd27d]" />
          <span className="font-bold text-[#F8F4EC] tracking-tight">TEMPLE.OS</span>
          <span className="text-[10px] text-[#ffd27d]/75 hidden sm:inline">
            · 起動シークエンス [BOOT KERNEL v2.6]
          </span>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={() => {
              soundManager.playClick();
              toggleMute();
            }}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-[12px] border border-[rgba(255,210,125,0.25)] bg-[rgba(16,24,42,0.65)] hover:border-[#ffd27d] hover:text-[#ffd27d] transition-all text-[10px] font-medium"
          >
            {isMuted ? (
              <VolumeX className="w-3.5 h-3.5 text-[#f87171]" />
            ) : (
              <Volume2 className="w-3.5 h-3.5 text-[#ffd27d]" />
            )}
            <span>{isMuted ? "MUTED" : "AUDIO ON"}</span>
          </button>

          <button
            onClick={handleSkip}
            className="px-3.5 py-1.5 rounded-[12px] border border-[rgba(255,210,125,0.25)] bg-[rgba(16,24,42,0.65)] hover:border-[#ffd27d] hover:text-[#ffd27d] transition-all text-[10px] font-semibold"
          >
            SKIP (ESC)
          </button>
        </div>
      </header>

      {/* Center Section: Translucent 70% Smoked Glass Operating Chassis */}
      <div className="my-auto max-w-2xl w-full z-10 px-2 sm:px-0">
        <div className="relative rounded-[24px] p-6 sm:p-8 flex flex-col space-y-6 text-center shadow-[0_24px_60px_rgba(0,0,0,0.65),inset_0_1px_2px_rgba(255,210,125,0.35)] border border-[rgba(255,210,125,0.25)] bg-[rgba(14,22,38,0.70)] backdrop-blur-xl overflow-hidden">
          {/* Samurai Katana Gleam Accent across the card */}
          <div
            className="absolute -top-10 -left-10 w-40 h-40 pointer-events-none rounded-full opacity-20"
            style={{
              background: "radial-gradient(circle, #ffd27d 0%, transparent 70%)",
            }}
          />

          {/* Calligraphy & Brand Title */}
          <div className="space-y-1 relative z-10">
            <div
              className="text-2xl sm:text-3xl md:text-4xl font-normal text-[#F8F4EC] tracking-wider"
              style={{
                fontFamily:
                  '"Hiragino Mincho ProN", "Yu Mincho", YuMincho, "Noto Serif JP", serif',
              }}
            >
              天守生長 · 寺院 OS
            </div>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-[#ffd27d] drop-shadow-[0_0_24px_rgba(255,210,125,0.4)]">
              TEMPLE<span className="text-[#fdf1d6]">.OS</span>
            </h1>
            <p className="font-whyte-mono text-[10px] sm:text-xs text-[#ffd27d]/85 tracking-[0.2em] uppercase pt-0.5">
              SHINOBI RUNTIME ENVIRONMENT · KYOTO 35.65° N
            </p>
          </div>

          {/* Experimental Telemetry Gauges Grid (Live System State) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 text-left">
            <div className="p-2.5 rounded-[14px] bg-[rgba(10,16,28,0.6)] border border-[rgba(255,210,125,0.18)] shadow-xs">
              <div className="flex items-center space-x-1.5 text-[9px] font-whyte-mono text-[#ffd27d]/75 uppercase">
                <Cpu className="w-3 h-3 text-[#ffd27d]" />
                <span>KERNEL</span>
              </div>
              <div className="text-xs font-semibold text-[#F8F4EC] mt-0.5 font-whyte-mono">
                CORE v2.6
              </div>
            </div>

            <div className="p-2.5 rounded-[14px] bg-[rgba(10,16,28,0.6)] border border-[rgba(255,210,125,0.18)] shadow-xs">
              <div className="flex items-center space-x-1.5 text-[9px] font-whyte-mono text-[#ffd27d]/75 uppercase">
                <Lock className="w-3 h-3 text-emerald-400" />
                <span>SECURITY</span>
              </div>
              <div className="text-xs font-semibold text-[#F8F4EC] mt-0.5 font-whyte-mono">
                AES-256 DLP
              </div>
            </div>

            <div className="p-2.5 rounded-[14px] bg-[rgba(10,16,28,0.6)] border border-[rgba(255,210,125,0.18)] shadow-xs">
              <div className="flex items-center space-x-1.5 text-[9px] font-whyte-mono text-[#ffd27d]/75 uppercase">
                <Layers className="w-3 h-3 text-[#ffd27d]" />
                <span>CANVAS</span>
              </div>
              <div className="text-xs font-semibold text-[#F8F4EC] mt-0.5 font-whyte-mono">
                WEBGL 3D
              </div>
            </div>

            <div className="p-2.5 rounded-[14px] bg-[rgba(10,16,28,0.6)] border border-[rgba(255,210,125,0.18)] shadow-xs">
              <div className="flex items-center space-x-1.5 text-[9px] font-whyte-mono text-[#ffd27d]/75 uppercase">
                <Globe className="w-3 h-3 text-blue-400" />
                <span>BROWSER</span>
              </div>
              <div className="text-xs font-semibold text-[#F8F4EC] mt-0.5 font-whyte-mono">
                GOOGLE SYNC
              </div>
            </div>
          </div>

          {/* Streaming Boot Diagnostic Console Window */}
          <div className="w-full h-32 bg-[rgba(8,12,22,0.65)] border border-[rgba(255,210,125,0.2)] rounded-[16px] p-3.5 text-left overflow-hidden text-[11px] font-whyte-mono text-[#F8F4EC]/90 flex flex-col justify-end shadow-inner backdrop-blur-md">
            {BOOT_MESSAGES.slice(0, logIndex + 1).map((msg, i) => (
              <div key={i} className="truncate flex items-center space-x-1.5 py-0.5">
                <span className="text-[#ffd27d] font-bold">›</span>
                <span
                  className={
                    i === logIndex
                      ? "text-[#ffd27d] font-semibold"
                      : "text-[#F8F4EC]/75"
                  }
                >
                  {msg}
                </span>
                {i === logIndex && (
                  <span className="w-1.5 h-1.5 rounded-full bg-[#ffd27d] animate-ping ml-1" />
                )}
              </div>
            ))}
          </div>

          {/* Progress Bar & Status / Enter Button */}
          <div className="flex flex-col items-center space-y-3 pt-1">
            <BootProgressBar progress={progress} />

            {!isReady ? (
              <div className="flex items-center space-x-2 text-xs font-whyte-mono text-[#ffd27d]/90 tracking-[0.16em] uppercase">
                <span className="w-1.5 h-1.5 rounded-full bg-[#ffd27d] animate-pulse shadow-[0_0_6px_#ffd27d]" />
                <span>INITIALIZING SYSTEM... {progress}%</span>
              </div>
            ) : (
              <motion.button
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.97 }}
                onClick={handleEnterSystem}
                className="px-8 py-3 bg-[#ffd27d] hover:bg-[#ffe099] text-[#1a1308] font-whyte text-xs tracking-wider uppercase font-bold rounded-full border border-[#ffe099] flex items-center space-x-2.5 cursor-pointer shadow-[0_0_24px_rgba(255,210,125,0.6)] transition-all"
              >
                <Sparkles className="w-4 h-4 text-[#1a1308]" />
                <span>ENTER TEMPLE.OS</span>
                <ArrowRight className="w-4 h-4" />
              </motion.button>
            )}
          </div>
        </div>
      </div>

      {/* Footer Status Badge matching OS desktop */}
      <div className="text-[10px] sm:text-xs font-whyte-mono text-[#ffd27d]/70 z-10 tracking-[0.2em] uppercase flex items-center space-x-2 bg-[rgba(16,24,42,0.50)] backdrop-blur-md px-4 py-1.5 rounded-full border border-[rgba(255,210,125,0.2)]">
        <span className="w-1.5 h-1.5 rounded-full bg-[#ffd27d] animate-pulse shadow-[0_0_6px_#ffd27d]" />
        <span>TEMPLE NIGHT · 35.65° N, 139.74° E · SECURE RUNTIME</span>
      </div>
    </motion.div>
  );
};
