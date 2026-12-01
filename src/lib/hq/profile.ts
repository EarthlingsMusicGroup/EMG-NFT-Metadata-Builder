export type HangoutProfile = {
  userId: string;
  name: string;
  admin: boolean;
  colorSlot: number;
  silhouette: number;
  mutedUntil: string | null;
  kickedUntil: string | null;
  locked: boolean;
  lockedAt: string | null;
  admittedAt: string | null;
  lastSeen: string | null;
  allowed: boolean;
};

export type Door =
  | { status: "signed-out" }
  | { status: "closed" }
  | { status: "kicked" }
  | { status: "locked"; profile: HangoutProfile }
  | { status: "open"; profile: HangoutProfile };

export function doorFromProfile(value: unknown, now = Date.now()): Door {
  if (!value || typeof value !== "object") return { status: "signed-out" };
  const row = value as Record<string, unknown>;
  if (row.signed_in !== true) return { status: "signed-out" };
  const profile = readProfile(row);
  if (!profile.allowed) {
    if (profile.kickedUntil && Date.parse(profile.kickedUntil) > now) return { status: "kicked" };
    return { status: "closed" };
  }
  if (profile.locked && !profile.admin && !holdsSeat(profile, now)) {
    return { status: "locked", profile };
  }
  return { status: "open", profile };
}

export function isMuted(until: string | null, now = Date.now()): boolean {
  if (!until) return false;
  return Date.parse(until) > now;
}

function readProfile(row: Record<string, unknown>): HangoutProfile {
  return {
    userId: typeof row.user_id === "string" ? row.user_id : "",
    name: typeof row.display_name === "string" && row.display_name.trim() ? row.display_name.trim() : "Listener",
    admin: row.admin === true,
    colorSlot: clampInt(row.color_slot, 0, 7),
    silhouette: clampInt(row.silhouette, 0, 2),
    mutedUntil: typeof row.muted_until === "string" ? row.muted_until : null,
    kickedUntil: typeof row.kicked_until === "string" ? row.kicked_until : null,
    locked: row.locked === true,
    lockedAt: typeof row.locked_at === "string" ? row.locked_at : null,
    admittedAt: typeof row.admitted_at === "string" ? row.admitted_at : null,
    lastSeen: typeof row.last_seen === "string" ? row.last_seen : null,
    allowed: row.allowed === true,
  };
}

function holdsSeat(profile: HangoutProfile, now: number): boolean {
  if (!profile.admittedAt || !profile.lockedAt || !profile.lastSeen) return false;
  const admitted = Date.parse(profile.admittedAt);
  const locked = Date.parse(profile.lockedAt);
  const seen = Date.parse(profile.lastSeen);
  if (!Number.isFinite(admitted) || !Number.isFinite(locked) || !Number.isFinite(seen)) return false;
  return admitted <= locked && now - seen < 2 * 60 * 1000;
}

function clampInt(value: unknown, min: number, max: number): number {
  const number = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(number)) return min;
  return Math.min(max, Math.max(min, Math.round(number)));
}

export function explainHangoutError(error: { message?: string } | null): string {
  const message = error?.message ?? "";
  if (message.includes("listening room list is full")) return "The list is full.";
  if (message.includes("Slow down")) return "Slow down a little.";
  if (message.includes("No account uses that email")) return "No account uses that email yet.";
  if (message.includes("already on the list")) return "That account is already on the list.";
  if (message.includes("1 to 32")) return "Use a name of 1 to 32 characters.";
  if (message.includes("not allowed") || message.toLowerCase().includes("row-level security")) {
    return "You can't do that from this account.";
  }
  return "That didn't work. Try again.";
}
