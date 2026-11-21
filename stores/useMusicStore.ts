import { create } from "zustand";
import { Track } from "@/types/os.types";
import { SYNTHWAVE_TRACKS } from "@/components/apps/music-player/tracks-data";
import {
  getStoredYouTubeApiKey,
  saveYouTubeApiKey,
  clearYouTubeApiKey,
  YOUTUBE_CURATED_TRACKS,
} from "@/lib/youtube";

interface MusicStore {
  tracks: Track[];
  currentTrackIndex: number;
  isPlaying: boolean;
  progress: number; // in seconds
  volume: number; // 0 to 1
  isMuted: boolean;
  sourceMode: "synth" | "youtube";
  youtubeApiKey: string | null;
  youtubeTracks: Track[];
  isYouTubeLoading: boolean;
  youtubeError: string | null;

  setTracks: (tracks: Track[]) => void;
  setCurrentTrackIndex: (index: number) => void;
  setIsPlaying: (playing: boolean) => void;
  setProgress: (progress: number) => void;
  setVolume: (volume: number) => void;
  nextTrack: () => void;
  prevTrack: () => void;
  setSourceMode: (mode: "synth" | "youtube") => void;
  setYouTubeApiKey: (key: string | null) => void;
  setYouTubeTracks: (tracks: Track[]) => void;
  setIsYouTubeLoading: (loading: boolean) => void;
  setYouTubeError: (error: string | null) => void;
  disconnectYouTube: () => void;
}

export const useMusicStore = create<MusicStore>((set, get) => ({
  tracks: SYNTHWAVE_TRACKS,
  currentTrackIndex: 0,
  isPlaying: false,
  progress: 0,
  volume: 0.8,
  isMuted: false,
  sourceMode: "synth",
  youtubeApiKey: getStoredYouTubeApiKey(),
  youtubeTracks: YOUTUBE_CURATED_TRACKS,
  isYouTubeLoading: false,
  youtubeError: null,

  setTracks: (tracks) => set({ tracks }),
  setCurrentTrackIndex: (index) => set({ currentTrackIndex: index, progress: 0 }),
  setIsPlaying: (playing) => set({ isPlaying: playing }),
  setProgress: (progress) => set({ progress }),
  setVolume: (volume) => set({ volume }),

  nextTrack: () => {
    const { currentTrackIndex, tracks } = get();
    if (tracks.length === 0) return;
    const nextIdx = (currentTrackIndex + 1) % tracks.length;
    set({ currentTrackIndex: nextIdx, progress: 0 });
  },

  prevTrack: () => {
    const { currentTrackIndex, tracks } = get();
    if (tracks.length === 0) return;
    const prevIdx = (currentTrackIndex - 1 + tracks.length) % tracks.length;
    set({ currentTrackIndex: prevIdx, progress: 0 });
  },

  setSourceMode: (mode) => set({ sourceMode: mode }),
  setYouTubeApiKey: (key) => {
    if (key) {
      saveYouTubeApiKey(key);
    } else {
      clearYouTubeApiKey();
    }
    set({ youtubeApiKey: key });
  },
  setYouTubeTracks: (youtubeTracks) => set({ youtubeTracks }),
  setIsYouTubeLoading: (loading) => set({ isYouTubeLoading: loading }),
  setYouTubeError: (error) => set({ youtubeError: error }),
  disconnectYouTube: () => {
    clearYouTubeApiKey();
    set({
      youtubeApiKey: null,
      sourceMode: "synth",
      tracks: SYNTHWAVE_TRACKS,
      currentTrackIndex: 0,
      isPlaying: false,
      progress: 0,
    });
  },
}));
