import { Track } from "@/types/os.types";

const YT_API_KEY_STORAGE = "temple_os_youtube_api_key";

export function getStoredYouTubeApiKey(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(YT_API_KEY_STORAGE);
}

export function saveYouTubeApiKey(key: string): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(YT_API_KEY_STORAGE, key.trim());
}

export function clearYouTubeApiKey(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(YT_API_KEY_STORAGE);
}

/**
 * Extracts a YouTube Video ID from full URLs or bare IDs:
 * - https://music.youtube.com/watch?v=VIDEO_ID
 * - https://www.youtube.com/watch?v=VIDEO_ID
 * - https://youtu.be/VIDEO_ID
 * - Bare 11-char ID
 */
export function extractYouTubeVideoId(input: string): string | null {
  if (!input) return null;
  const trimmed = input.trim();

  // Bare 11-character alphanumeric ID
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }

  // Matching music.youtube.com, www.youtube.com, youtu.be, /watch, /embed, /shorts, or temple://youtube?v=
  const regExp = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?|shorts)\/|.*[?&]v=)|music\.youtube\.com\/watch\?v=|youtu\.be\/|temple:\/\/youtube\?v=)([^"&?\/\s]{11})/;
  const match = trimmed.match(regExp);
  return match && match[1] ? match[1] : null;
}

export function createTrackFromYouTubeId(
  videoId: string,
  title = "YouTube Music Stream",
  artist = "YouTube Music"
): Track {
  return {
    id: `yt-${videoId}`,
    youtubeId: videoId,
    title,
    artist,
    src: `https://www.youtube.com/watch?v=VIDEO_ID`,
    cover: `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`,
    duration: 210, // Default duration placeholder; YT player will track real duration
    externalUrl: `https://music.youtube.com/watch?v=${videoId}`,
    isYouTube: true,
  };
}

/**
 * Curated YouTube Music Streams / Playlists ready out-of-the-box
 */
export const YOUTUBE_CURATED_TRACKS: Track[] = [
  {
    id: "yt-4xDzrJKXOOY",
    youtubeId: "4xDzrJKXOOY",
    title: "Synthwave Radio · Chill Synth / Cyberpunk Beats",
    artist: "Lofi Girl Synthwave",
    src: "https://www.youtube.com/watch?v=4xDzrJKXOOY",
    cover: "https://img.youtube.com/vi/4xDzrJKXOOY/hqdefault.jpg",
    duration: 3600,
    externalUrl: "https://music.youtube.com/watch?v=4xDzrJKXOOY",
    isYouTube: true,
  },
  {
    id: "yt-CFGL_JjM1iA",
    youtubeId: "CFGL_JjM1iA",
    title: "Japanese Temple Night · Asian Lo-Fi Ambient Chill",
    artist: "Shinobi Shrine Beats",
    src: "https://www.youtube.com/watch?v=CFGL_JjM1iA",
    cover: "https://img.youtube.com/vi/CFGL_JjM1iA/hqdefault.jpg",
    duration: 1800,
    externalUrl: "https://music.youtube.com/watch?v=CFGL_JjM1iA",
    isYouTube: true,
  },
  {
    id: "yt-5yx6BWlEVcY",
    youtubeId: "5yx6BWlEVcY",
    title: "Chillhop Radio · Jazzy & Lofi Hip Hop Beats",
    artist: "Chillhop Music",
    src: "https://www.youtube.com/watch?v=5yx6BWlEVcY",
    cover: "https://img.youtube.com/vi/5yx6BWlEVcY/hqdefault.jpg",
    duration: 3600,
    externalUrl: "https://music.youtube.com/watch?v=5yx6BWlEVcY",
    isYouTube: true,
  },
  {
    id: "yt-jfKfPfyJRdk",
    youtubeId: "jfKfPfyJRdk",
    title: "Lofi Hip Hop Radio · Beats to Relax / Study to",
    artist: "Lofi Girl",
    src: "https://www.youtube.com/watch?v=jfKfPfyJRdk",
    cover: "https://img.youtube.com/vi/jfKfPfyJRdk/hqdefault.jpg",
    duration: 3600,
    externalUrl: "https://music.youtube.com/watch?v=jfKfPfyJRdk",
    isYouTube: true,
  },
  {
    id: "yt-1fueZCTYkpA",
    youtubeId: "1fueZCTYkpA",
    title: "Tokyo Night Drive · 80s Retro Synthwave",
    artist: "Neon Retrowave",
    src: "https://www.youtube.com/watch?v=1fueZCTYkpA",
    cover: "https://img.youtube.com/vi/1fueZCTYkpA/hqdefault.jpg",
    duration: 2400,
    externalUrl: "https://music.youtube.com/watch?v=1fueZCTYkpA",
    isYouTube: true,
  },
  {
    id: "yt-DWcJFNfaw9c",
    youtubeId: "DWcJFNfaw9c",
    title: "Studio Ghibli Piano Medley · Peaceful Anime Beats",
    artist: "Anime Vibe Records",
    src: "https://www.youtube.com/watch?v=DWcJFNfaw9c",
    cover: "https://img.youtube.com/vi/DWcJFNfaw9c/hqdefault.jpg",
    duration: 3600,
    externalUrl: "https://music.youtube.com/watch?v=DWcJFNfaw9c",
    isYouTube: true,
  },
  {
    id: "yt-WPni755-Krg",
    youtubeId: "WPni755-Krg",
    title: "Zen Bamboo Flute · Asian Ambient Meditation",
    artist: "Temple Garden Masters",
    src: "https://www.youtube.com/watch?v=WPni755-Krg",
    cover: "https://img.youtube.com/vi/WPni755-Krg/hqdefault.jpg",
    duration: 3600,
    externalUrl: "https://music.youtube.com/watch?v=WPni755-Krg",
    isYouTube: true,
  },
  {
    id: "yt-s0WqF5Wd_4U",
    youtubeId: "s0WqF5Wd_4U",
    title: "Blade Runner Ambient · Rain & Neon Cyberpunk",
    artist: "Night Drive Frequencies",
    src: "https://www.youtube.com/watch?v=s0WqF5Wd_4U",
    cover: "https://img.youtube.com/vi/s0WqF5Wd_4U/hqdefault.jpg",
    duration: 2800,
    externalUrl: "https://music.youtube.com/watch?v=s0WqF5Wd_4U",
    isYouTube: true,
  },
  {
    id: "yt-lTRiuFIWV54",
    youtubeId: "lTRiuFIWV54",
    title: "Kyoto Temple Rain · Japanese Koto & Ambient Nature",
    artist: "Edo Soundscapes",
    src: "https://www.youtube.com/watch?v=lTRiuFIWV54",
    cover: "https://img.youtube.com/vi/lTRiuFIWV54/hqdefault.jpg",
    duration: 3600,
    externalUrl: "https://music.youtube.com/watch?v=lTRiuFIWV54",
    isYouTube: true,
  },
];

/**
 * Searches YouTube Data API v3 for Music videos
 */
export async function searchYouTubeMusic(
  apiKey: string,
  query: string,
  limit = 15
): Promise<Track[]> {
  const cleanKey = apiKey.trim();
  const encoded = encodeURIComponent(query.trim());
  const url = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&videoCategoryId=10&maxResults=${limit}&q=${encoded}&key=${cleanKey}`;

  const res = await fetch(url);
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    const message = errorData.error?.message || `YouTube API error: ${res.status}`;
    throw new Error(message);
  }

  const data = await res.json();
  const items = data.items || [];

  return items.map((item: any) => {
    const vidId = item.id?.videoId || "";
    const title = item.snippet?.title || "Unknown Title";
    const channel = item.snippet?.channelTitle || "YouTube Artist";
    const thumbnails = item.snippet?.thumbnails || {};
    const cover =
      thumbnails.high?.url ||
      thumbnails.medium?.url ||
      `https://img.youtube.com/vi/${vidId}/hqdefault.jpg`;

    return {
      id: `yt-${vidId}`,
      youtubeId: vidId,
      title: decodeHtmlEntities(title),
      artist: decodeHtmlEntities(channel),
      src: `https://www.youtube.com/watch?v=${vidId}`,
      cover,
      duration: 240, // Estimated duration until played in YT player
      externalUrl: `https://music.youtube.com/watch?v=${vidId}`,
      isYouTube: true,
      channelTitle: channel,
    };
  });
}

function decodeHtmlEntities(text: string): string {
  if (typeof window === "undefined") return text;
  const doc = new DOMParser().parseFromString(text, "text/html");
  return doc.body.textContent || text;
}
