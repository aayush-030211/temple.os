import { WallpaperPreset } from "@/types/os.types";

export const TOPBAR_HEIGHT = 44;
export const DOCK_RESERVED_HEIGHT = 80;
export const BASE_Z_INDEX = 100;
export const GRID_CELL_SIZE = 96;

export const WALLPAPERS: WallpaperPreset[] = [
  {
    id: "temple-night",
    name: "Temple Night (3D)",
    cssValue: "#05070a",
    previewGradient: "linear-gradient(135deg, #15092b, #05070a)",
  },
  {
    id: "dope-midnight",
    name: "Midnight Terminal",
    cssValue: "radial-gradient(ellipse at bottom, #15092b 0%, #090909 75%)",
    previewGradient: "linear-gradient(135deg, #15092b, #090909)",
  },
  {
    id: "dope-violet-bloom",
    name: "Signal Violet Bloom",
    cssValue: "radial-gradient(circle at 60% 40%, rgba(175, 80, 255, 0.25) 0%, #090909 70%)",
    previewGradient: "linear-gradient(135deg, #af50ff, #090909)",
  },
  {
    id: "dope-twilight",
    name: "Twilight Runway",
    cssValue: "linear-gradient(135deg, #1f113a 0%, #0c081e 50%, #090909 100%)",
    previewGradient: "linear-gradient(135deg, #1f113a, #0c081e)",
  },
  {
    id: "dope-iron",
    name: "Iron Wash",
    cssValue: "radial-gradient(ellipse at top, #241c22 0%, #090909 80%)",
    previewGradient: "linear-gradient(135deg, #241c22, #090909)",
  },
];
