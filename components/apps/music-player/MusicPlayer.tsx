"use client";

import React, { useRef, useEffect, useState } from "react";
import { useMusicStore } from "@/stores/useMusicStore";
import { Visualizer } from "./Visualizer";
import { Playlist } from "./Playlist";
import { formatSeconds } from "@/lib/utils";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  ListMusic,
  Search,
  Key,
  ExternalLink,
  Music,
  Radio,
  CheckCircle2,
  AlertCircle,
  LogOut,
  Sparkles,
  Youtube,
  Tv,
  X,
} from "lucide-react";
import { soundManager } from "@/lib/sound";
import {
  extractYouTubeVideoId,
  createTrackFromYouTubeId,
  searchYouTubeMusic,
  YOUTUBE_CURATED_TRACKS,
} from "@/lib/youtube";
import { Track } from "@/types/os.types";
import { SYNTHWAVE_TRACKS } from "./tracks-data";

declare global {
  interface Window {
    YT: any;
    onYouTubeIframeAPIReady: () => void;
  }
}

export default function MusicPlayerApp() {
  const {
    tracks,
    currentTrackIndex,
    isPlaying,
    progress,
    volume,
    sourceMode,
    youtubeApiKey,
    isYouTubeLoading,
    youtubeError,
    setIsPlaying,
    setProgress,
    setVolume,
    nextTrack,
    prevTrack,
    setCurrentTrackIndex,
    setTracks,
    setSourceMode,
    setYouTubeApiKey,
    setIsYouTubeLoading,
    setYouTubeError,
    disconnectYouTube,
  } = useMusicStore();

  const [showPlaylist, setShowPlaylist] = useState(true);
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [inputKey, setInputKey] = useState(youtubeApiKey || "");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeSubTab, setActiveSubTab] = useState<"curated" | "search">("curated");

  // Web Audio Nodes (for Synthwave Loops & Visualizer)
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const oscRef = useRef<OscillatorNode | null>(null);
  const synthGainRef = useRef<GainNode | null>(null);

  // YouTube IFrame Player Instance
  const ytPlayerRef = useRef<any>(null);
  const [isYtReady, setIsYtReady] = useState(false);

  const currentTrack = tracks[currentTrackIndex] || tracks[0] || SYNTHWAVE_TRACKS[0];
  const isYouTubeTrack = Boolean(currentTrack?.isYouTube && currentTrack?.youtubeId);

  // Ensure Web Audio Context for visualizer
  const ensureAudioContext = () => {
    if (!audioCtxRef.current && typeof window !== "undefined") {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        audioCtxRef.current = ctx;
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        analyserRef.current = analyser;
      }
    }
    if (audioCtxRef.current && audioCtxRef.current.state === "suspended") {
      audioCtxRef.current.resume();
    }
  };

  // Load YouTube IFrame API Script
  useEffect(() => {
    if (typeof window === "undefined") return;

    if (!window.YT) {
      const tag = document.createElement("script");
      tag.src = "https://www.youtube.com/iframe_api";
      const firstScriptTag = document.getElementsByTagName("script")[0];
      firstScriptTag?.parentNode?.insertBefore(tag, firstScriptTag);

      window.onYouTubeIframeAPIReady = () => {
        initYouTubePlayer();
      };
    } else if (window.YT && window.YT.Player) {
      initYouTubePlayer();
    }

    function initYouTubePlayer() {
      if (ytPlayerRef.current) return;
      try {
        ytPlayerRef.current = new window.YT.Player("youtube-player-mount", {
          height: "1",
          width: "1",
          videoId: currentTrack.youtubeId || "jfKfPfyJRdk",
          playerVars: {
            autoplay: 0,
            controls: 0,
            disablekb: 1,
            fs: 0,
            rel: 0,
            origin: window.location.origin,
          },
          events: {
            onReady: (event: any) => {
              setIsYtReady(true);
              event.target.setVolume(volume * 100);
            },
            onStateChange: (event: any) => {
              // 1 = PLAYING, 2 = PAUSED, 0 = ENDED
              if (event.data === 1) {
                setIsPlaying(true);
              } else if (event.data === 2) {
                setIsPlaying(false);
              } else if (event.data === 0) {
                nextTrack();
              }
            },
            onError: () => {
              setYouTubeError("Video embedding restricted by creator. Skipping to next...");
              setTimeout(() => nextTrack(), 2000);
            },
          },
        });
      } catch (err) {
        console.warn("YouTube player init error:", err);
      }
    }

    return () => {
      // Don't destroy player to keep session alive
    };
  }, []);

  // Sync YouTube Player with Current Track & Playback State
  useEffect(() => {
    if (!ytPlayerRef.current || !isYtReady) return;

    if (isYouTubeTrack && currentTrack.youtubeId) {
      // Stop synth oscillator if active
      if (oscRef.current) {
        try {
          oscRef.current.stop();
          oscRef.current.disconnect();
        } catch {
          // ignore
        }
        oscRef.current = null;
      }

      try {
        const player = ytPlayerRef.current;
        player.setVolume(volume * 100);

        // Load new video if changed
        const currentUrl = player.getVideoUrl ? player.getVideoUrl() : "";
        if (!currentUrl.includes(currentTrack.youtubeId)) {
          if (isPlaying) {
            player.loadVideoById(currentTrack.youtubeId);
          } else {
            player.cueVideoById(currentTrack.youtubeId);
          }
        } else {
          if (isPlaying && player.getPlayerState() !== 1) {
            player.playVideo();
          } else if (!isPlaying && player.getPlayerState() === 1) {
            player.pauseVideo();
          }
        }
      } catch (err) {
        console.warn("Error controlling YouTube player:", err);
      }
    } else {
      // Pause YouTube player if playing synth track
      try {
        if (ytPlayerRef.current && ytPlayerRef.current.pauseVideo) {
          ytPlayerRef.current.pauseVideo();
        }
      } catch {
        // ignore
      }

      // Run Synth Engine for offline synthwave loops
      ensureAudioContext();
      if (isPlaying && audioCtxRef.current) {
        const ctx = audioCtxRef.current;
        if (ctx.state === "suspended") ctx.resume();

        if (oscRef.current) {
          try {
            oscRef.current.stop();
            oscRef.current.disconnect();
          } catch {
            // ignore
          }
        }

        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        const baseFreq = 220 + (currentTrackIndex % 3) * 110;
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(baseFreq, ctx.currentTime);
        gain.gain.setValueAtTime(volume * 0.08, ctx.currentTime);

        if (analyserRef.current) {
          osc.connect(gain);
          gain.connect(analyserRef.current);
          analyserRef.current.connect(ctx.destination);
        } else {
          osc.connect(gain);
          gain.connect(ctx.destination);
        }

        osc.start();
        oscRef.current = osc;
        synthGainRef.current = gain;
      } else {
        if (oscRef.current) {
          try {
            oscRef.current.stop();
            oscRef.current.disconnect();
          } catch {
            // ignore
          }
          oscRef.current = null;
        }
      }
    }

    return () => {
      if (oscRef.current) {
        try {
          oscRef.current.stop();
          oscRef.current.disconnect();
        } catch {
          // ignore
        }
        oscRef.current = null;
      }
    };
  }, [isPlaying, currentTrackIndex, currentTrack, isYouTubeTrack, isYtReady, volume]);

  // Playback timer & progress ticker
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isPlaying) {
      timer = setInterval(() => {
        if (isYouTubeTrack && ytPlayerRef.current && isYtReady) {
          try {
            const curTime = ytPlayerRef.current.getCurrentTime();
            if (typeof curTime === "number") {
              setProgress(Math.floor(curTime));
            }
          } catch {
            // ignore
          }
        } else {
          setProgress(progress + 1);
          if (progress >= currentTrack.duration) {
            nextTrack();
          }
        }
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [isPlaying, progress, currentTrack.duration, isYouTubeTrack, isYtReady, nextTrack, setProgress]);

  // Connect or Update YouTube API Key
  const handleSaveApiKey = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!inputKey.trim()) return;

    soundManager.playClick();
    setYouTubeApiKey(inputKey.trim());
    setYouTubeError(null);
    setShowKeyModal(false);
    soundManager.playSubmitConfirm();
  };

  // Search or URL submission
  const handleSearchOrUrlSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const query = searchQuery.trim();
    if (!query) return;

    soundManager.playClick();

    // Check if input is a YouTube URL or direct Video ID
    const extractedId = extractYouTubeVideoId(query);
    if (extractedId) {
      const customTrack = createTrackFromYouTubeId(
        extractedId,
        `Custom Stream (${extractedId})`,
        "YouTube Music"
      );
      setTracks([customTrack, ...tracks]);
      setCurrentTrackIndex(0);
      setIsPlaying(true);
      setSearchQuery("");
      setSourceMode("youtube");
      soundManager.playSubmitConfirm();
      return;
    }

    // Otherwise, perform API Search if key is available
    if (youtubeApiKey) {
      setIsYouTubeLoading(true);
      setYouTubeError(null);
      try {
        const results = await searchYouTubeMusic(youtubeApiKey, query, 15);
        if (results.length > 0) {
          setTracks(results);
          setCurrentTrackIndex(0);
          setActiveSubTab("search");
          setIsPlaying(true);
          soundManager.playSubmitConfirm();
        } else {
          setYouTubeError(`No tracks found on YouTube for "${query}".`);
        }
      } catch (err: any) {
        setYouTubeError(err.message || "Failed to search YouTube.");
      } finally {
        setIsYouTubeLoading(false);
      }
    } else {
      // Prompt user to enter API key for live searches, or paste URL
      setShowKeyModal(true);
    }
  };

  // Load Curated YouTube Music Tracks
  const handleLoadCurated = () => {
    soundManager.playClick();
    setSourceMode("youtube");
    setTracks(YOUTUBE_CURATED_TRACKS);
    setCurrentTrackIndex(0);
    setActiveSubTab("curated");
  };

  // Switch to Synthwave Loops
  const handleSwitchToSynth = () => {
    soundManager.playClick();
    if (ytPlayerRef.current && isYtReady) {
      try {
        ytPlayerRef.current.pauseVideo();
      } catch {
        // ignore
      }
    }
    setSourceMode("synth");
    setTracks(SYNTHWAVE_TRACKS);
    setCurrentTrackIndex(0);
  };

  const togglePlay = () => {
    soundManager.playClick();
    ensureAudioContext();
    setIsPlaying(!isPlaying);
  };

  return (
    <div className="w-full h-full bg-[rgba(16,24,42,0.45)] backdrop-blur-[16px] p-4 flex flex-col justify-between space-y-3 font-whyte text-[#F8F4EC] select-none overflow-y-auto">
      {/* Hidden YouTube IFrame Player Anchor */}
      <div className="absolute -top-[9999px] -left-[9999px] pointer-events-none opacity-0">
        <div id="youtube-player-mount" />
      </div>

      {/* Top Header & Mode Switcher */}
      <div className="flex items-center justify-between pb-2 border-b border-[rgba(255,210,125,0.2)]">
        {/* Mode Selector */}
        <div className="flex items-center space-x-1.5 bg-[rgba(10,16,28,0.5)] p-1 rounded-[10px] border border-[rgba(255,210,125,0.2)]">
          <button
            onClick={handleSwitchToSynth}
            className={`flex items-center space-x-1.5 px-2.5 py-1 rounded-[7px] text-xs font-whyte-mono transition-all ${
              sourceMode === "synth"
                ? "bg-[rgba(255,210,125,0.2)] border border-[#ffd27d] text-[#ffd27d] font-semibold"
                : "text-[#F8F4EC]/70 hover:text-[#F8F4EC]"
            }`}
          >
            <Music className="w-3.5 h-3.5 text-[#F8F4EC]" />
            <span>Synth Deck</span>
          </button>

          <button
            onClick={handleLoadCurated}
            className={`flex items-center space-x-1.5 px-2.5 py-1 rounded-[7px] text-xs font-whyte-mono transition-all ${
              sourceMode === "youtube"
                ? "bg-[rgba(255,210,125,0.2)] border border-[#ffd27d] text-[#ffd27d] font-semibold"
                : "text-[#F8F4EC]/70 hover:text-[#F8F4EC]"
            }`}
          >
            <Youtube className="w-3.5 h-3.5 text-[#F8F4EC]" />
            <span>YouTube Music</span>
          </button>
        </div>

        {/* YouTube API Key / Settings Button */}
        <div className="flex items-center space-x-2">
          {sourceMode === "youtube" && (
            <button
              onClick={() => setShowKeyModal(true)}
              className={`px-2.5 py-1 rounded-[8px] border text-xs font-whyte-mono flex items-center space-x-1.5 transition-all ${
                youtubeApiKey
                  ? "bg-[rgba(16,24,42,0.6)] border-[rgba(255,210,125,0.25)] text-[#ffd27d]"
                  : "bg-[rgba(255,210,125,0.2)] border-[#ffd27d] text-[#ffd27d]"
              }`}
              title={youtubeApiKey ? "API Key Connected" : "Add YouTube API Key for live search"}
            >
              <Key className="w-3 h-3 text-[#F8F4EC]" />
              <span>{youtubeApiKey ? "API Key Active" : "Add API Key"}</span>
            </button>
          )}

          <button
            onClick={() => setShowPlaylist(!showPlaylist)}
            className={`p-1.5 rounded-[8px] border transition-colors shrink-0 ${
              showPlaylist
                ? "bg-[rgba(255,210,125,0.2)] border-[#ffd27d] text-[#ffd27d]"
                : "border-[rgba(255,210,125,0.25)] text-[#F8F4EC]/60 hover:text-[#F8F4EC]"
            }`}
            title="Toggle Playlist"
          >
            <ListMusic className="w-4 h-4 text-[#F8F4EC]" />
          </button>
        </div>
      </div>

      {/* Visualizer Frame */}
      <Visualizer isPlaying={isPlaying} analyserNode={analyserRef.current} />

      {/* YouTube Music Search & Discovery Drawer */}
      {sourceMode === "youtube" && (
        <div className="space-y-2">
          {/* Subtabs & Universal URL / Search Input */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center space-x-1">
              <button
                onClick={handleLoadCurated}
                className={`px-2 py-0.5 rounded-[6px] text-[10px] font-whyte-mono uppercase tracking-wider border ${
                  activeSubTab === "curated"
                    ? "bg-[rgba(255,210,125,0.2)] border-[#ffd27d] text-[#ffd27d]"
                    : "border-transparent text-[#F8F4EC]/60 hover:text-[#F8F4EC]"
                }`}
              >
                Curated Beats
              </button>
            </div>

            {/* Live Search or YouTube URL Paste */}
            <form onSubmit={handleSearchOrUrlSubmit} className="flex items-center space-x-1 flex-1 max-w-[240px]">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search song or paste YT link..."
                className="w-full bg-[rgba(10,16,28,0.6)] border border-[rgba(255,210,125,0.25)] focus:border-[#ffd27d] rounded-[8px] px-2.5 py-1 text-[11px] text-[#F8F4EC] placeholder-[#F8F4EC]/40 outline-none"
              />
              <button
                type="submit"
                className="p-1.5 rounded-[8px] bg-[rgba(255,210,125,0.2)] hover:bg-[rgba(255,210,125,0.3)] border border-[#ffd27d]/40 text-[#F8F4EC]"
                title="Search or load YouTube link"
              >
                <Search className="w-3 h-3 text-[#F8F4EC]" />
              </button>
            </form>
          </div>

          {isYouTubeLoading && (
            <div className="flex items-center space-x-2 text-[10px] font-whyte-mono text-[#ffd27d] py-0.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#ffd27d] animate-ping" />
              <span>Fetching from YouTube Music...</span>
            </div>
          )}

          {youtubeError && (
            <div className="flex items-center space-x-1.5 text-[10px] font-whyte-mono text-red-300 bg-red-950/40 p-1.5 rounded-[8px] border border-red-500/30">
              <AlertCircle className="w-3 h-3 shrink-0 text-red-400" />
              <span className="truncate">{youtubeError}</span>
            </div>
          )}
        </div>
      )}

      {/* Currently Playing Track Metadata */}
      <div className="flex items-center justify-between border-b border-[rgba(255,210,125,0.2)] pb-2.5 min-w-0">
        <div className="flex items-center space-x-3 truncate flex-1 min-w-0 mr-3">
          {/* Cover Art Thumbnail */}
          <div className="w-11 h-11 rounded-[10px] overflow-hidden shrink-0 border border-[rgba(255,210,125,0.3)] bg-[rgba(10,16,28,0.8)] shadow-md flex items-center justify-center">
            {currentTrack.cover && (currentTrack.cover.startsWith("http://") || currentTrack.cover.startsWith("https://")) ? (
              <img src={currentTrack.cover} alt={currentTrack.title} className="w-full h-full object-cover" />
            ) : (
              <div className={`w-full h-full bg-gradient-to-br ${currentTrack.cover || "from-red-600 to-indigo-900"} flex items-center justify-center`}>
                <Music className="w-4 h-4 text-[#F8F4EC]/80" />
              </div>
            )}
          </div>

          <div className="space-y-0.5 truncate flex-1 min-w-0">
            <h3 className="font-grandslang-italic text-lg text-[#F8F4EC] truncate font-normal leading-tight">
              {currentTrack.title}
            </h3>
            <p className="text-xs font-whyte-mono text-[#ffd27d]/90 uppercase tracking-[0.08em] truncate">
              {currentTrack.artist}
            </p>
          </div>
        </div>

        {/* External YouTube Music Link if available */}
        {currentTrack.externalUrl && (
          <a
            href={currentTrack.externalUrl}
            target="_blank"
            rel="noopener noreferrer"
            title="Open on YouTube Music"
            className="flex items-center space-x-1.5 px-2.5 py-1 rounded-[8px] bg-[rgba(255,210,125,0.15)] hover:bg-[rgba(255,210,125,0.28)] border border-[rgba(255,210,125,0.35)] text-[#ffd27d] text-[10px] font-whyte-mono transition-all shrink-0"
          >
            <span>YT Music</span>
            <ExternalLink className="w-3 h-3 text-[#F8F4EC]" />
          </a>
        )}
      </div>

      {/* Playback progress slider */}
      <div className="space-y-1">
        <div className="flex justify-between text-[11px] font-whyte-mono text-[#ffd27d]/80">
          <span className="shrink-0">{formatSeconds(progress)}</span>
          <span className="shrink-0">
            {currentTrack.duration > 300 ? "Live Stream" : formatSeconds(currentTrack.duration)}
          </span>
        </div>
        <input
          type="range"
          min="0"
          max={currentTrack.duration || 300}
          value={progress}
          onChange={(e) => {
            const val = parseInt(e.target.value, 10);
            setProgress(val);
            if (isYouTubeTrack && ytPlayerRef.current && isYtReady) {
              try {
                ytPlayerRef.current.seekTo(val, true);
              } catch {
                // ignore
              }
            }
          }}
          className="w-full h-1.5 bg-[rgba(255,210,125,0.15)] rounded-full appearance-none cursor-pointer accent-[#ffd27d]"
        />
      </div>

      {/* Media Transport Controls */}
      <div className="flex items-center justify-between pt-1">
        <div className="flex items-center space-x-3 shrink-0">
          <button
            onClick={() => {
              soundManager.playClick();
              prevTrack();
            }}
            className="p-2.5 rounded-full border border-[rgba(255,210,125,0.25)] bg-[rgba(16,24,42,0.6)] hover:border-[#ffd27d] hover:text-[#ffd27d] text-[#F8F4EC] transition-colors"
          >
            <SkipBack className="w-4 h-4 text-[#F8F4EC]" />
          </button>

          <button
            onClick={togglePlay}
            className="w-11 h-11 rounded-full bg-[#ffd27d] text-near-black flex items-center justify-center hover:bg-[#ffe5a8] transition-colors gold-glow shadow-[0_0_12px_rgba(255,210,125,0.3)]"
          >
            {isPlaying ? (
              <Pause className="w-5 h-5 fill-current text-[#05070a]" />
            ) : (
              <Play className="w-5 h-5 fill-current ml-0.5 text-[#05070a]" />
            )}
          </button>

          <button
            onClick={() => {
              soundManager.playClick();
              nextTrack();
            }}
            className="p-2.5 rounded-full border border-[rgba(255,210,125,0.25)] bg-[rgba(16,24,42,0.6)] hover:border-[#ffd27d] hover:text-[#ffd27d] text-[#F8F4EC] transition-colors"
          >
            <SkipForward className="w-4 h-4 text-[#F8F4EC]" />
          </button>
        </div>

        {/* Volume slider */}
        <div className="flex items-center space-x-2 shrink-0">
          <Volume2 className="w-4 h-4 text-[#F8F4EC]/70" />
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            value={volume}
            onChange={(e) => {
              const val = parseFloat(e.target.value);
              setVolume(val);
              if (isYouTubeTrack && ytPlayerRef.current && isYtReady) {
                try {
                  ytPlayerRef.current.setVolume(val * 100);
                } catch {
                  // ignore
                }
              }
              if (synthGainRef.current && audioCtxRef.current) {
                synthGainRef.current.gain.setValueAtTime(val * 0.08, audioCtxRef.current.currentTime);
              }
            }}
            className="w-24 h-1.5 bg-[rgba(255,210,125,0.15)] rounded-full appearance-none cursor-pointer accent-[#ffd27d]"
          />
        </div>
      </div>

      {/* Playlist queue component */}
      {showPlaylist && (
        <Playlist
          tracks={tracks}
          currentIndex={currentTrackIndex}
          onSelectTrack={(idx) => {
            soundManager.playClick();
            setCurrentTrackIndex(idx);
            setIsPlaying(true);
          }}
        />
      )}

      {/* YouTube Data API Key Smoked Glass Modal */}
      {showKeyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md p-5 rounded-[20px] smoked-glass-surface bg-[rgba(14,20,36,0.92)] border border-[rgba(255,210,125,0.35)] shadow-[0_20px_50px_rgba(0,0,0,0.8)] text-[#F8F4EC] space-y-4 font-whyte relative">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-2 border-b border-[rgba(255,210,125,0.2)]">
              <div className="flex items-center space-x-2">
                <Youtube className="w-4 h-4 text-[#ffd27d]" />
                <h4 className="font-whyte-mono text-xs uppercase tracking-widest text-[#ffd27d] font-bold">
                  YouTube Data API Key
                </h4>
              </div>
              <button
                onClick={() => setShowKeyModal(false)}
                className="text-[#F8F4EC]/60 hover:text-[#F8F4EC] text-xs font-whyte-mono inline-flex items-center space-x-1"
              >
                <X className="w-3.5 h-3.5" />
                <span>Close</span>
              </button>
            </div>

            <p className="text-xs text-[#F8F4EC]/80 leading-relaxed">
              Add your Google Cloud YouTube Data API v3 key to enable live song search across YouTube Music, or paste any direct YouTube video URL into the search bar without an API key!
            </p>

            {/* Input Form */}
            <form onSubmit={handleSaveApiKey} className="space-y-3">
              <div className="space-y-1">
                <label className="text-[10px] font-whyte-mono uppercase tracking-wider text-[#ffd27d]/90 block">
                  YouTube Data API v3 Key:
                </label>
                <input
                  type="text"
                  value={inputKey}
                  onChange={(e) => setInputKey(e.target.value)}
                  placeholder="Paste your API key (e.g. AIzaSy...)"
                  className="w-full bg-[rgba(8,12,22,0.85)] border border-[rgba(255,210,125,0.25)] focus:border-[#ffd27d] rounded-[10px] p-2.5 text-xs text-[#F8F4EC] font-whyte-mono placeholder-[#F8F4EC]/30 outline-none"
                />
              </div>

              <div className="flex items-center justify-between pt-1">
                <a
                  href="https://console.cloud.google.com/apis/library/youtube.googleapis.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[10px] font-whyte-mono text-[#ffd27d]/70 hover:text-[#ffd27d] flex items-center space-x-1"
                >
                  <span>Google Cloud Console</span>
                  <ExternalLink className="w-3 h-3 text-[#F8F4EC]" />
                </a>

                <div className="flex space-x-2">
                  {youtubeApiKey && (
                    <button
                      type="button"
                      onClick={() => {
                        disconnectYouTube();
                        setInputKey("");
                        setShowKeyModal(false);
                      }}
                      className="px-2.5 py-1.5 rounded-[10px] border border-red-500/30 text-xs font-whyte-mono text-red-300 hover:bg-red-950/40"
                    >
                      Remove Key
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowKeyModal(false)}
                    className="px-3 py-1.5 rounded-[10px] border border-[rgba(255,210,125,0.2)] text-xs font-whyte-mono text-[#F8F4EC]/70 hover:text-[#F8F4EC]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={!inputKey.trim()}
                    className="px-4 py-1.5 rounded-[10px] bg-[rgba(255,210,125,0.25)] hover:bg-[rgba(255,210,125,0.35)] disabled:opacity-40 border border-[#ffd27d] text-[#ffd27d] text-xs font-whyte-mono font-bold transition-all shadow-[0_0_10px_rgba(255,210,125,0.3)] flex items-center space-x-1.5"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#F8F4EC]" />
                    <span>Save Key</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
