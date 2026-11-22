"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  ArrowLeft,
  ArrowRight,
  RotateCw,
  Home,
  Lock,
  Star,
  ExternalLink,
  BookOpen,
  Shield,
  Clock,
  Sparkles,
  Copy,
  Check,
} from "lucide-react";
import { soundManager } from "@/lib/sound";

interface BrowserNavBarProps {
  url: string;
  displayUrl: string;
  canGoBack: boolean;
  canGoForward: boolean;
  isLoading: boolean;
  isBookmarked: boolean;
  isReaderMode: boolean;
  useProxy: boolean;
  onNavigate: (newUrl: string) => void;
  onGoBack: () => void;
  onGoForward: () => void;
  onReload: () => void;
  onGoHome: () => void;
  onToggleBookmark: () => void;
  onToggleReaderMode: () => void;
  onToggleProxy: () => void;
  onOpenExternal: () => void;
  onOpenHistory: () => void;
}

export const BrowserNavBar: React.FC<BrowserNavBarProps> = ({
  url,
  displayUrl,
  canGoBack,
  canGoForward,
  isLoading,
  isBookmarked,
  isReaderMode,
  useProxy,
  onNavigate,
  onGoBack,
  onGoForward,
  onReload,
  onGoHome,
  onToggleBookmark,
  onToggleReaderMode,
  onToggleProxy,
  onOpenExternal,
  onOpenHistory,
}) => {
  const [inputValue, setInputValue] = useState(displayUrl);
  const [isFocused, setIsFocused] = useState(false);
  const [copied, setCopied] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setInputValue(displayUrl);
  }, [displayUrl]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    let query = inputValue.trim();
    if (!query) return;

    soundManager.playClick();

    // Sanitize any accidental scheme duplication
    if (query.startsWith("https://temple://")) {
      query = query.replace("https://", "");
    } else if (query.startsWith("http://temple://")) {
      query = query.replace("http://", "");
    }

    if (query.startsWith("temple://")) {
      onNavigate(query);
      return;
    }

    // Direct YouTube navigation shortcut
    const lowerQuery = query.toLowerCase();
    if (lowerQuery === "youtube" || lowerQuery === "yt") {
      onNavigate("temple://youtube");
      return;
    }

    // Direct Google search or URL
    if (
      query.startsWith("http://") ||
      query.startsWith("https://") ||
      (query.includes(".") && !query.includes(" "))
    ) {
      const finalUrl =
        query.startsWith("http://") || query.startsWith("https://")
          ? query
          : `https://${query}`;
      onNavigate(finalUrl);
    } else {
      // Real Google Search in iframe
      const searchUrl = `https://www.google.com/search?igu=1&q=${encodeURIComponent(query)}`;
      onNavigate(searchUrl);
    }
  };

  const handleCopyUrl = (e: React.MouseEvent) => {
    e.stopPropagation();
    soundManager.playClick();
    const copyTarget = url.startsWith("temple://") ? displayUrl : url;
    if (copyTarget && typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(copyTarget);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const isInternal = url.startsWith("temple://");

  // Extract domain for clean display badge
  let domain = "";
  try {
    if (url.startsWith("temple://youtube")) {
      domain = "youtube.com";
    } else if (!isInternal && url) {
      const u = new URL(url);
      domain = u.hostname.replace(/^www\./, "");
    }
  } catch {
    domain = "";
  }

  return (
    <div className="flex items-center space-x-2 px-3 py-2 bg-[rgba(8,12,22,0.92)] border-b border-[rgba(255,210,125,0.18)] text-[#F8F4EC] select-none backdrop-blur-md">
      {/* Navigation Controls */}
      <div className="flex items-center space-x-1 shrink-0">
        <button
          onClick={() => {
            soundManager.playClick();
            onGoBack();
          }}
          disabled={!canGoBack}
          title="Back"
          className="p-1.5 rounded-lg text-[#F8F4EC]/70 hover:text-[#ffd27d] hover:bg-[rgba(255,210,125,0.12)] border border-transparent hover:border-[rgba(255,210,125,0.2)] disabled:opacity-25 disabled:pointer-events-none transition-all"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>

        <button
          onClick={() => {
            soundManager.playClick();
            onGoForward();
          }}
          disabled={!canGoForward}
          title="Forward"
          className="p-1.5 rounded-lg text-[#F8F4EC]/70 hover:text-[#ffd27d] hover:bg-[rgba(255,210,125,0.12)] border border-transparent hover:border-[rgba(255,210,125,0.2)] disabled:opacity-25 disabled:pointer-events-none transition-all"
        >
          <ArrowRight className="w-4 h-4" />
        </button>

        <button
          onClick={() => {
            soundManager.playClick();
            onReload();
          }}
          title="Reload"
          className="p-1.5 rounded-lg text-[#F8F4EC]/70 hover:text-[#ffd27d] hover:bg-[rgba(255,210,125,0.12)] border border-transparent hover:border-[rgba(255,210,125,0.2)] transition-all"
        >
          <RotateCw className={`w-4 h-4 ${isLoading ? "animate-spin text-[#ffd27d]" : ""}`} />
        </button>

        <button
          onClick={() => {
            soundManager.playClick();
            onGoHome();
          }}
          title="Home Portal (temple://home)"
          className="p-1.5 rounded-lg text-[#F8F4EC]/70 hover:text-[#ffd27d] hover:bg-[rgba(255,210,125,0.12)] border border-transparent hover:border-[rgba(255,210,125,0.2)] transition-all"
        >
          <Home className="w-4 h-4" />
        </button>
      </div>

      {/* Omnibox Address & Search Bar */}
      <form onSubmit={handleSubmit} className="flex-1 min-w-0">
        <div
          className={`relative flex items-center w-full bg-[rgba(6,9,18,0.95)] border rounded-full px-3.5 py-1.5 text-xs font-whyte transition-all duration-200 shadow-[inset_0_1px_4px_rgba(0,0,0,0.8)] ${
            isFocused
              ? "border-[#ffd27d] ring-2 ring-[#ffd27d]/20 shadow-[0_0_15px_rgba(255,210,125,0.2)]"
              : "border-[rgba(255,210,125,0.25)] hover:border-[rgba(255,210,125,0.45)]"
          }`}
        >
          {/* Security & Protocol Chip */}
          <div className="flex items-center space-x-1.5 mr-2 shrink-0">
            {isInternal && !url.startsWith("temple://youtube") ? (
              <span
                title="Temple Sacred Protocol"
                className="flex items-center space-x-1 px-2 py-0.5 rounded-full bg-[rgba(255,210,125,0.15)] border border-[rgba(255,210,125,0.3)] text-[#ffd27d] text-[10px] font-whyte-mono font-medium"
              >
                <Sparkles className="w-3 h-3 text-[#ffd27d]" />
                <span className="hidden sm:inline">TEMPLE</span>
              </span>
            ) : (
              <span
                title="Secure Connection"
                className="flex items-center space-x-1 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[10px] font-whyte-mono font-medium"
              >
                <Lock className="w-3 h-3 text-emerald-400" />
                <span className="hidden sm:inline">HTTPS</span>
              </span>
            )}

            {/* Clean Domain Pill when not editing */}
            {!isFocused && domain && (
              <span className="hidden md:inline-block px-2 py-0.5 rounded-full bg-white/5 border border-white/10 text-[#ffd27d]/90 font-whyte-mono text-[10px]">
                {domain}
              </span>
            )}
          </div>

          <input
            ref={inputRef}
            type="text"
            value={inputValue}
            onFocus={() => setIsFocused(true)}
            onBlur={() => setIsFocused(false)}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Search Google or type a URL"
            className="flex-1 bg-transparent text-[#F8F4EC] placeholder-[#F8F4EC]/35 focus:outline-none min-w-0 font-whyte-mono text-[11px]"
          />

          {/* Right Action Icons in Omnibox */}
          <div className="flex items-center space-x-1.5 ml-2 shrink-0">
            {/* Copy URL with tooltip feedback */}
            <button
              type="button"
              onClick={handleCopyUrl}
              title={copied ? "Copied!" : "Copy URL to clipboard"}
              className="p-1 rounded-md text-[#F8F4EC]/40 hover:text-[#ffd27d] hover:bg-white/5 transition-colors"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>

            {/* Bookmark Star */}
            <button
              type="button"
              onClick={() => {
                soundManager.playClick();
                onToggleBookmark();
              }}
              title={isBookmarked ? "Remove Bookmark" : "Bookmark this page"}
              className={`p-1 rounded-md transition-colors ${
                isBookmarked
                  ? "text-[#ffd27d]"
                  : "text-[#F8F4EC]/40 hover:text-[#ffd27d]"
              }`}
            >
              <Star
                className={`w-3.5 h-3.5 ${
                  isBookmarked
                    ? "fill-[#ffd27d] drop-shadow-[0_0_8px_rgba(255,210,125,0.7)]"
                    : ""
                }`}
              />
            </button>

            {/* Reader Mode Toggle (for external sites) */}
            {!isInternal && (
              <button
                type="button"
                onClick={() => {
                  soundManager.playClick();
                  onToggleReaderMode();
                }}
                title={isReaderMode ? "Exit Reader Mode" : "Reader Mode (Distraction-Free)"}
                className={`flex items-center space-x-1 px-2 py-0.5 rounded-full transition-all text-[10px] font-whyte-mono ${
                  isReaderMode
                    ? "text-[#ffd27d] bg-[rgba(255,210,125,0.25)] border border-[rgba(255,210,125,0.45)] shadow-[0_0_10px_rgba(255,210,125,0.25)]"
                    : "text-[#F8F4EC]/40 hover:text-[#ffd27d] hover:bg-white/5"
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span className="hidden lg:inline">{isReaderMode ? "Reader ON" : "Reader"}</span>
              </button>
            )}
          </div>
        </div>
      </form>

      {/* Auxiliary Browser Actions */}
      <div className="flex items-center space-x-1.5 shrink-0">
        {/* Proxy Mode Toggle Chip */}
        {!isInternal && (
          <button
            onClick={() => {
              soundManager.playClick();
              onToggleProxy();
            }}
            title={
              useProxy
                ? "Proxy Active (Bypasses iframe restrictions / X-Frame-Options)"
                : "Direct Mode (May be blocked by sites requiring X-Frame-Options)"
            }
            className={`flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-[10px] font-whyte-mono uppercase transition-all border ${
              useProxy
                ? "bg-[rgba(255,210,125,0.15)] border-[rgba(255,210,125,0.4)] text-[#ffd27d] shadow-[0_0_12px_rgba(255,210,125,0.18)]"
                : "bg-white/5 border-white/10 text-[#F8F4EC]/50 hover:text-[#F8F4EC]"
            }`}
          >
            <Shield className="w-3 h-3 text-[#ffd27d]" />
            <span className="hidden sm:inline">{useProxy ? "Proxy" : "Direct"}</span>
          </button>
        )}

        {/* Open in Host Browser Tab */}
        <button
          onClick={() => {
            soundManager.playClick();
            onOpenExternal();
          }}
          title="Pop out in native browser window"
          className="p-1.5 rounded-lg text-[#F8F4EC]/70 hover:text-[#ffd27d] hover:bg-[rgba(255,210,125,0.12)] border border-transparent hover:border-[rgba(255,210,125,0.2)] transition-all"
        >
          <ExternalLink className="w-4 h-4" />
        </button>

        {/* History Modal Trigger */}
        <button
          onClick={() => {
            soundManager.playClick();
            onOpenHistory();
          }}
          title="Browsing History & Bookmarks"
          className="p-1.5 rounded-lg text-[#F8F4EC]/70 hover:text-[#ffd27d] hover:bg-[rgba(255,210,125,0.12)] border border-transparent hover:border-[rgba(255,210,125,0.2)] transition-all"
        >
          <Clock className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
