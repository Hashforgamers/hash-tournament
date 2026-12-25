"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ExternalLink, MoreHorizontal, Pencil, ScanLine } from "lucide-react";
import { confirmDialog } from "@/components/confirm-dialog";
import { DisputesPanel } from "@/components/disputes";
import { GroupsPanel } from "@/components/groups";
import { KnockoutPanel } from "@/components/knockout";
import { PrizesPanel } from "@/components/prizes";
import { PayFee } from "@/components/pay-fee";
import { RunSheet } from "@/components/run-sheet";
import { useHost } from "@/components/shell";
import { SponsorsPanel } from "@/components/sponsors";
import { TeamsPanel } from "@/components/teams";
import { Empty, area, caption, longTime, problem, useRun } from "@/components/ui";
import { UpdatesPanel } from "@/components/updates";
import { PageHeader } from "@/components/page-header";
import { SectionTabs } from "@/components/section-tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { HashLoader } from "@/components/ui/hash-loader";
import { WEBSITE_URL } from "@/lib/poster-output";
import { hostApi, type HostDetail } from "@/lib/api";
import { hostNextStep, runSheet, type HostTab } from "@/lib/setup";
import { STATUS_LABEL, STATUS_TONE, cupPath, gameLabel, prizeText, rupees } from "@/lib/tournament-setup";
import { cn } from "@/lib/utils";

const REFRESH_MS = 20_000;
const TABS: HostTab[] = ["teams", "play", "results", "disputes", "sponsors", "updates"];

