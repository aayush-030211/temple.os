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
    <div className="h-6 px-3 bg-[#ebd9b6] border-t border-[#c2b18c] flex items-center justify-between text-[10px] font-whyte-mono text-[#8b7c5c] select-none">
      {/* Left: Security & Connection Telemetry */}
      <div className="flex items-center space-x-2.5 min-w-0">
        <div className="flex items-center space-x-1.5 shrink-0">
          <span className="w-1.5 h-1.5 rounded-full bg-[#a8621f] shadow-[0_0_6px_rgba(168,98,31,0.6)] animate-pulse" />
          <span className="text-[#2e2515] font-semibold tracking-wide">
            {url.startsWith("temple://youtube")
              ? "YOUTUBE ENGINE"
              : isInternal
              ? "TENSHU STUDY 01"
              : useProxy
              ? "TORII PROXY TUNNEL"
              : "DIRECT TCP"}
          </span>
        </div>

        <span className="text-[#8b7c5c]/40 hidden sm:inline">|</span>

        <span className="hidden sm:inline truncate max-w-[200px] text-[#3f3520]">
          {url.startsWith("temple://youtube")
            ? "https://youtube.com"
            : isInternal
            ? "temple://towers-study"
            : url}
        </span>
      </div>

      {/* Center: Protocol & Diagnostics */}
      <div className="hidden md:flex items-center space-x-2 text-[#8b7c5c]">
        <span className="flex items-center space-x-1">
          <Zap className="w-3 h-3 text-[#a8621f]" />
          <span>FRAME: 365</span>
        </span>
        <span className="text-[#8b7c5c]/40">·</span>
        <span>普請</span>
        <span className="text-[#8b7c5c]/40">·</span>
        <span className="text-[#2e2515] font-medium">READY</span>
      </div>

      {/* Right: Zoom & Quick Controls */}
      <div className="flex items-center space-x-2 shrink-0">
        {/* Zoom Controls */}
        <div className="flex items-center space-x-1 bg-[#fdf8e8] border border-[#ddceac] rounded-md px-2 py-0.5 text-[9px] text-[#3f3520]">
          <button
            onClick={() => {
              soundManager.playClick();
              onZoomOut();
            }}
            title="Zoom out"
            className="hover:text-[#a8621f] transition-colors"
          >
            <ZoomOut className="w-2.5 h-2.5" />
          </button>

          <button
            onClick={() => {
              soundManager.playClick();
              onResetZoom();
            }}
            title="Reset zoom to 100%"
            className="px-1 text-[#2e2515] font-semibold hover:underline"
          >
            {zoom}%
          </button>

          <button
            onClick={() => {
              soundManager.playClick();
              onZoomIn();
            }}
            title="Zoom in"
            className="hover:text-[#a8621f] transition-colors"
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
            className="hover:text-[#a8621f] text-[#3f3520] transition-colors p-0.5"
          >
            <ExternalLink className="w-3 h-3" />
          </button>
        )}
      </div>
    </div>
  );
};
