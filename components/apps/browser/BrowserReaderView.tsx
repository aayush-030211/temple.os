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
    <div className="w-full h-full bg-[#fdf1d6] text-[#2e2515] p-6 sm:p-10 overflow-y-auto font-serif select-text">
      {/* Top Floating Control Bar */}
      <div className="max-w-2xl mx-auto flex items-center justify-between pb-4 border-b border-[#c2b18c] mb-8 select-none font-sans">
        <div className="flex items-center space-x-2 text-xs font-whyte-mono text-[#a8621f] font-semibold">
          <BookOpen className="w-4 h-4" />
          <span>Towers Reader Edition</span>
        </div>

        <div className="flex items-center space-x-2">
          {/* Typography Zoom */}
          <div className="flex items-center space-x-1 bg-[#f0e6cc] border border-[#ddceac] rounded-full px-2 py-0.5 text-xs text-[#3f3520]">
            <button
              onClick={() => {
                soundManager.playClick();
                setFontSize(fontSize === "lg" ? "base" : "sm");
              }}
              title="Decrease font size"
              className="px-1 hover:text-[#a8621f] transition-colors"
            >
              A-
            </button>
            <span className="text-[#a8621f] font-whyte-mono text-[10px] px-1 uppercase font-bold">
              {fontSize}
            </span>
            <button
              onClick={() => {
                soundManager.playClick();
                setFontSize(fontSize === "sm" ? "base" : "lg");
              }}
              title="Increase font size"
              className="px-1 hover:text-[#a8621f] transition-colors"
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
            className="flex items-center space-x-1 px-3 py-1 rounded-full bg-[#f0e6cc] hover:bg-[#ebd9b6] text-xs text-[#3f3520] hover:text-[#a8621f] border border-[#ddceac] transition-colors"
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
            className="p-1.5 rounded-full bg-[#f0e6cc] hover:bg-[#ebd9b6] border border-[#ddceac] text-[#a8621f] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {loading && (
        <div className="max-w-2xl mx-auto py-24 flex flex-col items-center justify-center space-y-3 select-none font-sans">
          <Loader2 className="w-7 h-7 text-[#a8621f] animate-spin" />
          <p className="text-xs font-whyte-mono text-[#8b7c5c]">
            Transcribing article onto washi parchment...
          </p>
        </div>
      )}

      {error && (
        <div className="max-w-2xl mx-auto py-16 text-center space-y-4 select-none font-sans">
          <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-700 text-xs font-whyte-mono">
            {error}
          </div>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-full bg-[#332a17] hover:bg-[#a8621f] text-xs text-[#f6eed8] font-medium transition-all"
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
