"use client";

import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { BootProgressBar } from "./BootProgressBar";
import { soundManager } from "@/lib/sound";
import { useSystemStore } from "@/stores/useSystemStore";
import { Volume2, VolumeX, Shield, ArrowRight } from "lucide-react";

interface BootLoaderProps {
  onComplete: () => void;
}

const BOOT_MESSAGES = [
  "DOPE.SECURITY TERMINAL CORE v2.6.0 — MIDNIGHT BEACON",
  "Initializing SSL inspection modules... 640K OK",
  "Mounting encrypted cloud sandbox (/dev/dope)...",
  "Calibrating Signal Violet AI DLP engine...",
  "Loading 19.2px translucent card surface layout...",
  "Setting Whyte Inktrap Mono 74px section stamp scale...",
  "System core operational. Ready for user entry.",
];

export const BootLoader: React.FC<BootLoaderProps> = ({ onComplete }) => {
  const [progress, setProgress] = useState(0);
  const [logIndex, setLogIndex] = useState(0);
  const [isReady, setIsReady] = useState(false);
  const { isMuted, toggleMute } = useSystemStore();

  useEffect(() => {
    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(timer);
          setIsReady(true);
          return 100;
        }
        return prev + 2;
      });
    }, 45);

    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (logIndex < BOOT_MESSAGES.length - 1) {
      const messageTimer = setTimeout(() => {
        setLogIndex((prev) => prev + 1);
      }, 350);
      return () => clearTimeout(messageTimer);
    }
  }, [logIndex]);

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
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.4 }}
      className="fixed inset-0 z-[9999] bg-near-black flex flex-col items-center justify-between p-8 font-whyte select-none text-almost-white"
    >
      {/* Top right mute & skip controls */}
      <div className="w-full flex items-center justify-between z-10 text-xs font-whyte-mono tracking-[0.1em] uppercase">
        <div className="flex items-center space-x-2 text-signal-violet">
          <Shield className="w-4 h-4 fill-signal-violet/20" />
          <span className="font-bold text-almost-white">DOPE_BOOT.SYS</span>
        </div>
        <div className="flex items-center space-x-4">
          <button
            onClick={toggleMute}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-lg border border-almost-white/20 bg-near-black text-almost-white hover:border-signal-violet hover:text-signal-violet transition-colors"
          >
            {isMuted ? (
              <VolumeX className="w-3.5 h-3.5" />
            ) : (
              <Volume2 className="w-3.5 h-3.5" />
            )}
            <span>{isMuted ? "MUTED" : "AUDIO ON"}</span>
          </button>
          <button
            onClick={handleSkip}
            className="px-3 py-1.5 rounded-lg border border-almost-white/20 bg-near-black text-almost-white hover:border-signal-violet hover:text-signal-violet transition-colors"
          >
            SKIP (ESC)
          </button>
        </div>
      </div>

      {/* Main logo & progress section */}
      <div className="flex flex-col items-center justify-center my-auto space-y-8 text-center z-10">
        {/* GrandSlang italic hero title */}
        <div className="space-y-2">
          <h1 className="text-4xl md:text-6xl font-light text-almost-white tracking-tight">
            <span className="font-grandslang-italic text-signal-violet pr-2">Your new</span>
            Secure Web Gateway
          </h1>
          <p className="font-grandslang-italic text-2xl md:text-3xl text-lavender-mist/80">
            with AI DLP
          </p>
          <p className="font-whyte-mono text-xs md:text-sm text-steel tracking-[0.2em] uppercase pt-2">
            MIDNIGHT TERMINAL · VIOLET SIGNAL BEACONS
          </p>
        </div>

        {/* Console log window */}
        <div className="w-80 md:w-[520px] h-32 dope-card p-4 text-left overflow-hidden text-xs font-whyte-mono text-soft-white/80 flex flex-col justify-end">
          {BOOT_MESSAGES.slice(0, logIndex + 1).map((msg, i) => (
            <div key={i} className="truncate">
              <span className="text-signal-violet mr-1">›</span> {msg}
            </div>
          ))}
        </div>

        {/* Progress bar or Enter System button */}
        {!isReady ? (
          <div className="flex flex-col items-center space-y-2">
            <BootProgressBar progress={progress} />
            <span className="text-xs font-whyte-mono text-steel tracking-[0.15em] uppercase">
              BOOTING TERMINAL... {progress}%
            </span>
          </div>
        ) : (
          <motion.button
            initial={{ scale: 0.96, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleEnterSystem}
            className="px-8 py-3.5 bg-signal-violet text-near-black font-whyte text-sm tracking-wider uppercase font-semibold rounded-full border border-signal-violet flex items-center space-x-3 cursor-pointer violet-glow hover:bg-lavender-mist transition-all"
          >
            <span>ENTER SYSTEM</span>
            <ArrowRight className="w-4 h-4" />
          </motion.button>
        )}
      </div>

      {/* Footer coordinate signature */}
      <div className="text-xs font-whyte-mono text-steel z-10 tracking-[0.18em] uppercase flex items-center space-x-2">
        <span>+ 37.7749° N, 122.4194° W</span>
        <span>·</span>
        <span>FLY DIRECT</span>
        <span>·</span>
        <span>SECURE WEB GATEWAY</span>
      </div>
    </motion.div>
  );
};
