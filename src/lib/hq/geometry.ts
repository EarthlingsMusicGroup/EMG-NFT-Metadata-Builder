import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  SphereGeometry,
  TorusGeometry,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

import { BOOMBOX, furnitureSpecs, STREAM_SCREEN, type BoxSpec } from "./layout";
import { DESERT, STUDIO } from "./palette";

export type RoomGeometries = {
  architecture: BufferGeometry;
  seating: BufferGeometry;
  boombox: BufferGeometry;
  amber: BufferGeometry;
  teal: BufferGeometry;
  label: BufferGeometry;
};

export type HangoutGeometry = {
  room: RoomGeometries;
  avatar: BufferGeometry;
  impostor: BufferGeometry;
  roomTriangles: number;
  avatarTriangles: number;
  impostorTriangles: number;
  /** Static room meshes, before people and nameplates. */
  roomDrawCalls: number;
};

const AVATAR_RADIAL = 16;
const AVATAR_HEIGHT = 10;

export function buildHangoutGeometry(): HangoutGeometry {
  const room = buildRoom();
  const avatar = buildAvatar();
  const impostor = buildImpostor();
  const roomTriangles = Object.values(room).reduce((sum, geo) => sum + trianglesOf(geo), 0);
  return {
    room,
    avatar,
    impostor,
    roomTriangles,
    avatarTriangles: trianglesOf(avatar),
    impostorTriangles: trianglesOf(impostor),
    roomDrawCalls: 7,
  };
}

