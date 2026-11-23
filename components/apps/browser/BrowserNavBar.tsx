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
  ShieldCheck,
  Clock,
  Sparkles,
  Copy,
  Check,
} from "lucide-react";
import { soundManager } from "@/lib/sound";
import { extractYouTubeVideoId } from "@/lib/youtube";
import { GoogleAccount } from "./browser.types";
import { GoogleLogoIcon } from "./BrowserGoogleAuthModal";
import { BrowserGoogleAppsMenu } from "./BrowserGoogleAppsMenu";

interface BrowserNavBarProps {
  url: string;
  displayUrl: string;
  canGoBack: boolean;
  canGoForward: boolean;
  isLoading: boolean;
  isBookmarked: boolean;
  isReaderMode: boolean;
  useProxy: boolean;
  googleAccount: GoogleAccount;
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
  onOpenAuthModal: () => void;
  onOpenFirewall: () => void;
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
  googleAccount,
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
  onOpenAuthModal,
  onOpenFirewall,
}) => {
  const [inputValue, setInputValue] = useState(displayUrl);
  const [isFocused, setIsFocused] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isAppsMenuOpen, setIsAppsMenuOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // If displayUrl has accidental duplicate protocol, sanitize it
    let clean = displayUrl;
    while (clean.startsWith("https://temple://") || clean.startsWith("http://temple://")) {
      clean = clean.replace(/^https?:\/\//, "");
    }
    setInputValue(clean);
  }, [displayUrl]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    let query = inputValue.trim();
    if (!query) return;

    soundManager.playClick();

    // Sanitize any accidental scheme duplication
    while (query.startsWith("https://temple://") || query.startsWith("http://temple://")) {
      query = query.replace(/^https?:\/\//, "");
    }

    if (query.startsWith("temple://")) {
      onNavigate(query);
      return;
    }

    // Direct YouTube navigation shortcut
    const lowerQuery = query.toLowerCase();
    if (
      lowerQuery === "youtube" ||
      lowerQuery === "yt" ||
      lowerQuery.includes("youtube.com") ||
      lowerQuery.includes("youtu.be")
    ) {
      const vid = extractYouTubeVideoId(query);
      if (vid) {
        onNavigate(`temple://youtube?v=${vid}`);
      } else {
        onNavigate("temple://youtube");
      }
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
    <div className="flex items-center space-x-2 px-3 py-2 bg-[#f7e5c6] border-b border-[#c2b18c] text-[#2e2515] select-none shadow-[0_1px_3px_rgba(46,37,21,0.04)]">
      {/* Navigation Controls */}
      <div className="flex items-center space-x-1 shrink-0">
        <button
          onClick={() => {
            soundManager.playClick();
            onGoBack();
          }}
          disabled={!canGoBack}
          title="Back"
          className="p-1.5 rounded-md text-[#3f3520] hover:text-[#a8621f] hover:bg-[#ebd9b6] border border-transparent hover:border-[#c2b18c] disabled:opacity-25 disabled:pointer-events-none transition-all"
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
          className="p-1.5 rounded-md text-[#3f3520] hover:text-[#a8621f] hover:bg-[#ebd9b6] border border-transparent hover:border-[#c2b18c] disabled:opacity-25 disabled:pointer-events-none transition-all"
        >
          <ArrowRight className="w-4 h-4" />
        </button>

        <button
          onClick={() => {
            soundManager.playClick();
            onReload();
          }}
          title="Reload"
          className="p-1.5 rounded-md text-[#3f3520] hover:text-[#a8621f] hover:bg-[#ebd9b6] border border-transparent hover:border-[#c2b18c] transition-all"
        >
          <RotateCw className={`w-4 h-4 ${isLoading ? "animate-spin text-[#a8621f]" : ""}`} />
        </button>

        <button
          onClick={() => {
            soundManager.playClick();
            onGoHome();
          }}
          title="Home (temple://home)"
          className="p-1.5 rounded-md text-[#3f3520] hover:text-[#a8621f] hover:bg-[#ebd9b6] border border-transparent hover:border-[#c2b18c] transition-all"
        >
          <Home className="w-4 h-4" />
        </button>
      </div>

      {/* Omnibox Address & Search Bar */}
      <form onSubmit={handleSubmit} className="flex-1 min-w-0">
        <div
          className={`relative flex items-center w-full bg-[#fdf8e8] border rounded-full px-3.5 py-1.5 text-xs font-whyte transition-all duration-200 shadow-[inset_0_1px_2px_rgba(46,37,21,0.06)] ${
            isFocused
              ? "border-[#a8621f] ring-2 ring-[#a8621f]/20 shadow-[0_0_12px_rgba(168,98,31,0.15)]"
              : "border-[#c2b18c] hover:border-[#8b7c5c]"
          }`}
        >
          {/* Security & Protocol Chip */}
          <div className="flex items-center space-x-1.5 mr-2 shrink-0">
            {isInternal && !url.startsWith("temple://youtube") ? (
              <span
                title="Towers Construction Study Protocol"
                className="flex items-center space-x-1 px-2 py-0.5 rounded-full bg-[#f0e6cc] border border-[#ddceac] text-[#a8621f] text-[10px] font-whyte-mono font-semibold"
              >
                <Sparkles className="w-3 h-3 text-[#a8621f]" />
                <span className="hidden sm:inline">TOWERS</span>
              </span>
            ) : (
              <span
                title="Secure Connection"
                className="flex items-center space-x-1 px-2 py-0.5 rounded-full bg-[#e8f2e6] border border-[#b8d4b3] text-[#2c6e2e] text-[10px] font-whyte-mono font-medium"
              >
                <Lock className="w-3 h-3 text-[#2c6e2e]" />
                <span className="hidden sm:inline">HTTPS</span>
              </span>
            )}

            {/* Clean Domain Pill when not editing */}
            {!isFocused && domain && (
              <span className="hidden md:inline-block px-2 py-0.5 rounded-full bg-[#f0e6cc] border border-[#ddceac] text-[#3f3520] font-whyte-mono text-[10px]">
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
            className="flex-1 bg-transparent text-[#2e2515] placeholder-[#8b7c5c]/60 focus:outline-none min-w-0 font-whyte-mono text-[11px]"
          />

          {/* Right Action Icons in Omnibox */}
          <div className="flex items-center space-x-1.5 ml-2 shrink-0">
            {/* Copy URL with tooltip feedback */}
            <button
              type="button"
              onClick={handleCopyUrl}
              title={copied ? "Copied!" : "Copy URL to clipboard"}
              className="p-1 rounded-md text-[#8b7c5c] hover:text-[#a8621f] hover:bg-[#f0e6cc] transition-colors"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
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
                  ? "text-[#a8621f]"
                  : "text-[#8b7c5c] hover:text-[#a8621f]"
              }`}
            >
              <Star
                className={`w-3.5 h-3.5 ${
                  isBookmarked
                    ? "fill-[#a8621f] text-[#a8621f] drop-shadow-[0_0_4px_rgba(168,98,31,0.5)]"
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
                    ? "text-[#a8621f] bg-[#f0e6cc] border border-[#a8621f] shadow-sm font-semibold"
                    : "text-[#8b7c5c] hover:text-[#2e2515] hover:bg-[#f0e6cc]"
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
                ? "bg-[#f0e6cc] border-[#a8621f] text-[#a8621f] font-semibold shadow-sm"
                : "bg-[#ebd9b6] border-[#c2b18c] text-[#8b7c5c] hover:text-[#2e2515]"
            }`}
          >
            <Shield className="w-3 h-3 text-[#a8621f]" />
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
          className="p-1.5 rounded-md text-[#3f3520] hover:text-[#a8621f] hover:bg-[#ebd9b6] border border-transparent hover:border-[#c2b18c] transition-all"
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
          className="p-1.5 rounded-md text-[#3f3520] hover:text-[#a8621f] hover:bg-[#ebd9b6] border border-transparent hover:border-[#c2b18c] transition-all"
        >
          <Clock className="w-4 h-4" />
        </button>

        {/* CyberShield Backend Firewall & DLP Status */}
        <button
          type="button"
          onClick={() => {
            soundManager.playClick();
            onOpenFirewall();
          }}
          title="CyberShield Backend Firewall Active · Zero Data Leakage (SSRF, WAF, DLP)"
          className="flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-[#e8f2e6] hover:bg-[#d8ebd5] border border-[#b8d4b3] text-[#2c6e2e] text-[10px] font-whyte-mono font-bold transition-all shadow-xs shrink-0"
        >
          <ShieldCheck className="w-3.5 h-3.5 text-[#2c6e2e] animate-pulse" />
          <span className="hidden sm:inline">CYBERSHIELD</span>
        </button>

        {/* Google Apps Launcher (9-Dot Waffle) */}
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              setIsAppsMenuOpen(!isAppsMenuOpen);
            }}
            title="Google Apps"
            className={`p-1.5 rounded-full transition-colors ${
              isAppsMenuOpen
                ? "bg-[#ebd9b6] text-[#a8621f]"
                : "text-[#3f3520] hover:text-[#a8621f] hover:bg-[#ebd9b6]"
            }`}
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
              <circle cx="5" cy="5" r="2" />
              <circle cx="12" cy="5" r="2" />
              <circle cx="19" cy="5" r="2" />
              <circle cx="5" cy="12" r="2" />
              <circle cx="12" cy="12" r="2" />
              <circle cx="19" cy="12" r="2" />
              <circle cx="5" cy="19" r="2" />
              <circle cx="12" cy="19" r="2" />
              <circle cx="19" cy="19" r="2" />
            </svg>
          </button>

          {/* Google Apps Dropdown Menu */}
          <BrowserGoogleAppsMenu
            isOpen={isAppsMenuOpen}
            onClose={() => setIsAppsMenuOpen(false)}
            account={googleAccount}
            onOpenAuthModal={onOpenAuthModal}
            onNavigate={onNavigate}
          />
        </div>

        {/* Google Account Profile Button */}
        {googleAccount.signedIn ? (
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              onOpenAuthModal();
            }}
            title={`Google Account: ${googleAccount.name} (${googleAccount.email})`}
            className="flex items-center space-x-1.5 p-0.5 rounded-full hover:ring-2 hover:ring-[#a8621f]/30 transition-all shrink-0"
          >
            <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-[#4285F4] to-[#34A853] text-white flex items-center justify-center font-bold text-[10px] shadow-xs">
              {googleAccount.initials || "G"}
            </div>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => {
              soundManager.playClick();
              onOpenAuthModal();
            }}
            title="Sign in with your Google Account"
            className="flex items-center space-x-1 px-2.5 py-1 rounded-full bg-[#332a17] hover:bg-[#a8621f] text-[#f6eed8] text-[10px] font-semibold transition-colors shadow-xs shrink-0"
          >
            <GoogleLogoIcon className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Sign In</span>
          </button>
        )}
      </div>
    </div>
  );
};
