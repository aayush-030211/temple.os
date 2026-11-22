"use client";

import React, { useEffect, useState } from "react";
import { BookOpen, X, ExternalLink, Loader2, Globe, Clock, Type } from "lucide-react";
import { soundManager } from "@/lib/sound";

interface BrowserReaderViewProps {
  url: string;
  onClose: () => void;
  onOpenExternal: () => void;
}

interface ReaderData {
  title: string;
  domain: string;
  paragraphs: string[];
}

export const BrowserReaderView: React.FC<BrowserReaderViewProps> = ({
  url,
  onClose,
  onOpenExternal,
}) => {
  const [data, setData] = useState<ReaderData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fontSize, setFontSize] = useState<"sm" | "base" | "lg">("base");

  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setError(null);

    fetch(`/api/browser/reader?url=${encodeURIComponent(url)}`)
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load reader mode");
        return res.json();
      })
      .then((json) => {
        if (!isMounted) return;
        if (json.error) {
          setError(json.error);
        } else {
          setData(json);
        }
      })
      .catch((err) => {
        if (!isMounted) return;
        setError(err.message || "Failed to load reader content");
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [url]);

  // Estimate reading time
  const totalWords =
    data?.paragraphs?.reduce((acc, p) => acc + p.split(/\s+/).length, 0) || 0;
  const readTimeMin = Math.max(1, Math.ceil(totalWords / 200));

  const fontClasses = {
    sm: "text-sm leading-relaxed",
    base: "text-base leading-loose",
    lg: "text-lg leading-loose",
  }[fontSize];

  return (
    <div className="w-full h-full bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[rgba(18,24,44,0.92)] via-[rgba(8,12,22,0.98)] to-[#050810] text-[#F8F4EC] p-6 sm:p-10 overflow-y-auto font-whyte select-text">
      {/* Top Floating Control Bar */}
      <div className="max-w-2xl mx-auto flex items-center justify-between pb-4 border-b border-[rgba(255,210,125,0.22)] mb-8 select-none">
        <div className="flex items-center space-x-2 text-xs font-whyte-mono text-[#ffd27d]">
          <BookOpen className="w-4 h-4 drop-shadow-[0_0_6px_rgba(255,210,125,0.6)]" />
          <span>Oracle Reader Mode</span>
        </div>

        <div className="flex items-center space-x-2">
          {/* Typography Zoom */}
          <div className="flex items-center space-x-1 bg-white/5 border border-white/10 rounded-full px-2 py-0.5 text-xs">
            <button
              onClick={() => {
                soundManager.playClick();
                setFontSize(fontSize === "lg" ? "base" : "sm");
              }}
              title="Decrease font size"
              className="px-1 text-[#F8F4EC]/60 hover:text-[#ffd27d] transition-colors"
            >
              A-
            </button>
            <span className="text-[#ffd27d] font-whyte-mono text-[10px] px-1 uppercase">
              {fontSize}
            </span>
            <button
              onClick={() => {
                soundManager.playClick();
                setFontSize(fontSize === "sm" ? "base" : "lg");
              }}
              title="Increase font size"
              className="px-1 text-[#F8F4EC]/60 hover:text-[#ffd27d] transition-colors"
            >
              A+
            </button>
          </div>

          <button
            onClick={() => {
              soundManager.playClick();
              onOpenExternal();
            }}
            title="Open original page in new tab"
            className="flex items-center space-x-1 px-3 py-1 rounded-full bg-white/5 hover:bg-white/10 text-xs text-[#F8F4EC]/70 hover:text-[#F8F4EC] border border-white/10 transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Original</span>
          </button>

          <button
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            title="Exit Reader View"
            className="p-1.5 rounded-full bg-[rgba(255,210,125,0.15)] hover:bg-[rgba(255,210,125,0.3)] border border-[rgba(255,210,125,0.3)] text-[#ffd27d] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {loading && (
        <div className="max-w-2xl mx-auto py-24 flex flex-col items-center justify-center space-y-3 select-none">
          <Loader2 className="w-7 h-7 text-[#ffd27d] animate-spin drop-shadow-[0_0_10px_rgba(255,210,125,0.6)]" />
          <p className="text-xs font-whyte-mono text-[#ffd27d]/80">
            Synthesizing distraction-free editorial content...
          </p>
        </div>
      )}

      {error && (
        <div className="max-w-2xl mx-auto py-16 text-center space-y-4 select-none">
          <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs font-whyte-mono">
            {error}
          </div>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-full bg-[rgba(255,210,125,0.2)] hover:bg-[rgba(255,210,125,0.35)] border border-[rgba(255,210,125,0.4)] text-xs text-[#ffd27d] font-medium transition-all"
          >
            Return to Standard View
          </button>
        </div>
      )}

      {data && !loading && !error && (
        <article className="max-w-2xl mx-auto space-y-6 pb-20">
          <header className="space-y-3 border-b border-[rgba(255,210,125,0.15)] pb-6">
            <div className="flex items-center space-x-3 text-[11px] font-whyte-mono text-[#ffd27d]">
              <span className="flex items-center space-x-1">
                <Globe className="w-3.5 h-3.5" />
                <span>{data.domain}</span>
              </span>
              <span className="text-[#F8F4EC]/20">·</span>
              <span className="flex items-center space-x-1 text-[#F8F4EC]/60">
                <Clock className="w-3 h-3 text-[#ffd27d]/70" />
                <span>{readTimeMin} min read ({totalWords} words)</span>
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-semibold text-[#F8F4EC] leading-tight font-whyte drop-shadow-sm">
              {data.title}
            </h1>
          </header>

          <div className={`space-y-5 text-[#F8F4EC]/90 font-light font-whyte ${fontClasses}`}>
            {data.paragraphs && data.paragraphs.length > 0 ? (
              data.paragraphs.map((para, i) => (
                <p key={i}>
                  {para}
                </p>
              ))
            ) : (
              <p className="italic text-[#F8F4EC]/60">
                No clean text paragraphs could be extracted from this document.
              </p>
            )}
          </div>
        </article>
      )}
    </div>
  );
};
