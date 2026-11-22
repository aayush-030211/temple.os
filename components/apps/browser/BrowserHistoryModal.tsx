"use client";

import React, { useState } from "react";
import { X, Trash2, Search, Clock, ExternalLink, Globe } from "lucide-react";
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
    <div className="absolute inset-0 z-50 bg-[rgba(6,10,20,0.85)] backdrop-blur-md flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-[rgba(12,18,32,0.96)] border border-[rgba(255,210,125,0.35)] rounded-[20px] shadow-[0_25px_60px_rgba(0,0,0,0.85)] flex flex-col max-h-[85vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-[rgba(255,210,125,0.18)] select-none">
          <div className="flex items-center space-x-2 text-sm font-semibold tracking-wide text-[#F8F4EC] font-whyte">
            <Clock className="w-4 h-4 text-[#ffd27d] drop-shadow-[0_0_6px_rgba(255,210,125,0.5)]" />
            <span>Browsing History ({history.length})</span>
          </div>

          <div className="flex items-center space-x-2">
            {history.length > 0 && (
              <button
                onClick={() => {
                  soundManager.playClick();
                  onClearHistory();
                }}
                className="flex items-center space-x-1 px-3 py-1 rounded-full bg-red-500/10 hover:bg-red-500/20 border border-red-500/25 text-red-300 text-xs transition-colors"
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
              className="p-1.5 rounded-full text-[#F8F4EC]/60 hover:text-[#ffd27d] hover:bg-white/5 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Search Filter */}
        <div className="p-3 border-b border-[rgba(255,210,125,0.12)] bg-[rgba(8,12,22,0.5)]">
          <div className="relative flex items-center bg-[rgba(6,9,18,0.8)] border border-[rgba(255,210,125,0.25)] rounded-full px-3.5 py-1.5 text-xs">
            <Search className="w-3.5 h-3.5 text-[#ffd27d] mr-2 shrink-0" />
            <input
              type="text"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Search history records..."
              className="w-full bg-transparent text-[#F8F4EC] focus:outline-none font-whyte-mono text-[11px]"
            />
          </div>
        </div>

        {/* Records List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2 no-scrollbar">
          {filtered.length === 0 ? (
            <div className="py-14 text-center text-xs text-[#F8F4EC]/40 font-whyte-mono">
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
                className="group flex items-center justify-between p-3 rounded-2xl bg-[rgba(16,24,42,0.55)] hover:bg-[rgba(22,34,58,0.8)] border border-[rgba(255,210,125,0.15)] hover:border-[#ffd27d]/60 cursor-pointer transition-all shadow-sm"
              >
                <div className="flex items-center space-x-2.5 min-w-0 flex-1 mr-3">
                  <div className="p-2 rounded-xl bg-[rgba(255,210,125,0.12)] text-[#ffd27d] group-hover:scale-105 transition-transform shrink-0">
                    <Globe className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-[#F8F4EC] group-hover:text-[#ffd27d] transition-colors truncate">
                      {item.title || item.url}
                    </div>
                    <div className="text-[10px] font-whyte-mono text-[#F8F4EC]/50 truncate">
                      {item.url}
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-2 shrink-0">
                  <span className="text-[9px] font-whyte-mono text-[#ffd27d]/70">
                    {new Date(item.timestamp).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                  <ExternalLink className="w-3.5 h-3.5 text-[#F8F4EC]/30 group-hover:text-[#ffd27d] transition-colors" />
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
