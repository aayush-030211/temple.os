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
    default:
      return Globe;
  }
};

export const BrowserBookmarksBar: React.FC<BrowserBookmarksBarProps> = ({
  bookmarks,
  onNavigate,
}) => {
  return (
    <div className="flex items-center space-x-1.5 px-3 py-1 bg-[rgba(12,18,32,0.5)] border-b border-[rgba(255,210,125,0.1)] overflow-x-auto no-scrollbar text-xs select-none">
      <div className="flex items-center space-x-1 text-[#ffd27d]/60 font-whyte-mono text-[10px] uppercase tracking-wider pl-1 pr-1.5 shrink-0">
        <Bookmark className="w-3 h-3 text-[#ffd27d]/70" />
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
            className="flex items-center space-x-1.5 px-2.5 py-1 rounded-md bg-[rgba(255,210,125,0.06)] hover:bg-[rgba(255,210,125,0.18)] border border-[rgba(255,210,125,0.15)] text-[#F8F4EC]/80 hover:text-[#ffd27d] transition-all text-[11px] whitespace-nowrap shrink-0"
          >
            <IconComponent className="w-3 h-3 text-[#ffd27d] shrink-0" />
            <span className="truncate max-w-[120px]">{bm.title}</span>
          </button>
        );
      })}
    </div>
  );
};
