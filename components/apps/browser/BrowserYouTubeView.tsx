"use client";

import React, { useState, useEffect } from "react";
import {
  Search,
  Play,
  Flame,
  ExternalLink,
  Radio,
  Tv,
  Sparkles,
  Compass,
} from "lucide-react";
import { soundManager } from "@/lib/sound";
import {
  extractYouTubeVideoId,
  YOUTUBE_CURATED_TRACKS,
} from "@/lib/youtube";

interface BrowserYouTubeViewProps {
  initialVideoId?: string;
  onNavigate: (url: string) => void;
}

const CATEGORY_CHIPS = [
  { label: "All Streams", id: "all" },
  { label: "Lofi Beats", vid: "jfKfPfyJRdk" },
  { label: "Synthwave", vid: "4xDzrJKXOOY" },
  { label: "Temple Ambient", vid: "CFGL_JjM1iA" },
  { label: "Tokyo Night Drive", vid: "1fueZCTYkpA" },
  { label: "Zen Meditation", vid: "WPni755-Krg" },
  { label: "Cyberpunk Rain", vid: "s0WqF5Wd_4U" },
];

export const BrowserYouTubeView: React.FC<BrowserYouTubeViewProps> = ({
  initialVideoId = "jfKfPfyJRdk",
  onNavigate,
}) => {
  const [activeVideoId, setActiveVideoId] = useState<string>(initialVideoId);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    if (initialVideoId) {
      setActiveVideoId(initialVideoId);
    }
  }, [initialVideoId]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const query = searchQuery.trim();
    if (!query) return;

    soundManager.playClick();
    // Check if user entered a full video URL or ID
    const extractedId = extractYouTubeVideoId(query);
    if (extractedId) {
      setActiveVideoId(extractedId);
      onNavigate(`temple://youtube?v=${extractedId}`);
      return;
    }

    // Direct to Google Video Search for YouTube
    const searchUrl = `https://www.google.com/search?igu=1&q=site:youtube.com+${encodeURIComponent(query)}`;
    onNavigate(searchUrl);
  };

  const handleSelectVideo = (id: string) => {
    soundManager.playClick();
    setActiveVideoId(id);
    onNavigate(`temple://youtube?v=${id}`);
  };

  return (
    <div className="w-full h-full bg-[#ecdcbc] text-[#2e2515] flex flex-col font-sans overflow-y-auto select-none">
      {/* YouTube Washi Paper Header */}
      <div className="px-4 py-2.5 bg-[#f7e5c6] border-b border-[#c2b18c] flex items-center justify-between shadow-sm shrink-0">
        <div className="flex items-center space-x-2.5">
          <div className="flex items-center space-x-1.5 px-3 py-1 rounded-md bg-[#332a17] text-[#f6eed8] font-whyte-mono text-xs font-semibold shadow-sm">
            <Tv className="w-3.5 h-3.5 text-[#a8621f]" />
            <span>YouTube Engine</span>
          </div>

          <div className="hidden sm:flex items-center space-x-1 text-[11px] font-whyte-mono text-[#8b7c5c]">
            <Radio className="w-3 h-3 text-[#a8621f] animate-pulse" />
            <span>Towers Stream View</span>
          </div>
        </div>

        {/* Video Search & Direct ID Bar */}
        <form onSubmit={handleSearchSubmit} className="flex-1 max-w-md mx-3">
          <div className="relative flex items-center bg-[#fdf8e8] border border-[#c2b18c] focus-within:border-[#a8621f] rounded-full px-3 py-1 text-xs shadow-inner">
            <Search className="w-3.5 h-3.5 text-[#8b7c5c] mr-2 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Paste any YouTube video link, ID, or search..."
              className="w-full bg-transparent text-[#2e2515] placeholder-[#8b7c5c]/60 focus:outline-none font-whyte-mono text-[11px]"
            />
            <button
              type="submit"
              className="px-3 py-0.5 rounded-full bg-[#332a17] hover:bg-[#a8621f] text-[#f6eed8] text-[10px] font-medium transition-colors shrink-0 shadow-sm"
            >
              Play
            </button>
          </div>
        </form>

        <a
          href={`https://www.youtube.com/watch?v=${activeVideoId}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center space-x-1 px-2.5 py-1 rounded-md bg-[#fdf8e8] hover:bg-[#f0e6cc] border border-[#c2b18c] text-xs text-[#3f3520] hover:text-[#a8621f] transition-colors shrink-0 shadow-sm"
        >
          <span className="hidden md:inline">Open on YouTube</span>
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>

      {/* Category Filter Chips */}
      <div className="flex items-center space-x-2 px-4 py-2 border-b border-[#c2b18c] overflow-x-auto no-scrollbar shrink-0 bg-[#ebd9b6]">
        <Compass className="w-3.5 h-3.5 text-[#8b7c5c] mr-1 shrink-0" />
        {CATEGORY_CHIPS.map((chip) => {
          const isSelected = chip.vid === activeVideoId;
          return (
            <button
              key={chip.label}
              onClick={() => {
                if (chip.vid) handleSelectVideo(chip.vid);
              }}
              className={`px-3 py-1 rounded-md text-[10px] font-whyte-mono whitespace-nowrap transition-all border ${
                isSelected
                  ? "bg-[#332a17] border-[#2e2515] text-[#f6eed8] shadow-sm font-semibold"
                  : "bg-gradient-to-b from-[#fdf8e8] to-[#f0e6cc] hover:from-[#ffffff] hover:to-[#fdf1d6] border-[#ddceac] text-[#3f3520] hover:text-[#a8621f]"
              }`}
            >
              {chip.label}
            </button>
          );
        })}
      </div>

      {/* Main Body */}
      <div className="flex-1 flex flex-col p-4 space-y-4 max-w-5xl mx-auto w-full">
        {/* Active Embedded Player */}
        <div className="w-full aspect-video bg-[#2e2515] rounded-2xl overflow-hidden border-2 border-[#c2b18c] shadow-[0_8px_30px_rgba(46,37,21,0.15)] relative">
          <iframe
            key={activeVideoId}
            src={`https://www.youtube.com/embed/${activeVideoId}?autoplay=1&rel=0&modestbranding=1&enablejsapi=1`}
            title="YouTube Video Player"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            className="w-full h-full border-0"
          />
        </div>

        {/* Player Controls & Direct Link Fallback */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs">
          <div className="flex items-center space-x-2 text-[#8b7c5c] font-mono text-[11px]">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>PLAYING STREAM ID: <strong className="text-[#2e2515]">{activeVideoId}</strong></span>
          </div>

          <div className="flex items-center space-x-2">
            <a
              href={`https://www.youtube.com/watch?v=${activeVideoId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-[#fdf8e8] hover:bg-[#f0e6cc] border border-[#c2b18c] text-[11px] text-[#3f3520] hover:text-[#a8621f] transition-colors shadow-sm font-medium"
            >
              <span>Watch on YouTube.com</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

        {/* Curated Channel Streams & Featured */}
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between border-b border-[#c2b18c] pb-2">
            <div className="flex items-center space-x-2 text-xs font-whyte-mono uppercase text-[#a8621f] font-semibold tracking-wider">
              <Sparkles className="w-3.5 h-3.5 text-[#a8621f]" />
              <span>Trending Synthwave & Ambient 24/7 Live Streams</span>
            </div>
            <span className="text-[10px] font-whyte-mono text-[#8b7c5c]">
              Click any stream to play
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pb-6">
            {YOUTUBE_CURATED_TRACKS.map((track) => {
              const isSelected = track.youtubeId === activeVideoId;
              return (
                <div
                  key={track.id}
                  onClick={() => track.youtubeId && handleSelectVideo(track.youtubeId)}
                  className={`group relative p-2.5 rounded-xl border cursor-pointer transition-all flex space-x-3 items-center ${
                    isSelected
                      ? "bg-[#fdf1d6] border-[#a8621f] shadow-[0_2px_8px_rgba(168,98,31,0.15)]"
                      : "bg-gradient-to-b from-[#fdf8e8] to-[#f0e6cc] hover:from-[#ffffff] hover:to-[#fdf1d6] border-[#ddceac] hover:border-[#a8621f] shadow-sm"
                  }`}
                >
                  <div className="relative w-20 h-14 rounded-lg overflow-hidden shrink-0 bg-[#2e2515]">
                    <img
                      src={track.cover}
                      alt={track.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    />
                    <div className="absolute inset-0 bg-[#2e2515]/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <Play className="w-5 h-5 text-[#f6eed8] fill-[#f6eed8]" />
                    </div>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-[#2e2515] group-hover:text-[#a8621f] transition-colors truncate">
                      {track.title}
                    </div>
                    <div className="text-[10px] text-[#8b7c5c] font-whyte-mono truncate mt-0.5">
                      {track.artist}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
