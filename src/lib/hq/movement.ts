import { blocked, obstacles, type Obstacle } from "./layout";

export type Pose = {
  x: number;
  z: number;
  yaw: number;
  pitch: number;
};

export type WalkInput = {
  forward: number;
  strafe: number;
  lookX: number;
  lookY: number;
};

export const WALK_SPEED = 1.65;
export const TURN_SPEED = 1.8;

const PITCH_LIMIT = 0.55;

let cachedPads: Obstacle[] | null = null;

function pads(): Obstacle[] {
  if (!cachedPads) cachedPads = obstacles();
  return cachedPads;
}

/** Slide along a wall instead of stopping dead at the first overlap. */
export function stepPose(pose: Pose, input: WalkInput, dt: number): Pose {
  const yaw = pose.yaw - input.lookX * TURN_SPEED * dt;
  const pitch = clamp(pose.pitch - input.lookY * TURN_SPEED * dt, -PITCH_LIMIT, PITCH_LIMIT);
  const forwardX = Math.sin(yaw);
  const forwardZ = -Math.cos(yaw);
  const strafeX = Math.cos(yaw);
  const strafeZ = Math.sin(yaw);
  const distance = WALK_SPEED * dt;
  const dx = (forwardX * input.forward + strafeX * input.strafe) * distance;
  const dz = (forwardZ * input.forward + strafeZ * input.strafe) * distance;
  const moved = slide(pose.x, pose.z, dx, dz, pads());
  return { x: moved.x, z: moved.z, yaw, pitch };
}

export function slide(
  x: number,
  z: number,
  dx: number,
  dz: number,
  pads: readonly Obstacle[],
): { x: number; z: number } {
  const both = { x: x + dx, z: z + dz };
  if (!blocked(both.x, both.z, pads)) return both;
  if (!blocked(x + dx, z, pads)) return { x: x + dx, z };
  if (!blocked(x, z + dz, pads)) return { x, z: z + dz };
  return { x, z };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
