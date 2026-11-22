"use client";

import React from "react";
import { Plus, X, Globe, Layers } from "lucide-react";
import { BrowserTab } from "./browser.types";
import { soundManager } from "@/lib/sound";

interface BrowserTabBarProps {
  tabs: BrowserTab[];
  activeTabId: string;
  onSelectTab: (id: string) => void;
  onCloseTab: (id: string, e: React.MouseEvent) => void;
  onNewTab: () => void;
}

export const BrowserTabBar: React.FC<BrowserTabBarProps> = ({
  tabs,
  activeTabId,
  onSelectTab,
  onCloseTab,
  onNewTab,
}) => {
  return (
    <div className="flex items-center space-x-1.5 px-3 pt-2 bg-[rgba(6,9,18,0.92)] border-b border-[rgba(255,210,125,0.18)] overflow-x-auto no-scrollbar select-none">
      {/* Session Tab Indicator */}
      <div className="flex items-center space-x-1 pl-1 pr-2 text-[#ffd27d]/60 font-whyte-mono text-[9px] uppercase tracking-widest shrink-0">
        <Layers className="w-3 h-3 text-[#ffd27d]/70" />
        <span className="hidden sm:inline">TABS</span>
        <span className="px-1.5 py-0.2 rounded-full bg-[rgba(255,210,125,0.12)] border border-[rgba(255,210,125,0.25)] text-[#ffd27d] text-[8px] font-semibold">
          {tabs.length}
        </span>
      </div>

      {/* Tab Strip */}
      <div className="flex items-center space-x-1.5 flex-1 min-w-0">
        {tabs.map((tab) => {
          const isActive = tab.id === activeTabId;
          return (
            <div
              key={tab.id}
              onClick={() => {
                soundManager.playClick();
                onSelectTab(tab.id);
              }}
              className={`group relative flex items-center space-x-2 px-3.5 py-1.5 max-w-[220px] min-w-[130px] rounded-t-[12px] text-xs font-whyte cursor-pointer transition-all border-t border-x ${
                isActive
                  ? "bg-[rgba(14,20,38,0.95)] border-[rgba(255,210,125,0.45)] text-[#F8F4EC] shadow-[inset_0_2px_0_0_#ffd27d,0_-4px_16px_rgba(0,0,0,0.6)]"
                  : "bg-[rgba(10,14,26,0.45)] border-transparent text-[#F8F4EC]/60 hover:text-[#F8F4EC] hover:bg-[rgba(16,24,42,0.7)] hover:border-[rgba(255,210,125,0.2)]"
              }`}
            >
              {tab.isLoading ? (
                <div className="w-3.5 h-3.5 rounded-full border-2 border-[#ffd27d] border-t-transparent animate-spin shrink-0" />
              ) : (
                <div className="relative shrink-0 flex items-center justify-center">
                  <Globe
                    className={`w-3.5 h-3.5 ${
                      isActive
                        ? "text-[#ffd27d] drop-shadow-[0_0_8px_rgba(255,210,125,0.7)]"
                        : "text-[#F8F4EC]/40 group-hover:text-[#F8F4EC]/70"
                    }`}
                  />
                  {isActive && (
                    <span className="absolute -bottom-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-[#ffd27d] shadow-[0_0_4px_#ffd27d]" />
                  )}
                </div>
              )}

              <span className="truncate flex-1 font-medium text-[11px] tracking-wide">
                {tab.title || "New Tab"}
              </span>

              {tabs.length > 1 && (
                <button
                  onClick={(e) => onCloseTab(tab.id, e)}
                  title="Close tab"
                  className="opacity-0 group-hover:opacity-100 hover:bg-[rgba(255,210,125,0.25)] text-[#F8F4EC]/60 hover:text-[#ffd27d] p-0.5 rounded-md transition-all shrink-0"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          );
        })}

        {/* New Tab Button */}
        <button
          onClick={() => {
            soundManager.playClick();
            onNewTab();
          }}
          title="Open new tab (Ctrl+T)"
          className="p-1.5 rounded-lg text-[#ffd27d]/70 hover:text-[#ffd27d] hover:bg-[rgba(255,210,125,0.18)] border border-transparent hover:border-[rgba(255,210,125,0.3)] transition-all shrink-0 shadow-sm"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
