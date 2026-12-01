"use client";

import { hangoutAssetManifest } from "@/lib/hq/assets";
import { buildHangoutGeometry } from "@/lib/hq/geometry";
import { blocked, BOOMBOX, obstacles } from "@/lib/hq/layout";
import { createLiveSession } from "@/lib/hq/live-session";
import { stepPose, type Pose, type WalkInput } from "@/lib/hq/movement";
import { avatarColor } from "@/lib/hq/palette";
import { avatarCaps, type QualityTier } from "@/lib/hq/quality";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type MutableRefObject } from "react";
import {
  CanvasTexture,
  Color,
  InstancedMesh,
  MeshBasicMaterial,
  Object3D,
  Sprite,
  SRGBColorSpace,
  VideoTexture,
  type WebGLRenderer,
} from "three";

const ROOM_COLOR = "#121315";

export type RosterPerson = {
  id: string;
  name: string;
  colorSlot: number;
  silhouette: number;
  x: number;
  z: number;
  yaw: number;
  tx: number;
  tz: number;
  tyaw: number;
};

export type SceneStats = {
  triangles: number;
  calls: number;
};

export type KeyState = {
  w: boolean;
  a: boolean;
  s: boolean;
  d: boolean;
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
};

type Props = {
  tier: QualityTier;
  reducedMotion: boolean;
  pose: MutableRefObject<Pose>;
  input: MutableRefObject<WalkInput>;
  keys: MutableRefObject<KeyState>;
  stick: MutableRefObject<{ x: number; y: number }>;
  roster: MutableRefObject<Map<string, RosterPerson>>;
  rosterVersion: number;
  selfId: string;
  selfName: string;
  selfColor: number;
  selfSilhouette: number;
  level: MutableRefObject<number>;
  onPose: (pose: Pose) => void;
  onListener: (x: number, y: number, z: number, distance: number) => void;
  stats: MutableRefObject<SceneStats>;
};

const pads = obstacles();

function clampAxis(value: number): number {
  return Math.max(-1, Math.min(1, value));
}
const dummy = new Object3D();
const tint = new Color();

export function HqScene(props: Props) {
  const dpr = props.tier === "low" ? [0.6, 0.75] : props.tier === "standard" ? [0.75, 1] : [1, 1.5];
  return (
    <Canvas
      className="h-full w-full touch-none"
      dpr={dpr as [number, number]}
      camera={{ fov: 52, near: 0.08, far: 40, position: [0, 1.6, 5.2] }}
      gl={{
        antialias: props.tier === "desktop",
        alpha: false,
        powerPreference: props.tier === "low" ? "low-power" : "default",
      }}
      onCreated={({ gl }) => {
        gl.setClearColor(ROOM_COLOR);
      }}
    >
      <color attach="background" args={[ROOM_COLOR]} />
      <fog attach="fog" args={[ROOM_COLOR, 9, 18]} />
      <Room {...props} />
    </Canvas>
  );
}

