"use client";

import React from "react";
import { Track } from "@/types/os.types";
import { formatSeconds } from "@/lib/utils";
import { Play, Disc, ExternalLink, Music2 } from "lucide-react";

interface PlaylistProps {
  tracks: Track[];
  currentIndex: number;
  onSelectTrack: (index: number) => void;
}

export const Playlist: React.FC<PlaylistProps> = ({
  tracks,
  currentIndex,
  onSelectTrack,
}) => {
  return (
    <div className="w-full smoked-glass-card p-2.5 max-h-48 overflow-y-auto space-y-1.5 font-whyte text-xs rounded-[16px]">
      {tracks.length === 0 ? (
        <div className="py-6 text-center text-[#F8F4EC]/50 font-whyte-mono text-[11px]">
          No tracks loaded. Select or search tracks above.
        </div>
      ) : (
        tracks.map((track, idx) => {
          const isActive = idx === currentIndex;
          const isRemoteCover =
            track.cover &&
            (track.cover.startsWith("http://") ||
              track.cover.startsWith("https://"));

          return (
            <div
              key={`${track.id}-${idx}`}
              onClick={() => onSelectTrack(idx)}
              className={`p-2 rounded-[12px] flex items-center justify-between cursor-pointer transition-all ${
                isActive
                  ? "bg-[rgba(255,210,125,0.2)] text-[#ffd27d] border border-[#ffd27d]"
                  : "hover:bg-[rgba(255,210,125,0.1)] text-[#F8F4EC] border border-transparent"
              }`}
            >
              <div className="flex items-center space-x-3 truncate flex-1 min-w-0 mr-2">
                {/* Album Cover / Artwork Thumbnail */}
                <div className="w-10 h-10 rounded-[8px] overflow-hidden shrink-0 border border-[rgba(255,210,125,0.25)] bg-[rgba(16,24,42,0.6)] flex items-center justify-center">
                  {isRemoteCover ? (
                    <img
                      src={track.cover}
                      alt={track.title}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <div
                      className={`w-full h-full bg-gradient-to-br ${
                        track.cover || "from-pink-600 via-purple-700 to-indigo-900"
                      } flex items-center justify-center`}
                    >
                      <Music2 className="w-4 h-4 text-[#F8F4EC]/80" />
                    </div>
                  )}
                </div>

                {/* Track Details */}
                <div className="truncate flex-1 min-w-0">
                  <span className="font-medium block truncate text-[#F8F4EC] text-xs">
                    {track.title}
                  </span>
                  <span
                    className={`text-[10px] font-whyte-mono block truncate ${
                      isActive ? "text-[#ffd27d]/90 font-medium" : "text-[#F8F4EC]/60"
                    }`}
                  >
                    {track.artist}
                    {track.channelTitle && track.channelTitle !== track.artist && (
                      <span className="opacity-70"> · {track.channelTitle}</span>
                    )}
                  </span>
                </div>
              </div>

              {/* Right: Duration, Indicator & External YouTube Music link */}
              <div className="flex items-center space-x-2 shrink-0">
                {track.externalUrl && (
                  <a
                    href={track.externalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    title="Open on YouTube Music"
                    className="p-1 rounded-[6px] hover:bg-[rgba(255,210,125,0.2)] text-[#F8F4EC]/60 hover:text-[#ffd27d] transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-[#F8F4EC]" />
                  </a>
                )}

                {isActive ? (
                  <Disc className="w-4 h-4 text-[#ffd27d] animate-spin shrink-0" />
                ) : (
                  <span className="font-whyte-mono text-[10px] text-[#ffd27d]/80 shrink-0">
                    {track.duration > 300 ? "Live" : formatSeconds(track.duration)}
                  </span>
                )}
              </div>
            </div>
          );
        })
      )}
    </div>
  );
};
