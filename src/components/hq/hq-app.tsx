"use client";

import { HqGate } from "@/components/hq/hq-gate";
import { HqRoom } from "@/components/hq/hq-room";
import { getHangoutClient, hangoutPreviewEnabled } from "@/lib/hq/client";
import { doorFromProfile, type HangoutProfile } from "@/lib/hq/profile";
import { useCallback, useEffect, useMemo, useState } from "react";

type Phase =
  | { kind: "checking" }
  | { kind: "unconfigured" }
  | { kind: "signed-out" }
  | { kind: "closed" }
  | { kind: "kicked" }
  | { kind: "locked" }
  | { kind: "room"; profile: HangoutProfile; preview: boolean };

const PREVIEW_PROFILE: HangoutProfile = {
  userId: "preview",
  name: "You",
  admin: false,
  colorSlot: 0,
  silhouette: 0,
  mutedUntil: null,
  kickedUntil: null,
  locked: false,
  lockedAt: null,
  admittedAt: null,
  lastSeen: null,
  allowed: true,
};

export function HqApp() {
  const client = useMemo(() => getHangoutClient(), []);
  const preview = hangoutPreviewEnabled();
  const [phase, setPhase] = useState<Phase>({ kind: "checking" });

  const refresh = useCallback(async () => {
    if (preview) {
      setPhase({ kind: "room", profile: PREVIEW_PROFILE, preview: true });
      return;
    }
    if (!client) {
      setPhase({ kind: "unconfigured" });
      return;
    }
    const { data } = await client.auth.getSession();
    if (!data.session) {
      setPhase({ kind: "signed-out" });
      return;
    }
    const { data: me, error } = await client.rpc("hangout_me");
    if (error) {
      setPhase({ kind: "closed" });
      return;
    }
    const door = doorFromProfile(me);
    if (door.status === "open") setPhase({ kind: "room", profile: door.profile, preview: false });
    else if (door.status === "locked") setPhase({ kind: "locked" });
    else if (door.status === "kicked") setPhase({ kind: "kicked" });
    else if (door.status === "closed") setPhase({ kind: "closed" });
    else setPhase({ kind: "signed-out" });
  }, [client, preview]);

  useEffect(() => {
    void refresh();
    if (!client || preview) return;
    const { data } = client.auth.onAuthStateChange(() => {
      void refresh();
    });
    return () => data.subscription.unsubscribe();
  }, [client, preview, refresh]);

  const onRejected = useCallback((status: "kicked" | "locked" | "closed") => {
    setPhase({ kind: status });
  }, []);

  if (phase.kind === "room") {
    return (
      <HqRoom
        client={client}
        profile={phase.profile}
        preview={phase.preview}
        onLeave={() => setPhase(preview ? { kind: "room", profile: PREVIEW_PROFILE, preview: true } : { kind: "signed-out" })}
        onRejected={onRejected}
      />
    );
  }

  return (
    <HqGate
      client={client}
      status={phase.kind}
      onSignedIn={() => {
        void refresh();
      }}
    />
  );
}
