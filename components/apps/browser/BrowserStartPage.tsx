"use client";

import React, { useState, useEffect } from "react";
import {
  Search,
  BookOpen,
  Code,
  Terminal,
  Boxes,
  Play,
  RotateCcw,
  Flame,
  Compass,
  Tv,
  Sparkles,
} from "lucide-react";
import { soundManager } from "@/lib/sound";
import { GOOGLE_SEARCH_URL } from "./browser.types";

interface BrowserStartPageProps {
  onNavigate: (url: string) => void;
}

const SPEED_DIAL = [
  {
    category: "Essential Web Destinations",
    kanji: "主要",
    items: [
      {
        title: "Google Search",
        url: "https://www.google.com/webhp?igu=1",
        desc: "Permanent Google web search engine in-window",
        icon: Search,
        badge: "Search",
        accent: "#a8621f",
      },
      {
        title: "YouTube Engine",
        url: "temple://youtube",
        desc: "Interactive video player & trending streams",
        icon: Tv,
        badge: "Video",
        accent: "#96551b",
      },
      {
        title: "Wikipedia",
        url: "https://en.m.wikipedia.org",
        desc: "Global open human knowledge repository",
        icon: BookOpen,
        badge: "Archive",
        accent: "#8b7c5c",
      },
      {
        title: "Hacker News",
        url: "https://news.ycombinator.com",
        desc: "Computer science, start-ups, and systems engineering",
        icon: Terminal,
        badge: "Discourse",
        accent: "#3f3520",
      },
    ],
  },
  {
    category: "Creative & Engineering Hub",
    kanji: "工藝",
    items: [
      {
        title: "Three.js Docs",
        url: "https://threejs.org/docs",
        desc: "Interactive WebGL 3D graphics engine API",
        icon: Boxes,
        badge: "3D WebGL",
        accent: "#a8621f",
      },
      {
        title: "DevDocs API",
        url: "https://devdocs.io",
        desc: "100+ developer documentation sets offline",
        icon: Code,
        badge: "Reference",
        accent: "#8b7c5c",
      },
      {
        title: "CodePen Showcase",
        url: "https://codepen.io",
        desc: "Front-end creative shaders and visual experiments",
        icon: Sparkles,
        badge: "Canvas",
        accent: "#96551b",
      },
      {
        title: "Temple.OS GitHub",
        url: "https://github.com/aayush-030211/temple.os",
        desc: "Official desktop operating system repository",
        icon: Flame,
        badge: "Source",
        accent: "#2e2515",
      },
    ],
  },
];

