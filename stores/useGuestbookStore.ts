import { create } from "zustand";
import { persist } from "zustand/middleware";
import { GuestbookEntry } from "@/components/apps/guestbook/guestbook.types";

interface GuestbookStore {
  entries: GuestbookEntry[];
  addEntry: (name: string, message: string) => void;
}

const INITIAL_ENTRIES: GuestbookEntry[] = [
  {
    id: "entry-1",
    name: "Alex Cyber",
    message: "Stunning cassette-futurist UI! The window drag and audio visualizer physics are so clean.",
    timestamp: Date.now() - 3600000 * 5,
    accentColor: "#ff2e88",
  },
  {
    id: "entry-2",
    name: "Elena Neon",
    message: "Loved testing the terminal CLI commands and portfolio project links. Outstanding showcase!",
    timestamp: Date.now() - 3600000 * 2,
    accentColor: "#2de2e6",
  },
  {
    id: "entry-3",
    name: "Vector Hacker",
    message: "Tried 'sudo' in terminal — great easter egg response! 10/10 portfolio experience.",
    timestamp: Date.now() - 3600000 * 1,
    accentColor: "#fbb13c",
  },
];

const ACCENT_COLORS = ["#ff2e88", "#2de2e6", "#7b2ff7", "#fbb13c", "#10b981"];

export const useGuestbookStore = create<GuestbookStore>()(
  persist(
    (set) => ({
      entries: INITIAL_ENTRIES,

      addEntry: (name: string, message: string) => {
        const newEntry: GuestbookEntry = {
          id: `gb-${Date.now()}`,
          name: name.trim() || "Anonymous Hacker",
          message: message.trim(),
          timestamp: Date.now(),
          accentColor: ACCENT_COLORS[Math.floor(Math.random() * ACCENT_COLORS.length)],
        };

        set((state) => ({
          entries: [newEntry, ...state.entries],
        }));
      },
    }),
    {
      name: "synthwave-os-guestbook",
    }
  )
);
