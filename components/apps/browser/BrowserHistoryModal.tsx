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
      <div className="w-full max-w-lg bg-[rgba(16,24,42,0.95)] border border-[rgba(255,210,125,0.3)] rounded-[20px] shadow-2xl flex flex-col max-h-[85vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-[rgba(255,210,125,0.15)] select-none">
          <div className="flex items-center space-x-2 text-sm font-semibold tracking-wide text-[#F8F4EC] font-whyte">
            <Clock className="w-4 h-4 text-[#ffd27d]" />
            <span>Browsing History ({history.length})</span>
          </div>

          <div className="flex items-center space-x-2">
            {history.length > 0 && (
              <button
                onClick={() => {
                  soundManager.playClick();
                  onClearHistory();
                }}
                className="flex items-center space-x-1 px-2.5 py-1 rounded bg-red-500/10 hover:bg-red-500/20 text-red-300 text-xs transition-colors"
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
              className="p-1 rounded-lg text-[#F8F4EC]/60 hover:text-[#ffd27d] hover:bg-white/5 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Search Filter */}
        <div className="p-3 border-b border-[rgba(255,210,125,0.1)]">
          <div className="relative flex items-center bg-[rgba(10,16,28,0.7)] border border-[rgba(255,210,125,0.2)] rounded-lg px-3 py-1.5 text-xs">
            <Search className="w-3.5 h-3.5 text-[#ffd27d]/70 mr-2" />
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
            <div className="py-12 text-center text-xs text-[#F8F4EC]/40 font-whyte-mono">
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
                className="group flex items-center justify-between p-2.5 rounded-xl bg-[rgba(255,210,125,0.04)] hover:bg-[rgba(255,210,125,0.15)] border border-[rgba(255,210,125,0.1)] hover:border-[#ffd27d]/40 cursor-pointer transition-all"
              >
                <div className="flex items-center space-x-2.5 min-w-0 flex-1 mr-3">
                  <div className="p-1.5 rounded-lg bg-[rgba(255,210,125,0.1)] text-[#ffd27d] shrink-0">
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
                  <span className="text-[9px] font-whyte-mono text-[#ffd27d]/60">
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
