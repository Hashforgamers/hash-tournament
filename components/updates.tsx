"use client";

import { useState } from "react";
import { Send } from "lucide-react";
import { confirmDialog } from "@/components/confirm-dialog";
import { useHost } from "@/components/shell";
import type { PanelProps } from "@/components/teams";
import { Section, area, shortTime } from "@/components/ui";
import { PosterPanel } from "@/components/poster";
import { ShareTab } from "@/components/share";
import { Button } from "@/components/ui/button";
import type { EventItem } from "@/lib/types";
import { hostApi } from "@/lib/api";

/** Everything that goes out: messages to teams, the public link and poster. Below it, who changed what. */
export function UpdatesPanel({ detail, run, busy, base }: PanelProps) {
  const { event, announcements, activity, registrations } = detail;
  const { me, can } = useHost();
  const [body, setBody] = useState("");
  const teams = registrations.filter((r) => r.status !== "canceled").length;
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!(await confirmDialog(`Send this to ${teams} ${teams === 1 ? "team" : "teams"}? It also shows on the public page.`))) return;
    if (await run("announce", () => hostApi(`${base}/announcements`, "POST", { body: body.trim() }), "Message sent")) setBody("");
  };
  return (
    <div className="-mt-5">
      <Section title="Share" hint="The link and QR for players."><ShareTab event={event as unknown as EventItem} host={me.organizer.name} /></Section>
      {event.status !== "draft" && <Section title="Poster" hint="Print it or post it. Your logo and your sponsors are on it."><PosterPanel detail={detail} run={run} busy={busy} base={base} /></Section>}
      {event.status !== "draft" && (
        <Section title="Messages to teams" hint="They also show on the public page.">
          {can("run") && event.status !== "canceled" && (
            <form onSubmit={send} className="space-y-2">
              <textarea aria-label="Message to all teams" rows={2} maxLength={1000} className={area} placeholder="Match 2 starts 15 minutes later" value={body} onChange={(e) => setBody(e.target.value)} />
              <div className="flex items-center justify-between gap-2"><span className="text-xs text-muted-foreground">Everyone can read this. Never put a room password here.</span><Button type="submit" size="sm" disabled={!!busy || !body.trim()}><Send />Send to all teams</Button></div>
            </form>
          )}
          {announcements.length > 0 ? <ul className="divide-y divide-border rounded-lg border border-border">{announcements.map((a) => <li key={a.id} className="px-3 py-2 text-sm"><p className="whitespace-pre-wrap break-words">{a.body}</p><p className="text-xs text-muted-foreground">{shortTime(a.created_at)}</p></li>)}</ul> : <p className="text-xs text-muted-foreground">Nothing sent yet.</p>}
        </Section>
      )}
      {activity.length > 0 && <Section title="Who changed what"><ActivityList rows={activity} /></Section>}
    </div>
  );
}

export function ActivityList({ rows }: { rows: PanelProps["detail"]["activity"] }) {
  const [all, setAll] = useState(false);
  return (
    <>
      <ul className="space-y-2 text-sm">
        {(all ? rows : rows.slice(0, 12)).map((a) => (
          <li key={a.id} className="grid gap-x-6 sm:grid-cols-[130px_minmax(0,1fr)] xl:grid-cols-[130px_minmax(0,1fr)_minmax(0,1.6fr)]">
            <span className="text-xs tabular-nums text-muted-foreground sm:text-sm">{shortTime(a.created_at)}</span><span className="break-words sm:col-start-2 xl:col-start-3 xl:row-start-1">{a.action}</span><span className="break-words text-muted-foreground sm:col-start-2">{a.actor}</span>
          </li>
        ))}
      </ul>
      {!all && rows.length > 12 && <Button type="button" size="sm" variant="outline" onClick={() => setAll(true)}>Show all {rows.length}</Button>}
    </>
  );
}
