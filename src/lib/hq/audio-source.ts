import type { SupabaseClient } from "@supabase/supabase-js";

export type Playback = {
  mode: "playlist" | "stream";
  url: string | null;
  trackKey: string | null;
  title: string;
  artist: string;
  startedAtMs: number;
  durationSeconds: number;
  generation: number;
};

const EMPTY: Playback = {
  mode: "playlist",
  url: null,
  trackKey: null,
  title: "BoomBox",
  artist: "",
  startedAtMs: Date.now(),
  durationSeconds: 0,
  generation: 0,
};

/**
 * Playlist reads the existing BoomBox clock and catalog views.
 * Stream plays one https URL from the room row, or from the environment
 * when NEXT_PUBLIC_HQ_AUDIO_SOURCE=stream. Tracks are never bundled.
 */
export async function readPlayback(client: SupabaseClient): Promise<Playback> {
  const room = await readRoomAudio(client);
  if (room.mode === "stream" && room.url) return room;

  const fromEnv = envStream();
  if (fromEnv) return fromEnv;

  return readPlaylist(client);
}

async function readRoomAudio(client: SupabaseClient): Promise<Playback> {
  const { data, error } = await client
    .from("hangout_room")
    .select("audio_mode, stream_url")
    .eq("id", "floor")
    .maybeSingle();
  if (error || !data) return EMPTY;
  const mode = data.audio_mode === "stream" ? "stream" : "playlist";
  const url = typeof data.stream_url === "string" ? data.stream_url : null;
  if (mode === "stream" && url && url.startsWith("https://")) {
    return {
      ...EMPTY,
      mode: "stream",
      url,
      title: "BoomBox",
      startedAtMs: Date.now(),
    };
  }
  return EMPTY;
}

function envStream(): Playback | null {
  if (process.env.NEXT_PUBLIC_HQ_AUDIO_SOURCE !== "stream") return null;
  const url = process.env.NEXT_PUBLIC_HQ_STREAM_URL;
  if (!url || !url.startsWith("https://")) return null;
  return {
    ...EMPTY,
    mode: "stream",
    url,
    title: "BoomBox",
    startedAtMs: Date.now(),
  };
}

async function readPlaylist(client: SupabaseClient): Promise<Playback> {
  const { data: clock, error } = await client
    .from("hangout_boombox_clock")
    .select(
      "playlist, current_track_index, track_started_at, track_duration_seconds, loop_generation, updated_at",
    )
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error || !clock) return { ...EMPTY, title: "BoomBox" };

  const playlist = Array.isArray(clock.playlist) ? clock.playlist.filter(isString) : [];
  const index = clampIndex(Number(clock.current_track_index) || 0, playlist.length);
  const trackKey = playlist[index] ?? null;
  const startedAtMs = Date.parse(String(clock.track_started_at));
  const generation = Number(clock.loop_generation) || 0;
  const durationSeconds = Number(clock.track_duration_seconds) || 0;

  if (!trackKey) {
    return {
      ...EMPTY,
      startedAtMs: Number.isFinite(startedAtMs) ? startedAtMs : Date.now(),
      durationSeconds,
      generation,
    };
  }

  const { data: track } = await client
    .from("hangout_boombox_tracks")
    .select("track_key, title, artist, audio_url, duration_seconds")
    .eq("track_key", trackKey)
    .maybeSingle();

  const url = typeof track?.audio_url === "string" ? track.audio_url : null;
  return {
    mode: "playlist",
    url: url && url.startsWith("https://") ? url : null,
    trackKey,
    title: typeof track?.title === "string" && track.title.trim() ? track.title.trim() : "BoomBox",
    artist: typeof track?.artist === "string" ? track.artist.trim() : "",
    startedAtMs: Number.isFinite(startedAtMs) ? startedAtMs : Date.now(),
    durationSeconds: Number(track?.duration_seconds) || durationSeconds,
    generation,
  };
}

function isString(value: unknown): value is string {
  return typeof value === "string" && value.length > 0;
}

function clampIndex(index: number, length: number): number {
  if (length <= 0) return 0;
  return Math.min(Math.max(0, index), length - 1);
}
