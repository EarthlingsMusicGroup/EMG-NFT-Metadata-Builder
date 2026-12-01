"use client";

import { HqScene, type KeyState, type RosterPerson, type SceneStats } from "@/components/hq/hq-scene";
import { readPlayback, type Playback } from "@/lib/hq/audio-source";
import { AVATAR_COLORS } from "@/lib/hq/palette";
import { explainHangoutError, isMuted, type HangoutProfile } from "@/lib/hq/profile";
import { SPAWN } from "@/lib/hq/layout";
import type { Pose, WalkInput } from "@/lib/hq/movement";
import { detectQualityTier, type QualityTier } from "@/lib/hq/quality";
import { RoomSpeakers } from "@/lib/hq/speakers";
import type { RealtimeChannel, SupabaseClient } from "@supabase/supabase-js";
import { useCallback, useEffect, useId, useRef, useState, type FormEvent, type MutableRefObject, type PointerEvent as ReactPointerEvent } from "react";

const ring =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4A63A]";

type Line = {
  id: string;
  userId: string;
  name: string;
  body: string;
  createdAt: string;
};

type MemberRow = {
  userId: string;
  name: string;
  mutedUntil: string | null;
  kickedUntil: string | null;
};

type Props = {
  client: SupabaseClient | null;
  profile: HangoutProfile;
  preview: boolean;
  onLeave: () => void;
  onRejected: (status: "kicked" | "locked" | "closed") => void;
};

const PREVIEW_PEOPLE: RosterPerson[] = [
  {
    id: "preview-avery",
    name: "Avery",
    colorSlot: 1,
    silhouette: 0,
    x: 0.2,
    z: 0.15,
    yaw: 2.2,
    tx: 0.2,
    tz: 0.15,
    tyaw: 2.2,
  },
  {
    id: "preview-noor",
    name: "Noor",
    colorSlot: 3,
    silhouette: 2,
    x: 1.9,
    z: -0.7,
    yaw: 2.5,
    tx: 1.9,
    tz: -0.7,
    tyaw: 2.5,
  },
];

