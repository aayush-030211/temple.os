"use client";

import React, { useState } from "react";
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
  ExternalLink,
  Flame,
} from "lucide-react";
import { soundManager } from "@/lib/sound";

interface BrowserStartPageProps {
  onNavigate: (url: string) => void;
}

const SPEED_DIAL = [
  {
    category: "Featured & Engineering",
    items: [
      {
        title: "Hacker News",
        url: "https://news.ycombinator.com",
        desc: "Tech, systems, and hacker culture",
        icon: Terminal,
        badge: "Live",
      },
      {
        title: "Wikipedia (Mobile)",
        url: "https://en.m.wikipedia.org",
        desc: "Global open encyclopedia",
        icon: BookOpen,
        badge: "Fast",
      },
      {
        title: "Three.js Documentation",
        url: "https://threejs.org/docs",
        desc: "3D scene graph & WebGL API",
        icon: Boxes,
        badge: "3D",
      },
      {
        title: "DevDocs API Explorer",
        url: "https://devdocs.io",
        desc: "100+ developer documentation sets",
        icon: Code,
        badge: "Docs",
      },
    ],
  },
  {
    category: "Explore & Community",
    items: [
      {
        title: "DuckDuckGo Search",
        url: "https://duckduckgo.com",
        desc: "Privacy-first search engine",
        icon: Search,
        badge: "Privacy",
      },
      {
        title: "CodePen Showcase",
        url: "https://codepen.io",
        desc: "Front-end creative experiments",
        icon: Sparkles,
        badge: "Creative",
      },
      {
        title: "Internet Archive Wayback",
        url: "https://web.archive.org",
        desc: "Historical internet time machine",
        icon: Globe,
        badge: "Archive",
      },
      {
        title: "Temple.OS Source",
        url: "https://github.com/aayush-030211/temple.os",
        desc: "Explore repository and stars",
        icon: Flame,
        badge: "GitHub",
      },
    ],
  },
];

const DEFAULT_SANDBOX_CODE = `<!DOCTYPE html>
<html>
<head>
  <style>
    body {
      margin: 0;
      background: radial-gradient(circle at 50% 20%, #1a103c, #060814);
      color: #F8F4EC;
      font-family: monospace;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      overflow: hidden;
    }
    .neon-title {
      font-size: 2.2rem;
      color: #ffd27d;
      text-shadow: 0 0 10px #ffd27d, 0 0 30px #af50ff;
      margin-bottom: 8px;
      letter-spacing: 2px;
    }
    .badge {
      background: rgba(255, 210, 125, 0.15);
      border: 1px solid rgba(255, 210, 125, 0.4);
      padding: 6px 14px;
      border-radius: 999px;
      font-size: 0.8rem;
      margin-bottom: 24px;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(3, 80px);
      gap: 12px;
    }
    .box {
      width: 80px;
      height: 80px;
      background: rgba(255, 255, 255, 0.05);
      border: 1px solid rgba(175, 80, 255, 0.4);
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      font-size: 1.5rem;
      transition: all 0.3s;
    }
    .box:hover {
      background: rgba(175, 80, 255, 0.3);
      transform: translateY(-4px) scale(1.05);
      box-shadow: 0 0 15px #af50ff;
    }
  </style>
</head>
<body>
  <div class="neon-title">TEMPLE LIVE LAB</div>
  <div class="badge">Interactive HTML5 / CSS3 Sandbox</div>
  <div class="grid">
    <div class="box" onclick="this.innerHTML = '⚡'">⛩️</div>
    <div class="box" onclick="this.innerHTML = '✨'">🌌</div>
    <div class="box" onclick="this.innerHTML = '🔥'">🔮</div>
    <div class="box" onclick="this.innerHTML = '💎'">🏮</div>
    <div class="box" onclick="this.innerHTML = '🚀'">⚔️</div>
    <div class="box" onclick="this.innerHTML = '💫'">🥷</div>
  </div>
  <p style="margin-top: 20px; color: rgba(248,244,236,0.6); font-size: 0.75rem;">
    Click any icon to test interactive DOM events!
  </p>
</body>
</html>`;

