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

// Lightweight 60fps falling sakura petal definition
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

  // 1. Smooth, lag-free boot progress: reaches 100% in ~1.5s
  useEffect(() => {
    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(timer);
          setIsReady(true);
          return 100;
        }
        // Accelerate smoothly
        const step = prev < 40 ? 4 : prev < 85 ? 5 : 3;
        return Math.min(100, prev + step);
      });
    }, 45);

    return () => clearInterval(timer);
  }, []);

  // 2. Trigger the sequential 3D pop-out animation once boot hits 100%
  useEffect(() => {
    if (isReady && !isPoppingOut) {
      // Short pause at 100% so the user registers completion, then trigger pop-out
      const readyTimer = setTimeout(() => {
        triggerPopOutSequence();
      }, 350);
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

    // After all layers have popped out sequentially (~1.5s total), enter the desktop
    const exitTimer = setTimeout(() => {
      soundManager.playBootChime();
      onComplete();
    }, 1500);

    return () => clearTimeout(exitTimer);
  };

  const handleSkip = () => {
    soundManager.unlockAudio();
    onComplete();
  };

  // Keyboard shortcut: ESC skips immediately without delay; Enter/Space confirms entry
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

  // 3. Lightweight, lag-free Sakura Petals Particle Engine (Canvas 60fps)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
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
      "rgba(255, 183, 197, 0.85)", // delicate sakura pink
      "rgba(244, 114, 182, 0.80)", // vivid cherry blossom
      "rgba(253, 164, 175, 0.75)", // rose dawn
      "rgba(254, 205, 211, 0.90)", // pale blossom petal
      "rgba(255, 230, 235, 0.70)", // pure white-pink petal
    ];

    // Seed 40 gentle petals
    const petalCount = 42;
    petalsRef.current = Array.from({ length: petalCount }).map(() => ({
      x: Math.random() * width,
      y: Math.random() * height - height * 0.2,
      size: Math.random() * 8 + 6,
      speedX: -(Math.random() * 1.5 + 0.8), // blowing left matching samurai cape
      speedY: Math.random() * 1.2 + 0.9, // drifting downward
      rotation: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.04,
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

        // If popping out, petals accelerate forward toward the camera!
        const accel = popping ? 3.2 : 1.0;
        p.x += p.speedX * accel;
        p.y += p.speedY * accel;
        p.rotation += p.rotSpeed * accel;
        p.flip += p.flipSpeed * accel;

        if (popping) {
          p.size = Math.min(35, p.size * 1.02); // expanding towards the camera
        }

        // Wrap around smoothly
        if (p.x < -40) p.x = width + 20;
        if (p.y > height + 40) {
          p.y = -20;
          p.x = Math.random() * width;
        }

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.scale(Math.cos(p.flip), 1);

        // Draw curved sakura petal shape
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(
          p.size * 0.5,
          -p.size * 0.5,
          p.size,
          -p.size * 0.2,
          p.size,
          p.size * 0.3
        );
        ctx.bezierCurveTo(
          p.size * 0.8,
          p.size * 0.8,
          p.size * 0.2,
          p.size * 0.9,
          0,
          p.size * 0.6
        );
        ctx.bezierCurveTo(
          -p.size * 0.2,
          p.size * 0.9,
          -p.size * 0.8,
          p.size * 0.8,
          -p.size,
          p.size * 0.3
        );
        ctx.bezierCurveTo(
          -p.size,
          -p.size * 0.2,
          -p.size * 0.5,
          -p.size * 0.5,
          0,
          0
        );

        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.opacity;
        ctx.shadowColor = "rgba(244, 114, 182, 0.4)";
        ctx.shadowBlur = 6;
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
      transition={{ duration: 0.6, ease: "easeInOut" }}
      className="fixed inset-0 z-[99999] overflow-hidden select-none pointer-events-auto flex flex-col justify-between"
      style={{
        perspective: "1200px",
        transformStyle: "preserve-3d",
      }}
    >
      {/* =========================================================================
          LAYER 0: High-Resolution Base Scene (Japan Samurai Dawn)
          ========================================================================= */}
      <motion.div
        className="absolute inset-0 w-full h-full pointer-events-none"
        animate={
          isPoppingOut
            ? {
                scale: 1.05,
                filter: "brightness(0.9) blur(1px)",
                transition: { duration: 1.4, ease: "easeOut" },
              }
            : {
                scale: [1, 1.015, 1],
                transition: { duration: 12, repeat: Infinity, ease: "easeInOut" },
              }
        }
      >
        <img
          src="/boot/japan-samurai-sunrise.webp"
          alt="Temple OS Japanese Dawn with Samurai and Mount Fuji"
          className="w-full h-full object-cover object-center"
        />
      </motion.div>

      {/* =========================================================================
          LAYER 1: The Golden Sun & Radiant Dawn Sunburst
          Positioned over sunrise horizon (x ~75%, y ~48%)
          Pops out 1st in sequence (Delay: 0ms)
          ========================================================================= */}
      <motion.div
        className="absolute inset-0 pointer-events-none"
        initial={{ opacity: 0.65, scale: 1 }}
        animate={
          isPoppingOut
            ? {
                scale: 1.55,
                opacity: [0.7, 1, 0.3],
                filter: [
                  "drop-shadow(0 0 20px rgba(255,210,125,0.6))",
                  "drop-shadow(0 0 60px rgba(255,210,125,1))",
                  "drop-shadow(0 0 100px rgba(255,230,160,0.8))",
                ],
                transition: {
                  duration: 1.2,
                  ease: [0.22, 1, 0.36, 1],
                },
              }
            : {
                opacity: [0.55, 0.75, 0.55],
                transition: { duration: 4, repeat: Infinity, ease: "easeInOut" },
              }
        }
        style={{
          transformOrigin: "75% 48%",
        }}
      >
        {/* Radiant golden sunburst core */}
        <div
          className="absolute w-[60vw] h-[60vw] max-w-[900px] max-h-[900px] -translate-x-1/2 -translate-y-1/2 rounded-full pointer-events-none"
          style={{
            left: "75%",
            top: "48%",
            background:
              "radial-gradient(circle, rgba(255,225,140,0.75) 0%, rgba(251,146,60,0.35) 30%, rgba(225,29,72,0.1) 55%, transparent 75%)",
            mixBlendMode: "screen",
          }}
        />
        {/* Subtle rotating morning god rays */}
        <div
          className="absolute w-[80vw] h-[80vw] max-w-[1200px] max-h-[1200px] -translate-x-1/2 -translate-y-1/2 rounded-full pointer-events-none opacity-40 animate-spin"
          style={{
            left: "75%",
            top: "48%",
            animationDuration: "60s",
            background:
              "conic-gradient(from 0deg, transparent 0deg, rgba(255,220,130,0.2) 20deg, transparent 40deg, rgba(255,220,130,0.25) 80deg, transparent 100deg, rgba(255,220,130,0.2) 160deg, transparent 190deg, rgba(255,220,130,0.3) 240deg, transparent 270deg)",
            mixBlendMode: "screen",
          }}
        />
      </motion.div>

      {/* =========================================================================
          LAYER 2: Mount Fuji (Snow-Capped Peak & Slope)
          Pops out 2nd in sequence (Delay: 180ms)
          ========================================================================= */}
      <motion.div
        className="absolute inset-0 pointer-events-none will-change-transform"
        initial={{ scale: 1, y: 0, opacity: 1 }}
        animate={
          isPoppingOut
            ? {
                scale: 1.22,
                y: -18,
                filter:
                  "drop-shadow(0 25px 35px rgba(0,0,0,0.85)) drop-shadow(0 0 25px rgba(255,240,225,0.4))",
                transition: {
                  delay: 0.18,
                  duration: 1.1,
                  ease: [0.16, 1, 0.3, 1],
                },
              }
            : {}
        }
        style={{
          transformOrigin: "30% 28%",
        }}
      >
        <img
          src="/boot/layer-fuji.png"
          alt="Mount Fuji Layer"
          className="w-full h-full object-cover object-center"
        />
      </motion.div>

      {/* =========================================================================
          LAYER 3: Pagoda Temple & Valley Village
          Pops out 3rd in sequence (Delay: 360ms)
          ========================================================================= */}
      <motion.div
        className="absolute inset-0 pointer-events-none will-change-transform"
        initial={{ scale: 1, y: 0, opacity: 1 }}
        animate={
          isPoppingOut
            ? {
                scale: 1.34,
                y: -24,
                filter:
                  "drop-shadow(0 30px 45px rgba(0,0,0,0.9)) drop-shadow(0 0 25px rgba(255,210,125,0.5))",
                transition: {
                  delay: 0.36,
                  duration: 1.1,
                  ease: [0.16, 1, 0.3, 1],
                },
              }
            : {}
        }
        style={{
          transformOrigin: "31% 52%",
        }}
      >
        <img
          src="/boot/layer-pagoda.png"
          alt="Pagoda Temple Layer"
          className="w-full h-full object-cover object-center"
        />
      </motion.div>

      {/* =========================================================================
          LAYER 4: Blooming Sakura Tree Branches & Blossoms (Top Right)
          Pops out 4th in sequence (Delay: 540ms)
          ========================================================================= */}
      <motion.div
        className="absolute inset-0 pointer-events-none will-change-transform"
        initial={{ scale: 1, rotate: 0, opacity: 1 }}
        animate={
          isPoppingOut
            ? {
                scale: 1.42,
                rotate: -2.5,
                filter:
                  "drop-shadow(0 35px 50px rgba(0,0,0,0.92)) drop-shadow(0 0 35px rgba(244,114,182,0.65))",
                transition: {
                  delay: 0.54,
                  duration: 1.1,
                  ease: [0.16, 1, 0.3, 1],
                },
              }
            : {}
        }
        style={{
          transformOrigin: "86% 16%",
        }}
      >
        <img
          src="/boot/layer-sakura-tree.png"
          alt="Sakura Cherry Blossom Tree Layer"
          className="w-full h-full object-cover object-center"
        />
      </motion.div>

      {/* =========================================================================
          LAYER 5: Armored Samurai Warrior on Cliff Edge (Right Foreground)
          Hero character pops out 5th in sequence (Delay: 720ms)
          ========================================================================= */}
      <motion.div
        className="absolute inset-0 pointer-events-none will-change-transform"
        initial={{ scale: 1, y: 0, opacity: 1 }}
        animate={
          isPoppingOut
            ? {
                scale: 1.55,
                y: -30,
                filter:
                  "drop-shadow(0 45px 65px rgba(0,0,0,0.98)) drop-shadow(0 0 40px rgba(255,210,125,0.75)) drop-shadow(0 0 15px rgba(244,114,182,0.5))",
                transition: {
                  delay: 0.72,
                  duration: 1.15,
                  ease: [0.16, 1, 0.3, 1],
                },
              }
            : {}
        }
        style={{
          transformOrigin: "85% 65%",
        }}
      >
        <img
          src="/boot/layer-samurai.png"
          alt="Samurai Warrior on Cliff Layer"
          className="w-full h-full object-cover object-center"
        />
      </motion.div>

      {/* =========================================================================
          LAYER 6: 60fps Drifting Sakura Petals Canvas (Cherry Blossom Blizzard)
          Accelerates forward toward the viewer during pop-out
          ========================================================================= */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none z-10"
      />

      {/* =========================================================================
          LAYER 7: Translucent 70% Japanese Theme Overlay & Minimalist UI
          Pure Zen beauty: NO terminal clutter, NO diagnostic info, NO blue tones
          ========================================================================= */}
      {/* Top Header Bar */}
      <header className="w-full px-4 sm:px-8 pt-4 sm:pt-6 flex items-center justify-between z-20">
        <div className="flex items-center space-x-3 px-4 py-2 rounded-full border border-[rgba(255,210,125,0.25)] bg-[rgba(20,12,18,0.70)] backdrop-blur-md shadow-[0_8px_24px_rgba(0,0,0,0.4)]">
          <span className="text-base drop-shadow-[0_0_8px_rgba(244,114,182,0.8)]">
            🌸
          </span>
          <span className="font-whyte font-bold text-xs tracking-wider text-[#F8F4EC]">
            TEMPLE<span className="text-[#ffd27d]">.OS</span>
          </span>
          <span className="text-[10px] text-[#ffd27d]/80 tracking-widest hidden sm:inline font-whyte-mono">
            · 桜の夜明け
          </span>
        </div>

        <div className="flex items-center space-x-2.5">
          <button
            onClick={() => {
              soundManager.playClick();
              toggleMute();
            }}
            className="flex items-center space-x-1.5 px-3.5 py-1.5 rounded-full border border-[rgba(255,210,125,0.25)] bg-[rgba(20,12,18,0.70)] hover:border-[#ffd27d] hover:text-[#ffd27d] transition-all text-[11px] font-whyte text-[#F8F4EC] backdrop-blur-md shadow-[0_8px_24px_rgba(0,0,0,0.4)] cursor-pointer"
          >
            {isMuted ? (
              <VolumeX className="w-3.5 h-3.5 text-[#fb7185]" />
            ) : (
              <Volume2 className="w-3.5 h-3.5 text-[#ffd27d]" />
            )}
            <span>{isMuted ? "MUTED" : "SOUND ON"}</span>
          </button>

          <button
            onClick={handleSkip}
            className="px-4 py-1.5 rounded-full border border-[rgba(255,210,125,0.25)] bg-[rgba(20,12,18,0.70)] hover:border-[#ffd27d] hover:text-[#ffd27d] transition-all text-[11px] font-whyte text-[#F8F4EC] font-semibold backdrop-blur-md shadow-[0_8px_24px_rgba(0,0,0,0.4)] cursor-pointer"
          >
            SKIP (ESC)
          </button>
        </div>
      </header>

      {/* Center 70% Translucent Zen Glass Card */}
      <AnimatePresence>
        {!isPoppingOut && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{
              opacity: 0,
              scale: 0.94,
              y: -15,
              transition: { duration: 0.45, ease: "easeInOut" },
            }}
            className="my-auto mx-auto max-w-lg w-full px-4 z-20"
          >
            <div
              className="relative rounded-[28px] p-6 sm:p-8 flex flex-col items-center space-y-6 text-center border border-[rgba(255,210,125,0.30)] shadow-[0_24px_60px_rgba(0,0,0,0.65),inset_0_1px_2px_rgba(255,210,125,0.35)] backdrop-blur-xl overflow-hidden"
              style={{
                // Exactly 70% translucent Japanese lacquer smoked glass
                background: "rgba(20, 12, 18, 0.70)",
              }}
            >
              {/* Soft sakura glow in card corner */}
              <div
                className="absolute -top-16 -right-16 w-48 h-48 pointer-events-none rounded-full opacity-30"
                style={{
                  background:
                    "radial-gradient(circle, #f472b6 0%, transparent 70%)",
                }}
              />
              <div
                className="absolute -bottom-16 -left-16 w-48 h-48 pointer-events-none rounded-full opacity-25"
                style={{
                  background:
                    "radial-gradient(circle, #ffd27d 0%, transparent 70%)",
                }}
              />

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
                <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#ffd27d] drop-shadow-[0_0_24px_rgba(255,210,125,0.45)]">
                  TEMPLE<span className="text-[#fff4dc]">.OS</span>
                </h1>
                <p className="font-whyte-mono text-[10px] sm:text-xs text-[#ffd27d]/85 tracking-[0.22em] uppercase pt-1">
                  KYOTO 35.65° N · SHINOBI RUNTIME
                </p>
              </div>

              {/* Minimalist Sakura Progress Bar */}
              <div className="flex flex-col items-center space-y-3.5 w-full relative z-10">
                <BootProgressBar progress={progress} />

                {!isReady ? (
                  <div className="flex items-center space-x-2 text-xs font-whyte-mono text-[#ffd27d]/90 tracking-[0.18em] uppercase">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#f472b6] animate-pulse shadow-[0_0_8px_#f472b6]" />
                    <span>SYSTEM INITIALIZING... {progress}%</span>
                  </div>
                ) : (
                  <motion.button
                    initial={{ scale: 0.95, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    whileHover={{ scale: 1.04 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={triggerPopOutSequence}
                    className="px-8 py-3 bg-gradient-to-r from-[#ffd27d] via-[#ffe099] to-[#ffd27d] text-[#1a1308] font-whyte text-xs tracking-wider uppercase font-bold rounded-full border border-[#ffe099] flex items-center space-x-2.5 cursor-pointer shadow-[0_0_24px_rgba(255,210,125,0.7)] transition-all"
                  >
                    <Sparkles className="w-4 h-4 text-[#1a1308]" />
                    <span>ENTER TEMPLE.OS</span>
                    <ArrowRight className="w-4 h-4" />
                  </motion.button>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom Minimalist Zen Location Badge */}
      <footer className="w-full px-4 sm:px-8 pb-4 sm:pb-6 flex justify-center z-20">
        <div className="text-[10px] sm:text-xs font-whyte-mono text-[#ffd27d]/80 tracking-[0.22em] uppercase flex items-center space-x-2 bg-[rgba(20,12,18,0.70)] backdrop-blur-md px-5 py-2 rounded-full border border-[rgba(255,210,125,0.25)] shadow-[0_8px_24px_rgba(0,0,0,0.4)]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#f472b6] animate-pulse shadow-[0_0_6px_#f472b6]" />
          <span>KYOTO · 35.65° N, 139.74° E · SECURE JAPANESE RUNTIME</span>
        </div>
      </footer>
    </motion.div>
  );
};
