"use client";

import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  BrowserTab,
  BookmarkItem,
  HistoryItem,
  CURATED_BOOKMARKS,
  GoogleAccount,
} from "./browser.types";
import { BrowserTabBar } from "./BrowserTabBar";
import { BrowserNavBar } from "./BrowserNavBar";
import { BrowserBookmarksBar } from "./BrowserBookmarksBar";
import { BrowserStatusBar } from "./BrowserStatusBar";
import { BrowserStartPage } from "./BrowserStartPage";
import { BrowserReaderView } from "./BrowserReaderView";
import { BrowserHistoryModal } from "./BrowserHistoryModal";
import { BrowserYouTubeView } from "./BrowserYouTubeView";
import { BrowserGoogleAuthModal } from "./BrowserGoogleAuthModal";
import { BrowserFirewallModal } from "./BrowserFirewallModal";
import { soundManager } from "@/lib/sound";
import { extractYouTubeVideoId } from "@/lib/youtube";
import { encryptSessionData, decryptSessionData } from "@/lib/security/cryptoVault";
import { Shield, ExternalLink, RefreshCw, AlertTriangle } from "lucide-react";

interface BrowserProps {
  windowId?: string;
}

const DEFAULT_HOME = "temple://home";

function normalizeWebUrl(inputUrl: string): {
  url: string;
  displayUrl: string;
  title: string;
  useProxy: boolean;
} {
  let trimmed = inputUrl.trim();

  // Strip accidental http(s):// prefix on temple:// scheme repeatedly
  while (trimmed.startsWith("https://temple://") || trimmed.startsWith("http://temple://")) {
    trimmed = trimmed.replace(/^https?:\/\//, "");
  }

  // 1. Temple internal URLs (Home / Gateway)
  if (
    trimmed === DEFAULT_HOME ||
    trimmed === "temple://home" ||
    trimmed === "temple:" ||
    trimmed === "temple://"
  ) {
    return {
      url: DEFAULT_HOME,
      displayUrl: DEFAULT_HOME,
      title: "Temple Gateway",
      useProxy: false,
    };
  }

  // 2. YouTube Detection & Web Engine Mapping (Aggressive match so it never goes to proxy)
  const isTempleYouTube = trimmed.startsWith("temple://youtube") || trimmed.includes("temple://youtube");
  const ytVideoId = extractYouTubeVideoId(trimmed);
  const lower = trimmed.toLowerCase();
  const isYouTubeSite =
    lower.includes("youtube.com") ||
    lower.includes("youtu.be") ||
    lower.includes("music.youtube.com") ||
    lower === "youtube" ||
    lower === "yt";

  if (isTempleYouTube || isYouTubeSite || ytVideoId) {
    let vid = ytVideoId;
    if (!vid && isTempleYouTube) {
      try {
        const queryPart = trimmed.split("?")[1];
        if (queryPart) {
          const params = new URLSearchParams(queryPart);
          vid = params.get("v");
        }
      } catch {}
    }

    const targetUrl = vid
      ? `temple://youtube?v=${vid}`
      : `temple://youtube`;

    const displayUrl = vid
      ? `https://www.youtube.com/watch?v=${vid}`
      : `https://www.youtube.com`;

    return {
      url: targetUrl,
      displayUrl,
      title: vid ? "YouTube Player" : "YouTube Engine",
      useProxy: false,
    };
  }

  // 3. Google Detection & Iframe Embed Handling
  if (
    trimmed === "google.com" ||
    trimmed === "www.google.com" ||
    trimmed === "google" ||
    trimmed.startsWith("https://www.google.com") ||
    trimmed.startsWith("http://www.google.com") ||
    trimmed.startsWith("https://google.com") ||
    trimmed.startsWith("http://google.com")
  ) {
    let clean = trimmed.startsWith("http") ? trimmed : `https://${trimmed}`;
    if (trimmed === "google" || trimmed === "google.com" || trimmed === "www.google.com") {
      clean = "https://www.google.com/webhp?igu=1";
    }
    try {
      const u = new URL(clean);
      if (!u.searchParams.has("igu")) {
        u.searchParams.set("igu", "1");
      }
      return {
        url: u.toString(),
        displayUrl: "https://www.google.com",
        title: "Google Search",
        useProxy: false, // Google allows igu=1 in direct iframe
      };
    } catch {
      return {
        url: "https://www.google.com/webhp?igu=1",
        displayUrl: "https://www.google.com",
        title: "Google Search",
        useProxy: false,
      };
    }
  }

  // 4. Other Standard Web URLs
  let finalUrl = trimmed;
  if (!finalUrl.startsWith("http://") && !finalUrl.startsWith("https://")) {
    finalUrl = `https://${finalUrl}`;
  }

  let title = "Web Page";
  try {
    const u = new URL(finalUrl);
    title = u.hostname.replace(/^www\./, "");
  } catch {
    title = finalUrl;
  }

  // Wikipedia, DevDocs, Three.js, CodePen work great in direct mode
  const isDirectFriendly =
    finalUrl.includes("wikipedia.org") ||
    finalUrl.includes("threejs.org") ||
    finalUrl.includes("devdocs.io") ||
    finalUrl.includes("codepen.io");

  return {
    url: finalUrl,
    displayUrl: finalUrl,
    title,
    useProxy: !isDirectFriendly,
  };
}

export default function Browser({ windowId: _windowId }: BrowserProps) {
  // Initialize first tab
  const [tabs, setTabs] = useState<BrowserTab[]>([
    {
      id: "tab-initial",
      title: "Temple Gateway",
      url: DEFAULT_HOME,
      displayUrl: DEFAULT_HOME,
      history: [DEFAULT_HOME],
      historyIndex: 0,
      isLoading: false,
      isReaderMode: false,
      useProxy: false,
      zoom: 100,
    },
  ]);
  const [activeTabId, setActiveTabId] = useState<string>("tab-initial");
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>(CURATED_BOOKMARKS);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [iframeReloadKey, setIframeReloadKey] = useState(0);

  // Google Account state & authentication
  const [googleAccount, setGoogleAccount] = useState<GoogleAccount>({
    signedIn: false,
    email: "",
    name: "",
    initials: "",
  });
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [isFirewallOpen, setIsFirewallOpen] = useState(false);

  // Load saved bookmarks, history, and encrypted Google Account from vault
  useEffect(() => {
    const loadStoredState = async () => {
      try {
        const savedBms = localStorage.getItem("temple_browser_bookmarks");
        if (savedBms) {
          const parsed = JSON.parse(savedBms) as BookmarkItem[];
          // Remove unnecessary developer/engineering bookmarks
          const cleaned = parsed.filter(
            (b) =>
              b.id !== "threejs" &&
              b.id !== "devdocs" &&
              b.id !== "hackernews" &&
              b.id !== "github" &&
              b.id !== "portal"
          );
          const finalBms = cleaned.length > 0 ? cleaned : CURATED_BOOKMARKS;
          setBookmarks(finalBms);
          localStorage.setItem("temple_browser_bookmarks", JSON.stringify(finalBms));
        } else {
          setBookmarks(CURATED_BOOKMARKS);
        }
        const savedHist = localStorage.getItem("temple_browser_history");
        if (savedHist) {
          setHistory(JSON.parse(savedHist));
        }
        const savedAcc = localStorage.getItem("temple_browser_google_account");
        if (savedAcc) {
          const decrypted = await decryptSessionData<GoogleAccount>(savedAcc);
          if (decrypted && decrypted.signedIn) {
            setGoogleAccount(decrypted);
          }
        }
      } catch (err) {
        console.error("[BrowserVault] Decryption initialization error", err);
      }
    };
    loadStoredState();
  }, []);

  const handleUpdateGoogleAccount = async (newAcc: GoogleAccount) => {
    setGoogleAccount(newAcc);
    try {
      if (newAcc.signedIn) {
        const encrypted = await encryptSessionData(newAcc);
        localStorage.setItem("temple_browser_google_account", encrypted);
      } else {
        localStorage.removeItem("temple_browser_google_account");
      }
    } catch (err) {
      console.error("[BrowserVault] Encryption storage error", err);
    }
  };

  const activeTab = tabs.find((t) => t.id === activeTabId) || tabs[0];

  const updateActiveTab = (updates: Partial<BrowserTab>) => {
    setTabs((prev) =>
      prev.map((tab) => (tab.id === activeTab.id ? { ...tab, ...updates } : tab))
    );
  };

  const handleNavigate = (rawInputUrl: string) => {
    soundManager.playClick();
    const normalized = normalizeWebUrl(rawInputUrl);

    // Update tab state
    const newHistory = [
      ...activeTab.history.slice(0, activeTab.historyIndex + 1),
      normalized.url,
    ];

    updateActiveTab({
      url: normalized.url,
      displayUrl: normalized.displayUrl,
      title: normalized.title,
      useProxy: normalized.useProxy,
      history: newHistory,
      historyIndex: newHistory.length - 1,
      isLoading: !normalized.url.startsWith("temple://"),
      isReaderMode: false,
    });

    // Record history
    const histEntry: HistoryItem = {
      id: `${Date.now()}-${Math.random()}`,
      title: normalized.title,
      url: normalized.displayUrl,
      timestamp: Date.now(),
    };
    const updatedHistory = [histEntry, ...history].slice(0, 100);
    setHistory(updatedHistory);
    try {
      localStorage.setItem("temple_browser_history", JSON.stringify(updatedHistory));
    } catch {}

    // Fast load finish for iframe (zero delay)
    if (!normalized.url.startsWith("temple://")) {
      setTimeout(() => {
        setTabs((prev) =>
          prev.map((tab) =>
            tab.id === activeTab.id ? { ...tab, isLoading: false } : tab
          )
        );
      }, 120);
    }
  };

  const handleGoBack = () => {
    if (activeTab.historyIndex > 0) {
      const prevIndex = activeTab.historyIndex - 1;
      const targetUrl = activeTab.history[prevIndex];
      const normalized = normalizeWebUrl(targetUrl);
      updateActiveTab({
        url: normalized.url,
        displayUrl: normalized.displayUrl,
        title: normalized.title,
        useProxy: normalized.useProxy,
        historyIndex: prevIndex,
        isLoading: !targetUrl.startsWith("temple://"),
      });
    }
  };

  const handleGoForward = () => {
    if (activeTab.historyIndex < activeTab.history.length - 1) {
      const nextIndex = activeTab.historyIndex + 1;
      const targetUrl = activeTab.history[nextIndex];
      const normalized = normalizeWebUrl(targetUrl);
      updateActiveTab({
        url: normalized.url,
        displayUrl: normalized.displayUrl,
        title: normalized.title,
        useProxy: normalized.useProxy,
        historyIndex: nextIndex,
        isLoading: !targetUrl.startsWith("temple://"),
      });
    }
  };

  const handleReload = () => {
    soundManager.playClick();
    setIframeReloadKey((k) => k + 1);
    updateActiveTab({ isLoading: true });
    setTimeout(() => {
      updateActiveTab({ isLoading: false });
    }, 100);
  };

  const handleGoHome = () => {
    handleNavigate(DEFAULT_HOME);
  };

  const handleNewTab = () => {
    const newId = `tab-${Date.now()}`;
    const newTabObj: BrowserTab = {
      id: newId,
      title: "Temple Gateway",
      url: DEFAULT_HOME,
      displayUrl: DEFAULT_HOME,
      history: [DEFAULT_HOME],
      historyIndex: 0,
      isLoading: false,
      isReaderMode: false,
      useProxy: false,
      zoom: 100,
    };
    setTabs((prev) => [...prev, newTabObj]);
    setActiveTabId(newId);
  };

  const handleCloseTab = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    soundManager.playClick();
    if (tabs.length <= 1) return;

    const remaining = tabs.filter((t) => t.id !== id);
    setTabs(remaining);
    if (activeTabId === id) {
      setActiveTabId(remaining[remaining.length - 1].id);
    }
  };

  const isCurrentBookmarked = bookmarks.some((b) => b.url === activeTab.url);

  const handleToggleBookmark = () => {
    soundManager.playClick();
    if (isCurrentBookmarked) {
      const filtered = bookmarks.filter((b) => b.url !== activeTab.url);
      setBookmarks(filtered);
      try {
        localStorage.setItem("temple_browser_bookmarks", JSON.stringify(filtered));
      } catch {}
    } else {
      const newBm: BookmarkItem = {
        id: `bm-${Date.now()}`,
        title: activeTab.title || activeTab.url,
        url: activeTab.url,
        category: "user",
      };
      const updated = [...bookmarks, newBm];
      setBookmarks(updated);
      try {
        localStorage.setItem("temple_browser_bookmarks", JSON.stringify(updated));
      } catch {}
      soundManager.playSubmitConfirm();
    }
  };

  const handleRemoveBookmark = (id: string) => {
    soundManager.playClick();
    const filtered = bookmarks.filter((b) => b.id !== id);
    setBookmarks(filtered);
    try {
      localStorage.setItem("temple_browser_bookmarks", JSON.stringify(filtered));
    } catch {}
  };

  const handleToggleReaderMode = () => {
    updateActiveTab({ isReaderMode: !activeTab.isReaderMode });
  };

  const handleToggleProxy = () => {
    const nextProxy = !activeTab.useProxy;
    updateActiveTab({ useProxy: nextProxy });
    setIframeReloadKey((k) => k + 1);
  };

  const handleOpenExternal = () => {
    const externalUrl = activeTab.url.startsWith("temple://")
      ? activeTab.displayUrl
      : activeTab.url;
    if (externalUrl && !externalUrl.startsWith("temple://")) {
      window.open(externalUrl, "_blank", "noopener,noreferrer");
    }
  };

  const handleClearHistory = () => {
    setHistory([]);
    try {
      localStorage.removeItem("temple_browser_history");
    } catch {}
    soundManager.playSubmitConfirm();
  };

  // Zoom handlers
  const handleZoomIn = () => {
    const nextZoom = Math.min(150, (activeTab.zoom || 100) + 10);
    updateActiveTab({ zoom: nextZoom });
  };

  const handleZoomOut = () => {
    const nextZoom = Math.max(70, (activeTab.zoom || 100) - 10);
    updateActiveTab({ zoom: nextZoom });
  };

  const handleResetZoom = () => {
    updateActiveTab({ zoom: 100 });
  };

  // Determine iframe source
  const isYouTube =
    activeTab.url.startsWith("temple://youtube") ||
    activeTab.url.includes("youtube.com") ||
    activeTab.url.includes("youtu.be") ||
    activeTab.url.includes("youtube");
  const isHome = activeTab.url === DEFAULT_HOME;
  const isInternal = isHome || isYouTube;

  const iframeSrc = activeTab.useProxy
    ? `/api/browser/proxy?url=${encodeURIComponent(activeTab.url)}`
    : activeTab.url;

  return (
    <div className="w-full h-full flex flex-col bg-[#ecdcbc] text-[#2e2515] select-none relative overflow-hidden font-sans">
      {/* 1. Browser Tab Strip */}
      <BrowserTabBar
        tabs={tabs}
        activeTabId={activeTab.id}
        onSelectTab={setActiveTabId}
        onCloseTab={handleCloseTab}
        onNewTab={handleNewTab}
      />

      {/* 2. Navigation & Omnibox Bar */}
      <BrowserNavBar
        url={activeTab.url}
        displayUrl={activeTab.displayUrl}
        canGoBack={activeTab.historyIndex > 0}
        canGoForward={activeTab.historyIndex < activeTab.history.length - 1}
        isLoading={activeTab.isLoading}
        isBookmarked={isCurrentBookmarked}
        isReaderMode={activeTab.isReaderMode}
        useProxy={activeTab.useProxy}
        googleAccount={googleAccount}
        onNavigate={handleNavigate}
        onGoBack={handleGoBack}
        onGoForward={handleGoForward}
        onReload={handleReload}
        onGoHome={handleGoHome}
        onToggleBookmark={handleToggleBookmark}
        onToggleReaderMode={handleToggleReaderMode}
        onToggleProxy={handleToggleProxy}
        onOpenExternal={handleOpenExternal}
        onOpenHistory={() => setIsHistoryOpen(true)}
        onOpenAuthModal={() => setIsAuthModalOpen(true)}
        onOpenFirewall={() => setIsFirewallOpen(true)}
      />

      {/* 3. Bookmarks Bar */}
      <BrowserBookmarksBar
        bookmarks={bookmarks}
        onNavigate={handleNavigate}
        onRemoveBookmark={handleRemoveBookmark}
      />

      {/* Fluid Indeterminate Loading Progress Bar */}
      {activeTab.isLoading && (
        <div className="w-full bg-[#d9caa6]/60 h-0.5 overflow-hidden relative">
          <motion.div
            initial={{ x: "-100%" }}
            animate={{ x: "250%" }}
            transition={{ repeat: Infinity, duration: 1.1, ease: "easeInOut" }}
            className="h-full w-1/3 bg-gradient-to-r from-transparent via-[#a8621f] to-transparent shadow-[0_0_8px_rgba(168,98,31,0.6)]"
          />
        </div>
      )}

      {/* 4. Main Viewport Area with Smooth Transition */}
      <div className="flex-1 relative overflow-hidden bg-[#ecdcbc]">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab.id + (isHome ? "-home" : isYouTube ? "-yt" : isInternal ? "-int" : "-web")}
            initial={{ opacity: 0, y: 3 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -3 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            className="w-full h-full relative"
          >
            {isYouTube ? (
              <BrowserYouTubeView
                key={activeTab.url}
                initialVideoId={
                  new URLSearchParams(activeTab.url.split("?")[1] || "").get("v") ||
                  extractYouTubeVideoId(activeTab.url) ||
                  "jfKfPfyJRdk"
                }
                onNavigate={handleNavigate}
              />
            ) : isHome ? (
              <BrowserStartPage
                onNavigate={handleNavigate}
                googleAccount={googleAccount}
                onOpenAuthModal={() => setIsAuthModalOpen(true)}
              />
            ) : activeTab.isReaderMode ? (
              <BrowserReaderView
                url={activeTab.url}
                onClose={() => updateActiveTab({ isReaderMode: false })}
                onOpenExternal={handleOpenExternal}
              />
            ) : (
              <div className="w-full h-full relative bg-[#fdf1d6] overflow-hidden">
                <iframe
                  key={`${activeTab.url}-${iframeReloadKey}`}
                  src={iframeSrc}
                  title={activeTab.title}
                  onLoad={() => updateActiveTab({ isLoading: false })}
                  style={{
                    zoom: `${(activeTab.zoom || 100) / 100}`,
                  }}
                  className="w-full h-full border-0 bg-[#fdf1d6]"
                />

                {/* Smooth Loading Shimmer Overlay while Iframe connects */}
                {activeTab.isLoading && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.15 }}
                    className="absolute inset-0 bg-[#fdf1d6]/85 backdrop-blur-[2px] flex flex-col items-center justify-center z-10 select-none pointer-events-none"
                  >
                    <div className="flex flex-col items-center space-y-3 p-5 rounded-2xl bg-[#fdf8e8] border border-[#c2b18c] shadow-[0_8px_30px_rgba(70,58,40,0.12)]">
                      <div className="relative">
                        <div className="w-7 h-7 rounded-full border-2 border-[#ddceac] border-t-[#a8621f] animate-spin" />
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="w-1.5 h-1.5 rounded-full bg-[#a8621f]" />
                        </div>
                      </div>
                      <div className="text-center space-y-0.5">
                        <div className="text-xs font-semibold text-[#2e2515]">Connecting to Gateway...</div>
                        <div className="text-[10px] text-[#8b7c5c] font-mono truncate max-w-[200px]">
                          {activeTab.displayUrl}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* Non-intrusive Helper Floating Bar for External Sites */}
                <div className="absolute bottom-2.5 right-3 z-20 flex items-center space-x-2.5 bg-[#fdf8e8] border border-[#c2b18c] px-3.5 py-1.5 rounded-full shadow-[0_4px_16px_rgba(70,58,40,0.15)] text-[10px] font-whyte-mono text-[#3f3520]">
                  <span className="flex items-center space-x-1 text-[#a8621f]">
                    <Shield className="w-3 h-3 text-[#a8621f]" />
                    <span className="font-semibold">{activeTab.useProxy ? "Proxy Route" : "Direct Connection"}</span>
                  </span>
                  <span className="text-[#8b7c5c]/40">|</span>
                  <button
                    onClick={handleToggleProxy}
                    className="hover:text-[#a8621f] transition-colors"
                  >
                    {activeTab.useProxy ? "Switch to Direct" : "Switch to Proxy"}
                  </button>
                  <span className="text-[#8b7c5c]/40">|</span>
                  <button
                    onClick={handleOpenExternal}
                    className="flex items-center space-x-1 hover:text-[#a8621f] transition-colors"
                  >
                    <span>Pop Out</span>
                    <ExternalLink className="w-2.5 h-2.5" />
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* 5. Browser Telemetry Status Bar */}
      <BrowserStatusBar
        url={activeTab.url}
        useProxy={activeTab.useProxy}
        zoom={activeTab.zoom || 100}
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        onResetZoom={handleResetZoom}
        onOpenExternal={handleOpenExternal}
      />

      {/* 6. History / Bookmarks Drawer */}
      <AnimatePresence>
        {isHistoryOpen && (
          <BrowserHistoryModal
            history={history}
            onNavigate={handleNavigate}
            onClearHistory={handleClearHistory}
            onClose={() => setIsHistoryOpen(false)}
          />
        )}
      </AnimatePresence>

      {/* 7. Google Authenticator & Account Modal */}
      <AnimatePresence>
        {isAuthModalOpen && (
          <BrowserGoogleAuthModal
            account={googleAccount}
            onUpdateAccount={handleUpdateGoogleAccount}
            onClose={() => setIsAuthModalOpen(false)}
            onNavigate={handleNavigate}
          />
        )}
      </AnimatePresence>

      {/* 8. CyberShield Enterprise Firewall & DLP Telemetry Modal */}
      <AnimatePresence>
        {isFirewallOpen && (
          <BrowserFirewallModal
            onClose={() => setIsFirewallOpen(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