export default function RunTournament() {
  const router = useRouter();
  const id = useParams().id as string;
  const base = `/tournaments/${id}`;
  const { me, can } = useHost();
  const [detail, setDetail] = useState<HostDetail | null>(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<HostTab | null>(null);
  const [canceling, setCanceling] = useState(false);
  const latest = useRef(0);

  const load = useCallback(async () => {
    const turn = ++latest.current;
    try {
      const next = await hostApi<HostDetail>(base);
      if (turn === latest.current) { setDetail(next); setError(""); } // an older answer never replaces a newer one
    } catch (cause) { if (turn === latest.current) setError(problem(cause)); }
  }, [base]);
  const { run, busy } = useRun(load);

  useEffect(() => {
    void load();
    const wanted = new URLSearchParams(window.location.search).get("tab") as HostTab;
    if (TABS.includes(wanted)) setTab(wanted);
    // Teams enter and send results while the host watches this page.
    const timer = setInterval(() => { if (!document.hidden) void load(); }, REFRESH_MS);
    return () => clearInterval(timer);
  }, [load]);

  if (!can("view")) return <Empty>Your role only opens the gate. <Link className="font-semibold text-primary hover:underline" href={`/tournaments/${id}/gate`}>Open the gate</Link></Empty>;
  if (!detail) {
    return <div className="flex flex-col items-center gap-3 py-20 text-center">{error ? <><h1 className="font-display text-2xl">This tournament could not open</h1><p role="alert" className="text-sm text-red-300">{error}</p><Button variant="outline" asChild><Link href="/">Back to tournaments</Link></Button></> : <HashLoader label="Opening tournament…" />}</div>;
  }
  const { event, registrations, winners } = detail;
  const active = registrations.filter((r) => r.status !== "canceled");
  const waiting = active.filter((r) => r.status === "pending").length;
  const points = event.format === "points_table";
  const step = hostNextStep(detail);
  const finished = !step.action && (winners.length > 0 || event.status === "canceled");
  const current = tab || step.tab;
  const editable = can("run") && me.organizer.status !== "suspended";
  const badge = event.status === "published" && detail.matches.length + detail.stages.length ? "ongoing" : event.status;
  const props = { detail, run, busy, base };
  const publish = async () => {
    if (await run("publish", () => hostApi(base, "PATCH", { status: "published" }), "Entries are open")) setTab("updates");
  };

  return (
    <>
      <PageHeader
        title={<span className="flex flex-wrap items-center gap-x-3 gap-y-1"><span className="break-words">{event.title}</span><Badge variant={STATUS_TONE[badge]}>{STATUS_LABEL[badge]}</Badge>{event.visibility === false && <Badge variant="danger">Hidden by Hash</Badge>}</span>}
        description={`${gameLabel(event.game)}, ${longTime(event.start_at)}, ${event.venue_type === "venue" ? event.venue : "online"}. ${event.registration_fee ? `${rupees(event.registration_fee)} entry` : "Free entry"}${event.prize_breakdown?.length ? `, first prize ${prizeText(event.prize_breakdown[0])}` : ""}.`}
        actions={<>
          {can("gate") && ["published", "ongoing"].includes(event.status) && <Button asChild><Link href={`${base}/gate`}><ScanLine />Gate</Link></Button>}
          {event.status !== "draft" && event.visibility !== false && <Button variant="outline" className={can("run") ? "hidden sm:inline-flex" : undefined} asChild><a href={`${WEBSITE_URL}${cupPath(id)}`} target="_blank" rel="noopener noreferrer"><ExternalLink />Public page</a></Button>}
          {editable && event.status !== "canceled" && <Button variant="outline" asChild><Link href={`/tournaments/${id}/edit`}><Pencil />Edit</Link></Button>}
          {can("run") && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild><Button variant="outline" size="icon" aria-label="More"><MoreHorizontal /></Button></DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {event.status !== "draft" && event.visibility !== false && <DropdownMenuItem className="sm:hidden" asChild><a href={`${WEBSITE_URL}${cupPath(id)}`} target="_blank" rel="noopener noreferrer">Open the public page</a></DropdownMenuItem>}
                {editable && <DropdownMenuItem onSelect={async () => {
                  let copy = "";
                  if (await run("copy", async () => { copy = (await hostApi<{ id: string }>(`${base}/duplicate`, "POST")).id; }, "Copied as a draft")) router.push(`/tournaments/${copy}/edit`);
                }}>Copy to a new draft</DropdownMenuItem>}
                {event.status === "draft" && !registrations.length ? (
                  <DropdownMenuItem className="text-red-300" onSelect={async () => {
                    if (!(await confirmDialog(`Delete the draft ${event.title}?`))) return;
                    try { await hostApi(base, "DELETE"); router.push("/"); } catch (cause) { setError(problem(cause)); }
                  }}>Delete draft</DropdownMenuItem>
                ) : event.status !== "canceled" && !winners.length && <DropdownMenuItem className="text-red-300" onSelect={() => setCanceling(true)}>Cancel tournament</DropdownMenuItem>}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </>} />

      {error && <p role="alert" className="text-sm font-medium text-amber-200">{error} The page may be out of date.</p>}
      <RunSheet steps={runSheet(detail)} onOpen={setTab} />
      <section aria-label="Next step" className={cn("flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-xl px-5 py-4 sm:px-6", finished ? "border border-border bg-card" : "brand-gradient text-black")}>
        <div className="min-w-0 flex-1 basis-64"><h2 className="font-display text-2xl">{step.title}</h2><p className="mt-0.5 text-sm font-medium">{step.hint}</p></div>
        {step.action === "publish" ? editable && me.organizer.status === "verified" && (detail.platform.due
          ? can("fees") && <PayFee path={`${base}/platform-fee`} amount={detail.platform.due} label="Pay platform fee" onDone={load} disabled={!!busy} />
          : <Button variant="dark" disabled={!!busy} onClick={publish}>Publish and open entries</Button>)
          : step.action && step.tab !== current && <Button variant="dark" onClick={() => setTab(step.tab)}>{step.action}</Button>}
      </section>

      <SectionTabs<HostTab> label="Tournament" value={current} onChange={setTab} tabs={[
        { id: "teams", label: "Teams", badge: waiting || active.length, badgeTone: waiting ? "warn" : "default" },
        { id: "play", label: points ? "Groups" : "Bracket", badge: detail.matches.filter((m) => m.disputes.length && !m.winner_team_id).length, badgeTone: "warn" },
        { id: "results", label: "Results and prizes" },
        { id: "disputes", label: "Disputes", badge: detail.disputes.filter((d) => d.status === "open").length, badgeTone: "warn" },
        ...(can("sponsors") ? [{ id: "sponsors" as const, label: "Sponsors", badge: detail.sponsors.filter((s) => s.status !== "declined").length }] : []),
        { id: "updates", label: "Share and messages" },
      ]} />

      <div role="tabpanel">
        {current === "teams" && <TeamsPanel {...props} />}
        {current === "play" && (points ? <GroupsPanel {...props} /> : <KnockoutPanel {...props} />)}
        {current === "results" && <PrizesPanel {...props} />}
        {current === "disputes" && <DisputesPanel {...props} />}
        {current === "sponsors" && <SponsorsPanel {...props} />}
        {current === "updates" && <UpdatesPanel {...props} />}
      </div>
      {canceling && <CancelDialog teams={active.length} paid={event.registration_fee ? active.filter((r) => r.payment_status === "paid").length : 0} onClose={() => setCanceling(false)}
        onCancel={async (reason) => { if (await run("cancel", () => hostApi(`${base}/cancel`, "POST", { reason }), "Tournament canceled")) { setCanceling(false); setTab("teams"); } }} />}
    </>
  );
}

function CancelDialog({ teams, paid, onClose, onCancel }: { teams: number; paid: number; onClose: () => void; onCancel: (reason: string) => Promise<void> }) {
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-w-md" aria-describedby={undefined}>
        <DialogHeader><DialogTitle>Cancel this tournament?</DialogTitle></DialogHeader>
        <form className="space-y-3" onSubmit={async (e) => { e.preventDefault(); setSaving(true); await onCancel(reason); setSaving(false); }}>
          <p className="text-sm text-muted-foreground">{teams ? `${teams} ${teams === 1 ? "team" : "teams"} will be told.` : "No team has entered yet."} You cannot open it again.{paid ? ` ${paid} paid you: return their fee and mark it under Teams.` : ""}</p>
          <div><label htmlFor="cancel-reason" className={caption}>Reason the teams see (optional)</label><textarea id="cancel-reason" rows={2} maxLength={500} className={area} value={reason} onChange={(e) => setReason(e.target.value)} /></div>
          <DialogFooter><Button type="button" variant="outline" onClick={onClose}>Keep it</Button><Button type="submit" variant="destructive" disabled={saving}>{saving ? "Canceling…" : "Cancel tournament"}</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
