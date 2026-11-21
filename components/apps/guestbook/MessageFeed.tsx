"use client";

import React from "react";
import { GuestbookEntry } from "./guestbook.types";
import { formatTime, formatDate } from "@/lib/utils";

interface MessageFeedProps {
  entries: GuestbookEntry[];
}

export const MessageFeed: React.FC<MessageFeedProps> = ({ entries }) => {
  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-3 font-whyte select-text text-[#F8F4EC]">
      {entries.map((entry) => {
        const initial = entry.name.charAt(0).toUpperCase();
        const dateObj = new Date(entry.timestamp);

        return (
          <div
            key={entry.id}
            className="p-4 smoked-glass-card rounded-[16px] flex space-x-3.5"
          >
            {/* Warm gold squircle avatar icon */}
            <div className="w-9 h-9 rounded-[10px] bg-[rgba(255,210,125,0.2)] border border-[rgba(255,210,125,0.35)] text-[#ffd27d] flex items-center justify-center font-whyte font-bold text-xs shrink-0 gold-glow-sm">
              {initial}
            </div>

            <div className="flex-1 space-y-1.5 min-w-0">
              <div className="flex items-center justify-between border-b border-[rgba(255,210,125,0.15)] pb-1.5 min-w-0">
                <span className="font-whyte-mono text-xs font-semibold text-[#F8F4EC] uppercase tracking-[0.1em] truncate mr-2">
                  {entry.name}
                </span>
                <span className="font-whyte-mono text-[10px] tracking-[0.1em] text-[#ffd27d]/70 uppercase shrink-0">
                  {formatDate(dateObj)} • {formatTime(dateObj)}
                </span>
              </div>
              <p className="text-xs text-[#F8F4EC]/90 leading-relaxed whitespace-pre-wrap font-light">
                {entry.message}
              </p>
            </div>
          </div>
        );
      })}
    </div>
  );
};
