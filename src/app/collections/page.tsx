import { CollectionsPage } from "@/components/landing/collections-page";
import type { Metadata } from "next";

const TITLE = "The Collections · Earthlings Music";
const DESCRIPTION =
  "Music and characters from the Earthlings, all in one place. Afterlife OG and the instrumental companion.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: {
    canonical: "/collections",
  },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    type: "website",
    url: "/collections",
    siteName: "Earthlings Music",
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    site: "@musicearthlings",
  },
};

export default function Page() {
  return <CollectionsPage />;
}
