import type { Metadata } from "next";

const title = "Host an esports tournament: sign in or apply";
const description = "Sign in to Hash Tournaments or apply as a host. Colleges, clubs and esports teams take entries, scan passes, run brackets and publish results in one place.";
export const metadata: Metadata = {
  title: { absolute: `${title} | Hash Tournaments` }, description, alternates: { canonical: "/login" }, robots: { index: true, follow: true },
  openGraph: { type: "website", siteName: "Hash Tournaments", locale: "en_IN", url: "/login", title, description, images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "Hash Tournaments: your cup, one desk" }] },
};

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return children;
}