function buildRoom(): RoomGeometries {
  const architecture: BufferGeometry[] = [];
  const seating: BufferGeometry[] = [];
  const boombox: BufferGeometry[] = [];
  const amber: BufferGeometry[] = [];
  const teal: BufferGeometry[] = [];

  architecture.push(slab(14.4, 0.12, 12.2, 0, -0.06, 0.6, DESERT.floor));
  architecture.push(slab(3.1, 0.02, 2.4, 0, 0.001, 5.35, DESERT.floorInlay));

  wall(architecture, 14.4, 3.25, 0.16, 0, 1.62, -4.92, DESERT.plaster);
  wall(architecture, 0.16, 3.25, 10.1, -7.08, 1.62, 0.1, DESERT.plasterDeep);
  wall(architecture, 0.16, 3.25, 10.1, 7.08, 1.62, 0.1, DESERT.plaster);
  wall(architecture, 5.4, 3.25, 0.16, -4.2, 1.62, 4.92, DESERT.plaster);
  wall(architecture, 5.4, 3.25, 0.16, 4.2, 1.62, 4.92, DESERT.plaster);
  wall(architecture, 0.16, 3.25, 1.7, -1.45, 1.62, 5.7, DESERT.plasterDeep);
  wall(architecture, 0.16, 3.25, 1.7, 1.45, 1.62, 5.7, DESERT.plasterDeep);
  wall(architecture, 2.9, 3.25, 0.16, 0, 1.62, 6.48, DESERT.plaster);
  architecture.push(slab(14.4, 0.12, 12.2, 0, 3.28, 0.6, DESERT.plasterDeep));

  const dome = new TorusGeometry(1.7, 0.045, 6, 28);
  place(dome, 0, 2.72, 5.35, 0);
  paint(dome, DESERT.amber);
  architecture.push(dome);
  for (let i = 0; i < 6; i += 1) {
    const angle = (i / 6) * Math.PI * 2;
    const column = new CylinderGeometry(0.05, 0.06, 2.55, 6);
    place(column, Math.sin(angle) * 1.7, 1.28, 5.35 + Math.cos(angle) * 1.15, 0);
    paint(column, DESERT.plaster);
    architecture.push(column);
  }

  architecture.push(slab(3.5, 1.95, 0.06, STREAM_SCREEN.x, STREAM_SCREEN.y, STREAM_SCREEN.z, DESERT.screen));
  architecture.push(slab(3.7, 2.15, 0.05, STREAM_SCREEN.x + 0.02, STREAM_SCREEN.y, STREAM_SCREEN.z + 0.04, DESERT.frame));

  const eBar = (w: number, h: number, x: number, y: number) => {
    const geo = slab(w, h, 0.05, x, y, -4.78, DESERT.teal);
    architecture.push(geo);
  };
  eBar(0.1, 0.72, -2.35, 1.7);
  eBar(0.42, 0.08, -2.12, 2.02);
  eBar(0.32, 0.08, -2.16, 1.7);
  eBar(0.42, 0.08, -2.12, 1.38);

  for (const spec of furnitureSpecs()) {
    const cushion = spec.h < 0.5;
    const geo = orientedBox(spec, cushion ? DESERT.vinyl : DESERT.wood);
    if (cushion) {
      seating.push(geo);
      const back = orientedBox(
        {
          ...spec,
          h: 0.42,
          d: 0.1,
          y: spec.y + 0.38,
          z: spec.z - Math.cos(spec.yaw) * (spec.d / 2),
          x: spec.x + Math.sin(spec.yaw) * (spec.d / 2),
        },
        DESERT.wood,
      );
      seating.push(back);
    } else if (spec.h > 0.6 && spec.w > 1) {
      boombox.push(geo);
    } else {
      architecture.push(geo);
    }
  }

  const shell = orientedBox(
    { w: 1.15, h: 0.62, d: 0.42, x: BOOMBOX.x, y: BOOMBOX.y + 0.18, z: BOOMBOX.z, yaw: 0.55 },
    STUDIO.shell,
  );
  boombox.push(shell);
  for (const side of [-1, 1]) {
    const speaker = new CylinderGeometry(0.16, 0.16, 0.05, 12);
    speaker.rotateX(Math.PI / 2);
    speaker.rotateY(0.55);
    speaker.translate(BOOMBOX.x + side * 0.32, BOOMBOX.y + 0.2, BOOMBOX.z + 0.22);
    paint(speaker, STUDIO.black);
    boombox.push(speaker);
    const cone = new CylinderGeometry(0.08, 0.08, 0.02, 10);
    cone.rotateX(Math.PI / 2);
    cone.rotateY(0.55);
    cone.translate(BOOMBOX.x + side * 0.32, BOOMBOX.y + 0.2, BOOMBOX.z + 0.25);
    paint(cone, STUDIO.sage);
    boombox.push(cone);
  }
  for (let i = 0; i < 3; i += 1) {
    const bar = new BoxGeometry(0.34, 0.035, 0.02);
    bar.rotateY(0.55);
    bar.translate(BOOMBOX.x + 0.05, BOOMBOX.y + 0.42 - i * 0.07, BOOMBOX.z + 0.24);
    paint(bar, STUDIO.periwinkle);
    boombox.push(bar);
  }

  const ring = new TorusGeometry(0.42, 0.025, 8, 28);
  ring.rotateX(Math.PI / 2);
  ring.translate(BOOMBOX.x, BOOMBOX.y + 0.62, BOOMBOX.z);
  paint(ring, DESERT.amber);
  amber.push(ring);

  const lampShades = [
    [-3.85, 1.15, -0.15],
    [3.55, 1.15, 1.55],
  ] as const;
  lampShades.forEach(([x, y, z], index) => {
    const shade = new SphereGeometry(0.16, 10, 8);
    shade.translate(x, y, z);
    paint(shade, index === 0 ? DESERT.amber : DESERT.teal);
    (index === 0 ? amber : teal).push(shade);
  });

  const label = slab(1.5, 0.28, 0.02, BOOMBOX.x + 0.15, 0.22, BOOMBOX.z + 0.7, DESERT.white);

  return {
    architecture: merge(architecture),
    seating: merge(seating),
    boombox: merge(boombox),
    amber: merge(amber),
    teal: merge(teal),
    label,
  };
}

