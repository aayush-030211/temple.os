"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  Search,
  RotateCcw,
  CloudRain,
  Sparkles,
  Mail,
  Tv,
  HardDrive,
  FileText,
  Calendar,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import { soundManager } from "@/lib/sound";
import { GOOGLE_SEARCH_URL, GoogleAccount } from "./browser.types";
import { GoogleLogoIcon } from "./BrowserGoogleAuthModal";

interface BrowserStartPageProps {
  onNavigate: (url: string) => void;
  googleAccount?: GoogleAccount;
  onOpenAuthModal?: () => void;
}

export const BrowserStartPage: React.FC<BrowserStartPageProps> = ({
  onNavigate,
  googleAccount,
  onOpenAuthModal,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [timeString, setTimeString] = useState(() =>
    typeof window !== "undefined"
      ? new Date().toLocaleTimeString("en-US", {
          hour12: false,
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      : ""
  );
  const [rainEnabled, setRainEnabled] = useState(true);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const frameCounterRef = useRef<HTMLSpanElement | null>(null);
  const animFrameIdRef = useRef<number | null>(null);
  const frameRef = useRef(365); // Instantly fully loaded (zero delay)
  const rainRef = useRef(true);

  // Synchronize rain state with ref for animation loop
  useEffect(() => {
    rainRef.current = rainEnabled;
  }, [rainEnabled]);

  // Live Kyoto Japanese Cultural Clock
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeString(
        now.toLocaleTimeString("en-US", {
          hour12: false,
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Tenshu Pagoda Canvas Animation Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = (canvas.width = canvas.parentElement?.clientWidth || window.innerWidth);
    let height = (canvas.height = canvas.parentElement?.clientHeight || window.innerHeight);

    // Weather particles
    let raindrops: { x: number; y: number; length: number; speed: number }[] = [];
    const initRain = () => {
      raindrops = [];
      for (let i = 0; i < 45; i++) {
        raindrops.push({
          x: Math.random() * width,
          y: Math.random() * height,
          length: 10 + Math.random() * 14,
          speed: 4 + Math.random() * 6,
        });
      }
    };
    initRain();

    const handleResize = () => {
      if (!canvas || !canvas.parentElement) return;
      width = canvas.width = canvas.parentElement.clientWidth;
      height = canvas.height = canvas.parentElement.clientHeight;
      initRain();
    };
    window.addEventListener("resize", handleResize);

    const drawTenshu = (progress: number) => {
      const cx = width / 2;
      // Position tower in the lower half of the viewport
      const baseY = height * 0.88;

      // 1. Ishigaki (Stepped Stone Foundation)
      const stoneHeight = Math.min(38, height * 0.08);
      const stoneWidth = Math.min(220, width * 0.6);
      if (progress > 0.04) {
        ctx.fillStyle = "#c2b18c";
        ctx.strokeStyle = "#2e2515";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(cx - stoneWidth / 2, baseY);
        ctx.lineTo(cx - stoneWidth / 2 + 18, baseY - stoneHeight);
        ctx.lineTo(cx + stoneWidth / 2 - 18, baseY - stoneHeight);
        ctx.lineTo(cx + stoneWidth / 2, baseY);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Stone masonry relief lines
        ctx.strokeStyle = "rgba(46, 37, 21, 0.35)";
        for (let i = -stoneWidth / 2 + 24; i < stoneWidth / 2 - 24; i += 26) {
          ctx.beginPath();
          ctx.moveTo(cx + i, baseY);
          ctx.lineTo(cx + i * 0.85, baseY - stoneHeight);
          ctx.stroke();
        }
      }

      // 2. Pagoda Tier Levels (3 storeys of timber & sweeping terracotta eaves)
      const levels = [
        { w: stoneWidth * 0.72, h: 36, roofW: stoneWidth * 0.95, roofH: 14, color: "#fdf8e8" },
        { w: stoneWidth * 0.54, h: 30, roofW: stoneWidth * 0.75, roofH: 13, color: "#f7e5c6" },
        { w: stoneWidth * 0.38, h: 26, roofW: stoneWidth * 0.58, roofH: 12, color: "#ebd9b6" },
      ];

      let currY = baseY - stoneHeight;
      levels.forEach((lvl, idx) => {
        const trigger = 0.15 + idx * 0.24;
        if (progress >= trigger) {
          const lvlProg = Math.min(1, (progress - trigger) * 4.5);

          // Cypress timber frame
          ctx.fillStyle = lvl.color;
          ctx.strokeStyle = "#2e2515";
          ctx.lineWidth = 1.2;
          ctx.fillRect(cx - lvl.w / 2, currY - lvl.h * lvlProg, lvl.w, lvl.h * lvlProg);
          ctx.strokeRect(cx - lvl.w / 2, currY - lvl.h * lvlProg, lvl.w, lvl.h * lvlProg);

          // Structural pillars & lattice
          ctx.strokeStyle = "#8b7c5c";
          ctx.lineWidth = 0.8;
          for (let p = -lvl.w / 2 + 12; p < lvl.w / 2; p += 18) {
            ctx.beginPath();
            ctx.moveTo(cx + p, currY);
            ctx.lineTo(cx + p, currY - lvl.h * lvlProg);
            ctx.stroke();
          }

          // Swept terracotta roof eaves (kawara)
          if (lvlProg >= 0.75) {
            ctx.fillStyle = "#a8621f";
            ctx.strokeStyle = "#2e2515";
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            const roofY = currY - lvl.h;
            ctx.moveTo(cx - lvl.roofW / 2, roofY + 3);
            ctx.quadraticCurveTo(cx - lvl.w / 2, roofY - 2, cx, roofY - lvl.roofH);
            ctx.quadraticCurveTo(cx + lvl.w / 2, roofY - 2, cx + lvl.roofW / 2, roofY + 3);
            ctx.lineTo(cx + lvl.roofW / 2 - 8, roofY + 6);
            ctx.lineTo(cx - lvl.roofW / 2 + 8, roofY + 6);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }

          currY -= lvl.h + 6;
        }
      });

      // 3. Spire / Finial (Sorin)
      if (progress > 0.88) {
        ctx.strokeStyle = "#96551b";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(cx, currY - 2);
        ctx.lineTo(cx, currY - 26);
        ctx.stroke();

        ctx.fillStyle = "#a8621f";
        for (let ring = 0; ring < 4; ring++) {
          ctx.beginPath();
          ctx.arc(cx, currY - 8 - ring * 4.5, 3.5 - ring * 0.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }
    };

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      // Fine washi architectural gridlines
      ctx.strokeStyle = "rgba(96, 74, 32, 0.05)";
      ctx.lineWidth = 1;
      const step = width / 9.09;
      for (let x = 0; x < width; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }

      // Progress accumulation without triggering React re-renders
      if (frameRef.current < 365) {
        frameRef.current = Math.min(365, frameRef.current + 1.2);
        if (frameCounterRef.current) {
          frameCounterRef.current.textContent = String(Math.floor(frameRef.current));
        }
      }

      // Draw the Tenshu tower in background
      drawTenshu(frameRef.current / 365);

      // Weather rain layer
      if (rainRef.current) {
        ctx.strokeStyle = "rgba(139, 124, 92, 0.28)";
        ctx.lineWidth = 0.8;
        raindrops.forEach((drop) => {
          ctx.beginPath();
          ctx.moveTo(drop.x, drop.y);
          ctx.lineTo(drop.x - 2, drop.y + drop.length);
          ctx.stroke();

          drop.y += drop.speed;
          drop.x -= 1;
          if (drop.y > height) {
            drop.y = -drop.length;
            drop.x = Math.random() * (width + 40);
          }
        });
      }

      animFrameIdRef.current = requestAnimationFrame(render);
    };

    animFrameIdRef.current = requestAnimationFrame(render);

    return () => {
      window.removeEventListener("resize", handleResize);
      if (animFrameIdRef.current) {
        cancelAnimationFrame(animFrameIdRef.current);
      }
    };
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;

    soundManager.playClick();
    if (q.startsWith("http://") || q.startsWith("https://") || (q.includes(".") && !q.includes(" "))) {
      onNavigate(q.startsWith("http") ? q : `https://${q}`);
    } else {
      onNavigate(GOOGLE_SEARCH_URL(q));
    }
  };

  const handleFeelingLucky = () => {
    soundManager.playClick();
    const q = searchQuery.trim() || "Google Doodles";
    onNavigate(`https://www.google.com/search?igu=1&btnI=1&q=${encodeURIComponent(q)}`);
  };

  const handleRebuild = () => {
    soundManager.playClick();
    frameRef.current = 0;
    if (frameCounterRef.current) {
      frameCounterRef.current.textContent = "0";
    }
  };

  const handleToggleRain = () => {
    soundManager.playClick();
    setRainEnabled((prev) => !prev);
  };

  return (
    <div
      className="relative w-full h-full text-[#2e2515] overflow-hidden select-none flex flex-col justify-between p-4 sm:p-6"
      style={{
        background:
          "radial-gradient(118% 80% at 50% 40%, #fdf1d6 0%, #fdf1d6 26%, #f7e5c6 58%, #ebd9b6 84%, #ecdcbc 100%)",
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
      }}
    >
      {/* 1. Interactive Tenshu Pagoda Canvas Loop in Background */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full pointer-events-none z-0"
      />

      {/* 2. Top Header Plaque (Cultural Telemetry & Google Account Integration) */}
      <div className="relative z-10 w-full flex items-center justify-between pt-1 px-1 sm:px-4">
        <div className="hidden md:block w-28" />

        <div
          className="inline-flex items-center space-x-2.5 sm:space-x-3.5 px-3.5 sm:px-4 py-1.5 shadow-[0_2px_8px_rgba(70,58,40,0.12)] border text-[10px] sm:text-[11px] font-medium tracking-[0.1em]"
          style={{
            background: "linear-gradient(to bottom, #fdf8e8, #f0e6cc)",
            borderColor: "#ddceac",
            color: "#3f3520",
            fontFamily:
              '"Hiragino Mincho ProN", "Yu Mincho", YuMincho, "Noto Serif JP", serif',
          }}
        >
          <span className="flex items-center space-x-1.5 text-[#a8621f] font-bold">
            <span className="w-1.5 h-1.5 rounded-full bg-[#a8621f]" />
            <span>普請 · CONSTRUCTION STUDY 01</span>
          </span>
          <span className="text-[#8b7c5c]/40">/</span>
          <span className="text-[#2e2515] font-semibold tracking-wider">
            {timeString || "21:55:00 JST"}
          </span>
          <span className="text-[#8b7c5c]/40">/</span>
          <span className="text-[#96551b] font-medium">GOOGLE SEARCH ENGINE ACTIVE</span>
        </div>

        {/* Top Right: Google Account Capsule */}
        <div className="flex items-center space-x-2">
          {googleAccount?.signedIn ? (
            <button
              onClick={() => {
                soundManager.playClick();
                onOpenAuthModal?.();
              }}
              title={`Signed in as ${googleAccount.email}`}
              className="flex items-center space-x-1.5 px-2.5 py-1 rounded-full border shadow-xs transition-all hover:border-[#a8621f] text-[10px] font-medium"
              style={{
                background: "linear-gradient(to bottom, #fdf8e8, #f0e6cc)",
                borderColor: "#ddceac",
                color: "#2e2515",
              }}
            >
              <div className="w-4 h-4 rounded-full bg-[#4285F4] text-white flex items-center justify-center font-bold text-[8px]">
                {googleAccount.initials || "G"}
              </div>
              <span className="hidden sm:inline font-semibold">{googleAccount.name}</span>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
            </button>
          ) : (
            <button
              onClick={() => {
                soundManager.playClick();
                onOpenAuthModal?.();
              }}
              title="Sign in with your Google Account"
              className="flex items-center space-x-1.5 px-3 py-1 rounded-full bg-[#332a17] hover:bg-[#a8621f] text-[#f6eed8] text-[10px] font-semibold transition-colors shadow-xs"
            >
              <GoogleLogoIcon className="w-3.5 h-3.5" />
              <span>Sign in</span>
            </button>
          )}
        </div>
      </div>

      {/* 3. Center Section: Mincho Hero Title, Google Logo & Search Box */}
      <div className="relative z-10 max-w-xl w-full mx-auto flex flex-col items-center text-center space-y-3 sm:space-y-4 my-auto">
        {/* Tenshu Mincho Calligraphy Title */}
        <div className="space-y-1">
          <div
            className="text-3xl sm:text-4xl md:text-5xl font-normal tracking-wide text-[#2e2515]"
            style={{
              fontFamily:
                '"Hiragino Mincho ProN", "Yu Mincho", YuMincho, "Noto Serif JP", serif',
            }}
          >
            天守生長
          </div>
          <div className="text-[10px] sm:text-[11px] font-bold tracking-[0.16em] uppercase text-[#a8621f]">
            TOWERS / A STUDY IN STEPPED STRUCTURAL ACCUMULATION
          </div>
          <p
            className="text-[11px] sm:text-xs text-[#3f3520] max-w-md mx-auto italic leading-relaxed pt-0.5 opacity-90 hidden sm:block"
            style={{
              fontFamily:
                '"Hiragino Mincho ProN", "Yu Mincho", YuMincho, "Noto Serif JP", serif',
            }}
          >
            “The viewpoint never moves. Stone, timber and tile converge from scattered heaps into
            place, assembling from the ground up.”
          </p>
        </div>

        {/* Iconic Google Logo Branding */}
        <div className="flex items-center space-x-0.5 select-none text-3xl sm:text-4xl md:text-5xl font-semibold tracking-tight pt-1">
          <span className="text-[#4285F4]">G</span>
          <span className="text-[#EA4335]">o</span>
          <span className="text-[#FBBC05]">o</span>
          <span className="text-[#4285F4]">g</span>
          <span className="text-[#34A853]">l</span>
          <span className="text-[#EA4335]">e</span>
        </div>

        {/* Chrome-Style Google Search Bar in Washi Parchment */}
        <form onSubmit={handleSearch} className="w-full">
          <div
            className="relative flex items-center border rounded-full px-3.5 sm:px-4 py-2.5 sm:py-3 shadow-[0_4px_16px_rgba(70,58,40,0.12),inset_0_1px_2px_rgba(255,255,255,0.7)] transition-all"
            style={{
              background: "linear-gradient(to bottom, #fdf8e8, #f0e6cc)",
              borderColor: "#c2b18c",
            }}
          >
            <Search className="w-4 h-4 text-[#a8621f] mr-2.5 sm:mr-3 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Google or type a URL"
              className="w-full bg-transparent text-[#2e2515] placeholder-[#8b7c5c] text-xs sm:text-sm focus:outline-none font-sans"
            />
            <button
              type="submit"
              className="px-3.5 sm:px-4 py-1.5 rounded-full text-[10px] sm:text-[11px] font-semibold transition-all shrink-0 shadow-sm hover:bg-[#a8621f] hover:border-[#a8621f]"
              style={{
                background: "#332a17",
                color: "#f6eed8",
                border: "1px solid #2e2515",
              }}
            >
              Google Search
            </button>
          </div>
        </form>

        {/* Quick Search Action Buttons in Washi Plaque Styling */}
        <div className="flex items-center space-x-2 pt-0.5">
          <button
            onClick={handleSearch}
            className="px-3.5 sm:px-4 py-1.5 rounded-full text-[10px] sm:text-[11px] font-medium border transition-colors shadow-sm hover:border-[#a8621f] hover:text-[#a8621f]"
            style={{
              background: "#fdf8e8",
              borderColor: "#c2b18c",
              color: "#3f3520",
            }}
          >
            Google Search
          </button>
          <button
            onClick={handleFeelingLucky}
            className="px-3.5 sm:px-4 py-1.5 rounded-full text-[10px] sm:text-[11px] font-medium border transition-colors shadow-sm hover:border-[#a8621f] hover:text-[#a8621f]"
            style={{
              background: "#fdf8e8",
              borderColor: "#c2b18c",
              color: "#3f3520",
            }}
          >
            I&apos;m Feeling Lucky
          </button>
        </div>

        {/* Curated Google Services Quick Bar */}
        <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1.5 max-w-lg mx-auto">
          {[
            { name: "Gmail", url: "https://mail.google.com", icon: Mail, color: "#EA4335" },
            { name: "YouTube", url: "temple://youtube", icon: Tv, color: "#FF0000" },
            { name: "Gemini", url: "https://gemini.google.com", icon: Sparkles, color: "#8E75FF" },
            { name: "Drive", url: "https://drive.google.com", icon: HardDrive, color: "#0F9D58" },
            { name: "Docs", url: "https://docs.google.com", icon: FileText, color: "#4285F4" },
            { name: "Calendar", url: "https://calendar.google.com", icon: Calendar, color: "#4285F4" },
            { name: "Maps", url: "https://maps.google.com", icon: MapPin, color: "#34A853" },
          ].map((srv) => {
            const Icon = srv.icon;
            return (
              <button
                key={srv.name}
                onClick={() => {
                  soundManager.playClick();
                  onNavigate(srv.url);
                }}
                className="flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-[10px] font-medium border border-[#ddceac] bg-[#fdf8e8]/90 hover:bg-[#ffffff] hover:border-[#a8621f] transition-all shadow-xs text-[#3f3520] hover:text-[#2e2515]"
              >
                <Icon className="w-3 h-3" style={{ color: srv.color }} />
                <span>{srv.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. Bottom Telemetry & Interactive Canvas Controls (Zero Scroll) */}
      <div className="relative z-10 w-full max-w-4xl mx-auto flex items-center justify-between pt-2 border-t border-[#d9caa6]/60 text-[10px] text-[#8b7c5c]">
        {/* Left: Location & Study ID */}
        <div className="hidden sm:flex items-center space-x-2">
          <span className="font-semibold text-[#2e2515]">普請 · TENSHU STUDY 01</span>
          <span>·</span>
          <span>TOKYO 35.65° N</span>
        </div>

        {/* Center: Frame Counter */}
        <div className="flex items-center space-x-1.5 font-mono">
          <span className="text-[#a8621f] font-semibold">FRAME</span>
          <span ref={frameCounterRef} className="text-[#2e2515] font-bold">365</span>
          <span className="text-[#8b7c5c]/60">/ 365</span>
        </div>

        {/* Right: Interactive Canvas Controls */}
        <div className="flex items-center space-x-2">
          <button
            onClick={handleToggleRain}
            className="flex items-center space-x-1 px-2.5 py-1 rounded border transition-colors shadow-xs"
            style={{
              background: rainEnabled ? "#ebd9b6" : "#fdf8e8",
              borderColor: "#c2b18c",
              color: rainEnabled ? "#a8621f" : "#8b7c5c",
            }}
            title="Toggle Weather Rain"
          >
            <CloudRain className="w-3 h-3" />
            <span className="hidden xs:inline">時雨 (Rain)</span>
          </button>

          <button
            onClick={handleRebuild}
            className="flex items-center space-x-1 px-2.5 py-1 rounded border transition-colors shadow-xs"
            style={{
              background: "#332a17",
              borderColor: "#2e2515",
              color: "#f6eed8",
            }}
            title="Reconstruct Tenshu Tower"
          >
            <RotateCcw className="w-3 h-3 text-[#a8621f]" />
            <span>再建 (Rebuild)</span>
          </button>
        </div>
      </div>
    </div>
  );
};
