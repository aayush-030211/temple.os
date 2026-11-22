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
    <div className="w-full h-full bg-[#060913] text-[#F8F4EC] flex flex-col font-whyte overflow-y-auto select-none">
      {/* YouTube Dark Glass Header */}
      <div className="px-4 py-2.5 bg-[rgba(10,14,26,0.92)] border-b border-[rgba(255,210,125,0.18)] flex items-center justify-between backdrop-blur-md shrink-0">
        <div className="flex items-center space-x-2.5">
          <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-red-600/20 border border-red-500/40 text-red-400 font-whyte-mono text-xs font-semibold">
            <Tv className="w-3.5 h-3.5 text-red-500" />
            <span>YouTube Engine</span>
          </div>

          <div className="hidden sm:flex items-center space-x-1 text-[11px] font-whyte-mono text-[#ffd27d]/80">
            <Radio className="w-3 h-3 text-red-400 animate-pulse" />
            <span>Live Stream Player</span>
          </div>
        </div>

        {/* Video Search & Direct ID Bar */}
        <form onSubmit={handleSearchSubmit} className="flex-1 max-w-md mx-3">
          <div className="relative flex items-center bg-[rgba(6,9,18,0.85)] border border-[rgba(255,210,125,0.25)] focus-within:border-red-500/80 rounded-full px-3 py-1 text-xs">
            <Search className="w-3.5 h-3.5 text-[#ffd27d]/70 mr-2 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Paste any YouTube video link, ID, or search..."
              className="w-full bg-transparent text-[#F8F4EC] placeholder-[#F8F4EC]/35 focus:outline-none font-whyte-mono text-[11px]"
            />
            <button
              type="submit"
              className="px-2.5 py-0.5 rounded-full bg-red-600/30 hover:bg-red-600/50 text-red-300 text-[10px] font-medium transition-colors shrink-0"
            >
              Play
            </button>
          </div>
        </form>

        <a
          href={`https://www.youtube.com/watch?v=${activeVideoId}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center space-x-1 px-2.5 py-1 rounded-full bg-white/5 hover:bg-white/10 text-xs text-[#F8F4EC]/70 hover:text-[#ffd27d] transition-colors shrink-0"
        >
          <span className="hidden md:inline">Open on YouTube</span>
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>

      {/* Category Filter Chips */}
      <div className="flex items-center space-x-2 px-4 py-2 border-b border-[rgba(255,210,125,0.1)] overflow-x-auto no-scrollbar shrink-0 bg-[rgba(8,12,22,0.4)]">
        <Compass className="w-3.5 h-3.5 text-[#ffd27d]/70 mr-1 shrink-0" />
        {CATEGORY_CHIPS.map((chip) => {
          const isSelected = chip.vid === activeVideoId;
          return (
            <button
              key={chip.label}
              onClick={() => {
                if (chip.vid) handleSelectVideo(chip.vid);
              }}
              className={`px-3 py-1 rounded-full text-[10px] font-whyte-mono whitespace-nowrap transition-all border ${
                isSelected
                  ? "bg-red-600/30 border-red-500 text-red-300 shadow-[0_0_10px_rgba(239,68,68,0.3)]"
                  : "bg-white/5 hover:bg-white/10 border-white/10 text-[#F8F4EC]/60 hover:text-[#F8F4EC]"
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
        <div className="w-full aspect-video bg-black rounded-2xl overflow-hidden border border-[rgba(255,210,125,0.25)] shadow-[0_10px_40px_rgba(0,0,0,0.8),0_0_20px_rgba(255,210,125,0.12)]">
          <iframe
            key={activeVideoId}
            src={`https://www.youtube-nocookie.com/embed/${activeVideoId}?autoplay=1&rel=0&modestbranding=1&enablejsapi=1`}
            title="YouTube Video Player"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            className="w-full h-full border-0"
          />
        </div>

        {/* Curated Channel Streams & Featured */}
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between border-b border-[rgba(255,210,125,0.15)] pb-2">
            <div className="flex items-center space-x-2 text-xs font-whyte-mono uppercase text-[#ffd27d] tracking-wider">
              <Sparkles className="w-3.5 h-3.5 text-[#ffd27d]" />
              <span>Trending Synthwave & Ambient 24/7 Live Streams</span>
            </div>
            <span className="text-[10px] font-whyte-mono text-[#F8F4EC]/50">
              Click any video to play instantly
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
                      ? "bg-[rgba(255,210,125,0.15)] border-[#ffd27d] shadow-[0_0_15px_rgba(255,210,125,0.2)]"
                      : "bg-[rgba(12,18,34,0.6)] hover:bg-[rgba(16,24,44,0.85)] border-[rgba(255,210,125,0.15)] hover:border-[#ffd27d]/60"
                  }`}
                >
                  <div className="relative w-20 h-14 rounded-lg overflow-hidden shrink-0 bg-black/60">
                    <img
                      src={track.cover}
                      alt={track.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    />
                    <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <Play className="w-5 h-5 text-[#ffd27d] fill-[#ffd27d]" />
                    </div>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-medium text-[#F8F4EC] group-hover:text-[#ffd27d] transition-colors truncate">
                      {track.title}
                    </div>
                    <div className="text-[10px] text-[#F8F4EC]/50 font-whyte-mono truncate mt-0.5">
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