export function HqRoom({ client, profile, preview, onLeave, onRejected }: Props) {
  const pose = useRef<Pose>({ x: SPAWN.x, z: SPAWN.z, yaw: SPAWN.yaw, pitch: 0 });
  const input = useRef<WalkInput>({ forward: 0, strafe: 0, lookX: 0, lookY: 0 });
  const keys = useRef<KeyState>({
    w: false,
    a: false,
    s: false,
    d: false,
    up: false,
    down: false,
    left: false,
    right: false,
  });
  const stick = useRef({ x: 0, y: 0 });
  const roster = useRef<Map<string, RosterPerson>>(new Map());
  const stats = useRef<SceneStats>({ triangles: 0, calls: 0 });
  const level = useRef(0);
  const speakers = useRef<RoomSpeakers | null>(null);
  const playback = useRef<Playback | null>(null);
  const [rosterVersion, setRosterVersion] = useState(0);
  const [tier, setTier] = useState<QualityTier>("standard");
  const [reducedMotion, setReducedMotion] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [lines, setLines] = useState<Line[]>([]);
  const [playing, setPlaying] = useState(false);
  const [trackLabel, setTrackLabel] = useState("");
  const [audioNote, setAudioNote] = useState<string | null>(null);
  const [me, setMe] = useState(profile);
  const [liveNote, setLiveNote] = useState<string | null>(null);
  const statsNode = useRef<HTMLParagraphElement>(null);
  const lookOrigin = useRef<{ id: number; x: number; y: number } | null>(null);

  useEffect(() => {
    setTier(detectQualityTier());
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setReducedMotion(media.matches);
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => {
      if (!statsNode.current) return;
      const reading = stats.current;
      statsNode.current.textContent = `${reading.calls} draws · ${reading.triangles.toLocaleString()} triangles · ${tier}`;
    }, 1000);
    return () => window.clearInterval(id);
  }, [tier]);

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (isTyping(event.target) || event.metaKey || event.ctrlKey || event.altKey) return;
      const name = event.key.toLowerCase();
      if (!setKey(keys.current, name, true)) return;
      event.preventDefault();
    };
    const up = (event: KeyboardEvent) => {
      setKey(keys.current, event.key.toLowerCase(), false);
    };
    const blur = () => {
      keys.current = { w: false, a: false, s: false, d: false, up: false, down: false, left: false, right: false };
      stick.current = { x: 0, y: 0 };
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  }, []);

  useEffect(() => {
    if (preview || !client) {
      roster.current = new Map(PREVIEW_PEOPLE.map((person) => [person.id, person]));
      setRosterVersion((version) => version + 1);
      setLines([
        {
          id: "preview-line",
          userId: "preview",
          name: "HQ",
          body: "This is a local preview. Chat stays on this device.",
          createdAt: new Date().toISOString(),
        },
      ]);
      return;
    }

    let channel: RealtimeChannel | null = null;
    let cancelled = false;
    const roomClient = client;

    async function enter() {
      const ticket = await roomClient.from("hangout_tickets").insert({ user_id: me.userId });
      if (ticket.error && !ticket.error.message.toLowerCase().includes("duplicate")) {
        const updated = await roomClient
          .from("hangout_tickets")
          .update({ last_seen: new Date().toISOString() })
          .eq("user_id", me.userId);
        if (updated.error) {
          setLiveNote("The door didn't open. Try again in a moment.");
        }
      }

      const history = await roomClient
        .from("hangout_messages")
        .select("id, user_id, author_name, body, created_at, removed_at")
        .order("created_at", { ascending: false })
        .limit(80);
      if (!cancelled && history.data) {
        setLines(
          history.data
            .filter((row) => !row.removed_at)
            .map(lineFromRow)
            .reverse(),
        );
      }

      channel = roomClient.channel("hangout:floor", {
        config: {
          private: true,
          presence: { key: me.userId },
          broadcast: { self: false },
        },
      });

      channel
        .on("presence", { event: "sync" }, () => {
          const state = channel?.presenceState() ?? {};
          const next = new Map<string, RosterPerson>();
          for (const [id, entries] of Object.entries(state)) {
            if (id === me.userId) continue;
            const entry = entries[0] as Record<string, unknown> | undefined;
            if (!entry) continue;
            const person = personFromPresence(id, entry);
            const previous = roster.current.get(id);
            next.set(id, previous ? { ...person, x: previous.x, z: previous.z, yaw: previous.yaw } : person);
          }
          roster.current = next;
          if (!cancelled) setRosterVersion((version) => version + 1);
        })
        .on("broadcast", { event: "pose" }, ({ payload }) => {
          const body = payload as Record<string, unknown>;
          const id = typeof body.id === "string" ? body.id : "";
          const person = roster.current.get(id);
          if (!person) return;
          if (typeof body.x === "number") person.tx = body.x;
          if (typeof body.z === "number") person.tz = body.z;
          if (typeof body.yaw === "number") person.tyaw = body.yaw;
        })
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "hangout_messages" }, (payload) => {
          const row = payload.new as Record<string, unknown>;
          if (row.removed_at) return;
          setLines((current) => appendLine(current, lineFromUnknown(row)));
        })
        .on("postgres_changes", { event: "UPDATE", schema: "public", table: "hangout_messages" }, (payload) => {
          const row = payload.new as Record<string, unknown>;
          if (!row.removed_at) return;
          setLines((current) => current.filter((line) => line.id !== String(row.id)));
        })
        .on("postgres_changes", { event: "UPDATE", schema: "public", table: "hangout_members" }, (payload) => {
          const row = payload.new as Record<string, unknown>;
          if (row.user_id !== me.userId) return;
          const kicked = typeof row.kicked_until === "string" ? row.kicked_until : null;
          const muted = typeof row.muted_until === "string" ? row.muted_until : null;
          if (kicked && Date.parse(kicked) > Date.now() && !me.admin) {
            onRejected("kicked");
            return;
          }
          setMe((current) => ({ ...current, mutedUntil: muted, kickedUntil: kicked }));
        })
        .on("postgres_changes", { event: "UPDATE", schema: "public", table: "hangout_room" }, (payload) => {
          const row = payload.new as Record<string, unknown>;
          if (row.locked === true && !me.admin) {
            setLiveNote("The room is locked. You can stay until you leave.");
          }
          if (row.audio_mode || row.stream_url) void refreshPlayback();
        })
      channelSend.current = channel;
      channel
        .subscribe((status) => {
          if (status === "SUBSCRIBED") {
            void channel?.track(presencePayload(me, pose.current));
            setLiveNote(null);
          } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
            setLiveNote("Live updates are quiet. New lines may take a moment.");
          }
        });
    }

    void enter();
    const beat = window.setInterval(() => {
      void roomClient.from("hangout_tickets").update({ last_seen: new Date().toISOString() }).eq("user_id", me.userId);
      void channel?.track(presencePayload(me, pose.current));
    }, 20_000);

    return () => {
      cancelled = true;
      window.clearInterval(beat);
      if (channel) void roomClient.removeChannel(channel);
      void roomClient.from("hangout_tickets").delete().eq("user_id", me.userId);
    };
  }, [client, me.admin, me.userId, onRejected, preview]);

  const refreshPlayback = useCallback(async () => {
    if (!client || preview) return;
    const next = await readPlayback(client);
    playback.current = next;
    const label = next.artist ? `${next.title} · ${next.artist}` : next.title;
    setTrackLabel(next.url ? label : "Press play on the BoomBox.");
    if (!next.url) setAudioNote("The BoomBox playlist is quiet right now.");
    else setAudioNote(null);
    speakers.current?.follow(next);
  }, [client, preview]);

  useEffect(() => {
    if (preview || !client) return;
    void refreshPlayback();
    const id = window.setInterval(() => void refreshPlayback(), 8000);
    return () => window.clearInterval(id);
  }, [client, preview, refreshPlayback]);

  useEffect(() => {
    const engine = new RoomSpeakers();
    speakers.current = engine;
    return () => {
      engine.dispose();
      speakers.current = null;
    };
  }, []);

  function onPose(next: Pose) {
    level.current = speakers.current?.level() ?? 0;
    if (!client || preview) return;
    const now = performance.now();
    if (now - poseSent.current < 120) return;
    poseSent.current = now;
    void channelSend.current?.send({
      type: "broadcast",
      event: "pose",
      payload: { id: me.userId, x: next.x, z: next.z, yaw: next.yaw },
    });
  }

  const poseSent = useRef(0);
  const channelSend = useRef<RealtimeChannel | null>(null);

  useEffect(() => {
    if (!client || preview) return;
    const found = client.getChannels().find((item) => item.topic.endsWith("hangout:floor"));
    channelSend.current = found ?? null;
  }, [client, preview, rosterVersion]);

  function onListener(x: number, y: number, z: number, distance: number) {
    speakers.current?.setListener(x, y, z, distance);
  }

  function togglePlay() {
    const engine = speakers.current;
    const current = playback.current;
    if (!engine) return;
    if (engine.playing) {
      engine.pause();
      setPlaying(false);
      return;
    }
    if (!current?.url) {
      setAudioNote(preview ? "Preview doesn't stream music." : "The BoomBox playlist is quiet right now.");
      return;
    }
    engine.press(current);
    setPlaying(true);
  }

  function onLookDown(event: ReactPointerEvent<HTMLDivElement>) {
    if ((event.target as HTMLElement).closest("[data-hq-ui]")) return;
    lookOrigin.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function onLookMove(event: ReactPointerEvent<HTMLDivElement>) {
    const origin = lookOrigin.current;
    if (!origin || origin.id !== event.pointerId) return;
    const dx = event.clientX - origin.x;
    const dy = event.clientY - origin.y;
    origin.x = event.clientX;
    origin.y = event.clientY;
    input.current.lookX += dx * 0.005;
    input.current.lookY += dy * 0.003;
  }

  function onLookUp(event: ReactPointerEvent<HTMLDivElement>) {
    if (lookOrigin.current?.id === event.pointerId) lookOrigin.current = null;
  }

  async function sendLine(body: string) {
    const trimmed = body.trim();
    if (!trimmed) return;
    if (preview || !client) {
      setLines((current) =>
        appendLine(current, {
          id: crypto.randomUUID(),
          userId: me.userId,
          name: me.name,
          body: trimmed,
          createdAt: new Date().toISOString(),
        }),
      );
      return;
    }
    const { error } = await client.from("hangout_messages").insert({
      user_id: me.userId,
      body: trimmed,
      client_id: crypto.randomUUID(),
      room_id: "floor",
    });
    if (error) setLiveNote(explainHangoutError(error));
  }

  async function signOut() {
    if (preview) {
      window.location.assign("/");
      return;
    }
    if (client) await client.auth.signOut();
    onLeave();
  }

  const muted = isMuted(me.mutedUntil);
  const count = roster.current.size + 1;

  return (
    <main id="main-content" className="relative h-dvh overflow-hidden bg-[#121315] text-[#F4F1EA]">
      <div
        className="absolute inset-0"
        onPointerDown={onLookDown}
        onPointerMove={onLookMove}
        onPointerUp={onLookUp}
        onPointerCancel={onLookUp}
      >
        <HqScene
          key={tier}
          tier={tier}
          reducedMotion={reducedMotion}
          pose={pose}
          input={input}
          keys={keys}
          stick={stick}
          roster={roster}
          rosterVersion={rosterVersion}
          selfId={me.userId}
          selfName={me.name}
          selfColor={me.colorSlot}
          selfSilhouette={me.silhouette}
          level={level}
          onPose={onPose}
          onListener={onListener}
          stats={stats}
        />
      </div>
      {tier !== "low" && !reducedMotion ? (
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.12] mix-blend-soft-light"
          aria-hidden
          style={{
            backgroundImage: "radial-gradient(rgba(244,241,234,0.45) 0.6px, transparent 0.7px)",
            backgroundSize: "3px 3px",
          }}
        />
      ) : null}

      <header data-hq-ui className="pointer-events-none absolute inset-x-0 top-0 z-10 p-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
        <div className="pointer-events-auto max-w-md rounded-lg border border-[#F4A63A]/30 bg-[#121315]/80 p-3 backdrop-blur-sm">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#2BB3A8]">Earthlings HQ</p>
          <h1 className="mt-1 font-[family-name:var(--font-display)] text-lg text-[#F4A63A]">Press play on the BoomBox.</h1>
          {trackLabel ? <p className="mt-1 text-sm text-[#E4DDD2]">{trackLabel}</p> : null}
          {audioNote ? <p className="mt-1 text-sm text-[#F4A63A]">{audioNote}</p> : null}
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className={`min-h-11 rounded-md bg-[#F4A63A] px-3 font-semibold text-[#121315] ${ring}`} onClick={togglePlay} aria-pressed={playing}>
              {playing ? "Pause the BoomBox" : "Press play on the BoomBox."}
            </button>
            <p className="inline-flex min-h-11 items-center rounded-md border border-[#3A3F46] px-3 text-sm tabular-nums">{count} here</p>
            <button type="button" className={chip} aria-expanded={chatOpen} onClick={() => setChatOpen((open) => !open)}>
              Chat
            </button>
            <button type="button" className={chip} onClick={() => void signOut()}>
              {preview ? "Leave" : "Sign out"}
            </button>
          </div>
        </div>
      </header>

      {liveNote ? (
        <p data-hq-ui role="status" className="absolute left-1/2 top-28 z-10 -translate-x-1/2 rounded-md bg-[#121315]/90 px-3 py-2 text-sm text-[#F4A63A]">
          {liveNote}
        </p>
      ) : null}

      <Joystick stick={stick} />

      <fieldset data-hq-ui className="absolute bottom-[max(1rem,env(safe-area-inset-bottom))] right-3 z-10 rounded-md bg-[#121315]/80 p-1">
        <legend className="sr-only">Quality</legend>
        <p ref={statsNode} className="px-2 pb-1 text-right text-xs tabular-nums text-[#C8C2B8]">
          Measuring…
        </p>
        <div className="flex gap-1">
        {(["low", "standard", "desktop"] as const).map((option) => (
          <button
            key={option}
            type="button"
            className={`min-h-11 rounded px-2 text-xs capitalize ${tier === option ? "bg-[#2BB3A8] text-[#121315]" : "text-[#F4F1EA]"} ${ring}`}
            aria-pressed={tier === option}
            onClick={() => {
              window.localStorage.setItem("hq-quality", option);
              setTier(option);
            }}
          >
            {option === "standard" ? "Mid" : option}
          </button>
        ))}
        </div>
      </fieldset>

      {chatOpen ? (
        <ChatPanel
          lines={lines}
          muted={muted}
          admin={me.admin && !preview}
          selfId={me.userId}
          onSend={sendLine}
          onClose={() => setChatOpen(false)}
          onRemove={
            client && me.admin
              ? async (id) => {
                  const { error } = await client
                    .from("hangout_messages")
                    .update({ removed_at: new Date().toISOString() })
                    .eq("id", Number(id));
                  if (error) setLiveNote(explainHangoutError(error));
                }
              : undefined
          }
        />
      ) : null}

      {me.admin && client && !preview ? (
        <Moderation client={client} selfId={me.userId} onNote={setLiveNote} />
      ) : null}

      <YouPanel
        me={me}
        preview={preview}
        client={client}
        onChange={(next) => setMe(next)}
        onNote={setLiveNote}
      />

      <p className="sr-only">
        Walk with the arrow keys or W A S D. Drag to look. On a phone, use the stick at the lower left and drag the room to look.
      </p>
    </main>
  );
}

