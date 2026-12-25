import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "College approval", description: "Approve or decline a tournament host for your college.",
  openGraph: { title: "College approval", description: "Approve or decline a tournament host for your college.", siteName: "Hash Tournaments", images: [{ url: "/og.jpg", width: 1200, height: 630, alt: "Hash Tournaments" }] },
};

export default function ApprovalLayout({ children }: { children: React.ReactNode }) {
  return children;
}
