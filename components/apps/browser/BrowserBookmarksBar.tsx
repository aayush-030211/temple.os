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
  Mail,
  X,
} from "lucide-react";
import { BookmarkItem } from "./browser.types";
import { soundManager } from "@/lib/sound";

interface BrowserBookmarksBarProps {
  bookmarks: BookmarkItem[];
  onNavigate: (url: string) => void;
  onRemoveBookmark?: (id: string) => void;
}

const getBookmarkIcon = (iconName?: string) => {
  switch (iconName) {
    case "Search":
      return Search;
    case "Tv":
      return Tv;
    case "Mail":
      return Mail;
    case "BookOpen":
      return BookOpen;
    case "Terminal":
      return Terminal;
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
  onRemoveBookmark,
}) => {
  return (
    <div className="flex items-center space-x-1.5 px-3 py-1 bg-[#ebd9b6] border-b border-[#c2b18c] overflow-x-auto no-scrollbar text-xs select-none">
      <div className="flex items-center space-x-1 text-[#8b7c5c] font-whyte-mono text-[10px] uppercase tracking-wider pl-1 pr-1.5 shrink-0">
        <Bookmark className="w-3 h-3 text-[#a8621f]" />
      </div>

      {bookmarks.length === 0 ? (
        <span className="text-[10px] text-[#8b7c5c] italic py-0.5">
          No bookmarks saved. Click the star icon to bookmark any page.
        </span>
      ) : (
        bookmarks.map((bm) => {
          const IconComponent = getBookmarkIcon(bm.iconName);
          return (
            <div
              key={bm.id}
              onClick={() => {
                soundManager.playClick();
                onNavigate(bm.url);
              }}
              title={bm.description || bm.url}
              className="flex items-center space-x-1.5 px-2.5 py-0.5 rounded-md bg-gradient-to-b from-[#fdf8e8] to-[#f0e6cc] hover:from-[#ffffff] hover:to-[#fdf1d6] border border-[#ddceac] hover:border-[#a8621f] text-[#3f3520] hover:text-[#a8621f] transition-all text-[11px] whitespace-nowrap shrink-0 shadow-[0_1px_2px_rgba(70,58,40,0.06)] cursor-pointer group"
            >
              <IconComponent className="w-3 h-3 text-[#a8621f] shrink-0" />
              <span className="truncate max-w-[125px] font-sans font-medium">{bm.title}</span>

              {onRemoveBookmark && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    soundManager.playClick();
                    onRemoveBookmark(bm.id);
                  }}
                  title="Remove bookmark"
                  className="opacity-0 group-hover:opacity-100 hover:text-red-600 transition-opacity p-0.5 -mr-1 rounded hover:bg-[#ebd9b6]"
                >
                  <X className="w-2.5 h-2.5" />
                </button>
              )}
            </div>
          );
        })
      )}
    </div>
  );
};
