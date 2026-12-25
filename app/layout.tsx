import type { Metadata, Viewport } from "next";
import { Providers } from "@/components/providers";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Hash Tournaments", template: "%s | Hash Tournaments" },
  description: "Run your esports tournaments with Hash for Gamers.",
  icons: { icon: "/favicon.ico", apple: "/apple-touch-icon.png" },
  robots: { index: false, follow: false }, // a private workspace; the public pages are on the website
};
export const viewport: Viewport = { themeColor: "#0b0d12" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="bg-background text-foreground"><Providers>{children}</Providers></body>
    </html>
  );
}
