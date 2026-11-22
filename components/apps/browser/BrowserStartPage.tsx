"use client";

import React, { useState, useEffect } from "react";
import {
  Search,
  Globe,
  Sparkles,
  Code,
  Terminal,
  BookOpen,
  Boxes,
  Play,
  RotateCcw,
  Flame,
  Cpu,
  ShieldCheck,
  Compass,
  Layers,
  Tv,
} from "lucide-react";
import { soundManager } from "@/lib/sound";
import { SearchEngine, SEARCH_ENGINES } from "./browser.types";

interface BrowserStartPageProps {
  onNavigate: (url: string) => void;
}

const SPEED_DIAL = [
  {
    category: "Essential Web Destinations",
    items: [
      {
        title: "Google Search",
        url: "https://www.google.com/webhp?igu=1",
        desc: "Live Google web search in-window",
        icon: Search,
        badge: "Search",
        accent: "#38bdf8",
      },
      {
        title: "YouTube Engine",
        url: "temple://youtube",
        desc: "Interactive video player & trending streams",
        icon: Tv,
        badge: "Video",
        accent: "#f43f5e",
      },
      {
        title: "Wikipedia",
        url: "https://en.m.wikipedia.org",
        desc: "Global open human knowledge repository",
        icon: BookOpen,
        badge: "Fast",
        accent: "#34d399",
      },
      {
        title: "Hacker News",
        url: "https://news.ycombinator.com",
        desc: "Computer science, start-ups, and systems engineering",
        icon: Terminal,
        badge: "Live",
        accent: "#ffd27d",
      },
    ],
  },
  {
    category: "Creative & Engineering Hub",
    items: [
      {
        title: "Three.js Docs",
        url: "https://threejs.org/docs",
        desc: "Interactive WebGL 3D graphics engine API",
        icon: Boxes,
        badge: "3D",
        accent: "#af50ff",
      },
      {
        title: "DevDocs API",
        url: "https://devdocs.io",
        desc: "100+ developer documentation sets offline",
        icon: Code,
        badge: "Docs",
        accent: "#22c55e",
      },
      {
        title: "CodePen Showcase",
        url: "https://codepen.io",
        desc: "Front-end creative shaders and visual experiments",
        icon: Sparkles,
        badge: "Canvas",
        accent: "#e11d48",
      },
      {
        title: "Temple.OS GitHub",
        url: "https://github.com/aayush-030211/temple.os",
        desc: "Official desktop operating system repository",
        icon: Flame,
        badge: "GitHub",
        accent: "#ffd27d",
      },
    ],
  },
];

const SYNTHWAVE_SANDBOX_CODE = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: #060913;
      color: #F8F4EC;
      font-family: monospace;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      height: 100vh;
    }
    #canvas {
      position: absolute;
      top: 0; left: 0;
      width: 100%; height: 100%;
      z-index: 1;
    }
    .hud {
      position: relative;
      z-index: 10;
      background: rgba(14, 20, 38, 0.75);
      backdrop-filter: blur(12px);
      border: 1px solid rgba(255, 210, 125, 0.35);
      border-radius: 16px;
      padding: 16px 24px;
      text-align: center;
      box-shadow: 0 10px 30px rgba(0,0,0,0.8), 0 0 20px rgba(255, 210, 125, 0.2);
    }
    h1 {
      font-size: 1.4rem;
      letter-spacing: 3px;
      color: #ffd27d;
      text-shadow: 0 0 10px rgba(255, 210, 125, 0.6);
      margin-bottom: 6px;
    }
    p {
      font-size: 0.75rem;
      color: rgba(248, 244, 236, 0.7);
      margin-bottom: 12px;
    }
    .btn {
      background: rgba(255, 210, 125, 0.15);
      border: 1px solid rgba(255, 210, 125, 0.4);
      color: #ffd27d;
      padding: 6px 14px;
      border-radius: 999px;
      cursor: pointer;
      font-size: 0.75rem;
      transition: all 0.2s;
    }
    .btn:hover {
      background: rgba(255, 210, 125, 0.35);
      box-shadow: 0 0 12px rgba(255, 210, 125, 0.4);
    }
  </style>
