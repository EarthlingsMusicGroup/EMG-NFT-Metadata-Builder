import assert from "node:assert/strict";

import { estimateDrawCalls, PHONE_BUDGET, visibleTriangles } from "../src/lib/hq/budget.ts";
import { buildHangoutGeometry } from "../src/lib/hq/geometry.ts";
import { blocked, insideWalkable, SPAWN } from "../src/lib/hq/layout.ts";
import { obstacles } from "../src/lib/hq/layout.ts";
import { slide, stepPose } from "../src/lib/hq/movement.ts";
import { expectedOffsetSeconds } from "../src/lib/hq/radio-clock.ts";

const geometry = buildHangoutGeometry();

assert.ok(
  geometry.avatarTriangles >= PHONE_BUDGET.avatarTrianglesMin,
  `avatar triangles ${geometry.avatarTriangles} below ${PHONE_BUDGET.avatarTrianglesMin}`,
);
assert.ok(
  geometry.avatarTriangles <= PHONE_BUDGET.avatarTrianglesMax,
  `avatar triangles ${geometry.avatarTriangles} above ${PHONE_BUDGET.avatarTrianglesMax}`,
);

const phonePeople = 12;
const phoneTris = visibleTriangles({
  roomTriangles: geometry.roomTriangles,
  avatarTriangles: geometry.avatarTriangles,
  impostorTriangles: geometry.impostorTriangles,
  tier: "standard",
  people: phonePeople,
});
assert.ok(phoneTris <= PHONE_BUDGET.triangles, `visible triangles ${phoneTris}`);

const crowded = visibleTriangles({
  roomTriangles: geometry.roomTriangles,
  avatarTriangles: geometry.avatarTriangles,
  impostorTriangles: geometry.impostorTriangles,
  tier: "low",
  people: 24,
});
assert.ok(crowded <= PHONE_BUDGET.trianglesHardCap, `low-tier triangles ${crowded}`);

for (const [tier, people] of [
  ["low", 24],
  ["standard", 12],
  ["desktop", 24],
] as const) {
  const calls = estimateDrawCalls(tier, people);
  assert.ok(calls <= PHONE_BUDGET.drawCalls, `${tier} draw calls ${calls}`);
}

assert.equal(expectedOffsetSeconds(1_000, 180, 1_000), 0);
assert.equal(expectedOffsetSeconds(0, 180, 10_000), 7.5);
assert.equal(expectedOffsetSeconds(0, 5, 20_000), 4.75);

assert.equal(insideWalkable(SPAWN.x, SPAWN.z), true);
assert.equal(insideWalkable(0, 0), true);
assert.equal(insideWalkable(20, 0), false);

const pads = obstacles();
const spawned = stepPose({ ...SPAWN, pitch: 0 }, { forward: 1, strafe: 0, lookX: 0, lookY: 0 }, 0.5);
assert.equal(blocked(spawned.x, spawned.z, pads), false);
assert.ok(spawned.z < SPAWN.z);

const stuck = slide(-5.05, -3.35, 0, 0, pads);
assert.equal(blocked(stuck.x, stuck.z, pads), true);
const slid = slide(-4.2, -3.35, -1, 0, pads);
assert.ok(slid.x >= -4.2);

console.log(
  JSON.stringify({
    roomTriangles: geometry.roomTriangles,
    avatarTriangles: geometry.avatarTriangles,
    impostorTriangles: geometry.impostorTriangles,
    phoneVisibleTriangles: phoneTris,
    lowCrowdedTriangles: crowded,
    drawCalls: {
      low: estimateDrawCalls("low", 12),
      standard: estimateDrawCalls("standard", 12),
      desktop: estimateDrawCalls("desktop", 24),
    },
  }),
);
