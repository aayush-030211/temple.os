"use client";

import React, { useEffect, useState } from "react";
import { BookOpen, X, ExternalLink, Loader2, Globe } from "lucide-react";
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

  return (
    <div className="w-full h-full bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[rgba(16,24,42,0.85)] via-[rgba(10,14,24,0.98)] to-[#070a12] text-[#F8F4EC] p-6 sm:p-8 overflow-y-auto font-whyte select-text">
      {/* Top Floating Control Bar */}
      <div className="max-w-2xl mx-auto flex items-center justify-between pb-4 border-b border-[rgba(255,210,125,0.22)] mb-8 select-none">
        <div className="flex items-center space-x-2 text-xs font-whyte-mono text-[#ffd27d]">
          <BookOpen className="w-4 h-4 drop-shadow-[0_0_6px_rgba(255,210,125,0.5)]" />
          <span>Oracle Reader View</span>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => {
              soundManager.playClick();
              onOpenExternal();
            }}
            title="Open original page in new tab"
            className="flex items-center space-x-1 px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 text-xs text-[#F8F4EC]/70 hover:text-[#F8F4EC] border border-white/10 transition-colors"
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
        <div className="max-w-2xl mx-auto py-24 flex flex-col items-center justify-center space-y-3">
          <Loader2 className="w-6 h-6 text-[#ffd27d] animate-spin drop-shadow-[0_0_8px_rgba(255,210,125,0.6)]" />
          <p className="text-xs font-whyte-mono text-[#ffd27d]/80">
            Synthesizing clean reader content...
          </p>
        </div>
      )}

      {error && (
        <div className="max-w-2xl mx-auto py-16 text-center space-y-4">
          <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs font-whyte-mono">
            {error}
          </div>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-full bg-[rgba(255,210,125,0.2)] hover:bg-[rgba(255,210,125,0.35)] border border-[rgba(255,210,125,0.4)] text-xs text-[#ffd27d] font-medium transition-all"
          >
            Return to Normal View
          </button>
        </div>
      )}

      {data && !loading && !error && (
        <article className="max-w-2xl mx-auto space-y-6 pb-20">
          <header className="space-y-3 border-b border-[rgba(255,210,125,0.15)] pb-6">
            <div className="flex items-center space-x-1.5 text-[11px] font-whyte-mono text-[#ffd27d]">
              <Globe className="w-3.5 h-3.5" />
              <span>{data.domain}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-semibold text-[#F8F4EC] leading-tight font-whyte drop-shadow-sm">
              {data.title}
            </h1>
          </header>

          <div className="space-y-5 text-sm sm:text-base leading-relaxed text-[#F8F4EC]/90 font-light font-whyte">
            {data.paragraphs && data.paragraphs.length > 0 ? (
              data.paragraphs.map((para, i) => (
                <p key={i} className="leading-relaxed">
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
