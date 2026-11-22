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

export type SearchEngine = "google" | "youtube" | "duckduckgo" | "github" | "wikipedia";

export const SEARCH_ENGINES: Record<
  SearchEngine,
  { name: string; icon: string; urlTemplate: (q: string) => string }
> = {
  google: {
    name: "Google",
    icon: "Globe",
    urlTemplate: (q) => `https://www.google.com/search?igu=1&q=${encodeURIComponent(q)}`,
  },
  youtube: {
    name: "YouTube",
    icon: "Tv",
    urlTemplate: (q) => `https://www.google.com/search?igu=1&q=site:youtube.com+${encodeURIComponent(q)}`,
  },
  duckduckgo: {
    name: "DuckDuckGo",
    icon: "Search",
    urlTemplate: (q) => `https://duckduckgo.com/?q=${encodeURIComponent(q)}`,
  },
  github: {
    name: "GitHub",
    icon: "GitBranch",
    urlTemplate: (q) => `https://github.com/search?q=${encodeURIComponent(q)}`,
  },
  wikipedia: {
    name: "Wikipedia",
    icon: "BookOpen",
    urlTemplate: (q) => `https://en.m.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(q)}`,
  },
};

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
