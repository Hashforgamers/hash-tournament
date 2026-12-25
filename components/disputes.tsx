"use client";

import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { useHost } from "@/components/shell";
import type { PanelProps } from "@/components/teams";
import { Empty, Field, area, shortTime } from "@/components/ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { hostApi, type Dispute } from "@/lib/api";
import { DISPUTE_TOPICS, safeLink } from "@/lib/setup";

const STATE = { open: ["Decide this", "warning"], decided: ["Decided", "neutral"], escalated: ["Team complained to Hash", "danger"], closed: ["Closed by Hash", "neutral"] } as const;

export function DisputesPanel({ detail, run, busy, base }: PanelProps) {
  const { can, me } = useHost();
  if (!detail.disputes.length) return <Empty>No disputes. Teams can open one from their entry page until {me.rules.dispute_days} days after the results.</Empty>;
  return (
    <div className="grid items-start gap-x-10 gap-y-6 lg:grid-cols-2 2xl:grid-cols-3">
      {detail.disputes.map((d) => (
        <DisputeCard key={d.id} dispute={d} busy={!!busy} canDecide={can("disputes")} onDecide={(decision) => run("dispute", () => hostApi(`${base}/disputes/${d.id}`, "POST", { decision }), "Decision sent to the team")} />
      ))}
    </div>
  );
}

function DisputeCard({ dispute: d, busy, canDecide, onDecide }: { dispute: Dispute; busy: boolean; canDecide: boolean; onDecide: (decision: string) => Promise<boolean> }) {
  const [text, setText] = useState("");
  const [label, tone] = STATE[d.status];
  return (
    <article className="space-y-3 border-t border-border pt-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div><h3 className="break-words text-lg font-semibold">{d.team}</h3><p className="text-sm text-muted-foreground">{DISPUTE_TOPICS.find(([id]) => id === d.topic)?.[1]}, {shortTime(d.created_at)}</p></div><Badge variant={tone}>{label}</Badge>
      </div>
      <p className="whitespace-pre-wrap break-words text-sm">{d.body}</p>
      {safeLink(d.proof_url) && <a className="inline-flex min-h-9 items-center gap-1.5 text-sm font-semibold text-primary hover:underline" href={safeLink(d.proof_url)!} target="_blank" rel="noopener noreferrer nofollow">Open the proof<ExternalLink className="h-4 w-4" /></a>}
      {d.decision && <p className="whitespace-pre-wrap break-words border-l-[3px] border-primary pl-3 text-sm"><strong>{d.decided_by || "Host"}:</strong> {d.decision}</p>}
      {d.appeal && <p className="break-words text-sm"><strong>Complaint to Hash:</strong> {d.appeal}</p>}
      {d.final_decision && <p className="whitespace-pre-wrap break-words border-l-[3px] border-primary pl-3 text-sm"><strong>Hash:</strong> {d.final_decision}</p>}
      {d.status === "open" && canDecide && (
        <form className="space-y-2" onSubmit={async (e) => { e.preventDefault(); await onDecide(text.trim()); }}>
          <Field id={`d-${d.id}`} label="Your decision" hint="The team reads this. You cannot change it later. If a result is wrong, correct it first.">{(p) => <textarea {...p} rows={3} maxLength={1500} className={area} value={text} onChange={(e) => setText(e.target.value)} />}</Field>
          <Button type="submit" disabled={busy || text.trim().length < 5}>Send decision</Button>
        </form>
      )}
    </article>
  );
}
