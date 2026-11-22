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
  favicon?: string;
}

export interface BookmarkItem {
  id: string;
  title: string;
  url: string;
  category: "curated" | "user";
  iconName?: string;
  description?: string;
}

export interface HistoryItem {
  id: string;
  title: string;
  url: string;
  timestamp: number;
}

export const CURATED_BOOKMARKS: BookmarkItem[] = [
  {
    id: "portal",
    title: "Temple Gateway",
    url: "temple://home",
    category: "curated",
    iconName: "Globe",
    description: "Temple Cyber Portal & Live Sandbox",
  },
  {
    id: "hackernews",
    title: "Hacker News",
    url: "https://news.ycombinator.com",
    category: "curated",
    iconName: "Terminal",
    description: "Computer science and technology discussions",
  },
  {
    id: "wikipedia",
    title: "Wikipedia",
    url: "https://en.m.wikipedia.org",
    category: "curated",
    iconName: "BookOpen",
    description: "The free online encyclopedia (mobile optimized)",
  },
  {
    id: "duckduckgo",
    title: "DuckDuckGo",
    url: "https://duckduckgo.com",
    category: "curated",
    iconName: "Search",
    description: "Privacy-focused global web search",
  },
  {
    id: "threejs",
    title: "Three.js Docs",
    url: "https://threejs.org/docs",
    category: "curated",
    iconName: "Boxes",
    description: "Interactive 3D WebGL library documentation",
  },
  {
    id: "devdocs",
    title: "DevDocs API",
    url: "https://devdocs.io",
    category: "curated",
    iconName: "Code",
    description: "Fast, offline-friendly developer documentation",
  },
  {
    id: "github",
    title: "Temple.OS GitHub",
    url: "https://github.com/aayush-030211/temple.os",
    category: "curated",
    iconName: "GitBranch",
    description: "Official repository source tree",
  },
];