const chip = `min-h-11 rounded-md border border-[#3A3F46] bg-[#121315]/80 px-3 text-sm ${ring}`;

function Joystick({ stick }: { stick: MutableRefObject<{ x: number; y: number }> }) {
  const origin = useRef<{ id: number; x: number; y: number } | null>(null);
  const knob = useRef<HTMLSpanElement>(null);

  function down(event: ReactPointerEvent<HTMLDivElement>) {
    origin.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function move(event: ReactPointerEvent<HTMLDivElement>) {
    if (origin.current?.id !== event.pointerId) return;
    const dx = event.clientX - origin.current.x;
    const dy = event.clientY - origin.current.y;
    const length = Math.hypot(dx, dy) || 1;
    const scale = Math.min(1, length / 42);
    stick.current.x = (dx / length) * scale;
    stick.current.y = (-dy / length) * scale;
    if (knob.current) {
      knob.current.style.transform = `translate(${stick.current.x * 28}px, ${-stick.current.y * 28}px)`;
    }
  }
  function up(event: ReactPointerEvent<HTMLDivElement>) {
    if (origin.current?.id !== event.pointerId) return;
    origin.current = null;
    stick.current = { x: 0, y: 0 };
    if (knob.current) knob.current.style.transform = "translate(0px, 0px)";
  }

  return (
    <div
      data-hq-ui
      className="absolute bottom-[max(1rem,env(safe-area-inset-bottom))] left-4 z-10 h-28 w-28 touch-none rounded-full border border-[#F4A63A]/50 bg-[#121315]/55"
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      role="group"
      aria-label="Walk control. Drag to move."
      tabIndex={0}
    >
      <span ref={knob} className="absolute left-1/2 top-1/2 h-10 w-10 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#F4A63A]" />
    </div>
  );
}

function ChatPanel({
  lines,
  muted,
  admin,
  selfId,
  onSend,
  onClose,
  onRemove,
}: {
  lines: Line[];
  muted: boolean;
  admin: boolean;
  selfId: string;
  onSend: (body: string) => Promise<void>;
  onClose: () => void;
  onRemove?: (id: string) => Promise<void>;
}) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const errorId = useId();
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = listRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [lines]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || muted) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const body = String(data.get("message") ?? "");
    setPending(true);
    setError(null);
    try {
      await onSend(body);
      form.reset();
    } catch {
      setError("That didn't send.");
    } finally {
      setPending(false);
    }
  }

  return (
    <section
      data-hq-ui
      className="absolute inset-x-3 bottom-[max(8.5rem,env(safe-area-inset-bottom))] z-20 flex max-h-[50dvh] flex-col overflow-hidden rounded-lg border border-[#3A3F46] bg-[#121315]/95 shadow-lg sm:inset-x-auto sm:right-3 sm:w-96"
      aria-label="Room chat"
    >
      <div className="flex items-center justify-between px-3 py-2">
        <h2 className="text-sm font-semibold">Room chat</h2>
        <button type="button" className={`min-h-11 px-2 text-sm ${ring}`} onClick={onClose}>
          Close
        </button>
      </div>
      <div ref={listRef} className="min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain px-3 pb-2" role="log" aria-relevant="additions" aria-live="polite">
        {lines.length === 0 ? <p className="text-sm text-[#C8C2B8]">The room is quiet.</p> : null}
        {lines.map((line) => (
          <p key={line.id} className="text-sm">
            <span className="font-semibold text-[#2BB3A8]">{line.name}</span>{" "}
            <span className="text-[#8E9399] tabular-nums">
              {new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" }).format(new Date(line.createdAt))}
            </span>
            <span className="mt-0.5 block whitespace-pre-wrap break-words text-[#F4F1EA]">{line.body}</span>
            {admin && line.userId !== selfId && onRemove ? (
              <button type="button" className={`text-xs text-[#F4A63A] underline-offset-2 hover:underline ${ring}`} onClick={() => void onRemove(line.id)}>
                Remove
              </button>
            ) : null}
          </p>
        ))}
      </div>
      <form className="flex gap-2 border-t border-[#3A3F46] p-2" onSubmit={onSubmit}>
        <label className="sr-only" htmlFor="hq-chat">
          Message
        </label>
        <input
          id="hq-chat"
          name="message"
          maxLength={500}
          autoComplete="off"
          disabled={muted || pending}
          placeholder={muted ? "You're muted…" : "Say something…"}
          className={`min-h-11 min-w-0 flex-1 rounded-md border border-[#3A3F46] bg-[#0E0F12] px-3 text-base ${ring}`}
          aria-describedby={error ? errorId : undefined}
        />
        <button type="submit" disabled={muted || pending} className={`min-h-11 rounded-md bg-[#2BB3A8] px-3 font-semibold text-[#121315] disabled:opacity-60 ${ring}`}>
          {pending ? (
            <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-[#121315] border-r-transparent motion-reduce:animate-none" aria-hidden />
          ) : null}
          Send
        </button>
      </form>
      {error ? (
        <p id={errorId} role="alert" className="px-3 pb-2 text-sm text-[#F4A63A]">
          {error}
        </p>
      ) : null}
      {muted ? <p className="px-3 pb-2 text-sm text-[#F4A63A]">You&apos;re muted.</p> : null}
    </section>
  );
}

function YouPanel({
  me,
  preview,
  client,
  onChange,
  onNote,
}: {
  me: HangoutProfile;
  preview: boolean;
  client: SupabaseClient | null;
  onChange: (next: HangoutProfile) => void;
  onNote: (note: string | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(me.name);
  const [pending, setPending] = useState(false);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextName = name.trim();
    if (!nextName || preview || !client) {
      onChange({ ...me, name: nextName || me.name });
      setOpen(false);
      return;
    }
    setPending(true);
    const patch = { display_name: nextName, color_slot: me.colorSlot, silhouette: me.silhouette };
    const updated = await client.from("hangout_members").update(patch).eq("user_id", me.userId);
    if (updated.error) {
      const inserted = await client.from("hangout_members").insert({ user_id: me.userId, ...patch });
      if (inserted.error) onNote(explainHangoutError(inserted.error));
      else onNote(null);
    }
    onChange({ ...me, name: nextName });
    setPending(false);
    setOpen(false);
  }

  return (
    <div data-hq-ui className="absolute bottom-[max(8.5rem,calc(env(safe-area-inset-bottom)+8.5rem))] left-4 z-10">
      <button type="button" className={chip} aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        {me.name}
      </button>
      {open ? (
        <form className="mt-2 w-56 rounded-lg border border-[#3A3F46] bg-[#121315]/95 p-3" onSubmit={save}>
          <label htmlFor="hq-name" className="text-sm font-semibold">
            Display name
          </label>
          <input
            id="hq-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={32}
            className={`mt-1 w-full min-h-11 rounded-md border border-[#3A3F46] bg-[#0E0F12] px-2 ${ring}`}
          />
          <p className="mt-3 text-xs text-[#C8C2B8]">Color</p>
          <div className="mt-1 flex flex-wrap gap-1">
            {AVATAR_COLORS.map((color, index) => (
              <button
                key={color}
                type="button"
                aria-label={`Color ${index + 1}`}
                aria-pressed={me.colorSlot === index}
                className={`h-9 w-9 rounded-full ${me.colorSlot === index ? "outline outline-2 outline-offset-2 outline-[#F4F1EA]" : ""} ${ring}`}
                style={{ backgroundColor: color }}
                onClick={() => onChange({ ...me, colorSlot: index })}
              />
            ))}
          </div>
          <p className="mt-3 text-xs text-[#C8C2B8]">Silhouette</p>
          <div className="mt-1 flex gap-1">
            {["One", "Tall", "Wide"].map((label, index) => (
              <button
                key={label}
                type="button"
                className={`min-h-11 flex-1 rounded px-1 text-xs ${me.silhouette === index ? "bg-[#2BB3A8] text-[#121315]" : "border border-[#3A3F46]"} ${ring}`}
                aria-pressed={me.silhouette === index}
                onClick={() => onChange({ ...me, silhouette: index })}
              >
                {label}
              </button>
            ))}
          </div>
          <button type="submit" disabled={pending} className={`mt-3 min-h-11 w-full rounded-md bg-[#F4A63A] font-semibold text-[#121315] ${ring}`}>
            Save
          </button>
        </form>
      ) : null}
    </div>
  );
}

function Moderation({
  client,
  selfId,
  onNote,
}: {
  client: SupabaseClient;
  selfId: string;
  onNote: (note: string | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const [members, setMembers] = useState<MemberRow[]>([]);
  const [locked, setLocked] = useState(false);
  const [confirm, setConfirm] = useState<{ kind: "kick" | "lock"; userId?: string; name?: string } | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const load = useCallback(async () => {
    const [people, room] = await Promise.all([
      client.from("hangout_members").select("user_id, display_name, muted_until, kicked_until").order("display_name"),
      client.from("hangout_room").select("locked").eq("id", "floor").maybeSingle(),
    ]);
    if (people.data) {
      setMembers(
        people.data.map((row) => ({
          userId: String(row.user_id),
          name: String(row.display_name),
          mutedUntil: typeof row.muted_until === "string" ? row.muted_until : null,
          kickedUntil: typeof row.kicked_until === "string" ? row.kicked_until : null,
        })),
      );
    }
    setLocked(room.data?.locked === true);
  }, [client]);

  useEffect(() => {
    if (open) void load();
  }, [open, load]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (confirm && !dialog.open) dialog.showModal();
    if (!confirm && dialog.open) dialog.close();
  }, [confirm]);

  async function invite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const email = String(data.get("email") ?? "").trim();
    const memberName = String(data.get("member_name") ?? "").trim();
    const { error } = await client.rpc("hangout_invite_member", {
      member_email: email,
      member_name: memberName,
    });
    if (error) onNote(explainHangoutError(error));
    else {
      onNote(null);
      form.reset();
      await load();
    }
  }

  async function applyConfirm() {
    if (!confirm) return;
    if (confirm.kind === "lock") {
      const { error } = await client.from("hangout_room").update({ locked: !locked }).eq("id", "floor");
      if (error) onNote(explainHangoutError(error));
      else setLocked((value) => !value);
    }
    if (confirm.kind === "kick" && confirm.userId) {
      const until = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
      const { error } = await client.from("hangout_members").update({ kicked_until: until }).eq("user_id", confirm.userId);
      if (error) onNote(explainHangoutError(error));
    }
    setConfirm(null);
    await load();
  }

  return (
    <div data-hq-ui className="absolute right-3 top-36 z-10">
      <button type="button" className={chip} aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        Moderate…
      </button>
      {open ? (
        <div className="mt-2 max-h-[50dvh] w-72 overflow-y-auto overscroll-contain rounded-lg border border-[#3A3F46] bg-[#121315]/95 p-3">
          <button
            type="button"
            className={`min-h-11 w-full rounded-md border border-[#F4A63A] text-sm ${ring}`}
            onClick={() => setConfirm({ kind: "lock" })}
          >
            {locked ? "Unlock the room" : "Lock the room"}
          </button>
          <form className="mt-3 space-y-2" onSubmit={invite}>
            <p className="text-sm font-semibold">Add someone</p>
            <input name="email" type="email" required autoComplete="off" spellCheck={false} placeholder="name@email.com…" aria-label="Email" className={`w-full min-h-11 rounded-md border border-[#3A3F46] bg-[#0E0F12] px-2 text-sm ${ring}`} />
            <input name="member_name" required maxLength={32} placeholder="Display name…" aria-label="Display name" className={`w-full min-h-11 rounded-md border border-[#3A3F46] bg-[#0E0F12] px-2 text-sm ${ring}`} />
            <button type="submit" className={`min-h-11 w-full rounded-md bg-[#2BB3A8] font-semibold text-[#121315] ${ring}`}>
              Add to the list
            </button>
          </form>
          <ul className="mt-3 space-y-2">
            {members.map((member) => (
              <li key={member.userId} className="rounded-md border border-[#3A3F46] p-2 text-sm">
                <p className="font-semibold">{member.name}</p>
                {member.userId === selfId ? <p className="text-xs text-[#8E9399]">You</p> : null}
                <div className="mt-1 flex flex-wrap gap-1">
                  <button
                    type="button"
                    className={`min-h-9 rounded px-2 text-xs ${ring}`}
                    onClick={() => {
                      const until = isMuted(member.mutedUntil) ? null : new Date(Date.now() + 10 * 60 * 1000).toISOString();
                      void client.from("hangout_members").update({ muted_until: until }).eq("user_id", member.userId).then(() => load());
                    }}
                  >
                    {isMuted(member.mutedUntil) ? "Unmute" : "Mute"}
                  </button>
                  {member.userId !== selfId ? (
                    <button type="button" className={`min-h-9 rounded px-2 text-xs text-[#F4A63A] ${ring}`} onClick={() => setConfirm({ kind: "kick", userId: member.userId, name: member.name })}>
                      Kick
                    </button>
                  ) : null}
                  {member.kickedUntil && Date.parse(member.kickedUntil) > Date.now() ? (
                    <button
                      type="button"
                      className={`min-h-9 rounded px-2 text-xs ${ring}`}
                      onClick={() => {
                        void client.from("hangout_members").update({ kicked_until: null }).eq("user_id", member.userId).then(() => load());
                      }}
                    >
                      Let them back
                    </button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <dialog ref={dialogRef} className="w-[min(24rem,calc(100%-2rem))] rounded-lg bg-[#121315] p-4 text-[#F4F1EA] backdrop:bg-black/70" onClose={() => setConfirm(null)}>
        <p className="text-base">
          {confirm?.kind === "kick" ? `Remove ${confirm.name ?? "them"} from the room for a day?` : locked ? "Unlock the room?" : "Lock the room? People already inside can stay."}
        </p>
        <div className="mt-4 flex justify-end gap-2">
          <button type="button" className={`min-h-11 rounded-md px-3 ${ring}`} onClick={() => setConfirm(null)}>
            Cancel
          </button>
          <button type="button" className={`min-h-11 rounded-md bg-[#F4A63A] px-3 font-semibold text-[#121315] ${ring}`} onClick={() => void applyConfirm()}>
            Confirm
          </button>
        </div>
      </dialog>
    </div>
  );
}

function setKey(keys: KeyState, name: string, down: boolean): boolean {
  if (name === "w") keys.w = down;
  else if (name === "a") keys.a = down;
  else if (name === "s") keys.s = down;
  else if (name === "d") keys.d = down;
  else if (name === "arrowup") keys.up = down;
  else if (name === "arrowdown") keys.down = down;
  else if (name === "arrowleft") keys.left = down;
  else if (name === "arrowright") keys.right = down;
  else return false;
  return true;
}

function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable;
}

function lineFromRow(row: {
  id: number | string;
  user_id: string;
  author_name: string;
  body: string;
  created_at: string;
}): Line {
  return {
    id: String(row.id),
    userId: row.user_id,
    name: row.author_name || "Listener",
    body: row.body,
    createdAt: row.created_at,
  };
}

function lineFromUnknown(row: Record<string, unknown>): Line {
  return {
    id: String(row.id ?? crypto.randomUUID()),
    userId: typeof row.user_id === "string" ? row.user_id : "",
    name: typeof row.author_name === "string" ? row.author_name : "Listener",
    body: typeof row.body === "string" ? row.body : "",
    createdAt: typeof row.created_at === "string" ? row.created_at : new Date().toISOString(),
  };
}

function appendLine(current: Line[], line: Line): Line[] {
  if (current.some((item) => item.id === line.id)) return current;
  return [...current, line].slice(-80);
}

function personFromPresence(id: string, entry: Record<string, unknown>): RosterPerson {
  const x = typeof entry.x === "number" ? entry.x : 0;
  const z = typeof entry.z === "number" ? entry.z : 0;
  const yaw = typeof entry.yaw === "number" ? entry.yaw : 0;
  return {
    id,
    name: typeof entry.name === "string" ? entry.name : "Listener",
    colorSlot: typeof entry.colorSlot === "number" ? entry.colorSlot : 0,
    silhouette: typeof entry.silhouette === "number" ? entry.silhouette : 0,
    x,
    z,
    yaw,
    tx: x,
    tz: z,
    tyaw: yaw,
  };
}

function presencePayload(profile: HangoutProfile, pose: Pose) {
  return {
    name: profile.name,
    colorSlot: profile.colorSlot,
    silhouette: profile.silhouette,
    x: pose.x,
    z: pose.z,
    yaw: pose.yaw,
  };
}