function Room(props: Props) {
  const geometry = useMemo(() => buildHangoutGeometry(), []);
  const assets = useMemo(() => hangoutAssetManifest(), []);
  const published = useRef(0);
  const gl = useThree((state) => state.gl);
  const camera = useThree((state) => state.camera);
  const hideRoom = Boolean(assets.roomUrl);
  const hideBoombox = hideRoom || Boolean(assets.boomboxUrl);

  useEffect(() => {
    return () => {
      geometry.room.architecture.dispose();
      geometry.room.seating.dispose();
      geometry.room.boombox.dispose();
      geometry.room.amber.dispose();
      geometry.room.teal.dispose();
      geometry.room.label.dispose();
      geometry.avatar.dispose();
      geometry.impostor.dispose();
    };
  }, [geometry]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const keys = props.keys.current;
    const stick = props.stick.current;
    props.input.current.forward = clampAxis(
      (keys.w || keys.up ? 1 : 0) - (keys.s || keys.down ? 1 : 0) + stick.y,
    );
    props.input.current.strafe = clampAxis(
      (keys.d || keys.right ? 1 : 0) - (keys.a || keys.left ? 1 : 0) + stick.x,
    );
    const next = stepPose(props.pose.current, props.input.current, dt);
    props.input.current.lookX = 0;
    props.input.current.lookY = 0;
    props.pose.current = next;

    const behind = cameraBehind(next);
    camera.position.lerp(behind.position, 1 - Math.pow(0.04, dt));
    camera.lookAt(behind.look.x, behind.look.y, behind.look.z);
    const distance = camera.position.distanceTo(boomboxPoint);
    props.onListener(camera.position.x, camera.position.y, camera.position.z, distance);

    const now = performance.now();
    if (now - published.current > 110) {
      published.current = now;
      props.onPose(next);
    }
    props.stats.current = {
      triangles: gl.info.render.triangles,
      calls: gl.info.render.calls,
    };
  });

  return (
    <>
      <ambientLight intensity={props.tier === "low" ? 1.35 : 1.05} color="#f3ecdf" />
      {props.tier !== "low" ? (
        <pointLight
          position={[BOOMBOX.x, 1.7, BOOMBOX.z]}
          intensity={7}
          distance={8}
          color="#F4A63A"
        />
      ) : null}
      {hideRoom ? null : (
        <>
          <mesh geometry={geometry.room.architecture}>
            <meshStandardMaterial vertexColors roughness={0.94} metalness={0.02} />
          </mesh>
          <mesh geometry={geometry.room.seating}>
            <meshStandardMaterial vertexColors roughness={0.86} metalness={0.02} />
          </mesh>
        </>
      )}
      {hideBoombox ? null : (
        <>
          <mesh geometry={geometry.room.boombox}>
            <meshStandardMaterial vertexColors roughness={0.55} metalness={0.18} />
          </mesh>
          <Glow geometry={geometry.room.amber} level={props.level} reduced={props.reducedMotion || props.tier === "low"} />
          <mesh geometry={geometry.room.teal}>
            <meshBasicMaterial vertexColors toneMapped={false} />
          </mesh>
          <Phrase />
          <Visualizer level={props.level} reduced={props.reducedMotion || props.tier === "low"} />
        </>
      )}
      <People
        geometry={geometry}
        roster={props.roster}
        rosterVersion={props.rosterVersion}
        pose={props.pose}
        selfId={props.selfId}
        selfName={props.selfName}
        selfColor={props.selfColor}
        selfSilhouette={props.selfSilhouette}
        tier={props.tier}
      />
      <StreamWall />
      {assets.roomUrl ? <RemoteModel url={assets.roomUrl} basisPath={assets.basisPath} renderer={gl} /> : null}
      {assets.boomboxUrl && !assets.roomUrl ? (
        <group position={[BOOMBOX.x, 0, BOOMBOX.z]}>
          <RemoteModel url={assets.boomboxUrl} basisPath={assets.basisPath} renderer={gl} />
        </group>
      ) : null}
    </>
  );
}

const boomboxPoint = { x: BOOMBOX.x, y: 0.9, z: BOOMBOX.z };

function cameraBehind(pose: Pose): {
  position: { x: number; y: number; z: number };
  look: { x: number; y: number; z: number };
} {
  let x = pose.x - Math.sin(pose.yaw) * 2.5;
  let z = pose.z + Math.cos(pose.yaw) * 2.5;
  for (let i = 0; i < 5; i += 1) {
    if (!blocked(x, z, pads)) break;
    x = pose.x + (x - pose.x) * 0.65;
    z = pose.z + (z - pose.z) * 0.65;
  }
  return {
    position: { x, y: 1.62, z },
    look: {
      x: pose.x + Math.sin(pose.yaw) * Math.cos(pose.pitch),
      y: 1.2 + Math.sin(pose.pitch),
      z: pose.z - Math.cos(pose.yaw) * Math.cos(pose.pitch),
    },
  };
}

function Glow({
  geometry,
  level,
  reduced,
}: {
  geometry: ReturnType<typeof buildHangoutGeometry>["room"]["amber"];
  level: MutableRefObject<number>;
  reduced: boolean;
}) {
  const material = useRef<MeshBasicMaterial>(null);
  useFrame(() => {
    if (!material.current || reduced) return;
    material.current.opacity = 0.72 + level.current * 0.28;
  });
  return (
    <mesh geometry={geometry}>
      <meshBasicMaterial ref={material} color="#F4A63A" transparent opacity={0.85} toneMapped={false} />
    </mesh>
  );
}

function Phrase() {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 96;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#F4A63A";
    ctx.font = "600 36px Orbitron, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("Press play on the BoomBox.", 256, 48);
    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    return map;
  }, []);
  useEffect(() => () => texture?.dispose(), [texture]);
  if (!texture) return null;
  return (
    <mesh position={[BOOMBOX.x + 0.2, 0.28, BOOMBOX.z + 0.85]} rotation={[-Math.PI / 2, 0, 0.4]}>
      <planeGeometry args={[1.7, 0.32]} />
      <meshBasicMaterial map={texture} transparent toneMapped={false} />
    </mesh>
  );
}

