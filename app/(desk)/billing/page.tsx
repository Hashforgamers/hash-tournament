"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { useHost } from "@/components/shell";
import { Empty, day, panel, problem } from "@/components/ui";
import { Badge } from "@/components/ui/badge";
import { HashLoader } from "@/components/ui/hash-loader";
import { hostApi, type HashPayment } from "@/lib/api";
import { rupees } from "@/lib/tournament-setup";

const cell = "px-3 py-2.5 text-right tabular-nums";

export default function BillingPage() {
  const { me: { rules, organizer }, can } = useHost();
  const [rows, setRows] = useState<HashPayment[] | null>(null);
  const [error, setError] = useState("");
  const allowed = can("fees");
  useEffect(() => { if (allowed) hostApi<HashPayment[]>("/billing").then(setRows, (cause) => setError(problem(cause))); }, [allowed]);
  if (!allowed) return <Empty>Your role cannot see fees.</Empty>;
  const free = organizer.fee_free;
  return (
    <>
      <PageHeader title="Fees to Hash" description="You only pay Hash for the software. Entry fees, sponsor money and prizes stay between you, the players and your sponsors." />
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <section className={panel}>
          <h2 className="text-lg font-bold">Platform fee for each tournament</h2>
          <p className="mt-1 text-sm text-muted-foreground">{free ? "Hash waived all fees for you." : "Paid once, before you publish. GST included."}</p>
          {!free && (
            <table className="mt-3 w-full text-sm">
              <thead className="border-b border-border text-muted-foreground"><tr><th className="py-2 text-left font-semibold">Size</th><th className={`${cell} font-semibold`}>Free entry</th>{organizer.kind === "college" && <th className={`${cell} font-semibold`}>Paid entry</th>}</tr></thead>
              <tbody className="divide-y divide-border">{rules.platform_fees.map((b) => <tr key={b.teams}><td className="py-2.5">Up to {b.teams} teams</td><td className={cell}>{b.free ? rupees(b.free) : "Free"}</td>{organizer.kind === "college" && <td className={cell}>{b.paid ? rupees(b.paid) : "Free"}</td>}</tr>)}</tbody>
            </table>
          )}
        </section>
        <section className={panel}>
          <h2 className="text-lg font-bold">What you paid</h2>
          {error ? <p role="alert" className="mt-2 text-sm text-red-700">{error}</p> : !rows ? <HashLoader label="Loading…" /> : !rows.length ? <p className="mt-2 text-sm text-muted-foreground">Nothing yet.</p> : (
            <ul className="mt-2 divide-y divide-border">
              {rows.map((r) => (
                <li key={r.id} className="flex items-start justify-between gap-4 py-3 text-sm">
                  <span className="min-w-0"><span className="block break-words font-semibold">{r.description}</span><span className="break-all text-xs text-muted-foreground">{r.paid_at && day(r.paid_at)}{r.payment_id && `, payment ${r.payment_id}`}</span></span>
                  <span className="shrink-0 text-right font-bold tabular-nums">{rupees(r.amount)}{r.status !== "paid" && <Badge variant="warning" className="ml-2">{r.status === "refunded" ? "Sent back" : "Being sent back"}</Badge>}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
