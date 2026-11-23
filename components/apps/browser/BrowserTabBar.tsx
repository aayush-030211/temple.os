"use client";

import React from "react";
import { Plus, X, Globe, Layers } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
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
    <div className="flex items-center space-x-1.5 px-3 pt-2 bg-[#ebd9b6] border-b border-[#c2b18c] overflow-x-auto no-scrollbar select-none">
      {/* Session Tab Indicator */}
      <div className="flex items-center space-x-1 pl-1 pr-2 text-[#8b7c5c] font-whyte-mono text-[9px] uppercase tracking-widest shrink-0">
        <Layers className="w-3 h-3 text-[#a8621f]" />
        <span className="hidden sm:inline font-semibold">TOWERS</span>
        <span className="px-1.5 py-0.2 rounded-full bg-[#fdf8e8] border border-[#ddceac] text-[#2e2515] text-[8px] font-bold">
          {tabs.length}
        </span>
      </div>

      {/* Tab Strip */}
      <div className="flex items-center space-x-1.5 flex-1 min-w-0">
        <AnimatePresence initial={false}>
          {tabs.map((tab) => {
            const isActive = tab.id === activeTabId;
            return (
              <motion.div
                key={tab.id}
                layout
                initial={{ opacity: 0, scale: 0.9, y: -4 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.85, width: 0 }}
                transition={{ duration: 0.18, ease: "easeOut" }}
                onClick={() => {
                  soundManager.playClick();
                  onSelectTab(tab.id);
                }}
                className={`group relative flex items-center space-x-2 px-3.5 py-1.5 max-w-[220px] min-w-[130px] rounded-t-[10px] text-xs cursor-pointer transition-[background-color,border-color,color] duration-150 border-t border-x ${
                  isActive
                    ? "bg-[#fdf1d6] border-t-2 border-t-[#a8621f] border-x-[#c2b18c] text-[#2e2515] font-semibold shadow-[0_-2px_6px_rgba(46,37,21,0.06)]"
                    : "bg-[#e2d0ab]/60 border-t border-x border-transparent text-[#8b7c5c] hover:text-[#2e2515] hover:bg-[#ebd9b6] hover:border-[#d9caa6]"
                }`}
              >
                {tab.isLoading ? (
                  <div className="w-3.5 h-3.5 rounded-full border-2 border-[#a8621f] border-t-transparent animate-spin shrink-0" />
                ) : (
                  <div className="relative shrink-0 flex items-center justify-center">
                    <Globe
                      className={`w-3.5 h-3.5 ${
                        isActive
                          ? "text-[#a8621f]"
                          : "text-[#8b7c5c]/60 group-hover:text-[#2e2515]"
                      }`}
                    />
                    {isActive && (
                      <span className="absolute -bottom-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-[#a8621f]" />
                    )}
                  </div>
                )}

                <span className="truncate flex-1 text-[11px] tracking-wide font-sans">
                  {tab.title || "New Tab"}
                </span>

                {tabs.length > 1 && (
                  <button
                    onClick={(e) => onCloseTab(tab.id, e)}
                    title="Close tab"
                    className="opacity-0 group-hover:opacity-100 hover:bg-[#e2d0ab] text-[#8b7c5c] hover:text-[#a8621f] p-0.5 rounded transition-all shrink-0"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>

        {/* New Tab Button */}
        <button
          onClick={() => {
            soundManager.playClick();
            onNewTab();
          }}
          title="Open new tab (Ctrl+T)"
          className="p-1.5 rounded-md text-[#3f3520] hover:text-[#a8621f] hover:bg-[#fdf8e8] border border-[#d9caa6] hover:border-[#a8621f] transition-all shrink-0 shadow-sm"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
