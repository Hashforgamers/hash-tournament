"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Plus, ScanLine } from "lucide-react";
import { useHost } from "@/components/shell";
import { Empty, Section, problem, rowPad, rows as list } from "@/components/ui";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { HashLoader } from "@/components/ui/hash-loader";
import { hostApi, type HostEvent } from "@/lib/api";
import { STATUS_LABEL, STATUS_TONE, gameLabel, rupees } from "@/lib/tournament-setup";

const shown = (e: HostEvent) => (e.status === "published" && e.attention?.playing ? "ongoing" : e.status);
const ORDER = ["ongoing", "published", "draft", "completed", "canceled"];

export default function OrganizerHome() {
  const { me, can } = useHost();
  const { organizer } = me;
  const [rows, setRows] = useState<HostEvent[] | null>(null);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    try { setRows(await hostApi<HostEvent[]>("/tournaments")); setError(""); } catch (cause) { setError(problem(cause)); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  const verified = organizer.status === "verified";
  const sorted = [...(rows || [])].sort((a, b) => ORDER.indexOf(shown(a)) - ORDER.indexOf(shown(b))
    || (["completed", "canceled"].includes(a.status) ? -1 : 1) * (Date.parse(a.start_at) - Date.parse(b.start_at)));

  if (!verified && organizer.status !== "suspended" && rows && !rows.length) return <NotVerified />;
  return (
    <>
      <PageHeader title="Tournaments" actions={can("run") && verified && <Button asChild><Link href="/tournaments/new"><Plus />New tournament</Link></Button>} />
      {error ? <div className="flex flex-col items-center gap-3 py-12"><p role="alert" className="text-sm text-red-700">{error}</p><Button variant="outline" onClick={load}>Try again</Button></div>
        : !rows ? <HashLoader label="Loading tournaments…" />
        : !rows.length ? <Empty>No tournaments yet. {can("run") ? "Create your first one. You can save a draft and publish it later." : "They appear here when your team creates one."}</Empty>
        : (
          <ul className={list}>
            {sorted.map((e) => {
              const start = new Date(e.start_at), n = e.entries_count || 0;
              return (
                <li key={e.id} className={`${rowPad} relative flex items-center gap-4 py-3.5 focus-within:bg-muted/60 hover:bg-muted/60 sm:gap-6`}>
                  <div className="flex w-12 shrink-0 flex-col items-center self-start text-center leading-none lg:self-center" aria-hidden>
                    <span className="text-xs font-semibold">{start.toLocaleDateString("en-IN", { month: "short" })}</span><span className="narrow mt-1 text-3xl font-extrabold tabular-nums">{start.getDate()}</span>
                  </div>
                  <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-6 gap-y-2 lg:grid lg:grid-cols-[minmax(0,1fr)_280px_120px_96px]">
                    <div className="min-w-0 flex-1 basis-56">
                      <Link href={can("view") ? `/tournaments/${e.id}` : `/tournaments/${e.id}/gate`} className="narrow break-words text-xl font-bold after:absolute after:inset-0 focus-visible:outline-none">{e.title}</Link>
                      <p className="text-sm text-muted-foreground">{gameLabel(e.game)}, {start.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" })}, {e.venue_type === "venue" ? e.venue : "online"}{e.prize_pool ? `, ${rupees(e.prize_pool)} in prizes` : ""}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant={STATUS_TONE[shown(e)]}>{STATUS_LABEL[shown(e)]}</Badge>
                      {!!e.attention?.disputes && <Badge variant="danger">{e.attention.disputes} disputed</Badge>}
                      {!!e.attention?.pending && <Badge variant="warning">{e.attention.pending} waiting</Badge>}
                      {!!e.attention?.prizes_due && <Badge variant="warning">{e.attention.prizes_due} {e.attention.prizes_due === 1 ? "prize" : "prizes"} to pay</Badge>}
                    </div>
                    <span className="text-sm tabular-nums"><strong className="text-lg">{n}</strong> of {e.capacity_team} teams</span>
                    {can("gate") && ["published", "ongoing"].includes(e.status) && <Button asChild size="sm" variant="outline" className="relative z-10"><Link href={`/tournaments/${e.id}/gate`}><ScanLine />Gate</Link></Button>}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
    </>
  );
}

function NotVerified() {
  const { me: { organizer }, can } = useHost();
  const waiting = organizer.status === "submitted";
  return (
    <>
      <PageHeader title={waiting ? "Hash is checking your application" : organizer.status === "rejected" ? "Hash asked for changes" : "First, get verified"}
        description={waiting ? "You get an email with the answer. After that you can create your first tournament here."
          : organizer.status === "rejected" ? organizer.review_note
          : "Hash checks every host before they can create a tournament, so players find only real ones."}
        actions={can("owner") && <Button asChild size="lg"><Link href="/verification">{waiting ? "See what you sent" : organizer.missing.length ? "Continue verification" : "Check and send"}</Link></Button>} />
      <div>
        {!waiting && <Section title="What you need">
          <ul className="grid gap-x-10 gap-y-4 sm:grid-cols-2 xl:grid-cols-4">
            {[["Your details", "Name, city and one link to your community."], ["PAN card and photo ID", "Hash looks at them once and then deletes the files."],
              ["Approval, for a college", "From a faculty member with an official college email."], ["The verification fee", "You pay it once."]].map(([title, text]) => <li key={title}><p className="font-semibold">{title}</p><p className="text-sm text-muted-foreground">{text}</p></li>)}
          </ul>
        </Section>}
        <Section title="After that">
          <p className="max-w-2xl text-sm">You create tournaments, take entries, scan passes at the gate, enter results and pay prizes, all from here.</p>
          {!can("owner") && <p className="text-sm text-muted-foreground">An owner of your team does the verification.</p>}
        </Section>
      </div>
    </>
  );
}
