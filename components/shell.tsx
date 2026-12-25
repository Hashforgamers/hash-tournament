"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BadgeCheck, Building2, LogOut, ReceiptIndianRupee, Trophy, Users } from "lucide-react";
import { Brand } from "@/components/brand";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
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
  { href: "/", label: "Tournaments", short: "Events", icon: Trophy, needs: null },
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
        {error ? <><p role="alert" className="text-sm text-red-300">{error}</p><Button variant="outline" onClick={load}>Try again</Button></> : <HashLoader label="Opening your desk…" />}
      </div>
    );
  }
  const { organizer, member } = me;
  const can = (what: Can) => member.can.includes(what);
  const status = STATUS[organizer.status];
  const name = organizer.name || "New host";
  const nav = NAV.filter((n) => !n.needs || can(n.needs));
  const on = (href: string) => (href === "/" ? path === "/" || path.startsWith("/tournaments") : path === href);
  const signOut = () => { clearHostToken(); router.replace("/login"); };
  return (
    <Context.Provider value={{ me, setMe, reload: load, can }}>
      <div className="min-h-dvh">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-white focus:px-4 focus:py-2 focus:text-black">Skip to content</a>
        <header className="no-print sticky top-0 z-30 border-b border-white/10 bg-black/85 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-6 px-4 sm:px-6 lg:h-20 lg:px-8">
            <Link href="/" aria-label="Hash Tournaments, all tournaments" className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><Brand /></Link>
            {nav.length > 1 && <nav aria-label="Desk" className="hidden items-center gap-4 lg:flex xl:gap-6 2xl:gap-9">
              {nav.map(({ href, label }) => (
                <Link key={href} href={href} aria-current={on(href) ? "page" : undefined}
                  className={cn("font-tech whitespace-nowrap border-b-2 py-2 lg:tracking-[0.05em] xl:tracking-[0.16em] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary", on(href) ? "border-primary text-white" : "border-transparent text-white/70 hover:text-white")}>
                  {label}
                </Link>
              ))}
            </nav>}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button type="button" aria-label="Account" className="flex shrink-0 items-center gap-2 rounded-full border border-white/25 py-1.5 pl-1.5 pr-1.5 text-sm font-semibold hover:border-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:pr-4 lg:pr-1.5 xl:pr-4">
                  <span aria-hidden className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white font-bold text-black">{name[0].toUpperCase()}</span>
                  <span className="hidden max-w-[180px] truncate sm:block lg:hidden xl:block">{name}</span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64">
                <div className="space-y-1.5 px-2 py-2 text-sm">
                  <p className="break-words font-semibold">{name}</p>
                  <p className="break-words text-xs text-muted-foreground">{member.name || member.email}</p>
                  <Badge variant={status.tone}>{status.label}</Badge>
                </div>
                <DropdownMenuItem onSelect={signOut}><LogOut />Sign out</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>
        <main id="main" className="mx-auto max-w-[1600px] space-y-6 px-4 pb-28 pt-6 sm:px-6 lg:px-8 lg:pb-16 lg:pt-10">
          {organizer.status === "suspended" && (
            <Note tone="danger" title="Hash has suspended this account">
              {organizer.review_note || "Contact Hash support."} You can still see everything, cancel tournaments and mark prizes as paid.
            </Note>
          )}
          {children}
        </main>

        {nav.length > 1 && <nav aria-label="Desk" className="no-print safe-bottom fixed inset-x-0 bottom-0 z-30 flex border-t border-white/10 bg-black/95 backdrop-blur-md lg:hidden">
          {nav.map(({ href, short, label, icon: Icon }) => (
            <Link key={href} href={href} aria-label={label} aria-current={on(href) ? "page" : undefined}
              className={cn("flex min-h-[58px] flex-1 flex-col items-center justify-center gap-0.5 border-t-[3px] text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary", on(href) ? "border-primary text-white" : "border-transparent text-muted-foreground")}>
              <Icon className="h-5 w-5" />{short}
            </Link>
          ))}
        </nav>}
      </div>
    </Context.Provider>
  );
}
