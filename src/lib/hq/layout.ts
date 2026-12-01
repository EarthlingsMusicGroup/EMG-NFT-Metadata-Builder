/**
 * One hang floor, in meters. Geometry and walking share these numbers so the
 * visible sofas and the collision boxes stay in the same place.
 *
 * Zones: BoomBox corner (northwest), lounge (center, facing that corner),
 * stream wall (east, reserved), entry (south) so people do not spawn mid-room.
 */

export type Obstacle = {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
};

export type BoxSpec = {
  w: number;
  h: number;
  d: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
};

export const WALK_RADIUS = 0.34;

export const SPAWN = { x: 0, z: 5.4, yaw: 0 };

/** Speaker origin. Positional audio and the visualizer sit here. */
export const BOOMBOX = { x: -5.05, y: 0.78, z: -3.35 };

export const STREAM_SCREEN = { x: 6.72, y: 1.62, z: 0.15 };

export const ROOM_BOUNDS = {
  minX: -6.55,
  maxX: 6.55,
  minZ: -4.55,
  maxZ: 4.4,
  entryMinX: -1.28,
  entryMaxX: 1.28,
  entryMaxZ: 6.15,
};

const FURNITURE: BoxSpec[] = [
  { w: 1.35, h: 0.72, d: 0.62, x: -5.05, y: 0.36, z: -3.35, yaw: 0.55 },
  { w: 2.15, h: 0.42, d: 0.72, x: 0.15, y: 0.28, z: 0.85, yaw: 0.4 },
  { w: 1.7, h: 0.42, d: 0.72, x: 2.15, y: 0.28, z: -0.85, yaw: -0.7 },
  { w: 0.62, h: 0.46, d: 0.62, x: -1.85, y: 0.28, z: 1.15, yaw: 0.9 },
  { w: 0.28, h: 0.9, d: 0.28, x: -3.85, y: 0.45, z: -0.15, yaw: 0 },
  { w: 0.28, h: 0.9, d: 0.28, x: 3.55, y: 0.45, z: 1.55, yaw: 0 },
];

export function furnitureSpecs(): readonly BoxSpec[] {
  return FURNITURE;
}

export function obstacles(): Obstacle[] {
  return FURNITURE.map((spec) => aabbOf(spec, 0));
}

export function insideWalkable(x: number, z: number): boolean {
  const bounds = ROOM_BOUNDS;
  const main =
    x >= bounds.minX &&
    x <= bounds.maxX &&
    z >= bounds.minZ &&
    z <= bounds.maxZ;
  const entry =
    x >= bounds.entryMinX &&
    x <= bounds.entryMaxX &&
    z >= bounds.maxZ &&
    z <= bounds.entryMaxZ;
  return main || entry;
}

export function aabbOf(spec: BoxSpec, pad: number): Obstacle {
  const hw = spec.w / 2 + pad;
  const hd = spec.d / 2 + pad;
  const cos = Math.cos(spec.yaw);
  const sin = Math.sin(spec.yaw);
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  const corners: Array<[number, number]> = [
    [hw, hd],
    [hw, -hd],
    [-hw, hd],
    [-hw, -hd],
  ];
  for (const [lx, lz] of corners) {
    const x = spec.x + lx * cos - lz * sin;
    const z = spec.z + lx * sin + lz * cos;
    minX = Math.min(minX, x);
    maxX = Math.max(maxX, x);
    minZ = Math.min(minZ, z);
    maxZ = Math.max(maxZ, z);
  }
  return { minX, maxX, minZ, maxZ };
}

export function blocked(x: number, z: number, pads: readonly Obstacle[]): boolean {
  if (!insideWalkable(x, z)) return true;
  for (const box of pads) {
    if (x > box.minX - WALK_RADIUS && x < box.maxX + WALK_RADIUS) {
      if (z > box.minZ - WALK_RADIUS && z < box.maxZ + WALK_RADIUS) return true;
    }
  }
  return false;
}
