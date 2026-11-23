"use client";

import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { soundManager } from "@/lib/sound";
import { useSystemStore } from "@/stores/useSystemStore";
import { Volume2, VolumeX, Sparkles, ArrowRight } from "lucide-react";

interface BootLoaderProps {
  onComplete: () => void;
}

export const BootLoader: React.FC<BootLoaderProps> = ({ onComplete }) => {
  const [progressDisplay, setProgressDisplay] = useState(0);
  const [isReady, setIsReady] = useState(false);
  const [stage, setStage] = useState<"loading" | "popping" | "entering">("loading");
  const { isMuted, toggleMute } = useSystemStore();

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const stageRef = useRef(stage);
  stageRef.current = stage;

  // 1. Butter-smooth 60fps LERP Progress Engine (Reaches 100% in ~1.4s with ZERO React stutter)
  useEffect(() => {
    let current = 0;
    const target = 100;
    const startTime = performance.now();
    const duration = 1400; // 1.4 seconds smooth curve

    const updateProgress = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      // Ease out cubic: fast start, silky smooth deceleration into 100%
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

  // 2. Sequential Pop-Out Trigger at 100%
  useEffect(() => {
    if (isReady && stage === "loading") {
      const timer = setTimeout(() => {
        triggerPopOutSequence();
      }, 250);
      return () => clearTimeout(timer);
    }
  }, [isReady, stage]);

  const triggerPopOutSequence = () => {
    if (stageRef.current !== "loading") return;
    setStage("popping");

    try {
      soundManager.unlockAudio();
      soundManager.playWisdomChime();
      // Katana slash sound timed when samurai pops forward
      setTimeout(() => {
        soundManager.playWindowOpen();
      }, 450);
    } catch {}

    // Complete smooth transition into desktop after 1.35s
    setTimeout(() => {
      setStage("entering");
      soundManager.playBootChime();
      setTimeout(onComplete, 400);
    }, 1350);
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
        triggerPopOutSequence();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isReady]);

  // 3. Ultra-Smooth 60/120fps Sakura Petals Engine (Pure 2D arcs, zero blur overhead)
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

    const petalCount = 26;
    const petals = Array.from({ length: petalCount }).map(() => ({
      x: Math.random() * width,
      y: Math.random() * height - height * 0.1,
      size: Math.random() * 5 + 6,
      vx: -(Math.random() * 1.4 + 0.8), // gentle wind blowing left towards samurai
      vy: Math.random() * 1.1 + 0.7,
      rotation: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.03,
      flip: Math.random() * Math.PI,
      vFlip: Math.random() * 0.03 + 0.015,
      color: COLORS[Math.floor(Math.random() * COLORS.length)],
    }));

    const render = () => {
      ctx.clearRect(0, 0, width, height);
      const isPopping = stageRef.current === "popping";
      const accel = isPopping ? 3.0 : 1.0;

      for (let i = 0; i < petals.length; i++) {
        const p = petals[i];
        p.x += p.vx * accel;
        p.y += p.vy * accel;
        p.rotation += p.vRot * accel;
        p.flip += p.vFlip * accel;

        if (isPopping) {
          p.size = Math.min(32, p.size * 1.02); // expanding towards camera lens
        }

        if (p.x < -40) p.x = width + 20;
        if (p.y > height + 40) {
          p.y = -20;
          p.x = Math.random() * width;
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

  const isPopping = stage === "popping";
  const isEntering = stage === "entering";

  return (
    <motion.div
      initial={{ opacity: 1 }}
      animate={{ opacity: isEntering ? 0 : 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.45, ease: "easeInOut" }}
      className="fixed inset-0 z-[99999] overflow-hidden select-none pointer-events-auto flex flex-col justify-between bg-[#0a0608]"
      style={{
        perspective: "1200px",
      }}
    >
      {/* =========================================================================
          PRISTINE CINEMATIC STAGE: 100% Seamless Artwork (No torn edges / zero double vision)
          During pop-out, an authentic 3D Camera Dolly Zoom sweeps in with depth!
          ========================================================================= */}
      <div className="absolute inset-0 w-full h-full pointer-events-none overflow-hidden">
        {/* The Full High-Resolution Master Artwork */}
        <motion.div
          className="absolute inset-0 w-full h-full will-change-transform"
          initial={{ scale: 1 }}
          animate={
            isPopping
              ? {
                  scale: 1.18,
                  rotateX: 1.5,
                  y: -15,
                  transition: {
                    duration: 1.35,
                    ease: [0.16, 1, 0.3, 1], // Apple-grade silky deceleration curve
                  },
                }
              : {
                  scale: [1, 1.012, 1],
                  transition: { duration: 16, repeat: Infinity, ease: "easeInOut" },
                }
          }
          style={{ transformOrigin: "60% 50%" }}
        >
          <img
            src="/boot/japan-samurai-sunrise.webp"
            alt="Temple OS Japanese Dawn Samurai Landscape"
            className="w-full h-full object-cover object-center"
          />
        </motion.div>

        {/* ---------------------------------------------------------------------
            OBJECT 1: Golden Dawn Sunrise Burst (Pops out 1st at horizon)
            --------------------------------------------------------------------- */}
        <motion.div
          className="absolute pointer-events-none will-change-transform"
          style={{
            left: "74%",
            top: "48%",
            transform: "translate(-50%, -50%)",
          }}
          initial={{ scale: 0.8, opacity: 0.4 }}
          animate={
            isPopping
              ? {
                  scale: [0.8, 1.6, 2.2],
                  opacity: [0.4, 0.95, 0],
                  transition: { duration: 1.1, ease: "easeOut" },
                }
              : {
                  scale: [0.95, 1.05, 0.95],
                  opacity: [0.35, 0.55, 0.35],
                  transition: { duration: 4, repeat: Infinity, ease: "easeInOut" },
                }
          }
        >
          <div
            className="w-96 h-96 sm:w-[600px] sm:h-[600px] rounded-full"
            style={{
              background:
                "radial-gradient(circle, rgba(255,225,140,0.85) 0%, rgba(251,146,60,0.4) 30%, transparent 65%)",
            }}
          />
        </motion.div>

        {/* ---------------------------------------------------------------------
            OBJECT 2: Mount Fuji Crest Light Sweep (Pops out 2nd, +180ms)
            --------------------------------------------------------------------- */}
        <motion.div
          className="absolute pointer-events-none will-change-transform"
          style={{
            left: "29%",
            top: "22%",
            transform: "translate(-50%, -50%)",
          }}
          initial={{ opacity: 0, scale: 0.9 }}
          animate={
            isPopping
              ? {
                  opacity: [0, 0.75, 0],
                  scale: [0.9, 1.25, 1.4],
                  transition: { delay: 0.18, duration: 0.9, ease: "easeOut" },
                }
              : {}
          }
        >
          <div
            className="w-72 h-44 sm:w-[480px] sm:h-[280px] rounded-full"
            style={{
              background:
                "radial-gradient(ellipse at 50% 40%, rgba(255,245,230,0.65) 0%, rgba(255,220,130,0.2) 40%, transparent 70%)",
            }}
          />
        </motion.div>

        {/* ---------------------------------------------------------------------
            OBJECT 3: Pagoda Temple & Valley Lantern Gleam (Pops out 3rd, +340ms)
            --------------------------------------------------------------------- */}
        <motion.div
          className="absolute pointer-events-none will-change-transform"
          style={{
            left: "31%",
            top: "49%",
            transform: "translate(-50%, -50%)",
          }}
          initial={{ opacity: 0, scale: 0.85 }}
          animate={
            isPopping
              ? {
                  opacity: [0, 0.8, 0],
                  scale: [0.85, 1.3, 1.5],
                  transition: { delay: 0.34, duration: 0.85, ease: "easeOut" },
                }
              : {}
          }
        >
          <div
            className="w-60 h-60 sm:w-80 sm:h-80 rounded-full"
            style={{
              background:
                "radial-gradient(circle, rgba(255,210,125,0.7) 0%, rgba(225,29,72,0.25) 40%, transparent 70%)",
            }}
          />
        </motion.div>

        {/* ---------------------------------------------------------------------
            OBJECT 4: Sakura Tree Branch & Blossoms Surge (Pops out 4th, +500ms)
            --------------------------------------------------------------------- */}
        <motion.div
          className="absolute pointer-events-none will-change-transform"
          style={{
            right: "5%",
            top: "8%",
          }}
          initial={{ opacity: 0, scale: 0.9 }}
          animate={
            isPopping
              ? {
                  opacity: [0, 0.85, 0],
                  scale: [0.9, 1.25, 1.45],
                  transition: { delay: 0.5, duration: 0.8, ease: "easeOut" },
                }
              : {}
          }
        >
          <div
            className="w-72 h-72 sm:w-[500px] sm:h-[400px] rounded-full"
            style={{
              background:
                "radial-gradient(ellipse, rgba(244,114,182,0.65) 0%, rgba(253,164,175,0.3) 40%, transparent 70%)",
            }}
          />
        </motion.div>

        {/* ---------------------------------------------------------------------
            OBJECT 5: Samurai Warrior Katana Flash & Hero Presence (Pops out 5th, +660ms)
            --------------------------------------------------------------------- */}
        <motion.div
          className="absolute pointer-events-none will-change-transform"
          style={{
            left: "86%",
            top: "60%",
            transform: "translate(-50%, -50%)",
          }}
          initial={{ opacity: 0, scale: 0.8 }}
          animate={
            isPopping
              ? {
                  opacity: [0, 1, 0],
                  scale: [0.8, 1.4, 1.7],
                  transition: { delay: 0.66, duration: 0.85, ease: "easeOut" },
                }
              : {}
          }
        >
          {/* Katana steel blade flash flare */}
          <div
            className="w-80 h-96 sm:w-[480px] sm:h-[580px] rounded-full"
            style={{
              background:
                "radial-gradient(circle, rgba(255,240,200,0.85) 0%, rgba(255,210,125,0.45) 30%, transparent 65%)",
            }}
          />
        </motion.div>
      </div>

      {/* 60fps Floating Sakura Petals Canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none z-10"
      />

      {/* =========================================================================
          ELEGANT ZEN MINIMALIST UI (70% Translucent Smoked Lacquer Glass)
          ========================================================================= */}
      {/* Top Header */}
      <header className="w-full px-5 sm:px-8 pt-5 flex items-center justify-between z-20">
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
      </header>

      {/* Center 70% Translucent Zen Glass Card */}
      <AnimatePresence>
        {!isPopping && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{
              opacity: 0,
              scale: 0.95,
              y: -12,
              transition: { duration: 0.35, ease: "easeInOut" },
            }}
            className="my-auto mx-auto max-w-sm sm:max-w-md w-full px-4 z-20"
          >
            <div
              className="relative rounded-[24px] p-6 sm:p-7 flex flex-col items-center space-y-5 text-center border border-[rgba(255,210,125,0.25)] shadow-[0_20px_50px_rgba(0,0,0,0.75)] overflow-hidden"
              style={{
                // Exactly 70% translucent Japanese lacquer smoked glass
                background: "rgba(18, 12, 16, 0.70)",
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

              {/* Minimalist 60fps Butter-Smooth Progress Bar */}
              <div className="flex flex-col items-center space-y-3 w-full relative z-10">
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

      {/* Spacer to balance bottom */}
      <div className="w-full pb-6 z-20" />
    </motion.div>
  );
};
