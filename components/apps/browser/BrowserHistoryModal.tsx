"use client";

import React, { useState } from "react";
import { X, Trash2, Search, Clock, ExternalLink, Globe } from "lucide-react";
import { motion } from "framer-motion";
import { HistoryItem } from "./browser.types";
import { soundManager } from "@/lib/sound";

interface BrowserHistoryModalProps {
  history: HistoryItem[];
  onNavigate: (url: string) => void;
  onClearHistory: () => void;
  onClose: () => void;
}

export const BrowserHistoryModal: React.FC<BrowserHistoryModalProps> = ({
  history,
  onNavigate,
  onClearHistory,
  onClose,
}) => {
  const [filter, setFilter] = useState("");

  const filtered = history.filter(
    (item) =>
      item.title.toLowerCase().includes(filter.toLowerCase()) ||
      item.url.toLowerCase().includes(filter.toLowerCase())
  );

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.15 }}
      className="absolute inset-0 z-50 bg-[#2e2515]/60 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 8 }}
        transition={{ type: "spring", damping: 25, stiffness: 350 }}
        className="w-full max-w-lg bg-[#fdf1d6] border-2 border-[#c2b18c] rounded-2xl shadow-[0_25px_60px_rgba(46,37,21,0.3)] flex flex-col max-h-[85vh] overflow-hidden text-[#2e2515]"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-[#c2b18c] select-none bg-[#f7e5c6]">
          <div className="flex items-center space-x-2 text-sm font-semibold tracking-wide text-[#2e2515]">
            <Clock className="w-4 h-4 text-[#a8621f]" />
            <span>Browsing History ({history.length})</span>
          </div>

          <div className="flex items-center space-x-2">
            {history.length > 0 && (
              <button
                onClick={() => {
                  soundManager.playClick();
                  onClearHistory();
                }}
                className="flex items-center space-x-1 px-3 py-1 rounded-full bg-red-600/10 hover:bg-red-600/20 border border-red-500/30 text-red-700 text-xs transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear All</span>
              </button>
            )}

            <button
              onClick={() => {
                soundManager.playClick();
                onClose();
              }}
              className="p-1.5 rounded-full text-[#8b7c5c] hover:text-[#a8621f] hover:bg-[#ebd9b6] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Search Filter */}
        <div className="p-3 border-b border-[#ddceac] bg-[#ebd9b6]/50">
          <div className="relative flex items-center bg-[#fdf8e8] border border-[#c2b18c] rounded-full px-3.5 py-1.5 text-xs">
            <Search className="w-3.5 h-3.5 text-[#8b7c5c] mr-2 shrink-0" />
            <input
              type="text"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Search history records..."
              className="w-full bg-transparent text-[#2e2515] placeholder-[#8b7c5c]/60 focus:outline-none font-whyte-mono text-[11px]"
            />
          </div>
        </div>

        {/* Records List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2 no-scrollbar bg-[#fdf1d6]">
          {filtered.length === 0 ? (
            <div className="py-14 text-center text-xs text-[#8b7c5c] font-whyte-mono">
              {history.length === 0 ? "No history records logged yet." : "No matching entries found."}
            </div>
          ) : (
            filtered.map((item) => (
              <div
                key={item.id}
                onClick={() => {
                  soundManager.playClick();
                  onNavigate(item.url);
                  onClose();
                }}
                className="group flex items-center justify-between p-3 rounded-xl bg-gradient-to-b from-[#fdf8e8] to-[#f0e6cc] hover:from-[#ffffff] hover:to-[#fdf1d6] border border-[#ddceac] hover:border-[#a8621f] cursor-pointer transition-all shadow-sm"
              >
                <div className="flex items-center space-x-2.5 min-w-0 flex-1 mr-3">
                  <div className="p-2 rounded-lg bg-[#ebd9b6] text-[#a8621f] group-hover:scale-105 transition-transform shrink-0">
                    <Globe className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#2e2515] group-hover:text-[#a8621f] transition-colors truncate">
                      {item.title || item.url}
                    </div>
                    <div className="text-[10px] font-whyte-mono text-[#8b7c5c] truncate">
                      {item.url}
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-2 shrink-0">
                  <span className="text-[9px] font-whyte-mono text-[#8b7c5c]">
                    {new Date(item.timestamp).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                  <ExternalLink className="w-3.5 h-3.5 text-[#8b7c5c] group-hover:text-[#a8621f] transition-colors" />
                </div>
              </div>
            ))
          )}
        </div>
      </motion.div>
    </motion.div>
  );
};