const TOWERS_TENSHU_SANDBOX_CODE = `<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Tenshu Growth Study / 普請</title>
<style>
  :root {
    --paper: #ecdcbc;
    --w0: #fdf1d6;
    --w1: #f7e5c6;
    --w2: #ebd9b6;
    --ink: #2e2515;
    --ink2: #8b7c5c;
    --ink3: #3f3520;
    --accent: #a8621f;
    --pl-a: #fdf8e8;
    --pl-b: #f0e6cc;
    --pl-br: #ddceac;
    --pl-fg: #3f3520;
    --btn: #332a17;
    --btn-fg: #f6eed8;
    --mincho: "Hiragino Mincho ProN", "Yu Mincho", "Noto Serif JP", serif;
  }
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    background: radial-gradient(118% 80% at 50% 40%, var(--w0) 0%, var(--w1) 58%, var(--paper) 100%);
    color: var(--ink);
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    overflow: hidden;
    height: 100vh;
    display: flex;
    flex-direction: column;
  }
  #canvas {
    width: 100%;
    height: 100%;
    display: block;
    cursor: grab;
  }
  #canvas:active { cursor: grabbing; }
  .hud {
    position: absolute;
    top: 14px;
    left: 14px;
    background: linear-gradient(var(--pl-a), var(--pl-b));
    border: 1px solid var(--pl-br);
    box-shadow: 0 4px 12px rgba(70,58,40,0.12);
    padding: 10px 16px;
    font-size: 11px;
    font-family: var(--mincho);
    color: var(--pl-fg);
    pointer-events: auto;
    z-index: 10;
  }
  .hud h1 {
    font-size: 15px;
    font-weight: 700;
    color: var(--ink);
    margin-bottom: 3px;
  }
  .hud p {
    font-size: 10px;
    color: var(--ink2);
    letter-spacing: 0.5px;
  }
  .controls {
    position: absolute;
    bottom: 14px;
    right: 14px;
    display: flex;
    gap: 8px;
    z-index: 10;
  }
  .btn {
    background: var(--btn);
    color: var(--btn-fg);
    border: 1px solid var(--ink);
    padding: 6px 14px;
    font-size: 11px;
    cursor: pointer;
    font-family: inherit;
    transition: all 0.2s;
  }
  .btn:hover {
    background: var(--accent);
    border-color: var(--accent);
  }
</style>
</head>
<body>
  <div class="hud">
    <h1>天守生長 · TENSHU STUDY 01</h1>
    <p>Stepped Structural Timber Accumulation / 普請</p>
  </div>
  <div class="controls">
    <button class="btn" onclick="rebuild()">普請 再建 (Rebuild)</button>
    <button class="btn" onclick="toggleRain()">時雨 (Weather)</button>
  </div>
  <canvas id="canvas"></canvas>

  <script>
    const canvas = document.getElementById('canvas');
    const ctx = canvas.getContext('2d');
    let width, height;
    let frame = 0;
    let rainActive = true;
    let raindrops = [];

    function resize() {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
      initRain();
    }
    window.addEventListener('resize', resize);

    function initRain() {
      raindrops = [];
      for (let i = 0; i < 70; i++) {
        raindrops.push({
          x: Math.random() * width,
          y: Math.random() * height,
          length: 12 + Math.random() * 16,
          speed: 6 + Math.random() * 8,
          alpha: 0.15 + Math.random() * 0.2
        });
      }
    }

    window.rebuild = function() {
      frame = 0;
    };

    window.toggleRain = function() {
      rainActive = !rainActive;
    };

    resize();

    function drawTenshu(progress) {
      const cx = width / 2;
      const baseY = height * 0.78;

      // 1. Ishigaki (Stone Foundation)
      const stoneHeight = 44;
      const stoneWidth = 260;
      if (progress > 0.05) {
        ctx.fillStyle = '#c2b18c';
        ctx.strokeStyle = '#2e2515';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cx - stoneWidth/2, baseY);
        ctx.lineTo(cx - stoneWidth/2 + 24, baseY - stoneHeight);
        ctx.lineTo(cx + stoneWidth/2 - 24, baseY - stoneHeight);
        ctx.lineTo(cx + stoneWidth/2, baseY);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Stone texture lines
        ctx.strokeStyle = 'rgba(46, 37, 21, 0.4)';
        for (let i = -stoneWidth/2 + 30; i < stoneWidth/2 - 30; i += 32) {
          ctx.beginPath();
          ctx.moveTo(cx + i, baseY);
          ctx.lineTo(cx + i * 0.85, baseY - stoneHeight);
          ctx.stroke();
        }
      }

      // 2. Levels (3 Storeys of Pagoda / Tenshu)
      const levels = [
        { w: 190, h: 48, roofW: 240, roofH: 18, color: '#fdf8e8' },
        { w: 140, h: 42, roofW: 190, roofH: 16, color: '#f7e5c6' },
        { w: 96,  h: 38, roofW: 148, roofH: 15, color: '#ebd9b6' },
      ];

      let currY = baseY - stoneHeight;
      levels.forEach((lvl, idx) => {
        const trigger = 0.2 + idx * 0.25;
        if (progress >= trigger) {
          const lvlProg = Math.min(1, (progress - trigger) * 4);
          
          // Timber body
          ctx.fillStyle = lvl.color;
          ctx.strokeStyle = '#2e2515';
          ctx.lineWidth = 1.5;
          ctx.fillRect(cx - lvl.w/2, currY - lvl.h * lvlProg, lvl.w, lvl.h * lvlProg);
          ctx.strokeRect(cx - lvl.w/2, currY - lvl.h * lvlProg, lvl.w, lvl.h * lvlProg);

          // Pillars / lattice windows
          ctx.strokeStyle = '#8b7c5c';
          ctx.lineWidth = 1;
          for (let p = -lvl.w/2 + 16; p < lvl.w/2; p += 24) {
            ctx.beginPath();
            ctx.moveTo(cx + p, currY);
            ctx.lineTo(cx + p, currY - lvl.h * lvlProg);
            ctx.stroke();
          }

          // Sweeping Roof Eaves
          if (lvlProg >= 0.8) {
            ctx.fillStyle = '#a8621f'; // Terracotta tiles
            ctx.strokeStyle = '#2e2515';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            const roofY = currY - lvl.h;
            ctx.moveTo(cx - lvl.roofW/2, roofY + 4);
            ctx.quadraticCurveTo(cx - lvl.w/2, roofY - 2, cx, roofY - lvl.roofH);
            ctx.quadraticCurveTo(cx + lvl.w/2, roofY - 2, cx + lvl.roofW/2, roofY + 4);
            ctx.lineTo(cx + lvl.roofW/2 - 12, roofY + 8);
            ctx.lineTo(cx - lvl.roofW/2 + 12, roofY + 8);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }

          currY -= (lvl.h + 8);
        }
      });

      // 3. Spire / Finial (Sorin)
      if (progress > 0.9) {
        ctx.strokeStyle = '#96551b';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx, currY - 4);
        ctx.lineTo(cx, currY - 34);
        ctx.stroke();

        ctx.fillStyle = '#a8621f';
        for (let ring = 0; ring < 4; ring++) {
          ctx.beginPath();
          ctx.arc(cx, currY - 12 - ring * 5, 4.5 - ring * 0.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }
    }

    function render() {
      ctx.clearRect(0, 0, width, height);

      // Delicate grid lines
      ctx.strokeStyle = 'rgba(96,74,32,0.06)';
      ctx.lineWidth = 1;
      const step = width / 9.09;
      for (let x = 0; x < width; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }

      // Progress accumulation
      frame = Math.min(365, frame + 1.2);
      const progress = frame / 365;

      // Draw Tenshu tower
      drawTenshu(progress);

      // Rain effect
      if (rainActive) {
        ctx.strokeStyle = 'rgba(139, 124, 92, 0.35)';
        ctx.lineWidth = 1;
        raindrops.forEach(drop => {
          ctx.beginPath();
          ctx.moveTo(drop.x, drop.y);
          ctx.lineTo(drop.x - 3, drop.y + drop.length);
          ctx.stroke();

          drop.y += drop.speed;
          drop.x -= 1.5;
          if (drop.y > height) {
            drop.y = -drop.length;
            drop.x = Math.random() * (width + 50);
          }
        });
      }

      requestAnimationFrame(render);
    }
    render();
  </script>
</body>
</html>`;

