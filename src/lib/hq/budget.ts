import type { QualityTier } from "./quality";
import { avatarCaps } from "./quality";

export const PHONE_BUDGET = {
  firstLoadTargetBytes: 12 * 1024 * 1024,
  firstLoadHardCapBytes: 18 * 1024 * 1024,
  triangles: 80_000,
  trianglesHardCap: 120_000,
  drawCalls: 50,
  drawCallsHardCap: 80,
  avatarTrianglesMin: 1_500,
  avatarTrianglesMax: 4_000,
} as const;

export function visibleTriangles(input: {
  roomTriangles: number;
  avatarTriangles: number;
  impostorTriangles: number;
  tier: QualityTier;
  people: number;
}): number {
  const caps = avatarCaps(input.tier);
  const full = Math.min(input.people, caps.full);
  const extra = Math.min(Math.max(input.people - full, 0), Math.max(0, caps.total - full));
  return (
    input.roomTriangles +
    full * input.avatarTriangles +
    extra * input.impostorTriangles
  );
}

/**
 * Nameplates are one sprite each and do not batch. Full avatars batch into
 * one instanced mesh per silhouette (three at worst). Distant people share
 * one impostor mesh.
 */
export function estimateDrawCalls(tier: QualityTier, people: number): number {
  const caps = avatarCaps(tier);
  const full = Math.min(people, caps.full);
  const extra = Math.min(Math.max(people - full, 0), Math.max(0, caps.total - full));
  const roomDraws = 7;
  const silhouettes = full === 0 ? 0 : Math.min(3, full);
  const impostorDraw = extra > 0 ? 1 : 0;
  return roomDraws + silhouettes + impostorDraw + full;
}
