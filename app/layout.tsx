import type { Metadata, Viewport } from "next";
import { Providers } from "@/components/providers";
import "./globals.css";

const description = "Run your esports tournament with Hash: entries, player passes, brackets, points tables, results and prizes in one place.";
export const metadata: Metadata = {
  metadataBase: new URL("https://host.hashforgamers.com"),
  title: { default: "Hash Tournaments", template: "%s | Hash Tournaments" },
  description,
  // What WhatsApp, email and social apps show when somebody shares a link.
  openGraph: { type: "website", siteName: "Hash Tournaments", locale: "en_IN", title: "Hash Tournaments", description, images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "Hash Tournaments: your cup, one desk" }] },
  twitter: { card: "summary_large_image" },
  icons: { icon: "/favicon.ico", apple: "/apple-touch-icon.png" },
  robots: { index: false, follow: false }, // a private workspace; only the sign-in page and the terms are for search
};
export const viewport: Viewport = { themeColor: "#000000" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-background text-foreground"><Providers>{children}</Providers></body>
    </html>
  );
}
