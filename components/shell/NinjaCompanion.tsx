"use client";

import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles,
  Volume2,
  VolumeX,
  Minimize2,
  Send,
  RefreshCw,
  Key,
  Check,
  Copy,
  ArrowRight,
  Bot,
  ExternalLink,
} from "lucide-react";
import { useWindowStore } from "@/stores/useWindowStore";
import { soundManager } from "@/lib/sound";
import { AppId } from "@/types/os.types";

interface WisdomEntry {
  title: string;
  text: string;
  source: string;
}

interface GuideTip {
  title: string;
  text: string;
  actionLabel?: string;
  appToOpen?: AppId;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  model?: string;
  timestamp: string;
}

const SAMURAI_WISDOMS: WisdomEntry[] = [
  {
    title: "BE LIKE WATER",
    text: "Flow around obstacles without resistance. Adapt to the vessel, yet gently carve through the hardest stone.",
    source: "Book of Five Rings · Miyamoto Musashi",
  },
  {
    title: "STILLNESS AND PRECISION",
    text: "In profound stillness resides absolute precision. The shadow moves unseen, yet commands the entire room.",
    source: "Iga Shadow Precepts",
  },
  {
    title: "ONE STROKE, ONE SOUL",
    text: "Pour your undivided spirit into a single stroke. Mastery is not born of haste, but of deliberate, calm presence.",
    source: "Temple Night Codex",
  },
  {
    title: "SHADOW PROVES THE FLAME",
    text: "The shadow bears witness to the flame. Do not shun darkness, for within obscurity your senses awaken.",
    source: "Code of the Five Pagodas",
  },
  {
    title: "THE TEN THOUSAND LEAGUE JOURNEY",
    text: "A journey of ten thousand leagues begins with one mindful step. Sculpt your digital craft task by task.",
    source: "Master Takuan Precepts",
  },
  {
    title: "POLISH THE MIRROR",
    text: "Polish the mirror of your awareness. When unrippled by noise, truth reflects without distortion.",
    source: "Sacred Shrine Lore",
  },
  {
    title: "PATIENCE AS A GOLDEN SHIELD",
    text: "Patience is a shield of gold. Those who master the stillness of time command the flow of all destiny.",
    source: "Hattori Hanzo Legacy",
  },
];

const SHRINE_GUIDES: GuideTip[] = [
  {
    title: "Shadow Terminal Diagnostics",
    text: "Launch the Terminal to explore system commands. Type 'help', 'matrix', 'neofetch', or 'fortune'.",
    actionLabel: "Launch Terminal",
    appToOpen: "terminal",
  },
  {
    title: "Synth Deck Soundscapes",
    text: "Ambient frequencies resonate through the shrine courtyard. Open the Synth Deck to immerse your workflow.",
    actionLabel: "Open Music Player",
    appToOpen: "music",
  },
  {
    title: "Clan Architecture Archives",
    text: "Blueprints, engineering case studies, and specifications are preserved within Portfolio Files.",
    actionLabel: "Inspect Files",
    appToOpen: "files",
  },
  {
    title: "Security Telemetry & Wards",
    text: "The shrine perimeter is monitored in real time. Observe CPU, memory, and firewall telemetry.",
    actionLabel: "View Security",
    appToOpen: "security",
  },
  {
    title: "Oracle CyberNet Browser",
    text: "Venture across the global web through our secure gateway or run code live in the HTML sandbox.",
    actionLabel: "Launch Browser",
    appToOpen: "browser",
  },
];

