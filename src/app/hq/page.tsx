import { HqRoot } from "@/components/hq/hq-root";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { absolute: "HQ · Earthlings Music" },
  description: "A late-night listening room. Closed beta.",
  applicationName: "Earthlings HQ",
  robots: { index: false, follow: false },
  alternates: { canonical: "/hq" },
  openGraph: {
    title: "HQ · Earthlings Music",
    description: "A late-night listening room. Closed beta.",
    url: "/hq",
  },
  twitter: {
    card: "summary",
    title: "HQ · Earthlings Music",
    description: "A late-night listening room. Closed beta.",
  },
};

export default function HqPage() {
  return <HqRoot />;
}
