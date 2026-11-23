export interface BrowserTab {
  id: string;
  title: string;
  url: string;
  displayUrl: string;
  history: string[];
  historyIndex: number;
  isLoading: boolean;
  isReaderMode: boolean;
  useProxy: boolean;
  zoom: number; // e.g. 100, 110, 90
  favicon?: string;
  loadDurationMs?: number;
}

export interface BookmarkItem {
  id: string;
  title: string;
  url: string;
  category: "curated" | "user";
  iconName?: string;
  description?: string;
  badge?: string;
}

export interface HistoryItem {
  id: string;
  title: string;
  url: string;
  timestamp: number;
}

export interface GoogleAccount {
  signedIn: boolean;
  email: string;
  name: string;
  avatarUrl?: string;
  initials?: string;
  lastLogin?: number;
  authVaultHash?: string;
  sessionToken?: string;
  securityLevel?: "AES_256_GCM" | "STANDARD";
}

export interface GoogleServiceItem {
  id: string;
  name: string;
  description: string;
  url: string;
  iconName: string;
  color: string;
  badge?: string;
}

export const DEFAULT_GOOGLE_SERVICES: GoogleServiceItem[] = [
  {
    id: "search",
    name: "Search",
    description: "Google Global Web Search",
    url: "https://www.google.com/webhp?igu=1",
    iconName: "Search",
    color: "#4285F4",
  },
  {
    id: "gmail",
    name: "Gmail",
    description: "Email & Smart Messaging",
    url: "https://mail.google.com",
    iconName: "Mail",
    color: "#EA4335",
    badge: "Mail",
  },
  {
    id: "youtube",
    name: "YouTube",
    description: "Native Video Streams & Music",
    url: "temple://youtube",
    iconName: "Tv",
    color: "#FF0000",
    badge: "Video",
  },
  {
    id: "gemini",
    name: "Gemini",
    description: "Google Next-Gen AI Assistant",
    url: "https://gemini.google.com",
    iconName: "Sparkles",
    color: "#8E75FF",
    badge: "AI",
  },
  {
    id: "drive",
    name: "Drive",
    description: "Secure Cloud Files & Storage",
    url: "https://drive.google.com",
    iconName: "HardDrive",
    color: "#0F9D58",
  },
  {
    id: "docs",
    name: "Docs",
    description: "Collaborative Document Editor",
    url: "https://docs.google.com",
    iconName: "FileText",
    color: "#4285F4",
  },
  {
    id: "calendar",
    name: "Calendar",
    description: "Schedules, Meetings & Agendas",
    url: "https://calendar.google.com",
    iconName: "Calendar",
    color: "#4285F4",
  },
  {
    id: "meet",
    name: "Meet",
    description: "HD Video Calls & Conferences",
    url: "https://meet.google.com",
    iconName: "Video",
    color: "#00897B",
  },
  {
    id: "maps",
    name: "Maps",
    description: "Global Navigation & Transit",
    url: "https://maps.google.com",
    iconName: "MapPin",
    color: "#34A853",
  },
  {
    id: "photos",
    name: "Photos",
    description: "Smart Photo Backup & Search",
    url: "https://photos.google.com",
    iconName: "Image",
    color: "#FBBC05",
  },
  {
    id: "translate",
    name: "Translate",
    description: "Real-time Multilingual Translation",
    url: "https://translate.google.com",
    iconName: "Languages",
    color: "#4285F4",
  },
  {
    id: "keep",
    name: "Keep",
    description: "Notes, Lists & Reminders",
    url: "https://keep.google.com",
    iconName: "CheckSquare",
    color: "#F4B400",
  },
];

export const GOOGLE_SEARCH_URL = (query: string): string =>
  `https://www.google.com/search?igu=1&q=${encodeURIComponent(query)}`;

export const CURATED_BOOKMARKS: BookmarkItem[] = [
  {
    id: "portal",
    title: "Temple Gateway",
    url: "temple://home",
    category: "curated",
    iconName: "Globe",
    description: "Temple Cyber Portal & Live Sandbox",
    badge: "Core",
  },
  {
    id: "google",
    title: "Google",
    url: "https://www.google.com/webhp?igu=1",
    category: "curated",
    iconName: "Search",
    description: "Google Global Web Search",
    badge: "Search",
  },
  {
    id: "youtube",
    title: "YouTube",
    url: "temple://youtube",
    category: "curated",
    iconName: "Tv",
    description: "Native YouTube Streams & Player",
    badge: "Video",
  },
  {
    id: "wikipedia",
    title: "Wikipedia",
    url: "https://en.m.wikipedia.org",
    category: "curated",
    iconName: "BookOpen",
    description: "Global open encyclopedia (mobile optimized)",
    badge: "Wiki",
  },
  {
    id: "hackernews",
    title: "Hacker News",
    url: "https://news.ycombinator.com",
    category: "curated",
    iconName: "Terminal",
    description: "Computer science and systems discussions",
    badge: "News",
  },
  {
    id: "threejs",
    title: "Three.js Docs",
    url: "https://threejs.org/docs",
    category: "curated",
    iconName: "Boxes",
    description: "Interactive 3D WebGL library API documentation",
    badge: "3D",
  },
  {
    id: "devdocs",
    title: "DevDocs API",
    url: "https://devdocs.io",
    category: "curated",
    iconName: "Code",
    description: "Fast developer documentation explorer",
    badge: "Docs",
  },
  {
    id: "github",
    title: "Temple.OS GitHub",
    url: "https://github.com/aayush-030211/temple.os",
    category: "curated",
    iconName: "GitBranch",
    description: "Official repository source tree",
    badge: "Repo",
  },
];
