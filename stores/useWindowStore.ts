import { create } from "zustand";
import { AppId, WindowInstance, Position, Size } from "@/types/os.types";
import { BASE_Z_INDEX, TOPBAR_HEIGHT } from "@/lib/constants";
import { appRegistry } from "@/lib/appRegistry";
import { soundManager } from "@/lib/sound";

interface WindowStore {
  windows: WindowInstance[];
  highestZ: number;
  openWindow: (appId: AppId) => void;
  closeWindow: (id: string) => void;
  focusWindow: (id: string) => void;
  moveWindow: (id: string, position: Position) => void;
  resizeWindow: (id: string, size: Size) => void;
  minimizeWindow: (id: string) => void;
  toggleMaximize: (id: string) => void;
}

export const useWindowStore = create<WindowStore>((set, get) => ({
  windows: [],
  highestZ: BASE_Z_INDEX,

  openWindow: (appId: AppId) => {
    const appDef = appRegistry[appId];
    if (!appDef) return;

    const state = get();

    if (appDef.singleInstance) {
      const existing = state.windows.find((w) => w.appId === appId);
      if (existing) {
        if (existing.isMinimized) {
          set({
            windows: state.windows.map((w) =>
              w.id === existing.id ? { ...w, isMinimized: false } : w
            ),
          });
        }
        state.focusWindow(existing.id);
        return;
      }
    }

    const nextZ = state.highestZ + 1;
    const cascadeOffset = (state.windows.length % 5) * 28;
    
    // Position windows with staggered cascading initial positions
    const initialPosition: Position = {
      x: 80 + cascadeOffset,
      y: TOPBAR_HEIGHT + 30 + cascadeOffset,
    };

    const newWindow: WindowInstance = {
      id: `${appId}-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      appId,
      title: appDef.title,
      position: initialPosition,
      size: appDef.defaultSize,
      zIndex: nextZ,
      isMinimized: false,
      isMaximized: false,
    };

    set({
      windows: [...state.windows, newWindow],
      highestZ: nextZ,
    });

    soundManager.playWindowOpen();
  },

  closeWindow: (id: string) => {
    set((state) => ({
      windows: state.windows.filter((w) => w.id !== id),
    }));
    soundManager.playWindowClose();
  },

  focusWindow: (id: string) => {
    const state = get();
    const target = state.windows.find((w) => w.id === id);
    if (!target) return;

    // Only bump zIndex if target is not already highest
    if (target.zIndex === state.highestZ && !target.isMinimized) return;

    const nextZ = state.highestZ + 1;
    set({
      windows: state.windows.map((w) =>
        w.id === id ? { ...w, zIndex: nextZ, isMinimized: false } : w
      ),
      highestZ: nextZ,
    });
  },

  moveWindow: (id: string, position: Position) => {
    set((state) => ({
      windows: state.windows.map((w) =>
        w.id === id ? { ...w, position } : w
      ),
    }));
  },

  resizeWindow: (id: string, size: Size) => {
    set((state) => ({
      windows: state.windows.map((w) =>
        w.id === id ? { ...w, size } : w
      ),
    }));
  },

  minimizeWindow: (id: string) => {
    set((state) => ({
      windows: state.windows.map((w) =>
        w.id === id ? { ...w, isMinimized: true } : w
      ),
    }));
  },

  toggleMaximize: (id: string) => {
    const state = get();
    const target = state.windows.find((w) => w.id === id);
    if (!target) return;

    if (target.isMaximized) {
      // Restore to previous bounds
      set({
        windows: state.windows.map((w) =>
          w.id === id
            ? {
                ...w,
                isMaximized: false,
                position: target.prevBounds?.position || w.position,
                size: target.prevBounds?.size || w.size,
                prevBounds: undefined,
              }
            : w
        ),
      });
    } else {
      // Save current bounds & maximize
      set({
        windows: state.windows.map((w) =>
          w.id === id
            ? {
                ...w,
                isMaximized: true,
                prevBounds: {
                  position: w.position,
                  size: w.size,
                },
              }
            : w
        ),
      });
    }
  },
}));
