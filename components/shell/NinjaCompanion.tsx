"use client";

import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles,
  Volume2,
  VolumeX,
  Minimize2,
  Maximize2,
  Send,
  RefreshCw,
  Key,
  Check,
  Copy,
  ArrowRight,
  Bot,
  Cpu,
  Terminal,
  HelpCircle,
  ExternalLink,
} from "lucide-react";
import { useWindowStore } from "@/stores/useWindowStore";
import { soundManager } from "@/lib/sound";
import { AppId } from "@/types/os.types";

interface WisdomEntry {
  kanji: string;
  romaji: string;
  text: string;
  source: string;
}

interface GuideTip {
  kanji: string;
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
  isLiveGemini?: boolean;
  timestamp: string;
}

const SHINOBI_WISDOMS: WisdomEntry[] = [
  {
    kanji: "水のようにあれ",
    romaji: "Mizu no yō ni are",
    text: "Be like water. Flow around obstacles without resistance, adapt to the vessel, yet gently carve through the hardest stone.",
    source: "Scroll of Five Rings · 五輪書",
  },
  {
    kanji: "静寂に宿る力",
    romaji: "Seijaku ni yadoru chikara",
    text: "In profound stillness resides absolute precision. The shadow moves unseen, yet commands the entire room.",
    source: "Iga Shadow Precepts · 伊賀の教え",
  },
  {
    kanji: "一刀入魂",
    romaji: "Ittō nyūkon",
    text: "Pour your undivided spirit into a single stroke. Mastery is not born of haste, but of deliberate, calm presence.",
    source: "Temple Night Codex · 寺院の写本",
  },
  {
    kanji: "影は光を証す",
    romaji: "Kage wa hikari o akasu",
    text: "The shadow bears witness to the flame. Do not shun darkness, for within obscurity your senses awaken.",
    source: "Clan of the Pagoda · 五重塔の掟",
  },
  {
    kanji: "千里の行も足下に始まる",
    romaji: "Senri no kō mo sokka ni hajimaru",
    text: "A journey of ten thousand leagues begins with one mindful step. Sculpt your digital craft task by task.",
    source: "Master Takuan · 沢庵の教訓",
  },
  {
    kanji: "心の鏡を磨け",
    romaji: "Kokoro no kagami o migake",
    text: "Polish the mirror of your awareness. When unrippled by noise, truth reflects without distortion.",
    source: "Sacred Shrine Lore · 神社の言の葉",
  },
];