function Visualizer({
  level,
  reduced,
}: {
  level: MutableRefObject<number>;
  reduced: boolean;
}) {
  const ref = useRef<InstancedMesh>(null);
  const count = 16;
  useFrame(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const energy = reduced ? 0 : level.current;
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2;
      const height = reduced ? 0.08 : 0.06 + energy * (0.35 + (i % 4) * 0.04);
      dummy.position.set(
        BOOMBOX.x + Math.cos(angle) * 0.48,
        BOOMBOX.y + 0.55 + height / 2,
        BOOMBOX.z + Math.sin(angle) * 0.48,
      );
      dummy.scale.set(0.045, height, 0.045);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      tint.set(i % 2 === 0 ? "#F4A63A" : "#2BB3A8");
      mesh.setColorAt(i, tint);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]}>
      <boxGeometry args={[1, 1, 1]} />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  );
}

function People({
  geometry,
  roster,
  rosterVersion,
  pose,
  selfId,
  selfName,
  selfColor,
  selfSilhouette,
  tier,
}: {
  geometry: ReturnType<typeof buildHangoutGeometry>;
  roster: MutableRefObject<Map<string, RosterPerson>>;
  rosterVersion: number;
  pose: MutableRefObject<Pose>;
  selfId: string;
  selfName: string;
  selfColor: number;
  selfSilhouette: number;
  tier: QualityTier;
}) {
  const fullRefs = [
    useRef<InstancedMesh>(null),
    useRef<InstancedMesh>(null),
    useRef<InstancedMesh>(null),
  ];
  const impostorRef = useRef<InstancedMesh>(null);
  const [names, setNames] = useState<Array<{ id: string; name: string }>>([]);
  const nameSprites = useRef(new Map<string, Sprite>());

  useEffect(() => {
    const next: Array<{ id: string; name: string }> = [{ id: selfId, name: selfName }];
    for (const person of roster.current.values()) {
      if (person.id !== selfId) next.push({ id: person.id, name: person.name });
    }
    setNames(next);
  }, [roster, rosterVersion, selfId, selfName]);

  useFrame(() => {
    const caps = avatarCaps(tier);
    const blend = 1 - Math.pow(0.02, 1 / 60);
    for (const person of roster.current.values()) {
      person.x += (person.tx - person.x) * blend;
      person.z += (person.tz - person.z) * blend;
      person.yaw += shortAngle(person.tyaw - person.yaw) * blend;
    }
    const people = collect(roster.current, pose.current, selfId, selfName, selfColor, selfSilhouette);
    people.sort((a, b) => distance2(a, pose.current) - distance2(b, pose.current));
    const self = people.find((person) => person.id === selfId);
    const others = people.filter((person) => person.id !== selfId);
    const full: RosterPerson[] = [];
    if (self) full.push(self);
    for (const person of others) {
      if (full.length < caps.full) full.push(person);
    }
    const fullIds = new Set(full.map((person) => person.id));
    const distant = others.filter((person) => !fullIds.has(person.id)).slice(0, caps.total - full.length);

    for (let silhouette = 0; silhouette < 3; silhouette += 1) {
      const mesh = fullRefs[silhouette].current;
      if (!mesh) continue;
      const group = full.filter((person) => (person.silhouette % 3) === silhouette);
      writeInstances(mesh, group, false);
    }
    if (impostorRef.current) writeInstances(impostorRef.current, distant, true);

    for (const entry of names) {
      const sprite = nameSprites.current.get(entry.id);
      if (!sprite) continue;
      const person = full.find((item) => item.id === entry.id);
      sprite.visible = Boolean(person);
      if (!person) continue;
      sprite.position.set(person.x, 1.88, person.z);
    }
  });

  return (
    <>
      {[0, 1, 2].map((silhouette) => (
        <instancedMesh
          key={silhouette}
          ref={fullRefs[silhouette]}
          args={[geometry.avatar, undefined, 24]}
          frustumCulled={false}
        >
          <meshStandardMaterial roughness={0.72} metalness={0.04} />
        </instancedMesh>
      ))}
      <instancedMesh ref={impostorRef} args={[geometry.impostor, undefined, 24]} frustumCulled={false}>
        <meshStandardMaterial roughness={0.9} />
      </instancedMesh>
      {names.map((entry) => (
        <NameSprite
          key={entry.id}
          name={entry.name}
          onReady={(sprite) => {
            if (sprite) nameSprites.current.set(entry.id, sprite);
            else nameSprites.current.delete(entry.id);
          }}
        />
      ))}
    </>
  );
}

