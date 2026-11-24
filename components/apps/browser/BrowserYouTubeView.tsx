"use client";

import React, { useState, useEffect, useMemo } from "react";
import {
  Search,
  Play,
  Flame,
  ExternalLink,
  Radio,
  Tv,
  Sparkles,
  Compass,
  RefreshCw,
  ShieldCheck,
  AlertCircle,
  Volume2,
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

type StreamEngine = "youtube" | "invidious" | "piped";

const CATEGORY_CHIPS = [
  { label: "All Streams", vid: "" },
  { label: "Synthwave", vid: "4xDzrJKXOOY" },
  { label: "Temple Ambient", vid: "CFGL_JjM1iA" },
  { label: "Jazzy Chillhop", vid: "5yx6BWlEVcY" },
  { label: "Lofi Beats", vid: "jfKfPfyJRdk" },
  { label: "Tokyo Night", vid: "1fueZCTYkpA" },
  { label: "Ghibli Piano", vid: "DWcJFNfaw9c" },
  { label: "Zen Meditation", vid: "WPni755-Krg" },
  { label: "Cyberpunk Rain", vid: "s0WqF5Wd_4U" },
  { label: "Kyoto Temple", vid: "lTRiuFIWV54" },
];

export const BrowserYouTubeView: React.FC<BrowserYouTubeViewProps> = ({
  initialVideoId = "4xDzrJKXOOY",
  onNavigate,
}) => {
  const [activeVideoId, setActiveVideoId] = useState<string>(initialVideoId);
  const [searchQuery, setSearchQuery] = useState("");
  const [streamEngine, setStreamEngine] = useState<StreamEngine>("youtube");
  const [showEmbedTip, setShowEmbedTip] = useState(false);

  useEffect(() => {
    if (initialVideoId) {
      setActiveVideoId(initialVideoId);
    }
  }, [initialVideoId]);

  // Dynamic filter of curated tracks based on search input
  const filteredTracks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return YOUTUBE_CURATED_TRACKS;
    return YOUTUBE_CURATED_TRACKS.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q) ||
        (t.youtubeId && t.youtubeId.toLowerCase().includes(q))
    );
  }, [searchQuery]);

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

    // Match with any curated track title or artist
    const matchingTrack = YOUTUBE_CURATED_TRACKS.find(
      (t) =>
        t.title.toLowerCase().includes(query.toLowerCase()) ||
        t.artist.toLowerCase().includes(query.toLowerCase())
    );

    if (matchingTrack?.youtubeId) {
      setActiveVideoId(matchingTrack.youtubeId);
      onNavigate(`temple://youtube?v=${matchingTrack.youtubeId}`);
    }
  };

  const handleSelectVideo = (id: string) => {
    soundManager.playClick();
    setActiveVideoId(id);
    setShowEmbedTip(false);
    onNavigate(`temple://youtube?v=${id}`);
  };

  // Determine iframe source URL based on chosen playback engine
  const getEmbedUrl = (id: string, engine: StreamEngine) => {
    switch (engine) {
      case "invidious":
        return `https://yewtu.be/embed/${id}?autoplay=1`;
      case "piped":
        return `https://piped.video/embed/${id}?autoplay=1`;
      case "youtube":
      default:
        // youtube-nocookie provides superior embed compatibility and zero-tracker privacy
        return `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&modestbranding=1&playsinline=1&enablejsapi=1`;
    }
  };

  const activeTrack = YOUTUBE_CURATED_TRACKS.find(
    (t) => t.youtubeId === activeVideoId
  );

  return (
    <div className="w-full h-full bg-[#ecdcbc] text-[#2e2515] flex flex-col font-sans overflow-y-auto select-none">
      {/* YouTube Washi Paper Header */}
      <div className="px-4 py-2.5 bg-[#f7e5c6] border-b border-[#c2b18c] flex items-center justify-between shadow-sm shrink-0 gap-3">
        <div className="flex items-center space-x-2.5 shrink-0">
          <div className="flex items-center space-x-1.5 px-3 py-1 rounded-md bg-[#332a17] text-[#f6eed8] font-whyte-mono text-xs font-semibold shadow-sm">
            <Tv className="w-3.5 h-3.5 text-[#e0a852]" />
            <span>Temple.YT</span>
          </div>

          <div className="hidden sm:flex items-center space-x-1 text-[11px] font-whyte-mono text-[#8b7c5c]">
            <Radio className="w-3 h-3 text-[#a8621f] animate-pulse" />
            <span>High-Fidelity Stream Engine</span>
          </div>
        </div>

        {/* Video Search & Direct Link / ID Bar */}
        <form onSubmit={handleSearchSubmit} className="flex-1 max-w-lg mx-2">
          <div className="relative flex items-center bg-[#fdf8e8] border border-[#c2b18c] focus-within:border-[#a8621f] rounded-full px-3 py-1 text-xs shadow-inner">
            <Search className="w-3.5 h-3.5 text-[#8b7c5c] mr-2 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search stream title or paste any YouTube URL / ID..."
              className="w-full bg-transparent text-[#2e2515] placeholder-[#8b7c5c]/60 focus:outline-none font-whyte-mono text-[11px]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="text-[10px] text-[#8b7c5c] hover:text-[#2e2515] mr-2"
              >
                Clear
              </button>
            )}
            <button
              type="submit"
              className="px-3 py-0.5 rounded-full bg-[#332a17] hover:bg-[#a8621f] text-[#f6eed8] text-[10px] font-medium transition-colors shrink-0 shadow-sm"
            >
              Play
            </button>
          </div>
        </form>

        {/* External Link */}
        <a
          href={`https://www.youtube.com/watch?v=${activeVideoId}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center space-x-1 px-2.5 py-1 rounded-md bg-[#fdf8e8] hover:bg-[#f0e6cc] border border-[#c2b18c] text-xs text-[#3f3520] hover:text-[#a8621f] transition-colors shrink-0 shadow-sm"
          title="Open in new browser tab"
        >
          <span className="hidden md:inline text-[11px] font-whyte-mono">Open YouTube</span>
          <ExternalLink className="w-3 h-3" />
        </a>
      </div>

      {/* Category Filter Chips */}
      <div className="flex items-center space-x-2 px-4 py-2 border-b border-[#c2b18c] overflow-x-auto no-scrollbar shrink-0 bg-[#ebd9b6]">
        <Compass className="w-3.5 h-3.5 text-[#8b7c5c] mr-1 shrink-0" />
        {CATEGORY_CHIPS.map((chip) => {
          const isSelected = chip.vid
            ? chip.vid === activeVideoId
            : !activeVideoId || activeVideoId === "all";
          return (
            <button
              key={chip.label}
              onClick={() => {
                if (chip.vid) handleSelectVideo(chip.vid);
                else setSearchQuery("");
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
        <div className="w-full aspect-video bg-[#1a150c] rounded-2xl overflow-hidden border-2 border-[#c2b18c] shadow-[0_8px_30px_rgba(46,37,21,0.18)] relative group">
          <iframe
            key={`${activeVideoId}-${streamEngine}`}
            src={getEmbedUrl(activeVideoId, streamEngine)}
            title="YouTube Video Player"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            referrerPolicy="strict-origin-when-cross-origin"
            sandbox="allow-scripts allow-same-origin allow-presentation allow-forms allow-popups"
            className="w-full h-full border-0"
          />
        </div>

        {/* Player Source Selector & Compatibility Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-1 py-1 text-xs bg-[#f4e2be] border border-[#c2b18c] rounded-xl px-3 py-2 shadow-sm">
          <div className="flex items-center space-x-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-[#8b7c5c] font-whyte-mono text-[11px]">
              ID: <strong className="text-[#2e2515]">{activeVideoId}</strong>
            </span>
            {activeTrack && (
              <span className="text-[11px] font-semibold text-[#2e2515] truncate max-w-xs hidden sm:inline">
                · {activeTrack.title}
              </span>
            )}
          </div>

          {/* Engine Switcher for maximum compatibility */}
          <div className="flex items-center space-x-1.5">
            <span className="text-[10px] font-whyte-mono text-[#8b7c5c] uppercase mr-1">Engine:</span>
            <button
              onClick={() => setStreamEngine("youtube")}
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-whyte-mono transition-colors border ${
                streamEngine === "youtube"
                  ? "bg-[#332a17] text-[#f6eed8] border-[#2e2515] font-semibold"
                  : "bg-[#fdf8e8] text-[#3f3520] hover:bg-[#f0e6cc] border-[#c2b18c]"
              }`}
              title="Official YouTube No-Cookie Privacy Stream"
            >
              YouTube (HQ)
            </button>
            <button
              onClick={() => setStreamEngine("invidious")}
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-whyte-mono transition-colors border ${
                streamEngine === "invidious"
                  ? "bg-[#332a17] text-[#f6eed8] border-[#2e2515] font-semibold"
                  : "bg-[#fdf8e8] text-[#3f3520] hover:bg-[#f0e6cc] border-[#c2b18c]"
              }`}
              title="Invidious Mirror (Unrestricted bypass for external embed locks)"
            >
              Invidious
            </button>
            <button
              onClick={() => setStreamEngine("piped")}
              className={`px-2.5 py-0.5 rounded-full text-[10px] font-whyte-mono transition-colors border ${
                streamEngine === "piped"
                  ? "bg-[#332a17] text-[#f6eed8] border-[#2e2515] font-semibold"
                  : "bg-[#fdf8e8] text-[#3f3520] hover:bg-[#f0e6cc] border-[#c2b18c]"
              }`}
              title="Piped Mirror Proxy"
            >
              Piped
            </button>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => setShowEmbedTip(!showEmbedTip)}
              className="inline-flex items-center space-x-1 text-[10px] text-[#8b7c5c] hover:text-[#a8621f] transition-colors"
            >
              <AlertCircle className="w-3 h-3" />
              <span>Playback help?</span>
            </button>
            <a
              href={`https://www.youtube.com/watch?v=${activeVideoId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-[#332a17] hover:bg-[#a8621f] text-[#f6eed8] text-[10px] font-medium transition-colors shadow-sm"
            >
              <span>Watch on YouTube</span>
              <ExternalLink className="w-2.5 h-2.5" />
            </a>
          </div>
        </div>

        {/* Troubleshooting Tip if owner blocks 3rd party embeds */}
        {showEmbedTip && (
          <div className="p-3 bg-[#fff8e8] border border-[#e0c48e] rounded-xl text-xs text-[#523d1d] flex items-start space-x-2.5 shadow-sm">
            <AlertCircle className="w-4 h-4 text-[#a8621f] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="font-semibold">Notice regarding YouTube embeds:</div>
              <p className="text-[11px] leading-relaxed text-[#685330]">
                Some video creators restrict playback on external domains (Error 150/101).
                If a video shows &quot;Playback on other websites has been disabled by the video owner&quot;, simply click the <strong>Invidious</strong> engine button above, or click <strong>Watch on YouTube</strong> to stream directly.
              </p>
            </div>
          </div>
        )}

        {/* Curated Channel Streams & Featured */}
        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between border-b border-[#c2b18c] pb-2">
            <div className="flex items-center space-x-2 text-xs font-whyte-mono uppercase text-[#a8621f] font-semibold tracking-wider">
              <Sparkles className="w-3.5 h-3.5 text-[#a8621f]" />
              <span>Curated Synthwave, Ambient & Meditation Streams ({filteredTracks.length})</span>
            </div>
            <span className="text-[10px] font-whyte-mono text-[#8b7c5c]">
              Click any stream to play instantly
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pb-6">
            {filteredTracks.map((track) => {
              const isSelected = track.youtubeId === activeVideoId;
              return (
                <div
                  key={track.id}
                  onClick={() => track.youtubeId && handleSelectVideo(track.youtubeId)}
                  className={`group relative p-2.5 rounded-xl border cursor-pointer transition-all flex space-x-3 items-center ${
                    isSelected
                      ? "bg-[#fdf1d6] border-[#a8621f] shadow-[0_2px_8px_rgba(168,98,31,0.18)] ring-1 ring-[#a8621f]"
                      : "bg-gradient-to-b from-[#fdf8e8] to-[#f0e6cc] hover:from-[#ffffff] hover:to-[#fdf1d6] border-[#ddceac] hover:border-[#a8621f] shadow-sm"
                  }`}
                >
                  <div className="relative w-20 h-14 rounded-lg overflow-hidden shrink-0 bg-[#2e2515]">
                    <img
                      src={track.cover}
                      alt={track.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      loading="lazy"
                    />
                    <div className={`absolute inset-0 flex items-center justify-center transition-opacity ${
                      isSelected
                        ? "bg-[#332a17]/50 opacity-100"
                        : "bg-[#2e2515]/30 opacity-0 group-hover:opacity-100"
                    }`}>
                      {isSelected ? (
                        <div className="flex space-x-0.5 items-end h-3">
                          <span className="w-0.5 h-full bg-[#f6eed8] animate-pulse" />
                          <span className="w-0.5 h-2/3 bg-[#f6eed8] animate-pulse delay-75" />
                          <span className="w-0.5 h-4/5 bg-[#f6eed8] animate-pulse delay-150" />
                        </div>
                      ) : (
                        <Play className="w-5 h-5 text-[#f6eed8] fill-[#f6eed8]" />
                      )}
                    </div>
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className={`text-xs font-semibold truncate transition-colors ${
                      isSelected ? "text-[#a8621f]" : "text-[#2e2515] group-hover:text-[#a8621f]"
                    }`}>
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
