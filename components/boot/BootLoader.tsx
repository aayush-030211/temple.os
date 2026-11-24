"use client";

import React, { useState, useEffect, useRef } from "react";
import { motion, type TargetAndTransition } from "framer-motion";
import { soundManager } from "@/lib/sound";
import { useSystemStore } from "@/stores/useSystemStore";
import { Volume2, VolumeX, Sparkles, ArrowRight } from "lucide-react";

interface BootLoaderProps {
  onComplete: () => void;
}

export const BootLoader: React.FC<BootLoaderProps> = ({ onComplete }) => {
  const [progressDisplay, setProgressDisplay] = useState(0);
  const [isReady, setIsReady] = useState(false);
  const [isExiting, setIsExiting] = useState(false);
  const { isMuted, toggleMute } = useSystemStore();

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const isExitingRef = useRef(false);
  isExitingRef.current = isExiting;

  // 1. Butter-smooth 60fps LERP Progress Engine (Reaches 100% in ~1.3s)
  useEffect(() => {
    let current = 0;
    const target = 100;
    const startTime = performance.now();
    const duration = 1300;

    const updateProgress = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      // Silky smooth cubic ease-out deceleration
      const ease = 1 - Math.pow(1 - t, 3);
      current = Math.round(ease * target);
      setProgressDisplay(current);

      if (t < 1) {
        requestAnimationFrame(updateProgress);
      } else {
        setProgressDisplay(100);
        setIsReady(true);
      }
    };

    const handle = requestAnimationFrame(updateProgress);
    return () => cancelAnimationFrame(handle);
  }, []);

  // 2. Trigger the staggered jump-and-slide-down sequence once 100% is reached
  useEffect(() => {
    if (isReady && !isExiting) {
      const timer = setTimeout(() => {
        triggerExitSequence();
      }, 250);
      return () => clearTimeout(timer);
    }
  }, [isReady, isExiting]);

  const triggerExitSequence = () => {
    if (isExitingRef.current) return;
    setIsExiting(true);

    try {
      soundManager.unlockAudio();
      soundManager.playWisdomChime();
      setTimeout(() => {
        soundManager.playWindowOpen();
      }, 510);
    } catch {}

    // Once all components have sequentially jumped and slid down smoothly, enter the OS
    setTimeout(() => {
      soundManager.playBootChime();
      onComplete();
    }, 1750);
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
        triggerExitSequence();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isReady]);

  // 3. Ultra-smooth Sakura Petals Canvas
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
      "rgba(255, 183, 197, 0.90)",
      "rgba(244, 114, 182, 0.85)",
      "rgba(253, 164, 175, 0.88)",
      "rgba(255, 225, 230, 0.92)",
    ];

    const petalCount = 24;
    const petals = Array.from({ length: petalCount }).map(() => ({
      x: Math.random() * width,
      y: Math.random() * height - height * 0.1,
      size: Math.random() * 5 + 6,
      vx: -(Math.random() * 1.4 + 0.8),
      vy: Math.random() * 1.1 + 0.7,
      rotation: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.03,
      flip: Math.random() * Math.PI,
      vFlip: Math.random() * 0.03 + 0.015,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
    }));

    let currentAccelY = 1.0;

    const render = () => {
      ctx.clearRect(0, 0, width, height);
      const exiting = isExitingRef.current;
      const targetAccelY = exiting ? 4.2 : 1.0;
      currentAccelY += (targetAccelY - currentAccelY) * 0.08;

      for (let i = 0; i < petals.length; i++) {
        const p = petals[i];
        p.x += p.vx;
        p.y += p.vy * currentAccelY;
        p.rotation += p.vRot * 1.5;
        p.flip += p.vFlip * 1.5;

        if (!exiting) {
          if (p.x < -40) p.x = width + 20;
          if (p.y > height + 40) {
            p.y = -20;
            p.x = Math.random() * width;
          }
        }

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.scale(Math.cos(p.flip), 1);

        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(p.size * 0.6, -p.size * 0.4, p.size, 0);
        ctx.quadraticCurveTo(p.size * 0.6, p.size * 0.6, 0, 0);
        ctx.fillStyle = p.color;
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

  // Shared reusable helper for pure GPU jump-and-slide-down animation with natural physics
  const jumpAndSlideDown = (delayMs: number): { animate: TargetAndTransition } => ({
    animate: isExiting
      ? {
          y: [0, -36, 1250],
          opacity: [1, 1, 0],
          scale: [1, 1.015, 0.98],
          transition: {
            delay: delayMs / 1000,
            y: {
              duration: 1.05,
              times: [0, 0.22, 1],
              ease: ["easeOut", "easeIn"],
            },
            scale: {
              duration: 1.05,
              times: [0, 0.22, 1],
              ease: ["easeOut", "easeIn"],
            },
            opacity: {
              duration: 1.05,
              times: [0, 0.75, 1],
              ease: ["linear", "easeIn"],
            },
          },
        }
      : { y: 0, opacity: 1, scale: 1 },
  });

  return (
    <div
      className="fixed inset-0 z-[99999] overflow-hidden select-none pointer-events-auto flex flex-col justify-between"
      style={{
        background: "transparent",
      }}
    >
      {/* =========================================================================
          COMPONENT 6 (Backdrop): Japanese Dawn Samurai Landscape
          Jumps up and slides down 6th in sequence (Delay: 755ms)
          ========================================================================= */}
      <motion.div
        className="absolute inset-0 w-full h-full pointer-events-none will-change-transform"
        {...jumpAndSlideDown(755)}
      >
        <img
          src="/boot/japan-samurai-sunrise.webp"
          alt="Temple OS Japanese Dawn Samurai Landscape"
          className="w-full h-full object-cover object-center"
        />
        {/* Subtle warm sunrise radial glow */}
        <div
          className="absolute inset-0 pointer-events-none opacity-40"
          style={{
            background:
              "radial-gradient(circle at 75% 48%, rgba(255,210,125,0.45) 0%, transparent 60%)",
          }}
        />
      </motion.div>

      {/* =========================================================================
          COMPONENT 5 (Petals): Falling Sakura Petals Canvas
          Jumps up and plunges down 5th in sequence (Delay: 580ms)
          ========================================================================= */}
      <motion.div
        className="absolute inset-0 w-full h-full pointer-events-none z-10 will-change-transform"
        {...jumpAndSlideDown(580)}
      >
        <canvas ref={canvasRef} className="w-full h-full" />
      </motion.div>

      {/* =========================================================================
          COMPONENT 4 (Header): Top Navigation Bar (TEMPLE.OS logo & Buttons)
          Jumps up and slides down 4th in sequence (Delay: 410ms)
          ========================================================================= */}
      <motion.header
        className="w-full px-5 sm:px-8 pt-5 flex items-center justify-between z-20 will-change-transform"
        {...jumpAndSlideDown(410)}
      >
        <div className="flex items-center space-x-2.5 px-3.5 py-1.5 rounded-full border border-[rgba(255,210,125,0.25)] bg-[rgba(16,12,16,0.70)] shadow-lg">
          <span className="text-sm">🌸</span>
          <span className="font-whyte font-bold text-xs tracking-wider text-[#F8F4EC]">
            TEMPLE<span className="text-[#ffd27d]">.OS</span>
          </span>
          <span className="text-[10px] text-[#ffd27d]/80 tracking-widest hidden sm:inline font-whyte-mono">
            · 桜の夜明け
          </span>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => {
              soundManager.playClick();
              toggleMute();
            }}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-full border border-[rgba(255,210,125,0.25)] bg-[rgba(16,12,16,0.70)] hover:border-[#ffd27d] hover:text-[#ffd27d] transition-all text-[11px] font-whyte text-[#F8F4EC] cursor-pointer"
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
            className="px-3.5 py-1.5 rounded-full border border-[rgba(255,210,125,0.25)] bg-[rgba(16,12,16,0.70)] hover:border-[#ffd27d] hover:text-[#ffd27d] transition-all text-[11px] font-whyte text-[#F8F4EC] font-semibold cursor-pointer"
          >
            SKIP (ESC)
          </button>
        </div>
      </motion.header>

      {/* =========================================================================
          CENTER SECTION: Translucent 70% Japanese Smoked Card Chassis
          Internal components jump and slide down in rapid succession!
          ========================================================================= */}
      <div className="my-auto mx-auto max-w-sm sm:max-w-md w-full px-4 z-20">
        <motion.div
          className="relative rounded-[24px] p-6 sm:p-7 flex flex-col items-center space-y-5 text-center border border-[rgba(255,210,125,0.25)] shadow-[0_20px_50px_rgba(0,0,0,0.75)] overflow-hidden will-change-transform"
          style={{
            background: "rgba(18, 12, 16, 0.70)",
          }}
          {...jumpAndSlideDown(290)} // The card chassis jumps and slides down at 290ms
        >
          {/* COMPONENT 1: Japanese Calligraphy & Title Block
              Jumps up and slides down 1st in sequence (Delay: 0ms) */}
          <motion.div
            className="space-y-1 relative z-10 will-change-transform"
            {...jumpAndSlideDown(0)}
          >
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
          </motion.div>

          {/* COMPONENT 2: Progress Bar & Status / Enter Button
              Jumps up and slides down 2nd in sequence (Delay: 145ms) */}
          <motion.div
            className="flex flex-col items-center space-y-3 w-full relative z-10 will-change-transform"
            {...jumpAndSlideDown(145)}
          >
            <div className="relative w-64 sm:w-80 flex items-center">
              <div className="w-full h-2 bg-[rgba(26,16,22,0.85)] border border-[rgba(244,114,182,0.3)] p-0.5 rounded-full relative overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#e11d48] via-[#f472b6] to-[#ffd27d] rounded-full will-change-[width]"
                  style={{ width: `${progressDisplay}%` }}
                />
              </div>
              <div
                className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 pointer-events-none text-sm will-change-[left]"
                style={{ left: `${progressDisplay}%` }}
              >
                🌸
              </div>
            </div>

            {!isReady ? (
              <div className="flex items-center space-x-2 text-xs font-whyte-mono text-[#ffd27d]/85 tracking-[0.16em] uppercase">
                <span className="w-1.5 h-1.5 rounded-full bg-[#f472b6] animate-pulse" />
                <span>STARTING SYSTEM... {progressDisplay}%</span>
              </div>
            ) : (
              <button
                onClick={triggerExitSequence}
                className="px-7 py-2.5 bg-gradient-to-r from-[#ffd27d] via-[#ffe099] to-[#ffd27d] text-[#1a1308] font-whyte text-xs tracking-wider uppercase font-bold rounded-full border border-[#ffe099] flex items-center space-x-2 cursor-pointer shadow-[0_0_20px_rgba(255,210,125,0.6)] hover:scale-105 active:scale-95 transition-transform"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#1a1308]" />
                <span>ENTER TEMPLE.OS</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </motion.div>
        </motion.div>
      </div>

      {/* Spacer to balance bottom */}
      <div className="w-full pb-6 z-20 pointer-events-none" />
    </div>
  );
};
