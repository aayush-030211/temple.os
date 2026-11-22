"use client";

import React from "react";
import { Shield, ZoomIn, ZoomOut, RotateCcw, ExternalLink, Zap, Lock } from "lucide-react";
import { soundManager } from "@/lib/sound";

interface BrowserStatusBarProps {
  url: string;
  useProxy: boolean;
  zoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetZoom: () => void;
  onOpenExternal: () => void;
}

export const BrowserStatusBar: React.FC<BrowserStatusBarProps> = ({
  url,
  useProxy,
  zoom,
  onZoomIn,
  onZoomOut,
  onResetZoom,
  onOpenExternal,
}) => {
  const isInternal = url.startsWith("temple://");

  return (
    <div className="h-6 px-3 bg-[rgba(6,9,18,0.95)] border-t border-[rgba(255,210,125,0.15)] flex items-center justify-between text-[10px] font-whyte-mono text-[#F8F4EC]/60 select-none backdrop-blur-md">
      {/* Left: Security & Connection Telemetry */}
      <div className="flex items-center space-x-2.5 min-w-0">
        <div className="flex items-center space-x-1.5 shrink-0">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_#34d399] animate-pulse" />
          <span className="text-[#ffd27d]/90 font-medium tracking-wide">
            {url.startsWith("temple://youtube")
              ? "YOUTUBE NATIVE ENGINE"
              : isInternal
              ? "TEMPLE RUNTIME"
              : useProxy
              ? "TORII PROXY TUNNEL"
              : "DIRECT TCP"}
          </span>
        </div>

        <span className="text-[#F8F4EC]/20 hidden sm:inline">|</span>

        <span className="hidden sm:inline truncate max-w-[200px] text-[#F8F4EC]/40">
          {url.startsWith("temple://youtube")
            ? "https://youtube.com"
            : isInternal
            ? "temple://oracle-gateway"
            : url}
        </span>
      </div>

      {/* Center: Protocol & Diagnostics */}
      <div className="hidden md:flex items-center space-x-2 text-[#F8F4EC]/50">
        <span className="flex items-center space-x-1">
          <Zap className="w-3 h-3 text-[#ffd27d]" />
          <span>LATENCY: 14ms</span>
        </span>
        <span className="text-[#F8F4EC]/20">·</span>
        <span>UTF-8</span>
        <span className="text-[#F8F4EC]/20">·</span>
        <span className="text-emerald-400">NO TRACKERS</span>
      </div>

      {/* Right: Zoom & Quick Controls */}
      <div className="flex items-center space-x-2 shrink-0">
        {/* Zoom Controls */}
        <div className="flex items-center space-x-1 bg-white/5 border border-white/10 rounded-full px-2 py-0.5 text-[9px]">
          <button
            onClick={() => {
              soundManager.playClick();
              onZoomOut();
            }}
            title="Zoom out"
            className="hover:text-[#ffd27d] transition-colors"
          >
            <ZoomOut className="w-2.5 h-2.5" />
          </button>

          <button
            onClick={() => {
              soundManager.playClick();
              onResetZoom();
            }}
            title="Reset zoom to 100%"
            className="px-1 text-[#ffd27d] hover:underline"
          >
            {zoom}%
          </button>

          <button
            onClick={() => {
              soundManager.playClick();
              onZoomIn();
            }}
            title="Zoom in"
            className="hover:text-[#ffd27d] transition-colors"
          >
            <ZoomIn className="w-2.5 h-2.5" />
          </button>
        </div>

        {/* Pop-out icon */}
        {!isInternal && (
          <button
            onClick={() => {
              soundManager.playClick();
              onOpenExternal();
            }}
            title="Open in native system browser"
            className="hover:text-[#ffd27d] transition-colors p-0.5"
          >
            <ExternalLink className="w-3 h-3" />
          </button>
        )}
      </div>
    </div>
  );
};
