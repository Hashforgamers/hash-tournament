"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BadgeCheck, Building2, LogOut, ReceiptIndianRupee, Trophy, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { HashLoader } from "@/components/ui/hash-loader";
import { clearHostToken, hostApi, hostToken, type Can, type HostStatus, type Me } from "@/lib/api";
import { cn } from "@/lib/utils";
import { Note, problem } from "./ui";

const Context = createContext<{ me: Me; setMe: (me: Me) => void; reload: () => Promise<void>; can: (what: Can) => boolean } | null>(null);
export const useHost = () => useContext(Context)!;

export const STATUS: Record<HostStatus, { label: string; tone: "neutral" | "info" | "success" | "warning" | "danger" }> = {
  draft: { label: "Not verified", tone: "neutral" }, submitted: { label: "Being checked", tone: "info" }, verified: { label: "Verified", tone: "success" },
  rejected: { label: "Needs changes", tone: "warning" }, suspended: { label: "Suspended", tone: "danger" },
};
const NAV: { href: string; label: string; short: string; icon: typeof Trophy; needs: Can | null }[] = [
  { href: "/", label: "Tournaments", short: "Play", icon: Trophy, needs: null },
  { href: "/verification", label: "Verification", short: "Verify", icon: BadgeCheck, needs: "owner" },
  { href: "/profile", label: "Organization", short: "Profile", icon: Building2, needs: "view" },
  { href: "/team", label: "Team and roles", short: "Team", icon: Users, needs: "view" },
  { href: "/billing", label: "Fees to Hash", short: "Fees", icon: ReceiptIndianRupee, needs: "fees" },
];

export function OrganizerShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const path = usePathname() || "";
  const [me, setMe] = useState<Me | null>(null);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    setError("");
    try { setMe(await hostApi<Me>("/me")); } catch (cause) { setError(problem(cause)); }
  }, []);
  useEffect(() => { if (hostToken()) void load(); else router.replace("/login"); }, [load, router]);

  if (!me) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 px-4 text-center">
        {error ? <><p role="alert" className="text-sm text-red-700">{error}</p><Button variant="outline" onClick={load}>Try again</Button></> : <HashLoader label="Opening your desk…" />}
      </div>
    );
  }
  const { organizer, member } = me;
  const can = (what: Can) => member.can.includes(what);
  const status = STATUS[organizer.status];
  const nav = NAV.filter((n) => !n.needs || can(n.needs));
  const on = (href: string) => (href === "/" ? path === "/" || path.startsWith("/tournaments") : path === href);
  const signOut = () => { clearHostToken(); router.replace("/login"); };
  return (
    <Context.Provider value={{ me, setMe, reload: load, can }}>
      <div className="lg:grid lg:min-h-dvh lg:grid-cols-[236px_minmax(0,1fr)]">
        <aside className="no-print sticky top-0 hidden h-dvh flex-col bg-rail px-3 py-4 text-white lg:flex">
          <Link href="/" className="flex items-center gap-2.5 rounded-lg px-2 py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-go">
            <Image src="/hash_for_gamer_logo.png" alt="" width={36} height={36} className="rounded-lg" /><span className="narrow text-lg font-bold leading-tight">Hash Tournaments</span>
          </Link>
          <nav aria-label="Desk" className="mt-7 grid gap-1">
            {nav.map(({ href, label, icon: Icon }) => (
              <Link key={href} href={href} aria-current={on(href) ? "page" : undefined}
                className={cn("flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-go", on(href) ? "bg-white text-foreground" : "text-white/85 hover:bg-white/10")}>
                <Icon className="h-[18px] w-[18px]" />{label}
              </Link>
            ))}
          </nav>
          <div className="mt-auto space-y-3 rounded-lg bg-white/10 p-3 text-sm">
            <div><p className="break-words font-semibold">{organizer.name || "New host"}</p><Badge variant={status.tone} className="mt-1">{status.label}</Badge></div>
            <p className="break-words text-xs text-white/80">{member.name || member.email}</p>
            <button type="button" onClick={signOut} className="flex items-center gap-2 text-sm font-semibold hover:underline"><LogOut className="h-4 w-4" />Sign out</button>
          </div>
        </aside>

        <div className="min-w-0">
          <header className="no-print sticky top-0 z-30 flex items-center gap-2.5 bg-rail px-4 py-2 text-white lg:hidden">
            <Link href="/" aria-label="Tournaments"><Image src="/hash_for_gamer_logo.png" alt="" width={32} height={32} className="rounded-md" /></Link>
            <span className="narrow min-w-0 truncate text-base font-bold">{organizer.name || "New host"}</span><Badge variant={status.tone}>{status.label}</Badge>
            <button type="button" aria-label="Sign out" onClick={signOut} className="ml-auto grid h-10 w-10 place-items-center rounded-lg hover:bg-white/10"><LogOut className="h-[18px] w-[18px]" /></button>
          </header>
          <main className="mx-auto max-w-[1180px] space-y-5 px-4 pb-28 pt-5 sm:px-6 lg:px-8 lg:pb-12 lg:pt-8">
            {organizer.status === "suspended" && (
              <Note tone="danger" title="Hash has suspended this account">
                {organizer.review_note || "Contact Hash support."} You can still see everything, cancel tournaments and mark prizes as paid.
              </Note>
            )}
            {children}
          </main>
        </div>

        {nav.length > 1 && <nav aria-label="Desk" className="no-print safe-bottom fixed inset-x-0 bottom-0 z-30 flex border-t border-border bg-card lg:hidden">
          {nav.map(({ href, short, label, icon: Icon }) => (
            <Link key={href} href={href} aria-label={label} aria-current={on(href) ? "page" : undefined}
              className={cn("flex min-h-[58px] flex-1 flex-col items-center justify-center gap-0.5 border-t-[3px] text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary", on(href) ? "border-primary text-primary" : "border-transparent text-muted-foreground")}>
              <Icon className="h-5 w-5" />{short}
            </Link>
          ))}
        </nav>}
      </div>
    </Context.Provider>
  );
}
