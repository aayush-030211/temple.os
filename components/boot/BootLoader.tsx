"use client";

import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { BootProgressBar } from "./BootProgressBar";
import { soundManager } from "@/lib/sound";
import { useSystemStore } from "@/stores/useSystemStore";
import { Volume2, VolumeX, Shield, ArrowRight, Sparkles } from "lucide-react";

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
  "Temple.OS Core Operational. System Ready.",
];

export const BootLoader: React.FC<BootLoaderProps> = ({ onComplete }) => {
  const [progress, setProgress] = useState(0);
  const [logIndex, setLogIndex] = useState(0);
  const [isReady, setIsReady] = useState(false);
  const { isMuted, toggleMute } = useSystemStore();

  // Progress acceleration (smoothly reaches 100% in ~1.8 seconds)
  useEffect(() => {
    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(timer);
          setIsReady(true);
          return 100;
        }
        // Accelerate smoothly
        const step = prev < 60 ? 3 : prev < 90 ? 4 : 2;
        return Math.min(100, prev + step);
      });
    }, 45);

    return () => clearInterval(timer);
  }, []);

  // Sync log messages with progress
  useEffect(() => {
    const targetIndex = Math.min(
      BOOT_MESSAGES.length - 1,
      Math.floor((progress / 100) * BOOT_MESSAGES.length)
    );
    if (targetIndex > logIndex) {
      setLogIndex(targetIndex);
    }
  }, [progress, logIndex]);

  // Auto-transition into OS 750ms after 100% complete if user hasn't clicked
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
      exit={{ opacity: 0, scale: 1.02 }}
      transition={{ duration: 0.45, ease: "easeInOut" }}
      className="fixed inset-0 z-[99999] flex flex-col items-center justify-between p-6 sm:p-8 font-whyte select-none text-[#F8F4EC]"
      style={{
        background:
          "radial-gradient(circle at 50% 38%, #16243d 0%, #0d1627 50%, #05070a 100%)",
      }}
    >
      {/* Background subtle runway mesh */}
      <div className="absolute inset-0 opacity-[0.035] pointer-events-none bg-[linear-gradient(to_right,#ffd27d_1px,transparent_1px),linear-gradient(to_bottom,#ffd27d_1px,transparent_1px)] bg-[size:4rem_4rem]" />

      {/* Top right mute & skip controls */}
      <div className="w-full flex items-center justify-between z-10 text-xs font-whyte-mono tracking-[0.1em] uppercase">
        <div className="flex items-center space-x-2 text-[#ffd27d]">
          <Shield className="w-4 h-4 text-[#ffd27d]" />
          <span className="font-bold text-[#F8F4EC]">TEMPLE_BOOT.SYS</span>
          <span className="text-[10px] text-[#ffd27d]/70 hidden sm:inline">
            · v2.6.0 SHINOBI KERNEL
          </span>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={() => {
              soundManager.playClick();
              toggleMute();
            }}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-full border border-[rgba(255,210,125,0.25)] bg-[rgba(16,24,42,0.65)] hover:border-[#ffd27d] hover:text-[#ffd27d] transition-all text-[11px]"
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
            className="px-3.5 py-1.5 rounded-full border border-[rgba(255,210,125,0.25)] bg-[rgba(16,24,42,0.65)] hover:border-[#ffd27d] hover:text-[#ffd27d] transition-all text-[11px] font-semibold"
          >
            SKIP (ESC)
          </button>
        </div>
      </div>

      {/* Main logo & boot console */}
      <div className="flex flex-col items-center justify-center my-auto space-y-6 text-center z-10 max-w-xl w-full">
        {/* Calligraphy & Brand Title */}
        <div className="space-y-1.5">
          <div
            className="text-3xl sm:text-4xl md:text-5xl font-normal text-[#F8F4EC] tracking-wider"
            style={{
              fontFamily:
                '"Hiragino Mincho ProN", "Yu Mincho", YuMincho, "Noto Serif JP", serif',
            }}
          >
            天守生長 · 寺院 OS
          </div>
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-[#ffd27d] tracking-tight drop-shadow-[0_0_20px_rgba(255,210,125,0.35)]">
            TEMPLE<span className="text-[#fdf1d6]">.OS</span>
          </h1>
          <p className="font-whyte-mono text-[10px] sm:text-xs text-[#ffd27d]/80 tracking-[0.22em] uppercase">
            SHINOBI WORKSPACE RUNTIME · KYOTO 35.65° N
          </p>
        </div>

        {/* Streaming Boot Diagnostic Console Window */}
        <div className="w-full h-36 bg-[rgba(10,16,28,0.85)] border border-[rgba(255,210,125,0.25)] rounded-2xl p-4 text-left overflow-hidden text-[11px] font-whyte-mono text-[#F8F4EC]/90 flex flex-col justify-end shadow-[0_12px_32px_rgba(0,0,0,0.4)] backdrop-blur-md">
          {BOOT_MESSAGES.slice(0, logIndex + 1).map((msg, i) => (
            <div key={i} className="truncate flex items-center space-x-1.5 py-0.5">
              <span className="text-[#ffd27d] font-bold">›</span>
              <span className={i === logIndex ? "text-[#ffd27d] font-semibold" : "text-[#F8F4EC]/75"}>
                {msg}
              </span>
            </div>
          ))}
        </div>

        {/* Progress Bar & Status / Enter Button */}
        <div className="flex flex-col items-center space-y-3 pt-1">
          <BootProgressBar progress={progress} />

          {!isReady ? (
            <div className="flex items-center space-x-2 text-xs font-whyte-mono text-[#ffd27d]/85 tracking-[0.16em] uppercase">
              <span className="w-1.5 h-1.5 rounded-full bg-[#ffd27d] animate-pulse" />
              <span>INITIALIZING SYSTEM... {progress}%</span>
            </div>
          ) : (
            <motion.button
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.97 }}
              onClick={handleEnterSystem}
              className="px-8 py-3 bg-[#ffd27d] hover:bg-[#ffe099] text-[#1a1308] font-whyte text-xs tracking-wider uppercase font-bold rounded-full border border-[#ffe099] flex items-center space-x-2.5 cursor-pointer shadow-[0_0_24px_rgba(255,210,125,0.55)] transition-all"
            >
              <Sparkles className="w-4 h-4 text-[#1a1308]" />
              <span>ENTER TEMPLE.OS</span>
              <ArrowRight className="w-4 h-4" />
            </motion.button>
          )}
        </div>
      </div>

      {/* Footer coordinate signature */}
      <div className="text-[10px] sm:text-xs font-whyte-mono text-[#ffd27d]/60 z-10 tracking-[0.18em] uppercase flex items-center space-x-2">
        <span>KYOTO 35.65° N, 139.74° E</span>
        <span>·</span>
        <span>SHINOBI ARCHITECTURE</span>
        <span>·</span>
        <span>TEMPLE NIGHT</span>
      </div>
    </motion.div>
  );
};
