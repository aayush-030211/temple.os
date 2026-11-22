"use client";

import React from "react";
import {
  Globe,
  Terminal,
  BookOpen,
  Search,
  Boxes,
  Code,
  GitBranch,
  Bookmark,
  Tv,
} from "lucide-react";
import { BookmarkItem } from "./browser.types";
import { soundManager } from "@/lib/sound";

interface BrowserBookmarksBarProps {
  bookmarks: BookmarkItem[];
  onNavigate: (url: string) => void;
}

const getBookmarkIcon = (iconName?: string) => {
  switch (iconName) {
    case "Terminal":
      return Terminal;
    case "BookOpen":
      return BookOpen;
    case "Search":
      return Search;
    case "Boxes":
      return Boxes;
    case "Code":
      return Code;
    case "GitBranch":
      return GitBranch;
    case "Tv":
      return Tv;
    default:
      return Globe;
  }
};

export const BrowserBookmarksBar: React.FC<BrowserBookmarksBarProps> = ({
  bookmarks,
  onNavigate,
}) => {
  return (
    <div className="flex items-center space-x-1.5 px-3 py-1 bg-[rgba(8,12,22,0.65)] border-b border-[rgba(255,210,125,0.12)] overflow-x-auto no-scrollbar text-xs select-none">
      <div className="flex items-center space-x-1 text-[#ffd27d]/70 font-whyte-mono text-[10px] uppercase tracking-wider pl-1 pr-1.5 shrink-0">
        <Bookmark className="w-3 h-3 text-[#ffd27d]" />
      </div>

      {bookmarks.map((bm) => {
        const IconComponent = getBookmarkIcon(bm.iconName);
        return (
          <button
            key={bm.id}
            onClick={() => {
              soundManager.playClick();
              onNavigate(bm.url);
            }}
            title={bm.description || bm.url}
            className="flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-[rgba(16,24,42,0.55)] hover:bg-[rgba(22,34,58,0.75)] border border-[rgba(255,210,125,0.18)] hover:border-[#ffd27d]/60 text-[#F8F4EC]/80 hover:text-[#ffd27d] transition-all text-[11px] whitespace-nowrap shrink-0 shadow-sm"
          >
            <IconComponent className="w-3 h-3 text-[#ffd27d] shrink-0" />
            <span className="truncate max-w-[125px]">{bm.title}</span>
          </button>
        );
      })}
    </div>
  );
};