</head>
<body>
  <canvas id="canvas"></canvas>
  <div class="hud">
    <h1>CYBERNET HORIZON</h1>
    <p>Live Canvas 2D Engine · Interactive Physics Loop</p>
    <button class="btn" onclick="togglePulse()">Pulse Resonance</button>
  </div>

  <script>
    const canvas = document.getElementById('canvas');
    const ctx = canvas.getContext('2d');
    let width, height;
    let offset = 0;
    let pulse = 0;

    function resize() {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    }
    window.addEventListener('resize', resize);
    resize();

    window.togglePulse = function() {
      pulse = 20;
    };

    function render() {
      ctx.fillStyle = '#060913';
      ctx.fillRect(0, 0, width, height);

      // Neon Sun
      const sunY = height * 0.45;
      const grad = ctx.createLinearGradient(0, sunY - 90, 0, sunY + 90);
      grad.addColorStop(0, '#ffd27d');
      grad.addColorStop(0.5, '#af50ff');
      grad.addColorStop(1, '#060913');

      ctx.beginPath();
      ctx.arc(width / 2, sunY, 70 + (pulse > 0 ? pulse-- : 0), 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.shadowColor = '#ffd27d';
      ctx.shadowBlur = 30;
      ctx.fill();
      ctx.shadowBlur = 0;

      // Horizon grid
      ctx.strokeStyle = 'rgba(255, 210, 125, 0.35)';
      ctx.lineWidth = 1;

      offset = (offset + 1) % 40;
      for (let y = sunY + 20; y < height; y += (y - sunY) * 0.2 + 8) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      for (let x = -width; x < width * 2; x += 60) {
        ctx.beginPath();
        ctx.moveTo(width / 2, sunY + 10);
        ctx.lineTo(x + offset, height);
        ctx.stroke();
      }

      requestAnimationFrame(render);
    }
    render();
  </script>
</body>
</html>`;

export const BrowserStartPage: React.FC<BrowserStartPageProps> = ({ onNavigate }) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeEngine, setActiveEngine] = useState<SearchEngine>("duckduckgo");
  const [activeView, setActiveView] = useState<"speeddial" | "sandbox">("speeddial");
  const [timeString, setTimeString] = useState("");
  const [sandboxCode, setSandboxCode] = useState(SYNTHWAVE_SANDBOX_CODE);
  const [sandboxPreview, setSandboxPreview] = useState(SYNTHWAVE_SANDBOX_CODE);

  // Live Kyoto Cyber Clock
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
      const engine = SEARCH_ENGINES[activeEngine];
      onNavigate(engine.urlTemplate(q));
    }
  };

  const handleRunSandbox = () => {
    soundManager.playClick();
    setSandboxPreview(sandboxCode);
  };

  return (
    <div className="relative w-full h-full bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[rgba(18,24,44,0.85)] via-[rgba(8,12,22,0.98)] to-[#050810] text-[#F8F4EC] p-6 sm:p-8 overflow-y-auto font-whyte space-y-7 select-none">
      {/* Delicate hairline runway grid background matching desktop aesthetic */}
      <div className="absolute inset-0 opacity-[0.025] pointer-events-none bg-[linear-gradient(to_right,#ffd27d_1px,transparent_1px),linear-gradient(to_bottom,#ffd27d_1px,transparent_1px)] bg-[size:4rem_4rem] z-0" />

      {/* Top Banner & Live Diagnostics */}
      <div className="relative z-10 max-w-4xl mx-auto flex flex-col items-center text-center space-y-4 pt-2">
        {/* Shrine Telemetry Pill */}
        <div className="inline-flex items-center space-x-3 px-4 py-1.5 rounded-full bg-[rgba(14,20,38,0.7)] backdrop-blur-md border border-[rgba(255,210,125,0.25)] text-[#ffd27d] text-[10px] font-whyte-mono uppercase tracking-[0.2em] shadow-lg">
          <span className="flex items-center space-x-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#ffd27d] animate-pulse shadow-[0_0_8px_#ffd27d]" />
            <span>TOKYO 35.65° N</span>
          </span>
          <span className="text-[#F8F4EC]/20">·</span>
          <span className="text-[#F8F4EC] font-semibold">{timeString || "21:55:00 JST"}</span>
          <span className="text-[#F8F4EC]/20">·</span>
          <span className="text-emerald-400 font-medium">TORII GATEWAY ONLINE</span>
        </div>

        {/* Hero Title */}
        <div className="space-y-1">
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-wider text-[#F8F4EC] font-whyte drop-shadow-md">
            Oracle Web Navigator
          </h1>
          <p className="text-xs text-[#F8F4EC]/70 max-w-lg mx-auto font-light leading-relaxed">
            High-performance sandboxed browser running over the Kyoto cybernetic proxy network.
          </p>
        </div>

        {/* Search Engine Selector Tabs */}
        <div className="flex items-center space-x-1.5 pt-1">
          {(Object.keys(SEARCH_ENGINES) as SearchEngine[]).map((key) => {
            const engine = SEARCH_ENGINES[key];
            const isSelected = activeEngine === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => {
                  soundManager.playClick();
                  setActiveEngine(key);
                }}
                className={`px-3 py-1 rounded-full text-[10px] font-whyte-mono uppercase tracking-wider transition-all border ${
                  isSelected
                    ? "bg-[rgba(255,210,125,0.2)] border-[#ffd27d] text-[#ffd27d] shadow-[0_0_12px_rgba(255,210,125,0.25)]"
                    : "bg-white/5 border-white/10 text-[#F8F4EC]/50 hover:text-[#F8F4EC] hover:bg-white/10"
                }`}
              >
                {engine.name}
              </button>
            );
          })}
        </div>

        {/* Omnibox Big Search Command Bar */}
        <form onSubmit={handleSearch} className="w-full max-w-xl">
          <div className="relative flex items-center bg-[rgba(10,14,26,0.92)] border border-[rgba(255,210,125,0.35)] focus-within:border-[#ffd27d] focus-within:ring-2 focus-within:ring-[#ffd27d]/20 rounded-full px-4 py-2.5 shadow-[0_10px_35px_rgba(0,0,0,0.7),inset_0_1px_2px_rgba(255,210,125,0.2)] transition-all">
            <Search className="w-4 h-4 text-[#ffd27d] mr-3 shrink-0 drop-shadow-[0_0_6px_rgba(255,210,125,0.5)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search with ${SEARCH_ENGINES[activeEngine].name} or enter web address...`}
              className="w-full bg-transparent text-[#F8F4EC] placeholder-[#F8F4EC]/40 text-xs focus:outline-none font-whyte-mono"
            />
            <button
              type="submit"
              className="px-4 py-1 rounded-full bg-[rgba(255,210,125,0.2)] hover:bg-[rgba(255,210,125,0.38)] border border-[rgba(255,210,125,0.4)] text-[#ffd27d] text-[11px] font-medium transition-all shrink-0 shadow-sm"
            >
              Search
            </button>
          </div>
        </form>

        {/* View Switcher: Speed Dial vs HTML Live Sandbox */}
        <div className="flex items-center space-x-2 pt-1">
          <button
            onClick={() => {
              soundManager.playClick();
              setActiveView("speeddial");
            }}
            className={`flex items-center space-x-1.5 px-3.5 py-1.5 rounded-full text-xs font-whyte-mono uppercase tracking-wider transition-all border ${
              activeView === "speeddial"
                ? "bg-[rgba(255,210,125,0.18)] border-[rgba(255,210,125,0.45)] text-[#ffd27d] shadow-[0_0_15px_rgba(255,210,125,0.2)]"
                : "bg-[rgba(12,18,32,0.5)] border-transparent text-[#F8F4EC]/50 hover:text-[#F8F4EC]"
            }`}
          >
            <Compass className="w-3.5 h-3.5 text-[#ffd27d]" />
            <span>Speed Dial</span>
          </button>
          <button
            onClick={() => {
              soundManager.playClick();
              setActiveView("sandbox");
            }}
            className={`flex items-center space-x-1.5 px-3.5 py-1.5 rounded-full text-xs font-whyte-mono uppercase tracking-wider transition-all border ${
              activeView === "sandbox"
                ? "bg-[rgba(255,210,125,0.18)] border-[rgba(255,210,125,0.45)] text-[#ffd27d] shadow-[0_0_15px_rgba(255,210,125,0.2)]"
                : "bg-[rgba(12,18,32,0.5)] border-transparent text-[#F8F4EC]/50 hover:text-[#F8F4EC]"
            }`}
          >
            <Code className="w-3.5 h-3.5 text-[#ffd27d]" />
            <span>Live Code Sandbox</span>
          </button>
        </div>
      </div>

      {/* Main View Area */}
      <div className="relative z-10 max-w-4xl mx-auto">
        {activeView === "speeddial" ? (
          <div className="space-y-6 pb-6">
            {SPEED_DIAL.map((group) => (
              <div key={group.category} className="space-y-3">
                <div className="flex items-center space-x-2 text-[11px] font-whyte-mono text-[#ffd27d]/80 uppercase tracking-widest pl-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#ffd27d]/60" />
                  <span>{group.category}</span>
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
                        className="group relative p-4 rounded-[18px] bg-[rgba(12,18,34,0.65)] hover:bg-[rgba(18,26,48,0.85)] border border-[rgba(255,210,125,0.18)] hover:border-[#ffd27d]/70 cursor-pointer transition-all duration-200 shadow-[0_4px_24px_rgba(0,0,0,0.6)] hover:shadow-[0_8px_32px_rgba(255,210,125,0.18)] flex flex-col justify-between"
                      >
                        <div className="flex items-center justify-between mb-3">
                          <div
                            className="p-2.5 rounded-xl transition-all group-hover:scale-110"
                            style={{
                              backgroundColor: `${item.accent}15`,
                              color: item.accent,
                              border: `1px solid ${item.accent}35`,
                              boxShadow: `0 0 12px ${item.accent}25`,
                            }}
                          >
                            <Icon className="w-4 h-4" />
                          </div>
                          <span className="text-[9px] font-whyte-mono uppercase px-2.5 py-0.5 rounded-full bg-white/5 border border-white/10 text-[#F8F4EC]/80">
                            {item.badge}
                          </span>
                        </div>

                        <div>
                          <div className="text-xs font-semibold text-[#F8F4EC] group-hover:text-[#ffd27d] transition-colors truncate">
                            {item.title}
                          </div>
                          <div className="text-[10px] text-[#F8F4EC]/60 line-clamp-2 mt-1 leading-relaxed">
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
          /* Live HTML Sandbox Mode */
          <div className="space-y-3 pb-6">
            <div className="flex items-center justify-between bg-[rgba(12,18,34,0.9)] p-3.5 rounded-t-[18px] border border-[rgba(255,210,125,0.25)]">
              <div className="flex items-center space-x-2 text-xs font-whyte-mono text-[#ffd27d]">
                <Code className="w-4 h-4 drop-shadow-[0_0_6px_rgba(255,210,125,0.5)]" />
                <span>Live Browser Sandbox (HTML5 / CSS / Canvas 2D)</span>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => {
                    soundManager.playClick();
                    setSandboxCode(SYNTHWAVE_SANDBOX_CODE);
                    setSandboxPreview(SYNTHWAVE_SANDBOX_CODE);
                  }}
                  className="flex items-center space-x-1.5 px-3 py-1 rounded-full bg-white/5 hover:bg-white/10 text-xs text-[#F8F4EC]/70 hover:text-[#F8F4EC] border border-white/10 transition-colors"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset Demo</span>
                </button>
                <button
                  onClick={handleRunSandbox}
                  className="flex items-center space-x-1.5 px-4 py-1 rounded-full bg-[rgba(255,210,125,0.22)] hover:bg-[rgba(255,210,125,0.4)] border border-[rgba(255,210,125,0.45)] text-xs text-[#ffd27d] font-semibold shadow-[0_0_15px_rgba(255,210,125,0.25)] transition-all"
                >
                  <Play className="w-3 h-3 fill-[#ffd27d]" />
                  <span>Execute Code</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 h-[410px]">
              {/* Code Editor */}
              <div className="h-full flex flex-col bg-[rgba(6,9,18,0.95)] border border-[rgba(255,210,125,0.2)] rounded-b-[18px] p-3.5 shadow-inner">
                <div className="text-[10px] font-whyte-mono text-[#ffd27d]/70 uppercase tracking-widest mb-1.5 flex items-center justify-between">
                  <span>Source Code</span>
                  <span className="text-[#F8F4EC]/40">Live DOM Injector</span>
                </div>
                <textarea
                  value={sandboxCode}
                  onChange={(e) => setSandboxCode(e.target.value)}
                  className="w-full flex-1 bg-transparent text-[#F8F4EC] font-whyte-mono text-xs focus:outline-none resize-none no-scrollbar leading-relaxed"
                  spellCheck={false}
                />
              </div>

              {/* Live Preview Iframe */}
              <div className="h-full flex flex-col bg-[rgba(6,9,18,0.95)] border border-[rgba(255,210,125,0.2)] rounded-b-[18px] overflow-hidden shadow-inner">
                <div className="bg-[rgba(10,15,28,0.95)] px-3.5 py-1.5 border-b border-[rgba(255,210,125,0.15)] text-[10px] font-whyte-mono text-emerald-400 flex items-center justify-between">
                  <span className="flex items-center space-x-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_6px_#34d399]" />
                    <span>Live Virtual Display</span>
                  </span>
                  <span className="text-[#ffd27d]/70">60 FPS Hardware WebGL</span>
                </div>
                <iframe
                  title="Live Sandbox Preview"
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