function buildAvatar(): BufferGeometry {
  const parts: BufferGeometry[] = [];
  const skin = "#E6E6E6";
  const cloth = "#8A8A8A";
  const hair = "#2C2C2C";

  parts.push(sphere(0.13, AVATAR_RADIAL, AVATAR_HEIGHT, 0, 1.52, 0, skin));
  parts.push(sphere(0.11, 12, 8, 0, 1.6, 0.02, hair));
  parts.push(capsule(0.16, 0.34, 0, 1.12, 0, cloth));
  parts.push(capsule(0.05, 0.28, -0.24, 1.16, 0, cloth));
  parts.push(capsule(0.05, 0.28, 0.24, 1.16, 0, cloth));
  parts.push(capsule(0.045, 0.26, -0.24, 0.82, 0.08, skin));
  parts.push(capsule(0.045, 0.26, 0.24, 0.82, 0.08, skin));
  parts.push(capsule(0.07, 0.34, -0.09, 0.62, 0, cloth));
  parts.push(capsule(0.07, 0.34, 0.09, 0.62, 0, cloth));
  parts.push(capsule(0.055, 0.32, -0.09, 0.28, 0, cloth));
  parts.push(capsule(0.055, 0.32, 0.09, 0.28, 0, cloth));
  parts.push(sphere(0.045, 8, 6, -0.24, 0.66, 0.12, skin));
  parts.push(sphere(0.045, 8, 6, 0.24, 0.66, 0.12, skin));
  const pin = new CylinderGeometry(0.025, 0.025, 0.01, 8);
  pin.rotateX(Math.PI / 2);
  pin.translate(0.08, 1.16, 0.14);
  paint(pin, "#F4F4F4");
  parts.push(pin);
  return merge(parts);
}

function buildImpostor(): BufferGeometry {
  const body = new CylinderGeometry(0.16, 0.18, 0.9, 6);
  body.translate(0, 0.7, 0);
  paint(body, "#C8C8C8");
  const head = new CylinderGeometry(0.1, 0.1, 0.22, 6);
  head.translate(0, 1.28, 0);
  paint(head, "#C8C8C8");
  return merge([body, head]);
}

function sphere(
  radius: number,
  width: number,
  height: number,
  x: number,
  y: number,
  z: number,
  color: string,
): BufferGeometry {
  const geo = new SphereGeometry(radius, width, height);
  geo.translate(x, y, z);
  paint(geo, color);
  return geo;
}

function capsule(
  radius: number,
  length: number,
  x: number,
  y: number,
  z: number,
  color: string,
): BufferGeometry {
  const geo = new CylinderGeometry(radius, radius * 0.92, length, AVATAR_RADIAL, 2);
  geo.translate(x, y, z);
  paint(geo, color);
  return geo;
}

function slab(
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  color: string,
): BufferGeometry {
  const geo = new BoxGeometry(w, h, d);
  geo.translate(x, y, z);
  paint(geo, color);
  return geo;
}

function wall(
  bucket: BufferGeometry[],
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  color: string,
): void {
  bucket.push(slab(w, h, d, x, y, z, color));
}

function orientedBox(spec: BoxSpec, color: string): BufferGeometry {
  const geo = new BoxGeometry(spec.w, spec.h, spec.d);
  geo.translate(0, 0, 0);
  geo.rotateY(spec.yaw);
  geo.translate(spec.x, spec.y, spec.z);
  paint(geo, color);
  return geo;
}

function place(geo: BufferGeometry, x: number, y: number, z: number, yaw: number): void {
  if (yaw) geo.rotateY(yaw);
  geo.translate(x, y, z);
}

function paint(geo: BufferGeometry, color: string): void {
  const parsed = new Color(color);
  const count = geo.getAttribute("position").count;
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    colors[i * 3] = parsed.r;
    colors[i * 3 + 1] = parsed.g;
    colors[i * 3 + 2] = parsed.b;
  }
  geo.setAttribute("color", new BufferAttribute(colors, 3));
}

function merge(parts: BufferGeometry[]): BufferGeometry {
  const merged = mergeGeometries(parts, false);
  if (!merged) throw new Error("Room geometry failed to merge.");
  for (const part of parts) part.dispose();
  merged.computeBoundingSphere();
  return merged;
}

export function trianglesOf(geo: BufferGeometry): number {
  const index = geo.getIndex();
  if (index) return index.count / 3;
  return geo.getAttribute("position").count / 3;
}
