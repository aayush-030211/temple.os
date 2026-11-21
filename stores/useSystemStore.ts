import { create } from "zustand";
import { persist } from "zustand/middleware";
import { WALLPAPERS } from "@/lib/constants";

interface SystemStore {
  wallpaperId: string;
  masterVolume: number;
  isMuted: boolean;
  isBooted: boolean;
  isAudioInitialized: boolean;
  setWallpaper: (id: string) => void;
  setMasterVolume: (volume: number) => void;
  toggleMute: () => void;
  setBooted: (booted: boolean) => void;
  setAudioInitialized: (initialized: boolean) => void;
}

export const useSystemStore = create<SystemStore>()(
  persist(
    (set) => ({
      wallpaperId: WALLPAPERS[0].id,
      masterVolume: 0.8,
      isMuted: false,
      isBooted: true,
      isAudioInitialized: false,

      setWallpaper: (id: string) => set({ wallpaperId: id }),
      setMasterVolume: (volume: number) => set({ masterVolume: volume }),
      toggleMute: () => set((state) => ({ isMuted: !state.isMuted })),
      setBooted: (booted: boolean) => set({ isBooted: booted }),
      setAudioInitialized: (initialized: boolean) => set({ isAudioInitialized: initialized }),
    }),
    {
      name: "synthwave-os-system",
      partialize: (state) => ({
        wallpaperId: state.wallpaperId,
        masterVolume: state.masterVolume,
        isMuted: state.isMuted,
        isBooted: state.isBooted,
      }),
    }
  )
);