function writeInstances(mesh: InstancedMesh, people: RosterPerson[], impostor: boolean): void {
  mesh.count = people.length;
  for (let i = 0; i < people.length; i += 1) {
    const person = people[i];
    const scale = impostor ? [0.85, 0.85, 0.85] : silhouetteScale(person.silhouette);
    dummy.position.set(person.x, 0, person.z);
    dummy.rotation.set(0, person.yaw + Math.PI, 0);
    dummy.scale.set(scale[0], scale[1], scale[2]);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    tint.set(avatarColor(person.colorSlot));
    mesh.setColorAt(i, tint);
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
}

function silhouetteScale(silhouette: number): [number, number, number] {
  if (silhouette % 3 === 1) return [0.9, 1.12, 0.9];
  if (silhouette % 3 === 2) return [1.15, 0.92, 1.15];
  return [1, 1, 1];
}

function collect(
  roster: Map<string, RosterPerson>,
  pose: Pose,
  selfId: string,
  selfName: string,
  selfColor: number,
  selfSilhouette: number,
): RosterPerson[] {
  const people: RosterPerson[] = [
    {
      id: selfId,
      name: selfName,
      colorSlot: selfColor,
      silhouette: selfSilhouette,
      x: pose.x,
      z: pose.z,
      yaw: pose.yaw,
      tx: pose.x,
      tz: pose.z,
      tyaw: pose.yaw,
    },
  ];
  for (const person of roster.values()) {
    if (person.id !== selfId) people.push(person);
  }
  return people;
}

function shortAngle(delta: number): number {
  const wrapped = ((delta + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
  return wrapped;
}

function distance2(person: RosterPerson, pose: Pose): number {
  const dx = person.x - pose.x;
  const dz = person.z - pose.z;
  return dx * dx + dz * dz;
}

function NameSprite({
  name,
  onReady,
}: {
  name: string;
  onReady: (sprite: Sprite | null) => void;
}) {
  const ref = useRef<Sprite>(null);
  const texture = useMemo(() => makeNameTexture(name), [name]);
  useEffect(() => {
    onReady(ref.current);
    return () => onReady(null);
  }, [onReady, texture]);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <sprite ref={ref} scale={[0.92, 0.26, 1]}>
      <spriteMaterial map={texture} transparent depthWrite={false} />
    </sprite>
  );
}

function makeNameTexture(name: string): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 72;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "rgba(18, 19, 21, 0.72)";
    roundRect(ctx, 8, 10, 240, 52, 12);
    ctx.fill();
    ctx.fillStyle = "#F4F1EA";
    ctx.font = "600 28px Montserrat, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(trimName(name), 128, 36);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

function trimName(name: string): string {
  const clean = name.trim();
  if (clean.length <= 18) return clean;
  return `${clean.slice(0, 17)}…`;
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function StreamWall() {
  const [video, setVideo] = useState<HTMLVideoElement | null>(null);
  useEffect(() => {
    const session = createLiveSession();
    if (!session) return;
    const element = document.createElement("video");
    element.muted = true;
    element.playsInline = true;
    session.attach(element);
    setVideo(element);
    return () => session.close();
  }, []);
  const texture = useMemo(() => (video ? new VideoTexture(video) : null), [video]);
  useEffect(() => () => texture?.dispose(), [texture]);
  if (!texture) return null;
  return (
    <mesh position={[6.7, 1.62, 0.2]}>
      <planeGeometry args={[3.2, 1.8]} />
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  );
}

function RemoteModel({
  url,
  basisPath,
  renderer,
}: {
  url: string;
  basisPath: string | null;
  renderer: WebGLRenderer;
}) {
  const [object, setObject] = useState<Object3D | null>(null);
  useEffect(() => {
    let alive = true;
    const disposers: Array<() => void> = [];
    void (async () => {
      const [{ GLTFLoader }, meshopt] = await Promise.all([
        import("three/addons/loaders/GLTFLoader.js"),
        import("three/addons/libs/meshopt_decoder.module.js"),
      ]);
      const loader = new GLTFLoader();
      loader.setMeshoptDecoder(meshopt.MeshoptDecoder);
      if (basisPath) {
        const { KTX2Loader } = await import("three/addons/loaders/KTX2Loader.js");
        const ktx2 = new KTX2Loader().setTranscoderPath(basisPath).detectSupport(renderer);
        loader.setKTX2Loader(ktx2);
        disposers.push(() => ktx2.dispose());
      }
      const gltf = await loader.loadAsync(url);
      if (alive) setObject(gltf.scene);
    })().catch(() => {
      // Keep the placeholder if the file is missing.
    });
    return () => {
      alive = false;
      for (const dispose of disposers) dispose();
    };
  }, [url, basisPath, renderer]);
  if (!object) return null;
  return <primitive object={object} />;
}
