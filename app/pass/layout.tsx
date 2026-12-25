import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Your player pass", description: "Show this pass at the gate of the tournament.",
  openGraph: { title: "Your player pass", description: "Show this pass at the gate of the tournament.", siteName: "Hash Tournaments", images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "Hash Tournaments" }] },
};

export default function PassLayout({ children }: { children: React.ReactNode }) {
  return children;
}
