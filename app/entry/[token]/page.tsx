"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { Copy, Share2 } from "lucide-react";
import { toast } from "sonner";
import { AccountFields, accountPayload, emptyAccount } from "@/components/account";
import { LinkState, PublicPage, useLink } from "@/components/public-page";
import { Qr } from "@/components/qr";
import { Field, Note, area, copy, input, longTime, panel, place, problem, shortTime } from "@/components/ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field-error";
import { errorField, publicApi, type DisputeTopic, type PublicEntry } from "@/lib/api";
import { WEBSITE_URL } from "@/lib/poster-output";
import { passUrl } from "@/lib/pass";
import { DISPUTE_TOPICS, upiLink } from "@/lib/setup";
import { cupPath, prizeText, rupees } from "@/lib/tournament-setup";

type Send = (path: string, method: "POST" | "PUT", body: unknown, done: string) => Promise<Record<string, string> | null>;

/** The captain's page: pay the college, share the passes, open a dispute, get the prize. */
export default function EntryPage() {
  const { token } = useParams<{ token: string }>();
  const { data, setData, error, load } = useLink<PublicEntry>(`/entry/${token}`);
  if (!data) return <LinkState error={error} onRetry={load} />;
  const { event } = data;
  const send: Send = async (path, method, body, done) => {
    try { setData(await publicApi<PublicEntry>(`/entry/${token}${path}`, method, body)); toast.success(done); return null; } catch (cause) { return { [errorField(cause) || "form"]: problem(cause) }; }
  };
  const out = data.status === "canceled";
  const state = event.status === "canceled" ? { tone: "danger" as const, title: "The host canceled this tournament" } : out ? { tone: "danger" as const, title: "This entry was taken out" }
    : data.status === "confirmed" ? { tone: "success" as const, title: "Your team is in" }
    : data.fee && !data.payment_sent_at ? { tone: "warning" as const, title: `Pay ${rupees(data.fee)} to get in` }
    : data.fee ? { tone: "info" as const, title: "The host is checking your payment" } : { tone: "info" as const, title: "Waiting for the host to accept you" };
  return (
    <PublicPage>
      <header>
        <h1 className="narrow break-words text-3xl font-extrabold">{data.team}</h1>
        <p className="mt-1"><a className="font-semibold text-primary hover:underline" href={`${WEBSITE_URL}${cupPath(event.id)}`}>{event.title}</a>, {longTime(event.start_at)}</p>
        <p className="text-sm text-muted-foreground">Hosted by {event.host}, {event.venue_type === "venue" ? event.venue : "online"}. Keep this page private.</p>
      </header>
      <Note tone={state.tone} title={state.title} />
      {data.prize && <Prize data={data} send={send} />}
      {data.pay_to && <Pay data={data} send={send} />}
      {data.passes.length > 0 && <Passes data={data} />}
      <Disputes data={data} send={send} />
    </PublicPage>
  );
}

function Pay({ data, send }: { data: PublicEntry; send: Send }) {
  const to = data.pay_to!;
  const [reference, setReference] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const link = to.upi ? upiLink(to, data.fee, `${data.team} ${data.pay_note}`.slice(0, 50)) : null;
  const row = (label: string, value: string) => (
    <div className="flex items-center justify-between gap-3 py-1.5"><dt className="text-sm text-muted-foreground">{label}</dt><dd className="flex min-w-0 items-center gap-1 text-right font-semibold"><span className="break-all">{value}</span><Button type="button" size="icon-sm" variant="ghost" aria-label={`Copy ${label}`} onClick={() => copy(value, label)}><Copy /></Button></dd></div>
  );
  return (
    <section className={`${panel} space-y-4`}>
      <h2 className="text-xl font-bold">Pay the entry fee to {data.event.host}</h2>
      <div className="grid items-center gap-5 sm:grid-cols-[180px_minmax(0,1fr)]">
        {link && <div className="mx-auto w-full max-w-[180px] rounded-lg border border-border bg-white p-1"><Qr value={link} label={`UPI QR code to pay ${rupees(data.fee)}`} className="block w-full" /></div>}
        <dl className={link ? undefined : "sm:col-span-2"}>{row("Amount", rupees(data.fee))}{row("Name", to.name)}{to.upi && row("UPI ID", to.upi)}{to.account && row("Account", to.account)}{to.ifsc && row("IFSC", to.ifsc)}{row("Note", data.pay_note)}</dl>
      </div>
      {link && <Button asChild size="lg" className="w-full sm:hidden"><a href={link}>Open my UPI app</a></Button>}
      <p className="text-sm text-muted-foreground">The money goes straight to {data.event.host}. Hash does not receive it and cannot return it.</p>
      <form className="space-y-3 border-t border-border pt-4" onSubmit={async (e) => { e.preventDefault(); const bad = await send("/paid", "POST", { reference }, "Sent to the host"); setErrors(bad || {}); if (!bad) setReference(""); }}>
        {data.payment_sent_at && <p className="text-sm">You sent the number <strong>{data.payment_reference}</strong> on {shortTime(data.payment_sent_at)}. Send another one only to correct it.</p>}
        <Field id="p-ref" label="UPI or bank reference number (UTR)" hint="Your payment app shows it after you pay." error={errors.reference || errors.form}>{(p) => <input {...p} className={input} maxLength={40} autoComplete="off" value={reference} onChange={(e) => { setReference(e.target.value); setErrors({}); }} />}</Field>
        <Button type="submit" variant={data.payment_sent_at ? "outline" : "default"} disabled={reference.trim().length < 8}>{data.payment_sent_at ? "Correct the number" : "I have paid"}</Button>
      </form>
    </section>
  );
}

