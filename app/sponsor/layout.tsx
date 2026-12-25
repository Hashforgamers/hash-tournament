import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sponsor offer", description: "What you get as a sponsor of this tournament.",
  openGraph: { title: "Sponsor offer", description: "What you get as a sponsor of this tournament.", siteName: "Hash Tournaments", images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "Hash Tournaments" }] },
};

export default function SponsorLayout({ children }: { children: React.ReactNode }) {
  return children;
}