export const BrowserStartPage: React.FC<BrowserStartPageProps> = ({ onNavigate }) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeView, setActiveView] = useState<"speeddial" | "sandbox">("speeddial");
  const [sandboxCode, setSandboxCode] = useState(DEFAULT_SANDBOX_CODE);
  const [sandboxPreview, setSandboxPreview] = useState(DEFAULT_SANDBOX_CODE);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;

    soundManager.playClick();
    if (q.startsWith("http://") || q.startsWith("https://") || (q.includes(".") && !q.includes(" "))) {
      onNavigate(q.startsWith("http") ? q : `https://${q}`);
    } else {
      onNavigate(`https://duckduckgo.com/?q=${encodeURIComponent(q)}`);
    }
  };

  const handleRunSandbox = () => {
    soundManager.playClick();
    setSandboxPreview(sandboxCode);
  };

  return (
    <div className="w-full h-full bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[rgba(26,16,60,0.6)] via-[rgba(10,16,28,0.9)] to-[#090909] text-[#F8F4EC] p-6 overflow-y-auto font-whyte space-y-6">
      {/* Top Banner */}
      <div className="max-w-4xl mx-auto flex flex-col items-center text-center space-y-3 pt-4">
        <div className="inline-flex items-center space-x-2 px-3.5 py-1 rounded-full bg-[rgba(255,210,125,0.12)] border border-[rgba(255,210,125,0.3)] text-[#ffd27d] text-[10px] font-whyte-mono uppercase tracking-[0.2em]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#ffd27d] animate-ping" />
          <span>CYBERNET GATEWAY · TEMPLE BROWSER v1.0</span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-semibold tracking-wider text-[#F8F4EC] font-whyte drop-shadow-md">
          Oracle Web Navigator
        </h1>
        <p className="text-xs text-[#F8F4EC]/70 max-w-md">
          Explore the web through the shrine's secure proxy gateway, or test creative code in the live HTML sandbox.
        </p>

        {/* Big Search Bar */}
        <form onSubmit={handleSearch} className="w-full max-w-xl pt-2">
          <div className="relative flex items-center bg-[rgba(16,24,42,0.85)] border border-[rgba(255,210,125,0.35)] focus-within:border-[#ffd27d] focus-within:ring-2 focus-within:ring-[#ffd27d]/20 rounded-full px-4 py-2.5 shadow-2xl transition-all">
            <Search className="w-4 h-4 text-[#ffd27d] mr-2.5 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search duckduckgo or enter any web address..."
              className="w-full bg-transparent text-[#F8F4EC] placeholder-[#F8F4EC]/40 text-xs focus:outline-none font-whyte-mono"
            />
            <button
              type="submit"
              className="px-3 py-1 rounded-full bg-[rgba(255,210,125,0.2)] hover:bg-[rgba(255,210,125,0.35)] text-[#ffd27d] text-[11px] font-medium transition-colors shrink-0"
            >
              Go
            </button>
          </div>
        </form>

        {/* View Switcher: Speed Dial vs HTML Live Sandbox */}
        <div className="flex items-center space-x-2 pt-2">
          <button
            onClick={() => {
              soundManager.playClick();
              setActiveView("speeddial");
            }}
            className={`px-3 py-1 rounded-lg text-xs font-whyte-mono uppercase tracking-wider transition-all border ${
              activeView === "speeddial"
                ? "bg-[rgba(255,210,125,0.2)] border-[rgba(255,210,125,0.4)] text-[#ffd27d]"
                : "bg-transparent border-transparent text-[#F8F4EC]/50 hover:text-[#F8F4EC]"
            }`}
          >
            ⚡ Speed Dial
          </button>
          <button
            onClick={() => {
              soundManager.playClick();
              setActiveView("sandbox");
            }}
            className={`px-3 py-1 rounded-lg text-xs font-whyte-mono uppercase tracking-wider transition-all border ${
              activeView === "sandbox"
                ? "bg-[rgba(255,210,125,0.2)] border-[rgba(255,210,125,0.4)] text-[#ffd27d]"
                : "bg-transparent border-transparent text-[#F8F4EC]/50 hover:text-[#F8F4EC]"
            }`}
          >
            💻 Live HTML Sandbox
          </button>
        </div>
      </div>

      {/* Main View Area */}
      <div className="max-w-4xl mx-auto">
        {activeView === "speeddial" ? (
          <div className="space-y-6">
            {SPEED_DIAL.map((group) => (
              <div key={group.category} className="space-y-2.5">
                <div className="text-[11px] font-whyte-mono text-[#ffd27d]/80 uppercase tracking-widest pl-1">
                  {group.category}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.title}
                        onClick={() => {
                          soundManager.playClick();
                          onNavigate(item.url);
                        }}
                        className="group relative p-3.5 rounded-[14px] bg-[rgba(16,24,42,0.55)] hover:bg-[rgba(22,32,54,0.85)] border border-[rgba(255,210,125,0.18)] hover:border-[#ffd27d]/60 cursor-pointer transition-all duration-200 shadow-lg hover:shadow-[0_4px_20px_rgba(255,210,125,0.15)] flex flex-col justify-between"
                      >
                        <div className="flex items-center justify-between mb-2">
                          <div className="p-2 rounded-lg bg-[rgba(255,210,125,0.12)] text-[#ffd27d] group-hover:scale-110 transition-transform">
                            <Icon className="w-4 h-4" />
                          </div>
                          <span className="text-[9px] font-whyte-mono uppercase px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-[#F8F4EC]/70">
                            {item.badge}
                          </span>
                        </div>
                        <div>
                          <div className="text-xs font-medium text-[#F8F4EC] group-hover:text-[#ffd27d] transition-colors truncate">
                            {item.title}
                          </div>
                          <div className="text-[10px] text-[#F8F4EC]/60 line-clamp-1 mt-0.5">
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
          <div className="space-y-3">
            <div className="flex items-center justify-between bg-[rgba(16,24,42,0.7)] p-2.5 rounded-t-[14px] border border-[rgba(255,210,125,0.2)]">
              <div className="flex items-center space-x-2 text-xs font-whyte-mono text-[#ffd27d]">
                <Code className="w-4 h-4" />
                <span>Live Browser Sandbox (HTML5 / CSS / JavaScript)</span>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => {
                    soundManager.playClick();
                    setSandboxCode(DEFAULT_SANDBOX_CODE);
                    setSandboxPreview(DEFAULT_SANDBOX_CODE);
                  }}
                  className="flex items-center space-x-1 px-2.5 py-1 rounded bg-white/5 hover:bg-white/10 text-xs text-[#F8F4EC]/70 hover:text-[#F8F4EC] transition-colors"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
                <button
                  onClick={handleRunSandbox}
                  className="flex items-center space-x-1 px-3 py-1 rounded bg-[rgba(255,210,125,0.2)] hover:bg-[rgba(255,210,125,0.35)] border border-[rgba(255,210,125,0.4)] text-xs text-[#ffd27d] font-medium transition-colors"
                >
                  <Play className="w-3 h-3 fill-[#ffd27d]" />
                  <span>Run Code</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 h-[380px]">
              {/* Code Editor */}
              <div className="h-full flex flex-col bg-[rgba(10,16,28,0.85)] border border-[rgba(255,210,125,0.15)] rounded-b-[14px] p-3">
                <div className="text-[10px] font-whyte-mono text-[#ffd27d]/60 uppercase mb-1">
                  Source Editor
                </div>
                <textarea
                  value={sandboxCode}
                  onChange={(e) => setSandboxCode(e.target.value)}
                  className="w-full flex-1 bg-transparent text-[#F8F4EC] font-whyte-mono text-xs focus:outline-none resize-none no-scrollbar leading-relaxed"
                  spellCheck={false}
                />
              </div>

              {/* Live Preview Iframe */}
              <div className="h-full flex flex-col bg-[rgba(10,16,28,0.85)] border border-[rgba(255,210,125,0.15)] rounded-b-[14px] overflow-hidden">
                <div className="bg-[rgba(16,24,42,0.9)] px-3 py-1.5 border-b border-[rgba(255,210,125,0.1)] text-[10px] font-whyte-mono text-emerald-400 flex items-center justify-between">
                  <span>● Sandbox Render Output</span>
                  <span className="text-[#F8F4EC]/40">Isolated DOM</span>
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