function Passes({ data }: { data: PublicEntry }) {
  return (
    <section className={panel}>
      <h2 className="text-xl font-bold">Passes for the gate</h2>
      <p className="mt-1 text-sm text-muted-foreground">Send each player their own pass. Each one works once.</p>
      <ul className="mt-3 divide-y divide-border">
        {data.passes.map((p) => {
          const url = passUrl(p.token), text = `${p.name}, this is your pass for ${data.event.title} (${data.team}): ${url}`;
          return (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <span className="min-w-0"><span className="block break-words font-semibold">{p.name}</span>{p.checked_in_at && <Badge variant="success">Checked in</Badge>}</span>
              <span className="flex gap-1.5">
                <Button asChild size="sm"><a href={url}>Open</a></Button>
                <Button asChild size="sm" variant="outline"><a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer" aria-label={`Send the pass of ${p.name} on WhatsApp`}><Share2 />WhatsApp</a></Button>
                <Button size="icon-sm" variant="ghost" aria-label={`Copy the pass link of ${p.name}`} onClick={() => copy(url, "Pass link")}><Copy /></Button>
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Prize({ data, send }: { data: PublicEntry; send: Send }) {
  const prize = data.prize!;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(emptyAccount);
  const [errors, setErrors] = useState<Record<string, string>>({});
  return (
    <section className={`${panel} space-y-3 border-2 border-go`}>
      <h2 className="narrow text-2xl font-extrabold">{place(prize.rank)} place: you won {prizeText(prize)}</h2>
      {prize.confirmed_at ? <p>You confirmed that the prize arrived.</p>
        : prize.paid_at ? <>
          <p>{data.event.host} marked it as paid on {shortTime(prize.paid_at)}{prize.reference ? `, reference ${prize.reference}` : ""}.</p>
          <Button variant="go" onClick={async () => { const bad = await send("/prize", "PUT", { received: true }, "Thank you"); if (bad) toast.error(Object.values(bad)[0]); }}>We received it</Button>
          <p className="text-sm text-muted-foreground">If nothing arrived, open a dispute about the prize below.</p>
        </>
        : prize.send_to && !editing ? <>
          <p>{data.event.host} sends it to <strong>{prize.send_to.name}, {prize.send_to.to}</strong>.</p>
          <Button variant="outline" onClick={() => setEditing(true)}>Change the account</Button>
        </>
        : (
          <form className="space-y-3" onSubmit={async (e) => { e.preventDefault(); const bad = await send("/prize", "PUT", accountPayload(draft), "Sent to the host"); setErrors(bad || {}); if (!bad) setEditing(false); }}>
            <p>Where should {data.event.host} send it? Only people who pay prizes for the host can see this.</p>
            <AccountFields value={draft} onChange={(v) => { setDraft(v); setErrors({}); }} errors={errors} /><FieldError message={errors.form} />
            <Button type="submit">Send to the host</Button>
          </form>
        )}
    </section>
  );
}

function Disputes({ data, send }: { data: PublicEntry; send: Send }) {
  const [form, setForm] = useState<{ topic: DisputeTopic | ""; body: string; proof_url: string }>({ topic: "", body: "", proof_url: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [reason, setReason] = useState<Record<string, string>>({});
  const over = Boolean(data.dispute_until && Date.parse(data.dispute_until) < Date.now());
  const closed = data.status === "canceled" || data.event.status === "canceled";
  const topics = DISPUTE_TOPICS.filter(([id]) => !over || id === "prize" || id === "payment");
  if (closed && !data.disputes.length) return null;
  return (
    <section className={`${panel} space-y-4`}>
      <h2 className="text-xl font-bold">Disputes</h2>
      {data.disputes.map((d) => (
        <article key={d.id} className="space-y-2 rounded-lg border border-border p-3.5 text-sm">
          <div className="flex flex-wrap items-center gap-2"><strong>{DISPUTE_TOPICS.find(([id]) => id === d.topic)?.[1]}</strong><Badge variant={d.status === "open" || d.status === "escalated" ? "warning" : "neutral"}>{{ open: "Waiting for the host", decided: "Decided", escalated: "With Hash", closed: "Closed" }[d.status]}</Badge></div>
          <p className="whitespace-pre-wrap break-words">{d.body}</p>
          {d.decision && <p className="whitespace-pre-wrap break-words border-l-[3px] border-primary pl-3"><strong>Decision of the host:</strong> {d.decision}</p>}
          {d.appeal && <p className="break-words"><strong>Your complaint to Hash:</strong> {d.appeal}</p>}
          {d.final_decision && <p className="whitespace-pre-wrap break-words border-l-[3px] border-primary pl-3"><strong>Answer from Hash:</strong> {d.final_decision}</p>}
          {d.status === "decided" && !closed && (!over || d.topic === "prize" || d.topic === "payment") && (
            <details><summary className="font-semibold text-primary">The host broke the rules</summary>
              <form className="mt-2 space-y-2" onSubmit={async (e) => { e.preventDefault(); const bad = await send(`/disputes/${d.id}/escalate`, "POST", { reason: reason[d.id] }, "Sent to Hash"); if (bad) toast.error(Object.values(bad)[0]); }}>
                <p>The decision of the host stands. Hash checks how the host behaved and can warn or suspend it, but does not change results.</p>
                <textarea aria-label="What the host did wrong" rows={3} maxLength={1500} className={area} value={reason[d.id] || ""} onChange={(e) => setReason({ ...reason, [d.id]: e.target.value })} />
                <Button type="submit" size="sm" variant="outline">Complain to Hash</Button>
              </form>
            </details>
          )}
        </article>
      ))}
      {!closed && (
        <details>
          <summary className="font-semibold text-primary">Open a dispute</summary>
          <form className="mt-3 space-y-3" onSubmit={async (e) => { e.preventDefault(); const bad = await send("/disputes", "POST", form, "Sent to the host"); setErrors(bad || {}); if (!bad) setForm({ topic: "", body: "", proof_url: "" }); }}>
            <p className="text-sm text-muted-foreground">{over ? "The time for disputes about results is over. You can still write about a prize or payment." : data.dispute_until ? `You can dispute the result until ${shortTime(data.dispute_until)}.` : "The host reads it and decides."}</p>
            <Field id="x-topic" label="What is it about?" error={errors.topic}>{(p) => <select {...p} className={input} value={form.topic} onChange={(e) => setForm({ ...form, topic: e.target.value as DisputeTopic })}><option value="">Choose</option>{topics.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select>}</Field>
            <Field id="x-body" label="What happened?" error={errors.body}>{(p) => <textarea {...p} rows={4} maxLength={1500} className={area} placeholder="Match, time and what went wrong" value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} />}</Field>
            <Field id="x-proof" label="Link to a video or screenshot (optional)" error={errors.proof_url}>{(p) => <input {...p} inputMode="url" maxLength={500} className={input} value={form.proof_url} onChange={(e) => setForm({ ...form, proof_url: e.target.value })} />}</Field>
            <FieldError message={errors.form} />
            <Button type="submit" disabled={!form.topic || form.body.trim().length < 5}>Send to the host</Button>
          </form>
        </details>
      )}
    </section>
  );
}
