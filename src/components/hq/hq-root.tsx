"use client";

import dynamic from "next/dynamic";

import { HqGate } from "@/components/hq/hq-gate";

const HqApp = dynamic(() => import("@/components/hq/hq-app").then((mod) => mod.HqApp), {
  ssr: false,
  loading: () => <HqGate client={null} status="checking" onSignedIn={() => undefined} />,
});

export function HqRoot() {
  return <HqApp />;
}
