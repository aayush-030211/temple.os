import { ComponentType } from "react";
import { LucideIcon } from "lucide-react";

export type AppId = "terminal" | "files" | "music" | "guestbook" | "security" | "browser";

export interface Position {
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

export interface WindowInstance {
  id: string;
  appId: AppId;
  title: string;
  position: Position;
  size: Size;
  zIndex: number;
  isMinimized: boolean;
  isMaximized: boolean;
  prevBounds?: {
    position: Position;
    size: Size;
  };
}

export interface AppDefinition {
  id: AppId;
  title: string;
  icon: LucideIcon;
  component: ComponentType<{ windowId?: string }>;
  defaultSize: Size;
  minSize: Size;
  singleInstance: boolean;
  pinned: boolean;
}

export interface PortfolioNode {
  id: string;
  type: "folder" | "file";
  name: string;
  icon?: string;
  children?: PortfolioNode[];
  content?: {
    description: string;
    tags: string[];
    liveUrl?: string;
    repoUrl?: string;
    coverImage?: string;
  };
}

export interface Track {
  id: string;
  title: string;
  artist: string;
  src: string;
  cover: string;
  duration: number;
  externalUrl?: string;
  previewUrl?: string;
  uri?: string;
  isSpotify?: boolean;
  youtubeId?: string;
  isYouTube?: boolean;
  channelTitle?: string;
  albumName?: string;
}

export interface GuestbookEntry {
  id: string;
  name: string;
  message: string;
  timestamp: number;
  accentColor?: string;
}

export type WallpaperPreset = {
  id: string;
  name: string;
  cssValue: string;
  previewGradient: string;
};