const SHRINE_GUIDES: GuideTip[] = [
  {
    kanji: "影の端末",
    title: "Shadow Terminal Diagnostics",
    text: "Launch the Terminal to explore system commands. Type 'help', 'matrix', 'neofetch', or 'fortune'.",
    actionLabel: "Launch Terminal",
    appToOpen: "terminal",
  },
  {
    kanji: "音の波",
    title: "Synth Deck Soundscapes",
    text: "Ambient frequencies resonate through the shrine courtyard. Open the Synth Deck to immerse your workflow.",
    actionLabel: "Open Music Player",
    appToOpen: "music",
  },
  {
    kanji: "一族の記録",
    title: "Clan Architecture Archives",
    text: "Blueprints, engineering case studies, and specifications are preserved within Portfolio Files.",
    actionLabel: "Inspect Files",
    appToOpen: "files",
  },
  {
    kanji: "結界の監視",
    title: "Security Telemetry & Wards",
    text: "The shrine perimeter is monitored in real time. Observe CPU, memory, and firewall telemetry.",
    actionLabel: "View Security",
    appToOpen: "security",
  },
  {
    kanji: "電脳の海へ",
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
      text: "Kon'nichiwa, Master. I am Kage (影), your Shinobi AI Companion powered by Google Gemini. I have full authority to solve any mathematical equation, write code, answer questions across science and philosophy, or command Temple.OS apps. How may I serve you?",
      timestamp: "Just now",
      isLiveGemini: true,
      model: "gemini-2.5-flash",
    },
  ]);

  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const windows = useWindowStore((state) => state.windows);
  const openWindow = useWindowStore((state) => state.openWindow);
  const prevWindowsLength = useRef(windows.length);

  const currentWisdom = SHINOBI_WISDOMS[wisdomIndex];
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
        terminal: "Shadow Terminal online! Try running 'matrix' or 'neofetch'.",
        music: "Synth Deck activated. Resonant lo-fi frequencies channel through the shrine.",
        files: "Clan archives accessed. Inspect specifications and case studies.",
        security: "Shrine ward telemetry active. Firewall and memory sensors are nominal.",
        browser: "Oracle Browser engaged. Web gateway and HTML code sandbox ready.",
        guestbook: "Public guestbook unrolled. Inscribe your mark on the scroll.",
      };

      if (appNames[latestWin.appId]) {
        setMessages((prev) => [
          ...prev,
          {
            id: `app-${Date.now()}`,
            role: "assistant",
            text: `⚡ **System Event:** ${appNames[latestWin.appId]}`,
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
          : "🔑 Gemini API Key cleared. Operating in local shinobi assistant mode.",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        isLiveGemini: !!trimmed,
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
      setWisdomIndex((prev) => (prev + 1) % SHINOBI_WISDOMS.length);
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
  const handleSendQuery = async (queryText?: string) => {
    const textToSend = (queryText || userQuery).trim();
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
      // Build conversation history for context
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
      const replyRaw = data.reply || "I am meditating on that question, Master. Please try again.";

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
        isLiveGemini: data.isLiveGemini ?? !!apiKey,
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
          text: `⚠️ Master, my communication link encountered an anomaly: ${err?.message || "Connection timeout"}. You can also verify your Gemini API key in settings (🔑).`,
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
            AESTHETIC SMOKED GLASS GEMINI AI CHAT & WISDOM PANEL
            ============================================================== */}
        <AnimatePresence>
          {isExpanded && (
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 14 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.88, y: 10 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              className="w-[320px] sm:w-[390px] md:w-[420px] rounded-[22px] border border-[rgba(255,210,125,0.30)] shadow-[inset_0_1px_1px_0_rgba(255,210,125,0.3),0_20px_45px_-8px_rgba(0,0,0,0.85)] backdrop-blur-[20px] bg-[rgba(16,12,18,0.78)] text-[#F8F4EC] font-whyte relative overflow-hidden mb-2 p-3.5 flex flex-col"
              style={{
                maxHeight: "540px",
              }}
            >
              {/* Subtle Ambient Radial Gold Glow behind text */}
              <div className="absolute -top-12 left-1/2 -translate-x-1/2 w-64 h-36 bg-[radial-gradient(ellipse_at_center,rgba(255,210,125,0.12)_0%,transparent_70%)] pointer-events-none" />

              {/* Japanese Decorative Corner Motifs */}
              <div className="absolute top-2 left-2 w-2.5 h-2.5 border-t border-l border-[rgba(255,210,125,0.4)] pointer-events-none" />
              <div className="absolute top-2 right-2 w-2.5 h-2.5 border-t border-r border-[rgba(255,210,125,0.4)] pointer-events-none" />
              <div className="absolute bottom-2 left-2 w-2.5 h-2.5 border-b border-l border-[rgba(255,210,125,0.4)] pointer-events-none" />
              <div className="absolute bottom-2 right-2 w-2.5 h-2.5 border-b border-r border-[rgba(255,210,125,0.4)] pointer-events-none" />

              {/* --------------------------------------------------------
                  HEADER: Identity, Gemini Badge, Tab Switcher & Actions
                  -------------------------------------------------------- */}
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-[rgba(255,210,125,0.18)] relative z-10 shrink-0">
                {/* Left: Shinobi Title & Model Indicator */}
                <div className="flex items-center space-x-2 min-w-0">
                  <span className="w-2 h-2 rounded-full bg-[#38bdf8] animate-pulse shadow-[0_0_10px_#38bdf8] shrink-0" />
                  <div className="flex flex-col">
                    <div className="flex items-center space-x-1.5">
                      <span className="font-whyte-mono text-[10px] tracking-[0.16em] uppercase text-[#ffd27d] font-bold">
                        KAGE · 影
                      </span>
                      <span className="px-1.5 py-0.2 rounded-full bg-gradient-to-r from-[#0284c7]/40 to-[#38bdf8]/30 border border-[#38bdf8]/50 text-[8px] font-whyte-mono text-[#7dd3fc] font-semibold tracking-wider">
                        GEMINI AI
                      </span>
                    </div>
                    <span className="text-[8.5px] font-whyte-mono text-[#F8F4EC]/60 tracking-wider">
                      {apiKey ? "Live Gemini Authorized" : "Frontier AI Ready"}
                    </span>
                  </div>
                </div>

                {/* Right: Tabs & Controls */}
                <div className="flex items-center space-x-1 shrink-0">
                  {/* Tab: Gemini AI */}
                  <button
                    onClick={() => {
                      soundManager.playClick();
                      setActiveTab("ai");
                    }}
                    className={`px-2 py-0.5 rounded-[6px] text-[9.5px] font-whyte-mono uppercase tracking-wider transition-all border flex items-center space-x-1 ${
                      activeTab === "ai"
                        ? "bg-[rgba(56,189,248,0.22)] border-[rgba(56,189,248,0.5)] text-[#7dd3fc] font-medium shadow-[0_0_8px_rgba(56,189,248,0.3)]"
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
                        ? "bg-[rgba(255,210,125,0.22)] border-[rgba(255,210,125,0.45)] text-[#F8F4EC] font-medium shadow-[0_0_6px_rgba(255,210,125,0.25)]"
                        : "bg-[rgba(16,24,42,0.45)] border-[rgba(255,210,125,0.2)] text-[#F8F4EC]/70 hover:text-[#F8F4EC]"
                    }`}
                  >
                    巻物
                  </button>

                  {/* Tab: Guide */}
                  <button
                    onClick={() => {
                      soundManager.playClick();
                      setActiveTab("guide");
                    }}
                    className={`px-2 py-0.5 rounded-[6px] text-[9.5px] font-whyte-mono uppercase tracking-wider transition-all border ${
                      activeTab === "guide"
                        ? "bg-[rgba(255,210,125,0.22)] border-[rgba(255,210,125,0.45)] text-[#F8F4EC] font-medium shadow-[0_0_6px_rgba(255,210,125,0.25)]"
                        : "bg-[rgba(16,24,42,0.45)] border-[rgba(255,210,125,0.2)] text-[#F8F4EC]/70 hover:text-[#F8F4EC]"
                    }`}
                  >
                    案内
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
                        ? "border-[#38bdf8]/50 text-[#38bdf8] bg-[#38bdf8]/10"
                        : "border-[rgba(255,210,125,0.2)] text-[#ffd27d] hover:bg-[rgba(255,210,125,0.15)]"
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
                <div className="absolute inset-x-2 top-12 z-30 p-3.5 rounded-[16px] bg-[rgba(10,14,24,0.96)] border border-[#38bdf8]/50 shadow-2xl backdrop-blur-xl space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-1.5 text-xs font-bold text-[#38bdf8]">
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
                    className="w-full px-2.5 py-1.5 rounded-[8px] bg-[rgba(16,24,42,0.8)] border border-[rgba(255,210,125,0.3)] text-xs text-[#F8F4EC] outline-none focus:border-[#38bdf8] font-mono"
                  />
                  <div className="flex items-center justify-between pt-1">
                    <a
                      href="https://aistudio.google.com/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[9.5px] text-[#38bdf8] hover:underline flex items-center space-x-1"
                    >
                      <span>Get Free API Key</span>
                      <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                    <button
                      onClick={handleSaveKey}
                      className="px-3 py-1 rounded-[8px] bg-[#38bdf8] hover:bg-[#0284c7] text-[#050b14] text-[10px] font-bold uppercase tracking-wider transition-colors"
                    >
                      Save Key
                    </button>
                  </div>
                </div>
              )}

              {/* --------------------------------------------------------
                  TAB 1: GEMINI AI CONVERSATION & EQUATION ENGINE
                  -------------------------------------------------------- */}
              {activeTab === "ai" && (
                <div className="flex-1 flex flex-col min-h-[160px] max-h-[300px] overflow-hidden relative z-10">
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
                          className={`max-w-[92%] rounded-[14px] p-2.5 text-[11.5px] leading-relaxed relative group ${
                            m.role === "user"
                              ? "bg-[rgba(255,210,125,0.18)] border border-[rgba(255,210,125,0.35)] text-[#F8F4EC]"
                              : "bg-[rgba(16,24,42,0.65)] border border-[rgba(56,189,248,0.25)] text-[#F8F4EC]"
                          }`}
                        >
                          {/* Role Tag & Copy Button */}
                          <div className="flex items-center justify-between text-[9px] font-whyte-mono text-[#ffd27d]/75 pb-1 border-b border-[rgba(255,210,125,0.1)] mb-1.5">
                            <span className="flex items-center space-x-1">
                              {m.role === "user" ? (
                                <span>You</span>
                              ) : (
                                <>
                                  <Sparkles className="w-2.5 h-2.5 text-[#38bdf8]" />
                                  <span className="text-[#38bdf8]">Kage (Gemini)</span>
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

                          {/* Message Body (formatted equations and code) */}
                          <div className="whitespace-pre-wrap font-sans">
                            {m.text}
                          </div>
                        </div>
                      </div>
                    ))}

                    {/* Thinking Indicator */}
                    {isLoading && (
                      <div className="flex items-center space-x-2 p-2 rounded-[12px] bg-[rgba(16,24,42,0.5)] border border-[#38bdf8]/30 text-xs text-[#38bdf8]">
                        <span className="w-2 h-2 rounded-full bg-[#38bdf8] animate-ping" />
                        <span className="font-whyte-mono text-[10px] tracking-wide animate-pulse">
                          Channelling Gemini · Calculating equation & reasoning...
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* --------------------------------------------------------
                  TAB 2: SACRED SHINOBI WISDOM MODE
                  -------------------------------------------------------- */}
              {activeTab === "wisdom" && (
                <div className="relative z-10 py-1 min-h-[120px] flex flex-col justify-center space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm sm:text-base font-bold tracking-[0.16em] text-[#ffd27d] drop-shadow-[0_0_8px_rgba(255,210,125,0.4)]">
                      「 {currentWisdom.kanji} 」
                    </span>
                    <span className="text-[9px] font-whyte-mono text-[#F8F4EC]/50 italic tracking-wider">
                      {currentWisdom.romaji}
                    </span>
                  </div>

                  <p className="text-xs leading-relaxed text-[#F8F4EC] font-normal select-text pl-2 border-l-2 border-[#ffd27d]/40">
                    {currentWisdom.text}
                  </p>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[9px] font-whyte-mono text-[#ffd27d]/75">
                      Scroll {wisdomIndex + 1}/{SHINOBI_WISDOMS.length}
                    </span>
                    <button
                      onClick={handleNextWisdom}
                      className="px-2.5 py-1 rounded-[8px] bg-[rgba(255,210,125,0.15)] hover:bg-[rgba(255,210,125,0.3)] text-[10px] font-whyte-mono text-[#F8F4EC] flex items-center space-x-1"
                    >
                      <RefreshCw className="w-2.5 h-2.5" />
                      <span>Next Scroll</span>
                    </button>
                  </div>
                </div>
              )}

              {/* --------------------------------------------------------
                  TAB 3: SHRINE SYSTEM GUIDE MODE
                  -------------------------------------------------------- */}
              {activeTab === "guide" && (
                <div className="relative z-10 py-1 min-h-[120px] flex flex-col justify-center space-y-2">
                  <div className="flex items-center space-x-1.5">
                    <span className="px-1.5 py-0.5 rounded-[5px] bg-[rgba(255,210,125,0.18)] border border-[rgba(255,210,125,0.3)] text-[#ffd27d] text-[9px] font-whyte-mono uppercase tracking-wider font-semibold">
                      {currentGuide.kanji}
                    </span>
                    <span className="text-xs font-semibold text-[#F8F4EC] font-whyte tracking-wide">
                      {currentGuide.title}
                    </span>
                  </div>

                  <p className="text-xs leading-relaxed text-[#F8F4EC]/90 font-normal pl-2 border-l-2 border-[#ffd27d]/40">
                    {currentGuide.text}
                  </p>

                  {currentGuide.actionLabel && currentGuide.appToOpen && (
                    <button
                      onClick={() => {
                        soundManager.playClick();
                        openWindow(currentGuide.appToOpen!);
                      }}
                      className="w-full py-1.5 px-3 rounded-[10px] bg-[rgba(16,24,42,0.6)] hover:bg-[rgba(255,210,125,0.2)] border border-[rgba(255,210,125,0.3)] hover:border-[rgba(255,210,125,0.6)] text-[#F8F4EC] font-whyte-mono text-[11px] uppercase tracking-wider font-semibold transition-all flex items-center justify-center space-x-2"
                    >
                      <span>⚡ {currentGuide.actionLabel}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-[#F8F4EC]" />
                    </button>
                  )}
                </div>
              )}

              {/* --------------------------------------------------------
                  QUICK PROMPT CHIPS (Equations, Coding & Actions)
                  -------------------------------------------------------- */}
              <div className="flex flex-wrap gap-1 pt-2 pb-1.5 border-t border-[rgba(255,210,125,0.15)] relative z-10 shrink-0">
                <button
                  onClick={() => handleSendQuery("Solve: 4x^2 - 16 = 0 step by step")}
                  className="px-2 py-0.5 rounded-[7px] bg-[rgba(56,189,248,0.15)] hover:bg-[rgba(56,189,248,0.3)] border border-[#38bdf8]/30 text-[9.5px] text-[#7dd3fc] transition-all font-whyte-mono flex items-center space-x-1"
                >
                  <span>🧮 Solve: 4x² - 16 = 0</span>
                </button>
                <button
                  onClick={() => handleSendQuery("Calculate: integral of x * e^x dx")}
                  className="px-2 py-0.5 rounded-[7px] bg-[rgba(56,189,248,0.15)] hover:bg-[rgba(56,189,248,0.3)] border border-[#38bdf8]/30 text-[9.5px] text-[#7dd3fc] transition-all font-whyte-mono flex items-center space-x-1"
                >
                  <span>∫ x·e^x dx</span>
                </button>
                <button
                  onClick={() => handleSendQuery("Write a Python script for binary search with explanation")}
                  className="px-2 py-0.5 rounded-[7px] bg-[rgba(16,24,42,0.45)] hover:bg-[rgba(255,210,125,0.18)] border border-[rgba(255,210,125,0.22)] text-[9.5px] text-[#F8F4EC]/80 hover:text-[#F8F4EC] transition-all font-whyte-mono"
                >
                  💻 Python Binary Search
                </button>
                <button
                  onClick={() => handleSendQuery("Open the shadow terminal and show commands")}
                  className="px-2 py-0.5 rounded-[7px] bg-[rgba(16,24,42,0.45)] hover:bg-[rgba(255,210,125,0.18)] border border-[rgba(255,210,125,0.22)] text-[9.5px] text-[#F8F4EC]/80 hover:text-[#F8F4EC] transition-all font-whyte-mono"
                >
                  ⚡ Open Terminal
                </button>
              </div>

              {/* --------------------------------------------------------
                  INTERACTIVE INPUT: Full Authority Gemini Question Box
                  -------------------------------------------------------- */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendQuery();
                }}
                className="flex items-center space-x-1.5 pt-1 relative z-10 shrink-0"
              >
                <input
                  type="text"
                  value={userQuery}
                  onChange={(e) => setUserQuery(e.target.value)}
                  placeholder="Ask any equation, code, or question..."
                  className="w-full bg-[rgba(16,24,42,0.55)] border border-[rgba(255,210,125,0.25)] focus:border-[#38bdf8] rounded-[10px] px-2.5 py-1.5 text-xs text-[#F8F4EC] placeholder-[#F8F4EC]/40 outline-none transition-all font-whyte"
                />
                <button
                  type="submit"
                  disabled={!userQuery.trim() || isLoading}
                  className="p-1.5 rounded-[10px] bg-[rgba(56,189,248,0.25)] hover:bg-[#38bdf8] hover:text-[#050b14] disabled:opacity-30 border border-[#38bdf8]/50 text-[#7dd3fc] transition-all shrink-0 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>

              {/* Thought Box Tail Pointer toward Ninja Figure */}
              <div className="absolute -bottom-1.5 right-10 w-3 h-3 bg-[rgba(16,12,18,0.78)] border-r border-b border-[rgba(255,210,125,0.3)] transform rotate-45 pointer-events-none" />
            </motion.div>
          )}
        </AnimatePresence>

        {/* ==============================================================
            THE BLACK SHINOBI COMPANION FIGURE (FULL-BODY NINJA)
            ============================================================== */}
        <div
          onClick={handleNinjaClick}
          className={`group relative cursor-pointer flex flex-col items-center justify-center transition-transform duration-300 ${
            isJumping ? "-translate-y-4 scale-110" : "hover:scale-105"
          }`}
          title={isExpanded ? "Click to meditate / cycle shinobi wisdom" : "Kage · Gemini AI Companion (Click to open)"}
        >
          {/* Ambient Ground Shadow & Soft Lantern Halo */}
          <div className="absolute bottom-2 w-20 h-6 bg-black/70 blur-md rounded-full pointer-events-none" />

          {/* Full-Body Ninja Character Illustration (All Dressed in Black) */}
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
                <path d="M 84 182 L 82 187 L 98 187 L 96 182 Z" fill="#050508" stroke="#1c1c24" strokeWidth="1" />
                <line x1="68" y1="184" x2="68" y2="187" stroke="#1f1f2d" strokeWidth="0.8" />
                <line x1="90" y1="184" x2="90" y2="187" stroke="#1f1f2d" strokeWidth="0.8" />
              </g>

              {/* 5. Torso & Shinobi Shozoku Tunic */}
              <g id="ninja-torso">
                <path
                  d="M 52 88 L 108 88 L 102 138 L 58 138 Z"
                  fill="url(#ninjaBlackCowl)"
                  stroke="#181822"
                  strokeWidth="1"
                />

                {/* V-Neck Kimono Wrap Collar */}
                <path d="M 64 88 L 80 120 L 76 122 L 58 88 Z" fill="#1e1e28" />
                <path d="M 96 88 L 78 123 L 84 125 L 102 88 Z" fill="#14141e" />

                {/* Dark Charcoal Sash Belt (Obi) with Gold Accent Knot */}
                <rect x="56" y="122" width="48" height="12" rx="2" fill="#0a0a0f" stroke="#2c2c3b" strokeWidth="0.8" />
                <circle cx="80" cy="128" r="3.2" fill="url(#goldAcc)" />
                <path d="M 78 131 L 76 148 L 79 148 L 81 131 Z" fill="#0c0c14" />
                <path d="M 81 131 L 84 146 L 81 146 L 79 131 Z" fill="#1a1a24" />
              </g>

              {/* 6. Arms & Forearm Guards (Tekko) */}
              <g id="ninja-arms">
                <path
                  d="M 54 90 L 38 118 L 46 130 L 60 102 Z"
                  fill="url(#ninjaBlackDark)"
                  stroke="#1b1b26"
                  strokeWidth="1"
                />
                <circle cx="43" cy="128" r="5.5" fill="#0b0b10" stroke="#252535" strokeWidth="1" />

                <path
                  d="M 106 90 L 122 118 L 114 130 L 100 102 Z"
                  fill="url(#ninjaBlackDark)"
                  stroke="#1b1b26"
                  strokeWidth="1"
                />
                <circle cx="117" cy="128" r="5.5" fill="#0b0b10" stroke="#252535" strokeWidth="1" />
              </g>

              {/* 7. Ninja Head, Cowl Mask & Hitai-Ate (Forehead Plate) */}
              <g id="ninja-head">
                {/* Cowl Hood */}
                <ellipse cx="80" cy="58" rx="28" ry="30" fill="url(#ninjaBlackCowl)" stroke="#1a1a26" strokeWidth="1" />

                {/* Face Opening for Eyes */}
                <ellipse cx="80" cy="57" rx="18" ry="11" fill="#0e0e14" />

                {/* Eyes - Dynamic based on mood */}
                {ninjaMood === "thinking" ? (
                  /* Meditating / Chakra Eyes (Closed serene arcs) */
                  <g>
                    <path d="M 68 57 Q 73 60 78 57" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" fill="none" />
                    <path d="M 82 57 Q 87 60 92 57" stroke="#38bdf8" strokeWidth="2" strokeLinecap="round" fill="none" />
                  </g>
                ) : ninjaMood === "happy" ? (
                  /* Happy Joyful Arcs */
                  <g>
                    <path d="M 68 58 Q 73 54 78 58" stroke="#ffd27d" strokeWidth="2" strokeLinecap="round" fill="none" />
                    <path d="M 82 58 Q 87 54 92 58" stroke="#ffd27d" strokeWidth="2" strokeLinecap="round" fill="none" />
                  </g>
                ) : (
                  /* Focused Piercing Eyes */
                  <g>
                    {/* Left Eye */}
                    <ellipse cx="73" cy="56" rx="4.5" ry="3" fill="#ffffff" />
                    <circle cx="74" cy="56" r="2.2" fill="#0a0a0f" />
                    <circle cx="75" cy="55" r="0.9" fill="#ffd27d" />

                    {/* Right Eye */}
                    <ellipse cx="87" cy="56" rx="4.5" ry="3" fill="#ffffff" />
                    <circle cx="86" cy="56" r="2.2" fill="#0a0a0f" />
                    <circle cx="85" cy="55" r="0.9" fill="#ffd27d" />
                  </g>
                )}

                {/* Lower Mask Wrap */}
                <path
                  d="M 62 62 Q 80 66 98 62 L 96 74 Q 80 82 64 74 Z"
                  fill="#08080c"
                  stroke="#1c1c24"
                  strokeWidth="0.8"
                />

                {/* Metallic Shinobi Forehead Protector (Hitai-ate) */}
                <rect x="62" y="38" width="36" height="8" rx="2" fill="url(#ninjaHitaiAte)" stroke="#ffd27d" strokeWidth="0.8" />
                {/* Engraved Clan Mon / Kanji in Gold */}
                <circle cx="80" cy="42" r="2.4" fill="none" stroke="#ffd27d" strokeWidth="0.8" />
                <line x1="80" y1="40" x2="80" y2="44" stroke="#ffd27d" strokeWidth="0.6" />
                <line x1="78" y1="42" x2="82" y2="42" stroke="#ffd27d" strokeWidth="0.6" />
              </g>
            </svg>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
