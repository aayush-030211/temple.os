import { Track } from "@/types/os.types";

const SPOTIFY_API_BASE = "https://api.spotify.com/v1";
const SPOTIFY_TOKEN_KEY = "temple_os_spotify_token";

export interface SpotifyUserProfile {
  id: string;
  display_name: string;
  email?: string;
  images?: { url: string }[];
  country?: string;
  followers?: { total: number };
}

export interface SpotifyPlaylistSummary {
  id: string;
  name: string;
  description: string;
  images?: { url: string }[];
  tracksCount: number;
}

export function getStoredSpotifyToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(SPOTIFY_TOKEN_KEY);
}

export function saveSpotifyToken(token: string): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(SPOTIFY_TOKEN_KEY, token.trim());
}

export function clearSpotifyToken(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(SPOTIFY_TOKEN_KEY);
}

async function fetchSpotify<T>(endpoint: string, token: string): Promise<T> {
  const cleanToken = token.trim().replace(/^Bearer\s+/i, "");
  const res = await fetch(`${SPOTIFY_API_BASE}/${endpoint}`, {
    headers: {
      Authorization: `Bearer ${cleanToken}`,
      "Content-Type": "application/json",
    },
  });

  if (res.status === 401) {
    throw new Error("Spotify access token expired or invalid. Please provide a fresh token.");
  }

  if (!res.ok) {
    throw new Error(`Spotify API error: ${res.status} ${res.statusText}`);
  }

  return res.json() as Promise<T>;
}

export function mapSpotifyTrack(item: any): Track {
  const albumImages = item.album?.images || [];
  const coverUrl = albumImages[0]?.url || albumImages[1]?.url || "";

  return {
    id: `spotify-${item.id}`,
    title: item.name,
    artist: item.artists?.map((a: any) => a.name).join(", ") || "Unknown Artist",
    src: item.preview_url || `https://open.spotify.com/track/${item.id}`,
    cover: coverUrl,
    duration: Math.max(1, Math.floor((item.duration_ms || 30000) / 1000)),
    previewUrl: item.preview_url || undefined,
    externalUrl: item.external_urls?.spotify || `https://open.spotify.com/track/${item.id}`,
    uri: item.uri || `spotify:track:${item.id}`,
    isSpotify: true,
    albumName: item.album?.name,
  };
}

export async function fetchUserProfile(token: string): Promise<SpotifyUserProfile> {
  return fetchSpotify<SpotifyUserProfile>("me", token);
}

export async function fetchTopTracks(token: string, limit = 20): Promise<Track[]> {
  const data = await fetchSpotify<{ items: any[] }>(
    `me/top/tracks?time_range=medium_term&limit=${limit}`,
    token
  );
  return (data.items || []).map(mapSpotifyTrack);
}

export async function searchTracks(token: string, query: string, limit = 20): Promise<Track[]> {
  const encoded = encodeURIComponent(query.trim());
  const data = await fetchSpotify<{ tracks: { items: any[] } }>(
    `search?q=${encoded}&type=track&limit=${limit}`,
    token
  );
  return (data.tracks?.items || []).map(mapSpotifyTrack);
}

export async function fetchUserPlaylists(token: string, limit = 20): Promise<SpotifyPlaylistSummary[]> {
  const data = await fetchSpotify<{ items: any[] }>(`me/playlists?limit=${limit}`, token);
  return (data.items || []).map((pl: any) => ({
    id: pl.id,
    name: pl.name,
    description: pl.description || "",
    images: pl.images,
    tracksCount: pl.tracks?.total || 0,
  }));
}

export async function fetchPlaylistTracks(token: string, playlistId: string, limit = 30): Promise<Track[]> {
  const data = await fetchSpotify<{ items: { track: any }[] }>(
    `playlists/${playlistId}/tracks?limit=${limit}`,
    token
  );
  return (data.items || [])
    .filter((item) => item && item.track)
    .map((item) => mapSpotifyTrack(item.track));
}
