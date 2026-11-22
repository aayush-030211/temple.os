"use client";

import React from "react";
import { Plus, X, Globe } from "lucide-react";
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
    <div className="flex items-center space-x-1 px-3 pt-2 bg-[rgba(10,16,28,0.7)] border-b border-[rgba(255,210,125,0.15)] overflow-x-auto no-scrollbar select-none">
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
              className={`group relative flex items-center space-x-2 px-3 py-1.5 max-w-[200px] min-w-[120px] rounded-t-[10px] text-xs font-whyte cursor-pointer transition-all border-t border-x ${
                isActive
                  ? "bg-[rgba(22,32,54,0.85)] border-[rgba(255,210,125,0.3)] text-[#F8F4EC] shadow-[0_-2px_10px_rgba(0,0,0,0.3)]"
                  : "bg-[rgba(16,24,42,0.4)] border-transparent text-[#F8F4EC]/60 hover:text-[#F8F4EC] hover:bg-[rgba(20,28,48,0.6)]"
              }`}
            >
              {tab.isLoading ? (
                <div className="w-3.5 h-3.5 rounded-full border-2 border-[#ffd27d] border-t-transparent animate-spin shrink-0" />
              ) : (
                <Globe
                  className={`w-3.5 h-3.5 shrink-0 ${
                    isActive ? "text-[#ffd27d]" : "text-[#F8F4EC]/40"
                  }`}
                />
              )}

              <span className="truncate flex-1 font-medium text-[11px] tracking-wide">
                {tab.title || "New Tab"}
              </span>

              {tabs.length > 1 && (
                <button
                  onClick={(e) => onCloseTab(tab.id, e)}
                  title="Close tab"
                  className="opacity-0 group-hover:opacity-100 hover:bg-[rgba(255,210,125,0.2)] text-[#F8F4EC]/70 hover:text-[#ffd27d] p-0.5 rounded-md transition-opacity shrink-0"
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
          title="Open new tab"
          className="p-1.5 rounded-lg text-[#F8F4EC]/60 hover:text-[#ffd27d] hover:bg-[rgba(255,210,125,0.15)] transition-colors shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