export const NinjaCompanion: React.FC = () => {
  const [isExpanded, setIsExpanded] = useState(true);
  const [activeTab, setActiveTab] = useState<"ai" | "wisdom" | "guide">("ai");
  const [wisdomIndex, setWisdomIndex] = useState(0);
  const [guideIndex, setGuideIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [userQuery, setUserQuery] = useState("");
  const [ninjaMood, setNinjaMood] = useState<"idle" | "speaking" | "happy" | "thinking">("idle");
  const [isJumping, setIsJumping] = useState(false);

  // Gemini State
  const [apiKey, setApiKey] = useState("");
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [tempKeyInput, setTempKeyInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Chat conversation
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "init-1",
      role: "assistant",
      text: "Greetings, Master. I am Kage, your Samurai AI Companion powered by Google Gemini. I have full authority to solve any mathematical equation, write code, answer questions across science and philosophy, or command Temple.OS apps. How may I assist you?",
      timestamp: "Just now",
      model: "gemini-2.5-flash",
    },
  ]);

  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const windows = useWindowStore((state) => state.windows);
  const openWindow = useWindowStore((state) => state.openWindow);
  const prevWindowsLength = useRef(windows.length);

  const currentWisdom = SAMURAI_WISDOMS[wisdomIndex];
  const currentGuide = SHRINE_GUIDES[guideIndex];

  // Load API Key from localStorage
  useEffect(() => {
    try {
      const savedKey = localStorage.getItem("temple_os_gemini_key");
      if (savedKey) {
        setApiKey(savedKey);
        setTempKeyInput(savedKey);
      }
    } catch {}
  }, []);

  // Auto-scroll chat to bottom
  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  // Proactively react to user opening apps
  useEffect(() => {
    if (windows.length > prevWindowsLength.current) {
      const latestWin = windows[windows.length - 1];
      setNinjaMood("happy");
      setIsJumping(true);
      soundManager.playWisdomChime();
      setTimeout(() => setIsJumping(false), 500);

      const appNames: Record<string, string> = {
        terminal: "Shadow Terminal engaged! Run 'matrix' or 'neofetch' to view digital telemetry.",
        music: "Synth Deck online. Let the resonant lo-fi frequencies sharpen your focus.",
        files: "Clan archives accessed. Inspect specifications and case studies.",
        security: "Shrine ward telemetry active. Hardware sensors and firewall metrics are nominal.",
        browser: "Oracle Browser engaged. Web gateway and HTML code sandbox ready.",
        guestbook: "Public guestbook unrolled. Inscribe your mark on the scroll.",
      };

      if (appNames[latestWin.appId]) {
        setMessages((prev) => [
          ...prev,
          {
            id: `app-${Date.now()}`,
            role: "assistant",
            text: `⚔️ **System Notice:** ${appNames[latestWin.appId]}`,
            timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          },
        ]);
      }
      setTimeout(() => setNinjaMood("idle"), 2500);
    }
    prevWindowsLength.current = windows.length;
  }, [windows]);

  // Handle Save API Key
  const handleSaveKey = () => {
    const trimmed = tempKeyInput.trim();
    setApiKey(trimmed);
    try {
      if (trimmed) {
        localStorage.setItem("temple_os_gemini_key", trimmed);
      } else {
        localStorage.removeItem("temple_os_gemini_key");
      }
    } catch {}
    setShowKeyModal(false);
    soundManager.playWisdomChime();
    setMessages((prev) => [
      ...prev,
      {
        id: `key-${Date.now()}`,
        role: "assistant",
        text: trimmed
          ? "🔑 **Gemini API Key Connected!** Full frontier intelligence is now authorized. Ask me any equation, coding problem, or complex question."
          : "🔑 Gemini API Key cleared. Operating in local assistant mode.",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      },
    ]);
  };

  // Next Wisdom click
  const handleNextWisdom = () => {
    soundManager.playWisdomChime();
    setNinjaMood("speaking");
    setIsJumping(true);
    setTimeout(() => setIsJumping(false), 450);

    if (activeTab === "wisdom") {
      setWisdomIndex((prev) => (prev + 1) % SAMURAI_WISDOMS.length);
    } else if (activeTab === "guide") {
      setGuideIndex((prev) => (prev + 1) % SHRINE_GUIDES.length);
    }
    setTimeout(() => setNinjaMood("idle"), 1600);
  };

  // Click on the Ninja Character
  const handleNinjaClick = () => {
    soundManager.playWisdomChime();
    setNinjaMood("happy");
    setIsJumping(true);
    setTimeout(() => setIsJumping(false), 500);

    if (!isExpanded) {
      setIsExpanded(true);
      return;
    }
    handleNextWisdom();
  };

  // Send query to Gemini AI
  const handleSendQuery = async () => {
    const textToSend = userQuery.trim();
    if (!textToSend || isLoading) return;

    soundManager.playClick();
    setUserQuery("");
    setIsLoading(true);
    setNinjaMood("thinking");
    setActiveTab("ai");

    // Add user message to state
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };
    setMessages((prev) => [...prev, userMsg]);

    try {
      const historyPayload = messages.slice(-6).map((m) => ({
        role: m.role === "user" ? ("user" as const) : ("model" as const),
        text: m.text,
      }));

      const res = await fetch("/api/companion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: textToSend,
          history: historyPayload,
          userApiKey: apiKey || undefined,
        }),
      });

      const data = await res.json();
      const replyRaw = data.reply || "I am contemplating that query, Master. Please ask again.";

      // Check for actions like [ACTION:open_app appId="terminal"]
      const actionMatch = replyRaw.match(/\[ACTION:open_app appId="([a-zA-Z0-9_-]+)"\]/);
      if (actionMatch && actionMatch[1]) {
        const targetApp = actionMatch[1] as AppId;
        setTimeout(() => {
          try {
            openWindow(targetApp);
          } catch {}
        }, 500);
      }

      // Clean out action tag for display
      const cleanReply = replyRaw.replace(/\[ACTION:open_app appId="[a-zA-Z0-9_-]+"\]/g, "").trim();

      const assistantMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: "assistant",
        text: cleanReply,
        model: data.model || "gemini",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };

      setMessages((prev) => [...prev, assistantMsg]);
      setNinjaMood("speaking");
      soundManager.playWisdomChime();
      setTimeout(() => setNinjaMood("idle"), 2500);
    } catch (err: any) {
      console.error("Failed to query companion:", err);
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          text: `⚠️ Master, communications link encountered an anomaly: ${err?.message || "Connection timeout"}. You can also check your Gemini API key in settings (🔑).`,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
      ]);
      setNinjaMood("idle");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopyText = (id: string, text: string) => {
    try {
      navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
      soundManager.playClick();
    } catch {}
  };

  return (
    <motion.div
      drag
      dragMomentum={false}
      initial={{ opacity: 0, y: 20, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      className="fixed bottom-16 right-8 z-[8500] pointer-events-auto select-none"
    >
      <div className="flex flex-col items-end">
        {/* ==============================================================
            AESTHETIC SMOKED TRANSLUCENT GLASS CHAT & WISDOM PANEL
            Matches desktop theme with warm gold accents (NO blue/purple)
            ============================================================== */}
        <AnimatePresence>
          {isExpanded && (
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.88, y: 10 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              className="w-[320px] sm:w-[380px] md:w-[410px] rounded-[20px] border border-[rgba(255,210,125,0.25)] shadow-[inset_0_1px_1px_0_rgba(255,210,125,0.22),0_18px_40px_-8px_rgba(0,0,0,0.75)] backdrop-blur-[18px] bg-[rgba(16,24,42,0.55)] text-[#F8F4EC] font-whyte relative overflow-hidden mb-2 p-3.5 flex flex-col"
              style={{
                maxHeight: "500px",
              }}
            >
              {/* Subtle Warm Gold Radial Glow */}
              <div className="absolute -top-12 left-1/2 -translate-x-1/2 w-64 h-36 bg-[radial-gradient(ellipse_at_center,rgba(255,210,125,0.10)_0%,transparent_70%)] pointer-events-none" />

              {/* Japanese Decorative Corner Motifs in Warm Gold */}
              <div className="absolute top-2 left-2 w-2.5 h-2.5 border-t border-l border-[rgba(255,210,125,0.35)] pointer-events-none" />
              <div className="absolute top-2 right-2 w-2.5 h-2.5 border-t border-r border-[rgba(255,210,125,0.35)] pointer-events-none" />
              <div className="absolute bottom-2 left-2 w-2.5 h-2.5 border-b border-l border-[rgba(255,210,125,0.35)] pointer-events-none" />
              <div className="absolute bottom-2 right-2 w-2.5 h-2.5 border-b border-r border-[rgba(255,210,125,0.35)] pointer-events-none" />

              {/* --------------------------------------------------------
                  HEADER: Samurai Identity, Clean English Tabs & Controls
                  -------------------------------------------------------- */}
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-[rgba(255,210,125,0.18)] relative z-10 shrink-0">
                {/* Left: Shinobi Title & Status Beacon */}
                <div className="flex items-center space-x-2 min-w-0">
                  <span className="w-2 h-2 rounded-full bg-[#ffd27d] animate-pulse shadow-[0_0_8px_#ffd27d] shrink-0" />
                  <div className="flex flex-col">
                    <div className="flex items-center space-x-1.5">
                      <span className="font-whyte-mono text-[10px] tracking-[0.18em] uppercase text-[#ffd27d] font-bold">
                        KAGE
                      </span>
                      <span className="px-1.5 py-0.2 rounded-full bg-[rgba(255,210,125,0.18)] border border-[rgba(255,210,125,0.35)] text-[8px] font-whyte-mono text-[#ffd27d] font-semibold tracking-wider">
                        SAMURAI AI
                      </span>
                    </div>
                    <span className="text-[8.5px] font-whyte-mono text-[#F8F4EC]/60 tracking-wider">
                      {apiKey ? "Gemini Online" : "Frontier Intelligence"}
                    </span>
                  </div>
                </div>

                {/* Right: Clean English Tabs & Controls */}
                <div className="flex items-center space-x-1 shrink-0">
                  {/* Tab: AI */}
                  <button
                    onClick={() => {
                      soundManager.playClick();
                      setActiveTab("ai");
                    }}
                    className={`px-2 py-0.5 rounded-[6px] text-[9.5px] font-whyte-mono uppercase tracking-wider transition-all border flex items-center space-x-1 ${
                      activeTab === "ai"
                        ? "bg-[rgba(255,210,125,0.25)] border-[rgba(255,210,125,0.5)] text-[#ffd27d] font-bold shadow-[0_0_8px_rgba(255,210,125,0.3)]"
                        : "bg-[rgba(16,24,42,0.45)] border-[rgba(255,210,125,0.2)] text-[#F8F4EC]/70 hover:text-[#F8F4EC]"
                    }`}
                  >
                    <Bot className="w-2.5 h-2.5" />
                    <span>AI</span>
                  </button>

                  {/* Tab: Wisdom */}
                  <button
                    onClick={() => {
                      soundManager.playClick();
                      setActiveTab("wisdom");
                    }}
                    className={`px-2 py-0.5 rounded-[6px] text-[9.5px] font-whyte-mono uppercase tracking-wider transition-all border ${
                      activeTab === "wisdom"
                        ? "bg-[rgba(255,210,125,0.25)] border-[rgba(255,210,125,0.5)] text-[#ffd27d] font-bold shadow-[0_0_8px_rgba(255,210,125,0.3)]"
                        : "bg-[rgba(16,24,42,0.45)] border-[rgba(255,210,125,0.2)] text-[#F8F4EC]/70 hover:text-[#F8F4EC]"
                    }`}
                  >
                    <span>WISDOM</span>
                  </button>

                  {/* Tab: Guide */}
                  <button
                    onClick={() => {
                      soundManager.playClick();
                      setActiveTab("guide");
                    }}
                    className={`px-2 py-0.5 rounded-[6px] text-[9.5px] font-whyte-mono uppercase tracking-wider transition-all border ${
                      activeTab === "guide"
                        ? "bg-[rgba(255,210,125,0.25)] border-[rgba(255,210,125,0.5)] text-[#ffd27d] font-bold shadow-[0_0_8px_rgba(255,210,125,0.3)]"
                        : "bg-[rgba(16,24,42,0.45)] border-[rgba(255,210,125,0.2)] text-[#F8F4EC]/70 hover:text-[#F8F4EC]"
                    }`}
                  >
                    <span>GUIDE</span>
                  </button>

                  {/* API Key Modal Button */}
                  <button
                    onClick={() => {
                      soundManager.playClick();
                      setShowKeyModal(true);
                    }}
                    title={apiKey ? "Gemini Key Configured" : "Add Gemini API Key"}
                    className={`p-1 rounded-[6px] transition-colors border ${
                      apiKey
                        ? "border-[#ffd27d]/60 text-[#ffd27d] bg-[#ffd27d]/15"
                        : "border-[rgba(255,210,125,0.25)] text-[#ffd27d]/80 hover:bg-[rgba(255,210,125,0.15)]"
                    }`}
                  >
                    <Key className="w-3.5 h-3.5" />
                  </button>

                  {/* Minimize Button */}
                  <button
                    onClick={() => {
                      soundManager.playClick();
                      setIsExpanded(false);
                    }}
                    title="Minimize to Ninja Figure"
                    className="p-1 rounded-[6px] hover:bg-[rgba(255,210,125,0.15)] text-[#F8F4EC]/80 hover:text-[#F8F4EC] transition-colors"
                  >
                    <Minimize2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* --------------------------------------------------------
                  API KEY CONFIGURATION POPUP OVERLAY
                  -------------------------------------------------------- */}
              {showKeyModal && (
                <div className="absolute inset-x-2 top-12 z-30 p-3.5 rounded-[16px] bg-[rgba(14,20,34,0.96)] border border-[#ffd27d]/40 shadow-2xl backdrop-blur-xl space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-1.5 text-xs font-bold text-[#ffd27d]">
                      <Key className="w-3.5 h-3.5" />
                      <span>Gemini API Key Authority</span>
                    </div>
                    <button
                      onClick={() => setShowKeyModal(false)}
                      className="text-xs text-[#F8F4EC]/60 hover:text-[#F8F4EC]"
                    >
                      ✕
                    </button>
                  </div>
                  <p className="text-[10px] text-[#F8F4EC]/80 leading-relaxed">
                    Paste your Google Gemini API key to grant Kage full authority to solve any equation, code, and reasoning task with live Gemini 2.5 Flash.
                  </p>
                  <input
                    type="password"
                    value={tempKeyInput}
                    onChange={(e) => setTempKeyInput(e.target.value)}
                    placeholder="AIzaSy..."
                    className="w-full px-2.5 py-1.5 rounded-[8px] bg-[rgba(16,24,42,0.8)] border border-[rgba(255,210,125,0.3)] text-xs text-[#F8F4EC] outline-none focus:border-[#ffd27d] font-mono"
                  />
                  <div className="flex items-center justify-between pt-1">
                    <a
                      href="https://aistudio.google.com/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[9.5px] text-[#ffd27d] hover:underline flex items-center space-x-1"
                    >
                      <span>Get Free API Key</span>
                      <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                    <button
                      onClick={handleSaveKey}
                      className="px-3 py-1 rounded-[8px] bg-[#ffd27d] hover:bg-[#ffe099] text-[#1a1308] text-[10px] font-bold uppercase tracking-wider transition-colors"
                    >
                      Save Key
                    </button>
                  </div>
                </div>
              )}

              {/* --------------------------------------------------------
                  TAB 1: GEMINI AI CHAT & EQUATION ENGINE
                  -------------------------------------------------------- */}
              {activeTab === "ai" && (
                <div className="flex-1 flex flex-col min-h-[170px] max-h-[320px] overflow-hidden relative z-10">
                  {/* Scrollable Chat Area */}
                  <div
                    ref={chatScrollRef}
                    className="flex-1 overflow-y-auto space-y-2.5 pr-1 text-xs select-text scrollbar-thin scrollbar-thumb-[rgba(255,210,125,0.2)]"
                  >
                    {messages.map((m) => (
                      <div
                        key={m.id}
                        className={`flex flex-col ${
                          m.role === "user" ? "items-end" : "items-start"
                        }`}
                      >
                        <div
                          className={`max-w-[94%] rounded-[14px] p-2.5 text-[11.5px] leading-relaxed relative group ${
                            m.role === "user"
                              ? "bg-[rgba(255,210,125,0.18)] border border-[rgba(255,210,125,0.35)] text-[#F8F4EC]"
                              : "bg-[rgba(12,18,30,0.65)] border border-[rgba(255,210,125,0.25)] text-[#F8F4EC]"
                          }`}
                        >
                          {/* Role Tag & Copy Button */}
                          <div className="flex items-center justify-between text-[9px] font-whyte-mono text-[#ffd27d]/80 pb-1 border-b border-[rgba(255,210,125,0.12)] mb-1.5">
                            <span className="flex items-center space-x-1">
                              {m.role === "user" ? (
                                <span>You</span>
                              ) : (
                                <>
                                  <Sparkles className="w-2.5 h-2.5 text-[#ffd27d]" />
                                  <span className="text-[#ffd27d]">Kage (Gemini)</span>
                                </>
                              )}
                            </span>
                            <div className="flex items-center space-x-1.5">
                              <span>{m.timestamp}</span>
                              <button
                                onClick={() => handleCopyText(m.id, m.text)}
                                title="Copy answer"
                                className="opacity-60 hover:opacity-100 transition-opacity p-0.5"
                              >
                                {copiedId === m.id ? (
                                  <Check className="w-3 h-3 text-emerald-400" />
                                ) : (
                                  <Copy className="w-3 h-3 text-[#F8F4EC]" />
                                )}
                              </button>
                            </div>
                          </div>

                          {/* Message Body (clean formatting) */}
                          <div className="whitespace-pre-wrap font-sans">
                            {m.text}
                          </div>
                        </div>
                      </div>
                    ))}

                    {/* Thinking Indicator */}
                    {isLoading && (
                      <div className="flex items-center space-x-2 p-2 rounded-[12px] bg-[rgba(16,24,42,0.5)] border border-[rgba(255,210,125,0.3)] text-xs text-[#ffd27d]">
                        <span className="w-2 h-2 rounded-full bg-[#ffd27d] animate-ping" />
                        <span className="font-whyte-mono text-[10px] tracking-wide animate-pulse">
                          Kage is calculating with Gemini AI...
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* --------------------------------------------------------
                  TAB 2: SAMURAI WISDOM MODE (Clean English)
                  -------------------------------------------------------- */}
              {activeTab === "wisdom" && (
                <div className="relative z-10 py-1 min-h-[140px] flex flex-col justify-center space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold tracking-[0.14em] text-[#ffd27d] uppercase">
                      {currentWisdom.title}
                    </span>
                    <span className="text-[9px] font-whyte-mono text-[#F8F4EC]/60 italic tracking-wider">
                      Scroll {wisdomIndex + 1}/{SAMURAI_WISDOMS.length}
                    </span>
                  </div>

                  <p className="text-xs leading-relaxed text-[#F8F4EC] font-normal select-text pl-2 border-l-2 border-[#ffd27d]/50">
                    "{currentWisdom.text}"
                  </p>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[9px] font-whyte-mono text-[#ffd27d]/80">
                      — {currentWisdom.source}
                    </span>
                    <button
                      onClick={handleNextWisdom}
                      className="px-2.5 py-1 rounded-[8px] bg-[rgba(255,210,125,0.18)] hover:bg-[rgba(255,210,125,0.3)] text-[10px] font-whyte-mono text-[#F8F4EC] flex items-center space-x-1 transition-colors"
                    >
                      <RefreshCw className="w-2.5 h-2.5" />
                      <span>Next Wisdom</span>
                    </button>
                  </div>
                </div>
              )}

              {/* --------------------------------------------------------
                  TAB 3: SYSTEM GUIDE MODE (Clean English)
                  -------------------------------------------------------- */}
              {activeTab === "guide" && (
                <div className="relative z-10 py-1 min-h-[140px] flex flex-col justify-center space-y-2">
                  <div className="flex items-center space-x-1.5">
                    <span className="px-1.5 py-0.5 rounded-[5px] bg-[rgba(255,210,125,0.18)] border border-[rgba(255,210,125,0.3)] text-[#ffd27d] text-[9px] font-whyte-mono uppercase tracking-wider font-semibold">
                      COMMAND
                    </span>
                    <span className="text-xs font-semibold text-[#F8F4EC] font-whyte tracking-wide">
                      {currentGuide.title}
                    </span>
                  </div>

                  <p className="text-xs leading-relaxed text-[#F8F4EC]/90 font-normal pl-2 border-l-2 border-[#ffd27d]/50">
                    {currentGuide.text}
                  </p>

                  {currentGuide.actionLabel && currentGuide.appToOpen && (
                    <button
                      onClick={() => {
                        soundManager.playClick();
                        openWindow(currentGuide.appToOpen!);
                      }}
                      className="w-full py-1.5 px-3 rounded-[10px] bg-[rgba(16,24,42,0.6)] hover:bg-[rgba(255,210,125,0.2)] border border-[rgba(255,210,125,0.3)] hover:border-[rgba(255,210,125,0.6)] text-[#F8F4EC] font-whyte-mono text-[11px] uppercase tracking-wider font-semibold transition-all flex items-center justify-center space-x-2 cursor-pointer"
                    >
                      <span>⚡ {currentGuide.actionLabel}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#F8F4EC]" />
                    </button>
                  )}
                </div>
              )}

              {/* --------------------------------------------------------
                  INTERACTIVE INPUT: Clean, Clutter-Free Input
                  -------------------------------------------------------- */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendQuery();
                }}
                className="flex items-center space-x-1.5 pt-2 border-t border-[rgba(255,210,125,0.15)] relative z-10 shrink-0 mt-1"
              >
                <input
                  type="text"
                  value={userQuery}
                  onChange={(e) => setUserQuery(e.target.value)}
                  placeholder="Ask any equation, code, or question..."
                  className="w-full bg-[rgba(16,24,42,0.6)] border border-[rgba(255,210,125,0.25)] focus:border-[#ffd27d] rounded-[10px] px-2.5 py-1.5 text-xs text-[#F8F4EC] placeholder-[#F8F4EC]/40 outline-none transition-all font-whyte"
                />
                <button
                  type="submit"
                  disabled={!userQuery.trim() || isLoading}
                  className="p-1.5 rounded-[10px] bg-[rgba(255,210,125,0.2)] hover:bg-[#ffd27d] hover:text-[#1a1308] disabled:opacity-30 border border-[rgba(255,210,125,0.35)] text-[#ffd27d] transition-all shrink-0 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>

              {/* Thought Box Tail Pointer toward Ninja Figure */}
              <div className="absolute -bottom-1.5 right-10 w-3 h-3 bg-[rgba(16,24,42,0.55)] border-r border-b border-[rgba(255,210,125,0.25)] transform rotate-45 pointer-events-none" />
            </motion.div>
          )}
        </AnimatePresence>

        {/* ==============================================================
            THE COOL SHARP SAMURAI NINJA WARRIOR (AUTHENTIC SHARP DESIGN)
            ============================================================== */}
        <div
          onClick={handleNinjaClick}
          className={`group relative cursor-pointer flex flex-col items-center justify-center transition-transform duration-300 ${
            isJumping ? "-translate-y-4 scale-110" : "hover:scale-105"
          }`}
          title={isExpanded ? "Click to meditate / cycle samurai wisdom" : "Kage · Samurai AI (Click to open)"}
        >
          {/* Ambient Ground Shadow */}
          <div className="absolute bottom-2 w-20 h-6 bg-black/75 blur-md rounded-full pointer-events-none" />

          {/* Full-Body Sharp Samurai Ninja Illustration */}
          <div className="relative animate-ninja-float">
            <svg
              viewBox="0 0 160 200"
              className="w-24 h-28 md:w-28 md:h-32 overflow-visible drop-shadow-[0_14px_28px_rgba(0,0,0,0.85)]"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <defs>
                <linearGradient id="ninjaBlackDark" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#1a1a24" />
                  <stop offset="50%" stopColor="#0d0d12" />
                  <stop offset="100%" stopColor="#050508" />
                </linearGradient>

                <linearGradient id="ninjaBlackCowl" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#22222d" />
                  <stop offset="60%" stopColor="#0f0f15" />
                  <stop offset="100%" stopColor="#060609" />
                </linearGradient>

                <linearGradient id="ninjaHitaiAte" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#1e1e28" />
                  <stop offset="50%" stopColor="#353545" />
                  <stop offset="100%" stopColor="#1a1a24" />
                </linearGradient>

                <linearGradient id="goldAcc" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#fff2cf" />
                  <stop offset="50%" stopColor="#ffd27d" />
                  <stop offset="100%" stopColor="#b8842e" />
                </linearGradient>

                <filter id="shadowBlur" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="3" />
                </filter>
              </defs>

              {/* 1. Foot Shadow */}
              <ellipse cx="80" cy="188" rx="42" ry="7" fill="rgba(0,0,0,0.7)" filter="url(#shadowBlur)" />

              {/* 2. Sheathed Ninjato Katana on Back */}
              <g id="ninja-katana">
                <line
                  x1="40" y1="130"
                  x2="120" y2="44"
                  stroke="#08080c"
                  strokeWidth="7"
                  strokeLinecap="round"
                />
                <line
                  x1="41" y1="129"
                  x2="119" y2="45"
                  stroke="#1c1c26"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
                <circle cx="40" cy="130" r="3.5" fill="#2d2d3c" />

                <rect
                  x="99" y="59"
                  width="11" height="4.5"
                  rx="1.5"
                  transform="rotate(-47 104.5 61)"
                  fill="#2e2e3d"
                  stroke="#ffd27d"
                  strokeWidth="0.8"
                />

                <line
                  x1="105" y1="60"
                  x2="128" y2="36"
                  stroke="#050508"
                  strokeWidth="6"
                  strokeLinecap="round"
                />
                <line x1="110" y1="54" x2="112" y2="52" stroke="#ffd27d" strokeWidth="1.2" />
                <line x1="116" y1="48" x2="118" y2="46" stroke="#ffd27d" strokeWidth="1.2" />
                <line x1="122" y1="42" x2="124" y2="40" stroke="#ffd27d" strokeWidth="1.2" />
                <circle cx="128" cy="36" r="3" fill="#ffd27d" />
              </g>

              {/* 3. Black Headband Ties fluttering in the wind */}
              <g className="origin-[104px_54px] animate-ninja-headband">
                <path
                  d="M 104 54 Q 135 48 146 66 Q 130 72 108 62 Z"
                  fill="#0c0c12"
                  stroke="#252532"
                  strokeWidth="1"
                />
                <path
                  d="M 106 58 Q 140 62 148 82 Q 132 80 110 66 Z"
                  fill="#06060a"
                  stroke="#1c1c24"
                  strokeWidth="0.8"
                />
                <path
                  d="M 104 54 Q 135 48 146 66"
                  stroke="rgba(255,210,125,0.4)"
                  strokeWidth="0.8"
                  fill="none"
                />
              </g>

              {/* 4. Legs & Shin Guards (Kyahan) & Split-Toe Tabi in Black */}
              <g id="ninja-legs">
                <path
                  d="M 62 136 L 54 168 L 66 184 L 74 184 L 72 165 L 75 136 Z"
                  fill="url(#ninjaBlackDark)"
                  stroke="#1f1f2a"
                  strokeWidth="1"
                />
                <path
                  d="M 85 136 L 88 165 L 86 184 L 94 184 L 106 168 L 98 136 Z"
                  fill="#09090e"
                  stroke="#1c1c26"
                  strokeWidth="1"
                />

                <line x1="56" y1="168" x2="72" y2="175" stroke="#252533" strokeWidth="1.2" />
                <line x1="72" y1="168" x2="56" y2="175" stroke="#252533" strokeWidth="1.2" />
                <line x1="88" y1="168" x2="104" y2="175" stroke="#252533" strokeWidth="1.2" />
                <line x1="104" y1="168" x2="88" y2="175" stroke="#252533" strokeWidth="1.2" />

                <path d="M 62 182 L 60 187 L 76 187 L 74 182 Z" fill="#050508" stroke="#1c1c24" strokeWidth="1" />
                <line x1="68" y1="184" x2="68" y2="187" stroke="#ffd27d" strokeWidth="0.8" />

                <path d="M 84 182 L 84 187 L 100 187 L 98 182 Z" fill="#050508" stroke="#1c1c24" strokeWidth="1" />
                <line x1="92" y1="184" x2="92" y2="187" stroke="#ffd27d" strokeWidth="0.8" />
              </g>

              {/* 5. Ninja Torso (Shinobi Uwagi Jacket in Black) */}
              <g id="ninja-torso">
                <path
                  d="M 48 94 L 112 94 L 104 140 L 56 140 Z"
                  fill="#0c0c12"
                  stroke="#1f1f28"
                  strokeWidth="1"
                />

                <path
                  d="M 52 92 L 82 136 L 60 136 L 46 96 Z"
                  fill="url(#ninjaBlackCowl)"
                  stroke="#282836"
                  strokeWidth="1"
                />

                <path
                  d="M 108 92 L 78 136 L 100 136 L 114 96 Z"
                  fill="url(#ninjaBlackDark)"
                  stroke="#22222d"
                  strokeWidth="1"
                />

                <polygon points="76,94 84,94 80,108" fill="#040406" />

                <rect
                  x="54" y="128"
                  width="52" height="11"
                  rx="2.5"
                  fill="#151520"
                  stroke="#2c2c3c"
                  strokeWidth="1"
                />

                <path d="M 76 139 L 74 154 L 80 152 L 78 139 Z" fill="#1e1e2c" stroke="#2c2c3c" strokeWidth="0.8" />
                <path d="M 80 139 L 83 151 L 87 149 L 83 139 Z" fill="#14141e" stroke="#222230" strokeWidth="0.8" />

                <g id="belt-shuriken" transform="translate(62, 131) scale(0.65)">
                  <polygon points="8,0 10,6 16,8 10,10 8,16 6,10 0,8 6,6" fill="#2d2d3c" stroke="#ffd27d" strokeWidth="0.8" />
                </g>
                <g id="belt-shuriken-2" transform="translate(90, 131) scale(0.65)">
                  <polygon points="8,0 10,6 16,8 10,10 8,16 6,10 0,8 6,6" fill="#2d2d3c" stroke="#ffd27d" strokeWidth="0.8" />
                </g>
              </g>

              {/* 6. Arms & Hands */}
              <g id="ninja-arms">
                <path
                  d="M 48 94 Q 32 108 42 126 Q 52 134 68 126 Q 58 116 54 98 Z"
                  fill="url(#ninjaBlackDark)"
                  stroke="#22222f"
                  strokeWidth="1"
                />
                <line x1="42" y1="116" x2="56" y2="124" stroke="#2c2c3e" strokeWidth="1.2" />
                <line x1="44" y1="122" x2="58" y2="130" stroke="#2c2c3e" strokeWidth="1.2" />
                <circle cx="68" cy="126" r="5" fill="#09090d" stroke="#20202c" strokeWidth="1" />
                <g transform="translate(65, 123) scale(0.6)">
                  <polygon points="6,0 7.5,4.5 12,6 7.5,7.5 6,12 4.5,7.5 0,6 4.5,4.5" fill="#36364a" stroke="#ffd27d" strokeWidth="1" />
                </g>

                <path
                  d="M 112 94 Q 128 108 118 126 Q 108 134 92 126 Q 102 116 106 98 Z"
                  fill="#0c0c12"
                  stroke="#1c1c26"
                  strokeWidth="1"
                />
                <line x1="118" y1="116" x2="104" y2="124" stroke="#282838" strokeWidth="1.2" />
                <line x1="116" y1="122" x2="102" y2="130" stroke="#282838" strokeWidth="1.2" />
                <circle cx="92" cy="126" r="5" fill="#07070a" stroke="#1c1c26" strokeWidth="1" />
              </g>

              {/* 7. Layered Scarf / Cowl Wrap */}
              <g id="ninja-cowl-wrap">
                <path
                  d="M 52 86 Q 80 95 108 86 L 112 102 Q 80 110 48 102 Z"
                  fill="url(#ninjaBlackCowl)"
                  stroke="#2b2b3b"
                  strokeWidth="1.2"
                />
                <path
                  d="M 52 86 Q 80 95 108 86"
                  stroke="rgba(255,210,125,0.4)"
                  strokeWidth="1"
                  fill="none"
                />
              </g>

              {/* 8. Sharp Head, Hood, Forehead Guard & Mask */}
              <g id="ninja-head">
                <path
                  d="M 80 28 C 52 28 42 46 42 70 C 42 90 52 102 80 102 C 108 102 118 90 118 70 C 118 46 108 28 80 28 Z"
                  fill="url(#ninjaBlackCowl)"
                  stroke="#252534"
                  strokeWidth="1.4"
                />

                <rect
                  x="50" y="46"
                  width="60" height="13"
                  rx="3.5"
                  fill="#12121a"
                  stroke="#242432"
                  strokeWidth="1"
                />

                <rect
                  x="56" y="47.5"
                  width="48" height="10"
                  rx="2.5"
                  fill="url(#ninjaHitaiAte)"
                  stroke="#3a3a4c"
                  strokeWidth="0.8"
                />

                {/* Golden Shinobi Star Crest */}
                <polygon
                  points="80,49 82,51.5 85,51.5 83,53.5 84,56 80,54.5 76,56 77,53.5 75,51.5 78,51.5"
                  fill="url(#goldAcc)"
                />

                <path
                  d="M 52 61 Q 80 63 108 61 L 106 74 Q 80 77 54 74 Z"
                  fill="#030305"
                />

                {/* Sharp Blinking Eyes with Dynamic Expression */}
                <g className="animate-ninja-blink origin-[80px_68px]">
                  {ninjaMood === "happy" ? (
                    <>
                      <path
                        d="M 64 70 Q 70 63 76 70"
                        stroke="#ffd27d"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        fill="none"
                      />
                      <path
                        d="M 84 70 Q 90 63 96 70"
                        stroke="#ffd27d"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        fill="none"
                      />
                    </>
                  ) : ninjaMood === "thinking" ? (
                    <>
                      <path
                        d="M 66 69 Q 72 65 78 69"
                        stroke="#ffd27d"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        fill="none"
                      />
                      <path
                        d="M 82 69 Q 88 65 94 69"
                        stroke="#ffd27d"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        fill="none"
                      />
                    </>
                  ) : (
                    <>
                      <ellipse cx="70" cy="67.5" rx="5" ry="2.8" fill="#F8F4EC" />
                      <circle cx="71.5" cy="67.5" r="1.8" fill="#ffd27d" />
                      <circle cx="72.2" cy="66.7" r="0.6" fill="#ffffff" />

                      <ellipse cx="90" cy="67.5" rx="5" ry="2.8" fill="#F8F4EC" />
                      <circle cx="88.5" cy="67.5" r="1.8" fill="#ffd27d" />
                      <circle cx="89.2" cy="66.7" r="0.6" fill="#ffffff" />
                    </>
                  )}
                </g>

                <path
                  d="M 48 72 Q 80 75 112 72 L 104 96 Q 80 102 56 96 Z"
                  fill="url(#ninjaBlackDark)"
                  stroke="#262634"
                  strokeWidth="1.2"
                />
                <line
                  x1="80" y1="74"
                  x2="80" y2="94"
                  stroke="#1e1e2a"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />
              </g>
            </svg>
          </div>

          {/* Name Plate beneath Ninja */}
          <div className="mt-1 px-3 py-0.5 rounded-full bg-[rgba(10,14,24,0.9)] border border-[rgba(255,210,125,0.35)] backdrop-blur-md text-[9px] font-whyte-mono uppercase tracking-[0.2em] text-[#ffd27d] group-hover:border-[#ffd27d] transition-all flex items-center space-x-1.5 shadow-[0_4px_12px_rgba(0,0,0,0.5)]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#ffd27d]" />
            <span>KAGE · SHINOBI</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
