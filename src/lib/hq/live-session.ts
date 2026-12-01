/**
 * Phase 2 seam for voice and video.
 * The stream wall calls this. Phase 1 returns null, so the wall stays dark.
 * A later change can return a LiveKit session without reshaping the room.
 */
export type LiveSession = {
  provider: "livekit";
  attach(element: HTMLVideoElement): void;
  close(): void;
};

export function createLiveSession(): LiveSession | null {
  return null;
}
