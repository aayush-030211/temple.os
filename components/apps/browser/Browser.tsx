"use client";

import React, { useState, useEffect } from "react";
import {
  BrowserTab,
  BookmarkItem,
  HistoryItem,
  CURATED_BOOKMARKS,
} from "./browser.types";
import { BrowserTabBar } from "./BrowserTabBar";
import { BrowserNavBar } from "./BrowserNavBar";
import { BrowserBookmarksBar } from "./BrowserBookmarksBar";
import { BrowserStartPage } from "./BrowserStartPage";
import { BrowserReaderView } from "./BrowserReaderView";
import { BrowserHistoryModal } from "./BrowserHistoryModal";
import { soundManager } from "@/lib/sound";
import { Shield, ExternalLink } from "lucide-react";

interface BrowserProps {
  windowId?: string;
}

const DEFAULT_HOME = "temple://home";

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
      useProxy: true,
    },
  ]);
  const [activeTabId, setActiveTabId] = useState<string>("tab-initial");
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>(CURATED_BOOKMARKS);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [iframeReloadKey, setIframeReloadKey] = useState(0);

  // Load saved bookmarks and history from localStorage
  useEffect(() => {
    try {
      const savedBms = localStorage.getItem("temple_browser_bookmarks");
      if (savedBms) {
        setBookmarks(JSON.parse(savedBms));
      }
      const savedHist = localStorage.getItem("temple_browser_history");
      if (savedHist) {
        setHistory(JSON.parse(savedHist));
      }
    } catch {
      // LocalStorage unavailable
    }
  }, []);

  const activeTab = tabs.find((t) => t.id === activeTabId) || tabs[0];

  const updateActiveTab = (updates: Partial<BrowserTab>) => {
    setTabs((prev) =>
      prev.map((tab) => (tab.id === activeTab.id ? { ...tab, ...updates } : tab))
    );
  };

  const handleNavigate = (newUrl: string) => {
    soundManager.playClick();
    const isInternal = newUrl.startsWith("temple://");

    // Clean display title
    let pageTitle = "New Page";
    try {
      if (isInternal) {
        pageTitle = newUrl === DEFAULT_HOME ? "Temple Gateway" : "Temple System";
      } else {
        const u = new URL(newUrl);
        pageTitle = u.hostname.replace("www.", "");
      }
    } catch {
      pageTitle = newUrl;
    }

    // Update tab state
    const newHistory = [
      ...activeTab.history.slice(0, activeTab.historyIndex + 1),
      newUrl,
    ];

    updateActiveTab({
      url: newUrl,
      displayUrl: newUrl,
      title: pageTitle,
      history: newHistory,
      historyIndex: newHistory.length - 1,
      isLoading: !isInternal,
      isReaderMode: false,
    });

    // Record history
    const histEntry: HistoryItem = {
      id: `${Date.now()}-${Math.random()}`,
      title: pageTitle,
      url: newUrl,
      timestamp: Date.now(),
    };
    const updatedHistory = [histEntry, ...history].slice(0, 100);
    setHistory(updatedHistory);
    try {
      localStorage.setItem("temple_browser_history", JSON.stringify(updatedHistory));
    } catch {}

    // Simulated load finish for iframe
    if (!isInternal) {
      setTimeout(() => {
        setTabs((prev) =>
          prev.map((tab) =>
            tab.id === activeTab.id ? { ...tab, isLoading: false } : tab
          )
        );
      }, 1200);
    }
  };

  const handleGoBack = () => {
    if (activeTab.historyIndex > 0) {
      const prevIndex = activeTab.historyIndex - 1;
      const targetUrl = activeTab.history[prevIndex];
      updateActiveTab({
        url: targetUrl,
        displayUrl: targetUrl,
        historyIndex: prevIndex,
        isLoading: !targetUrl.startsWith("temple://"),
      });
    }
  };

  const handleGoForward = () => {
    if (activeTab.historyIndex < activeTab.history.length - 1) {
      const nextIndex = activeTab.historyIndex + 1;
      const targetUrl = activeTab.history[nextIndex];
      updateActiveTab({
        url: targetUrl,
        displayUrl: targetUrl,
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
    }, 800);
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
      useProxy: true,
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

  const handleToggleReaderMode = () => {
    updateActiveTab({ isReaderMode: !activeTab.isReaderMode });
  };

  const handleToggleProxy = () => {
    const nextProxy = !activeTab.useProxy;
    updateActiveTab({ useProxy: nextProxy });
    setIframeReloadKey((k) => k + 1);
  };

  const handleOpenExternal = () => {
    if (activeTab.url && !activeTab.url.startsWith("temple://")) {
      window.open(activeTab.url, "_blank", "noopener,noreferrer");
    }
  };

  const handleClearHistory = () => {
    setHistory([]);
    try {
      localStorage.removeItem("temple_browser_history");
    } catch {}
    soundManager.playSubmitConfirm();
  };

  // Determine iframe source
  const isInternal = activeTab.url.startsWith("temple://");
  const iframeSrc = activeTab.useProxy
    ? `/api/browser/proxy?url=${encodeURIComponent(activeTab.url)}`
    : activeTab.url;

  return (
    <div className="w-full h-full flex flex-col bg-[#070b14] text-[#F8F4EC] select-none relative overflow-hidden">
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
      />

      {/* 3. Bookmarks Bar */}
      <BrowserBookmarksBar
        bookmarks={bookmarks}
        onNavigate={handleNavigate}
      />

      {/* Loading Progress Bar */}
      {activeTab.isLoading && (
        <div className="w-full bg-[rgba(255,210,125,0.15)] h-0.5 overflow-hidden">
          <div className="h-full bg-gradient-to-r from-[#ffd27d] via-[#af50ff] to-[#ffd27d] animate-pulse w-2/3" />
        </div>
      )}

      {/* 4. Main Viewport Area */}
      <div className="flex-1 relative overflow-hidden bg-[#070a12]">
        {isInternal ? (
          <BrowserStartPage onNavigate={handleNavigate} />
        ) : activeTab.isReaderMode ? (
          <BrowserReaderView
            url={activeTab.url}
            onClose={() => updateActiveTab({ isReaderMode: false })}
            onOpenExternal={handleOpenExternal}
          />
        ) : (
          <div className="w-full h-full relative bg-[#070a12]">
            <iframe
              key={`${activeTab.url}-${iframeReloadKey}`}
              src={iframeSrc}
              title={activeTab.title}
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals"
              onLoad={() => updateActiveTab({ isLoading: false })}
              className="w-full h-full border-0 bg-[#0c1220]"
            />

            {/* Non-intrusive Helper Floating Bar for External Sites */}
            <div className="absolute bottom-2.5 right-3 z-20 flex items-center space-x-2.5 bg-[rgba(10,16,28,0.92)] backdrop-blur-md px-3.5 py-1.5 rounded-full border border-[rgba(255,210,125,0.3)] shadow-[0_10px_30px_rgba(0,0,0,0.8)] text-[10px] font-whyte-mono text-[#F8F4EC]/85">
              <span className="flex items-center space-x-1 text-[#ffd27d]">
                <Shield className="w-3 h-3 text-[#ffd27d] drop-shadow-[0_0_6px_rgba(255,210,125,0.5)]" />
                <span>{activeTab.useProxy ? "Proxy Active" : "Direct Mode"}</span>
              </span>
              <span className="text-[#F8F4EC]/25">|</span>
              <button
                onClick={handleToggleProxy}
                className="hover:text-[#ffd27d] transition-colors"
              >
                {activeTab.useProxy ? "Switch to Direct" : "Switch to Proxy"}
              </button>
              <span className="text-[#F8F4EC]/25">|</span>
              <button
                onClick={handleOpenExternal}
                className="flex items-center space-x-1 hover:text-[#ffd27d] transition-colors"
              >
                <span>Pop Out</span>
                <ExternalLink className="w-2.5 h-2.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 5. History / Bookmarks Drawer */}
      {isHistoryOpen && (
        <BrowserHistoryModal
          history={history}
          onNavigate={handleNavigate}
          onClearHistory={handleClearHistory}
          onClose={() => setIsHistoryOpen(false)}
        />
      )}
    </div>
  );
}
