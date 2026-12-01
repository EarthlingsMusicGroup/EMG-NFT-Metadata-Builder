/**
 * Shared BoomBox clock. The server row's start time is the source of truth.
 * A short gap keeps the handoff between tracks from cutting the first note.
 * Drift is corrected when a track loads, not continuously.
 */

export const TRACK_GAP_SEC = 2.5;

export function expectedOffsetSeconds(
  trackStartedAtMs: number,
  durationSeconds: number,
  nowMs: number = Date.now(),
): number {
  if (!Number.isFinite(trackStartedAtMs)) return 0;
  const raw = Math.max(0, (nowMs - trackStartedAtMs) / 1000 - TRACK_GAP_SEC);
  if (!Number.isFinite(durationSeconds) || durationSeconds <= 0) return raw;
  return Math.min(raw, Math.max(0, durationSeconds - 0.25));
}

export function sameTrack(a: string | null, b: string | null): boolean {
  return a !== null && a === b;
}