export const BrowserStartPage: React.FC<BrowserStartPageProps> = ({ onNavigate }) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeView, setActiveView] = useState<"speeddial" | "sandbox">("speeddial");
  const [timeString, setTimeString] = useState("");
  const [sandboxCode, setSandboxCode] = useState(TOWERS_TENSHU_SANDBOX_CODE);
  const [sandboxPreview, setSandboxPreview] = useState(TOWERS_TENSHU_SANDBOX_CODE);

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

  const handleRunSandbox = () => {
    soundManager.playClick();
    setSandboxPreview(sandboxCode);
  };

  return (
    <div
      className="relative w-full h-full text-[#2e2515] p-6 sm:p-8 overflow-y-auto select-none space-y-7"
      style={{
        background:
          "radial-gradient(118% 80% at 50% 40%, #fdf1d6 0%, #fdf1d6 26%, #f7e5c6 58%, #ebd9b6 84%, #ecdcbc 100%)",
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
      }}
    >
      {/* Authentic Washi Vertical Grid Overlay */}
      <div
        className="absolute inset-0 pointer-events-none z-0"
        style={{
          backgroundImage:
            "repeating-linear-gradient(to right, rgba(96,74,32,0.07) 0 1px, transparent 1px calc(100% / 9.09))",
        }}
      />

      {/* Top Section: Japanese Plaque & Editorial Header */}
      <div className="relative z-10 max-w-4xl mx-auto flex flex-col items-center text-center space-y-3 pt-2">
        {/* Japanese Plaque Telemetry Header */}
        <div
          className="inline-flex items-center space-x-3 px-4 py-1.5 shadow-[0_2px_8px_rgba(70,58,40,0.12)] border text-[11px] font-medium tracking-[0.12em]"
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

        {/* Tenshu Mincho Calligraphy Title */}
        <div className="pt-2">
          <div
            className="text-4xl sm:text-5xl font-normal tracking-wide text-[#2e2515]"
            style={{
              fontFamily:
                '"Hiragino Mincho ProN", "Yu Mincho", YuMincho, "Noto Serif JP", serif',
            }}
          >
            天守生長
          </div>
          <div className="text-[11px] font-bold tracking-[0.16em] uppercase text-[#a8621f] mt-1.5">
            TOWERS / A STUDY IN STEPPED STRUCTURAL ACCUMULATION
          </div>
          <p
            className="text-xs sm:text-[13px] text-[#3f3520] max-w-lg mx-auto mt-2 italic leading-relaxed"
            style={{
              fontFamily:
                '"Hiragino Mincho ProN", "Yu Mincho", YuMincho, "Noto Serif JP", serif',
            }}
          >
            “The viewpoint never moves. Stone, timber and tile converge from scattered heaps into
            place, assembling from the ground up.”
          </p>
        </div>

        {/* Iconic Google Logo Branding with Sumi-Ink Balance */}
        <div className="flex items-center space-x-0.5 select-none text-4xl sm:text-5xl font-semibold tracking-tight pt-2 pb-0.5">
          <span className="text-[#4285F4]">G</span>
          <span className="text-[#EA4335]">o</span>
          <span className="text-[#FBBC05]">o</span>
          <span className="text-[#4285F4]">g</span>
          <span className="text-[#34A853]">l</span>
          <span className="text-[#EA4335]">e</span>
        </div>

        {/* Chrome-style Google Search Bar in Washi Parchment */}
        <form onSubmit={handleSearch} className="w-full max-w-xl">
          <div
            className="relative flex items-center border rounded-full px-4 py-3 shadow-[0_4px_16px_rgba(70,58,40,0.12),inset_0_1px_2px_rgba(255,255,255,0.7)] transition-all"
            style={{
              background: "linear-gradient(to bottom, #fdf8e8, #f0e6cc)",
              borderColor: "#c2b18c",
            }}
          >
            <Search className="w-4 h-4 text-[#a8621f] mr-3 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Google or type a URL"
              className="w-full bg-transparent text-[#2e2515] placeholder-[#8b7c5c] text-xs focus:outline-none"
            />
            <button
              type="submit"
              className="px-4 py-1.5 rounded-full text-[11px] font-semibold transition-all shrink-0 shadow-sm"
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
            className="px-4 py-1.5 rounded-full text-[11px] font-medium border transition-colors shadow-sm"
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
            className="px-4 py-1.5 rounded-full text-[11px] font-medium border transition-colors shadow-sm"
            style={{
              background: "#fdf8e8",
              borderColor: "#c2b18c",
              color: "#3f3520",
            }}
          >
            I&apos;m Feeling Lucky
          </button>
        </div>

        {/* View Switcher: Speed Dial vs Tenshu Live Sandbox */}
        <div className="flex items-center space-x-2 pt-1">
          <button
            onClick={() => {
              soundManager.playClick();
              setActiveView("speeddial");
            }}
            className="flex items-center space-x-1.5 px-4 py-1.5 rounded-full text-xs font-medium tracking-wider transition-all border"
            style={{
              background: activeView === "speeddial" ? "#332a17" : "#fdf8e8",
              color: activeView === "speeddial" ? "#f6eed8" : "#8b7c5c",
              borderColor: activeView === "speeddial" ? "#332a17" : "#ddceac",
            }}
          >
            <Compass className="w-3.5 h-3.5" />
            <span>速引 (Speed Dial)</span>
          </button>
          <button
            onClick={() => {
              soundManager.playClick();
              setActiveView("sandbox");
            }}
            className="flex items-center space-x-1.5 px-4 py-1.5 rounded-full text-xs font-medium tracking-wider transition-all border"
            style={{
              background: activeView === "sandbox" ? "#332a17" : "#fdf8e8",
              color: activeView === "sandbox" ? "#f6eed8" : "#8b7c5c",
              borderColor: activeView === "sandbox" ? "#332a17" : "#ddceac",
            }}
          >
            <Code className="w-3.5 h-3.5" />
            <span>普請実験 (Live Sandbox)</span>
          </button>
        </div>
      </div>

      {/* Main View Area */}
      <div className="relative z-10 max-w-4xl mx-auto">
        {activeView === "speeddial" ? (
          <div className="space-y-6 pb-6">
            {SPEED_DIAL.map((group) => (
              <div key={group.category} className="space-y-3">
                <div className="flex items-center space-x-2 text-[11px] font-semibold text-[#8b7c5c] uppercase tracking-widest pl-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#a8621f]" />
                  <span>{group.category}</span>
                  <span className="text-[#a8621f] text-xs font-bold font-serif ml-1">
                    · {group.kanji}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.title}
                        onClick={() => {
                          soundManager.playClick();
                          onNavigate(item.url);
                        }}
                        className="group relative p-4 rounded-xl border cursor-pointer transition-all duration-200 shadow-[0_2px_8px_rgba(70,58,40,0.08)] hover:shadow-[0_6px_20px_rgba(70,58,40,0.16)] flex flex-col justify-between"
                        style={{
                          background: "linear-gradient(to bottom, #fdf8e8, #f0e6cc)",
                          borderColor: "#ddceac",
                          borderLeft: `3px solid ${item.accent}`,
                        }}
                      >
                        <div className="flex items-center justify-between mb-3">
                          <div
                            className="p-2.5 rounded-lg transition-transform group-hover:scale-105"
                            style={{
                              backgroundColor: `${item.accent}18`,
                              color: item.accent,
                              border: `1px solid ${item.accent}40`,
                            }}
                          >
                            <Icon className="w-4 h-4" />
                          </div>
                          <span
                            className="text-[9px] font-semibold uppercase px-2.5 py-0.5 rounded-full"
                            style={{
                              backgroundColor: "#ebd9b6",
                              color: "#3f3520",
                              border: "1px solid #d9caa6",
                            }}
                          >
                            {item.badge}
                          </span>
                        </div>

                        <div>
                          <div
                            className="text-xs font-bold text-[#2e2515] group-hover:text-[#a8621f] transition-colors truncate"
                            style={{
                              fontFamily:
                                '"Hiragino Mincho ProN", "Yu Mincho", YuMincho, "Noto Serif JP", serif',
                            }}
                          >
                            {item.title}
                          </div>
                          <div className="text-[10px] text-[#8b7c5c] line-clamp-2 mt-1 leading-relaxed">
                            {item.desc}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        ) : (
          /* Live Japanese Tenshu Sandbox Mode */
          <div className="space-y-3 pb-6">
            <div
              className="flex items-center justify-between p-3.5 rounded-t-xl border"
              style={{
                background: "linear-gradient(to bottom, #fdf8e8, #f0e6cc)",
                borderColor: "#c2b18c",
              }}
            >
              <div className="flex items-center space-x-2 text-xs font-semibold text-[#2e2515]">
                <Code className="w-4 h-4 text-[#a8621f]" />
                <span
                  style={{
                    fontFamily:
                      '"Hiragino Mincho ProN", "Yu Mincho", YuMincho, "Noto Serif JP", serif',
                  }}
                >
                  普請 実験室 · Tenshu Architecture Sandbox (Canvas 2D / JS)
                </span>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => {
                    soundManager.playClick();
                    setSandboxCode(TOWERS_TENSHU_SANDBOX_CODE);
                    setSandboxPreview(TOWERS_TENSHU_SANDBOX_CODE);
                  }}
                  className="flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs text-[#3f3520] hover:text-[#2e2515] border border-[#c2b18c] bg-[#fdf1d6] transition-colors"
                >
                  <RotateCcw className="w-3 h-3 text-[#a8621f]" />
                  <span>初期化 (Reset)</span>
                </button>
                <button
                  onClick={handleRunSandbox}
                  className="flex items-center space-x-1.5 px-4 py-1 rounded-full text-xs font-semibold shadow-sm transition-all"
                  style={{
                    background: "#332a17",
                    color: "#f6eed8",
                    border: "1px solid #2e2515",
                  }}
                >
                  <Play className="w-3 h-3 fill-[#f6eed8]" />
                  <span>実行 (Execute)</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 h-[430px]">
              {/* Code Editor */}
              <div
                className="h-full flex flex-col border rounded-b-xl p-3.5 shadow-sm"
                style={{
                  background: "#fdf8e8",
                  borderColor: "#c2b18c",
                }}
              >
                <div className="text-[10px] font-bold text-[#8b7c5c] uppercase tracking-widest mb-1.5 flex items-center justify-between border-b border-[#ddceac] pb-1">
                  <span>草案 原稿 (Source Code)</span>
                  <span className="text-[#a8621f]">HTML5 / Canvas 2D</span>
                </div>
                <textarea
                  value={sandboxCode}
                  onChange={(e) => setSandboxCode(e.target.value)}
                  className="w-full flex-1 bg-transparent text-[#2e2515] font-mono text-xs focus:outline-none resize-none no-scrollbar leading-relaxed"
                  spellCheck={false}
                />
              </div>

              {/* Live Preview Iframe */}
              <div
                className="h-full flex flex-col border rounded-b-xl overflow-hidden shadow-sm"
                style={{
                  background: "#fdf8e8",
                  borderColor: "#c2b18c",
                }}
              >
                <div
                  className="px-3.5 py-1.5 border-b text-[10px] flex items-center justify-between"
                  style={{
                    background: "#ebd9b6",
                    borderColor: "#d9caa6",
                    color: "#3f3520",
                  }}
                >
                  <span className="flex items-center space-x-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#a8621f] animate-pulse" />
                    <span className="font-semibold">現勢 描画 (Live Display)</span>
                  </span>
                  <span className="text-[#8b7c5c]">60 FPS · Canvas 2D</span>
                </div>
                <iframe
                  title="Live Tenshu Sandbox Preview"
                  srcDoc={sandboxPreview}
                  sandbox="allow-scripts allow-modals"
                  className="w-full flex-1 border-0 bg-transparent"
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};