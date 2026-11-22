"use client";

import React, { useState, useEffect } from "react";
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

  useEffect(() => {
    setInputValue(displayUrl);
  }, [displayUrl]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const query = inputValue.trim();
    if (!query) return;

    soundManager.playClick();

    if (query.startsWith("temple://")) {
      onNavigate(query);
      return;
    }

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
      const searchUrl = `https://duckduckgo.com/?q=${encodeURIComponent(query)}`;
      onNavigate(searchUrl);
    }
  };

  const isInternal = url.startsWith("temple://");

  return (
    <div className="flex items-center space-x-2 px-3 py-2 bg-[rgba(10,15,28,0.85)] border-b border-[rgba(255,210,125,0.18)] text-[#F8F4EC] select-none backdrop-blur-md">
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
        <div className="relative flex items-center w-full bg-[rgba(6,9,18,0.85)] border border-[rgba(255,210,125,0.25)] focus-within:border-[#ffd27d] focus-within:ring-2 focus-within:ring-[rgba(255,210,125,0.2)] rounded-full px-3.5 py-1.5 text-xs font-whyte transition-all shadow-[inset_0_1px_3px_rgba(0,0,0,0.6)]">
          {/* Security Icon */}
          <div className="mr-2 shrink-0">
            {isInternal ? (
              <span title="Temple Internal Protocol" className="flex items-center text-[#ffd27d]">
                <Sparkles className="w-3.5 h-3.5 drop-shadow-[0_0_6px_rgba(255,210,125,0.5)]" />
              </span>
            ) : (
              <span title="Secure Connection" className="flex items-center text-emerald-400">
                <Lock className="w-3.5 h-3.5" />
              </span>
            )}
          </div>

          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="Search DuckDuckGo or enter web address..."
            className="flex-1 bg-transparent text-[#F8F4EC] placeholder-[#F8F4EC]/35 focus:outline-none min-w-0 font-whyte-mono text-[11px]"
          />

          {/* Right Action Icons in Omnibox */}
          <div className="flex items-center space-x-1.5 ml-2 shrink-0">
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
              <Star className={`w-3.5 h-3.5 ${isBookmarked ? "fill-[#ffd27d] drop-shadow-[0_0_6px_rgba(255,210,125,0.6)]" : ""}`} />
            </button>

            {/* Reader Mode Toggle (for external sites) */}
            {!isInternal && (
              <button
                type="button"
                onClick={() => {
                  soundManager.playClick();
                  onToggleReaderMode();
                }}
                title={isReaderMode ? "Exit Reader Mode" : "Reader Mode"}
                className={`p-1 rounded-md transition-colors ${
                  isReaderMode
                    ? "text-[#ffd27d] bg-[rgba(255,210,125,0.2)]"
                    : "text-[#F8F4EC]/40 hover:text-[#ffd27d]"
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </form>

      {/* Auxiliary Browser Actions */}
      <div className="flex items-center space-x-1.5 shrink-0">
        {/* Proxy Mode Toggle */}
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
            className={`flex items-center space-x-1 px-2.5 py-1 rounded-full text-[10px] font-whyte-mono uppercase transition-all border ${
              useProxy
                ? "bg-[rgba(255,210,125,0.15)] border-[rgba(255,210,125,0.45)] text-[#ffd27d] shadow-[0_0_10px_rgba(255,210,125,0.15)]"
                : "bg-white/5 border-white/10 text-[#F8F4EC]/50 hover:text-[#F8F4EC]"
            }`}
          >
            <Shield className="w-3 h-3 text-[#ffd27d]" />
            <span className="hidden sm:inline">{useProxy ? "Proxy" : "Direct"}</span>
          </button>
        )}

        {/* Open in Host Browser Tab */}
        {!isInternal && (
          <button
            onClick={() => {
              soundManager.playClick();
              onOpenExternal();
            }}
            title="Open in System Browser"
            className="p-1.5 rounded-lg text-[#F8F4EC]/70 hover:text-[#ffd27d] hover:bg-[rgba(255,210,125,0.12)] border border-transparent hover:border-[rgba(255,210,125,0.2)] transition-all"
          >
            <ExternalLink className="w-4 h-4" />
          </button>
        )}

        {/* History Modal Trigger */}
        <button
          onClick={() => {
            soundManager.playClick();
            onOpenHistory();
          }}
          title="Browsing History"
          className="p-1.5 rounded-lg text-[#F8F4EC]/70 hover:text-[#ffd27d] hover:bg-[rgba(255,210,125,0.12)] border border-transparent hover:border-[rgba(255,210,125,0.2)] transition-all"
        >
          <Clock className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
