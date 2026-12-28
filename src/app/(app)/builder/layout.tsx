import type { Metadata } from "next";
import type { ReactNode } from "react";

const BUILDER_TITLE =
  "Earthlings Music Metadata Builder - Powered by SpaceBar.Music";
const BUILDER_DESCRIPTION =
  "Earthlings Music Metadata Builder, powered by SpaceBar.Music. Create production-ready NFT metadata for Ethereum, Solana, the XRP Ledger, and more. Client-side, no backend, no accounts.";

export const metadata: Metadata = {
  title: { absolute: BUILDER_TITLE },
  description: BUILDER_DESCRIPTION,
  applicationName: BUILDER_TITLE,
  alternates: {
    canonical: "/builder",
  },
  openGraph: {
    title: BUILDER_TITLE,
    description: BUILDER_DESCRIPTION,
    url: "/builder",
    siteName: "Earthlings Music Metadata Builder",
  },
  twitter: {
    card: "summary_large_image",
    title: BUILDER_TITLE,
    description: BUILDER_DESCRIPTION,
    site: "@musicearthlings",
  },
};

export default function BuilderLayout({ children }: { children: ReactNode }) {
  return children;
}
