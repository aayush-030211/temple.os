"use client";

import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { BootProgressBar } from "./BootProgressBar";
import { soundManager } from "@/lib/sound";
import { useSystemStore } from "@/stores/useSystemStore";
import { Volume2, VolumeX, Sparkles, ArrowRight } from "lucide-react";

interface BootLoaderProps {
  onComplete: () => void;
}

interface Petal {
  x: number;
  y: number;
  size: number;
  speedX: number;
  speedY: number;
  rotation: number;
  rotSpeed: number;
  opacity: number;
  flip: number;
  flipSpeed: number;
  color: string;
}

export const BootLoader: React.FC<BootLoaderProps> = ({ onComplete }) => {
  const [progress, setProgress] = useState(0);
  const [isReady, setIsReady] = useState(false);
  const [isPoppingOut, setIsPoppingOut] = useState(false);
  const { isMuted, toggleMute } = useSystemStore();

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const petalsRef = useRef<Petal[]>([]);
  const animFrameRef = useRef<number | null>(null);
  const isPoppingOutRef = useRef(false);
  isPoppingOutRef.current = isPoppingOut;

  // 1. Smooth, lag-free boot progress: reaches 100% in ~1.4s
  useEffect(() => {
    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(timer);
          setIsReady(true);
          return 100;
        }
        const step = prev < 50 ? 5 : prev < 85 ? 6 : 4;
        return Math.min(100, prev + step);
      });
    }, 45);

    return () => clearInterval(timer);
  }, []);

  // 2. Trigger the sequential pop-out sequence when ready
  useEffect(() => {
    if (isReady && !isPoppingOut) {
      const readyTimer = setTimeout(() => {
        triggerPopOutSequence();
      }, 300);
      return () => clearTimeout(readyTimer);
    }
  }, [isReady]);

  const triggerPopOutSequence = () => {
    if (isPoppingOut) return;
    setIsPoppingOut(true);

    try {
      soundManager.unlockAudio();
      soundManager.playWisdomChime();
    } catch {}

    // Complete smooth transition into desktop after 1.25s
    const exitTimer = setTimeout(() => {
      soundManager.playBootChime();
      onComplete();
    }, 1250);

    return () => clearTimeout(exitTimer);
  };

  const handleSkip = () => {
    soundManager.unlockAudio();
    onComplete();
  };

  // Keyboard shortcut: ESC skips immediately without delay; Enter/Space confirms
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        handleSkip();
      } else if ((e.key === "Enter" || e.key === " ") && isReady) {
        triggerPopOutSequence();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isReady, isPoppingOut]);

  // 3. Ultra-lightweight, 60fps locked Sakura Petals Engine (zero shadowBlur, pure GPU friendly)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener("resize", handleResize);

    const COLORS = [
      "rgba(255, 183, 197, 0.85)",
      "rgba(244, 114, 182, 0.80)",
      "rgba(253, 164, 175, 0.85)",
      "rgba(255, 220, 228, 0.90)",
    ];

    // Refined petal count for buttery smooth 60fps performance
    const petalCount = 28;
    petalsRef.current = Array.from({ length: petalCount }).map(() => ({
      x: Math.random() * width,
      y: Math.random() * height - height * 0.1,
      size: Math.random() * 6 + 6,
      speedX: -(Math.random() * 1.4 + 0.8),
      speedY: Math.random() * 1.1 + 0.8,
      rotation: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.03,
      opacity: Math.random() * 0.4 + 0.6,
      flip: Math.random() * Math.PI,
      flipSpeed: Math.random() * 0.03 + 0.015,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
    }));

    const render = () => {
      ctx.clearRect(0, 0, width, height);
      const popping = isPoppingOutRef.current;
      const petals = petalsRef.current;

      for (let i = 0; i < petals.length; i++) {
        const p = petals[i];
        const accel = popping ? 2.8 : 1.0;

        p.x += p.speedX * accel;
        p.y += p.speedY * accel;
        p.rotation += p.rotSpeed * accel;
        p.flip += p.flipSpeed * accel;

        if (popping) {
          p.size = Math.min(28, p.size * 1.02);
        }

        if (p.x < -30) p.x = width + 20;
        if (p.y > height + 30) {
          p.y = -20;
          p.x = Math.random() * width;
        }

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.scale(Math.cos(p.flip), 1);

        // Simple elegant petal path without expensive shadow blurs
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(p.size * 0.6, -p.size * 0.4, p.size, 0);
        ctx.quadraticCurveTo(p.size * 0.6, p.size * 0.6, 0, 0);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.opacity;
        ctx.fill();
        ctx.restore();
      }

      animFrameRef.current = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener("resize", handleResize);
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
      }
    };
  }, []);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.5, ease: "easeInOut" }}
      className="fixed inset-0 z-[99999] overflow-hidden select-none pointer-events-auto flex flex-col justify-between"
      style={{
        perspective: "1200px",
      }}
    >
      {/* =========================================================================
          STAGE: High-Resolution Japanese Dawn Scene with Clean 3D Layers
          Pure GPU transform (translate3d/scale) with ZERO heavy multi-drop-shadows
          ========================================================================= */}
      <div className="absolute inset-0 w-full h-full pointer-events-none overflow-hidden">
        {/* Base Layer: Sky, Mt. Fuji & Valley Horizon */}
        <motion.div
          className="absolute inset-0 w-full h-full will-change-transform"
          initial={{ scale: 1 }}
          animate={
            isPoppingOut
              ? {
                  scale: 1.06,
                  transition: { duration: 1.2, ease: [0.16, 1, 0.3, 1] },
                }
              : {
                  scale: [1, 1.01, 1],
                  transition: { duration: 14, repeat: Infinity, ease: "easeInOut" },
                }
          }
        >
          <img
            src="/boot/japan-samurai-sunrise.webp"
            alt="Japanese Dawn Landscape"
            className="w-full h-full object-cover object-center"
          />
        </motion.div>

        {/* Object 1: Sunrise Golden Radiance (Smooth warm bloom, zero spinning lag) */}
        <motion.div
          className="absolute inset-0 pointer-events-none will-change-transform"
          initial={{ opacity: 0.5, scale: 1 }}
          animate={
            isPoppingOut
              ? {
                  scale: 1.4,
                  opacity: [0.5, 0.9, 0.2],
                  transition: { duration: 1.0, ease: [0.16, 1, 0.3, 1] },
                }
              : {
                  opacity: [0.45, 0.65, 0.45],
                  transition: { duration: 5, repeat: Infinity, ease: "easeInOut" },
                }
          }
          style={{ transformOrigin: "75% 48%" }}
        >
          <div
            className="absolute w-[50vw] h-[50vw] max-w-[700px] max-h-[700px] -translate-x-1/2 -translate-y-1/2 rounded-full pointer-events-none"
            style={{
              left: "75%",
              top: "48%",
              background:
                "radial-gradient(circle, rgba(255,225,140,0.6) 0%, rgba(251,146,60,0.25) 35%, transparent 70%)",
            }}
          />
        </motion.div>

        {/* Object 2: Mount Fuji Layer (Pops out in 3D depth, 150ms delay) */}
        <motion.div
          className="absolute inset-0 pointer-events-none will-change-transform"
          initial={{ scale: 1, y: 0 }}
          animate={
            isPoppingOut
              ? {
                  scale: 1.15,
                  y: -12,
                  transition: {
                    delay: 0.15,
                    duration: 0.95,
                    ease: [0.16, 1, 0.3, 1],
                  },
                }
              : {}
          }
          style={{ transformOrigin: "30% 28%" }}
        >
          <img
            src="/boot/layer-fuji.png"
            alt="Mount Fuji"
            className="w-full h-full object-cover object-center"
          />
        </motion.div>

        {/* Object 3: Pagoda Temple & Village (Pops out from valley mist, 300ms delay) */}
        <motion.div
          className="absolute inset-0 pointer-events-none will-change-transform"
          initial={{ scale: 1, y: 0 }}
          animate={
            isPoppingOut
              ? {
                  scale: 1.25,
                  y: -16,
                  transition: {
                    delay: 0.3,
                    duration: 0.95,
                    ease: [0.16, 1, 0.3, 1],
                  },
                }
              : {}
          }
          style={{ transformOrigin: "31% 52%" }}
        >
          <img
            src="/boot/layer-pagoda.png"
            alt="Pagoda Temple"
            className="w-full h-full object-cover object-center"
          />
        </motion.div>

        {/* Object 4: Sakura Tree Branches & Blossoms (Pops out from top right, 450ms delay) */}
        <motion.div
          className="absolute inset-0 pointer-events-none will-change-transform"
          initial={{ scale: 1, rotate: 0 }}
          animate={
            isPoppingOut
              ? {
                  scale: 1.3,
                  rotate: -1.5,
                  transition: {
                    delay: 0.45,
                    duration: 0.95,
                    ease: [0.16, 1, 0.3, 1],
                  },
                }
              : {}
          }
          style={{ transformOrigin: "86% 16%" }}
        >
          <img
            src="/boot/layer-sakura-tree.png"
            alt="Sakura Tree"
            className="w-full h-full object-cover object-center"
          />
        </motion.div>

        {/* Object 5: Armored Samurai Warrior on Cliff (Hero pop-out, 600ms delay) */}
        <motion.div
          className="absolute inset-0 pointer-events-none will-change-transform"
          initial={{ scale: 1, y: 0 }}
          animate={
            isPoppingOut
              ? {
                  scale: 1.38,
                  y: -20,
                  transition: {
                    delay: 0.6,
                    duration: 1.0,
                    ease: [0.16, 1, 0.3, 1],
                  },
                }
              : {}
          }
          style={{ transformOrigin: "85% 65%" }}
        >
          <img
            src="/boot/layer-samurai.png"
            alt="Samurai on Cliff"
            className="w-full h-full object-cover object-center"
          />
        </motion.div>
      </div>

      {/* 60fps Floating Sakura Petals Canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none z-10"
      />

      {/* =========================================================================
          CLEAN ZEN MINIMALIST UI (Zero Clutter, 70% Translucent Glass)
          ========================================================================= */}
      {/* Top Navigation: Clean and Minimal */}
      <header className="w-full px-5 sm:px-8 pt-5 flex items-center justify-between z-20">
        <div className="flex items-center space-x-2.5 px-3.5 py-1.5 rounded-full border border-[rgba(255,210,125,0.25)] bg-[rgba(16,12,16,0.65)] backdrop-blur-md">
          <span className="text-sm">🌸</span>
          <span className="font-whyte font-bold text-xs tracking-wider text-[#F8F4EC]">
            TEMPLE<span className="text-[#ffd27d]">.OS</span>
          </span>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => {
              soundManager.playClick();
              toggleMute();
            }}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-full border border-[rgba(255,210,125,0.25)] bg-[rgba(16,12,16,0.65)] hover:border-[#ffd27d] hover:text-[#ffd27d] transition-all text-[11px] font-whyte text-[#F8F4EC] backdrop-blur-md cursor-pointer"
          >
            {isMuted ? (
              <VolumeX className="w-3.5 h-3.5 text-[#fb7185]" />
            ) : (
              <Volume2 className="w-3.5 h-3.5 text-[#ffd27d]" />
            )}
            <span>{isMuted ? "MUTED" : "SOUND"}</span>
          </button>

          <button
            onClick={handleSkip}
            className="px-3.5 py-1.5 rounded-full border border-[rgba(255,210,125,0.25)] bg-[rgba(16,12,16,0.65)] hover:border-[#ffd27d] hover:text-[#ffd27d] transition-all text-[11px] font-whyte text-[#F8F4EC] font-semibold backdrop-blur-md cursor-pointer"
          >
            SKIP (ESC)
          </button>
        </div>
      </header>

      {/* Center 70% Translucent Zen Glass Card: Uncluttered & Refined */}
      <AnimatePresence>
        {!isPoppingOut && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{
              opacity: 0,
              scale: 0.96,
              y: -10,
              transition: { duration: 0.35, ease: "easeInOut" },
            }}
            className="my-auto mx-auto max-w-md w-full px-4 z-20"
          >
            <div
              className="relative rounded-[24px] p-6 sm:p-7 flex flex-col items-center space-y-5 text-center border border-[rgba(255,210,125,0.25)] shadow-[0_20px_50px_rgba(0,0,0,0.6)] backdrop-blur-md overflow-hidden"
              style={{
                // Exactly 70% translucent Japanese lacquer smoked glass
                background: "rgba(16, 12, 16, 0.70)",
              }}
            >
              {/* Calligraphy & Brand Title */}
              <div className="space-y-1 relative z-10">
                <div
                  className="text-2xl sm:text-3xl font-light text-[#F8F4EC] tracking-[0.25em]"
                  style={{
                    fontFamily:
                      '"Hiragino Mincho ProN", "Yu Mincho", YuMincho, "Noto Serif JP", serif',
                  }}
                >
                  天守生長 · 桜の夜明け
                </div>
                <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#ffd27d]">
                  TEMPLE<span className="text-[#fff4dc]">.OS</span>
                </h1>
                <p className="font-whyte-mono text-[10px] sm:text-xs text-[#ffd27d]/80 tracking-[0.2em] uppercase pt-0.5">
                  KYOTO 35.65° N · SHINOBI RUNTIME
                </p>
              </div>

              {/* Minimalist Sakura Progress Bar */}
              <div className="flex flex-col items-center space-y-3 w-full relative z-10">
                <BootProgressBar progress={progress} />

                {!isReady ? (
                  <div className="flex items-center space-x-2 text-xs font-whyte-mono text-[#ffd27d]/85 tracking-[0.16em] uppercase">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#f472b6] animate-pulse" />
                    <span>STARTING SYSTEM... {progress}%</span>
                  </div>
                ) : (
                  <motion.button
                    initial={{ scale: 0.95, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={triggerPopOutSequence}
                    className="px-7 py-2.5 bg-gradient-to-r from-[#ffd27d] via-[#ffe099] to-[#ffd27d] text-[#1a1308] font-whyte text-xs tracking-wider uppercase font-bold rounded-full border border-[#ffe099] flex items-center space-x-2 cursor-pointer shadow-[0_0_20px_rgba(255,210,125,0.6)] transition-all"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#1a1308]" />
                    <span>ENTER TEMPLE.OS</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </motion.button>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Spacer to balance vertical alignment */}
      <div className="w-full pb-6 z-20" />
    </motion.div>
  );
};
