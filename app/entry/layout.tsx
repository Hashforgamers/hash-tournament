import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Your team entry", description: "Pay the host, share the passes, write to the host and get your prize.",
  openGraph: { title: "Your team entry", description: "Pay the host, share the passes, write to the host and get your prize.", siteName: "Hash Tournaments", images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "Hash Tournaments" }] },
};

export default function EntryLayout({ children }: { children: React.ReactNode }) {
  return children;
}
