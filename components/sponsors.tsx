"use client";

import { useState } from "react";
import { Copy, Mail, Pencil, Plus, X } from "lucide-react";
import { confirmDialog } from "@/components/confirm-dialog";
import { ImagePick } from "@/components/image-pick";
import { useHost } from "@/components/shell";
import type { PanelProps } from "@/components/teams";
import { Empty, Field, copy, input, problem } from "@/components/ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FieldError } from "@/components/ui/field-error";
import { errorField, hostApi, type HostSponsor } from "@/lib/api";
import { safeLink } from "@/lib/setup";
import { rupees } from "@/lib/tournament-setup";
import { sanitizePhoneInput } from "@/lib/validation";

export const SPONSOR_STATUS = { talking: ["Talking", "info"], agreed: ["Agreed", "warning"], paid: ["Paid you", "success"], declined: ["Refused", "neutral"] } as const;

/** Who sponsors the tournament, what they pay and what the host promised. The money goes from the sponsor to the host. */
export function SponsorsPanel({ detail, run, busy, base }: PanelProps) {
  const { can, me } = useHost();
  const [editing, setEditing] = useState<HostSponsor | "new" | null>(null);
  const { sponsors } = detail;
  const edit = can("sponsors") && me.organizer.status !== "suspended";
  const at = (s: HostSponsor) => `${base}/sponsors/${s.id}`;
  const sum = (status: string[]) => sponsors.filter((s) => status.includes(s.status)).reduce((n, s) => n + s.amount, 0);
  if (!can("sponsors")) return <Empty>Your role cannot see sponsors.</Empty>;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm">{sponsors.length ? <><strong>{rupees(sum(["agreed", "paid"]))}</strong> agreed, <strong>{rupees(sum(["paid"]))}</strong> received. Sponsors pay you directly.</> : "Sponsors pay you directly. Hash takes no share."}</p>
        {edit && <Button onClick={() => setEditing("new")}><Plus />Add sponsor</Button>}
      </div>
      {!sponsors.length ? <Empty>No sponsors yet. Add a brand, write what it gets, and send it a page where it can accept.</Empty> : (
        <ul className="grid items-start gap-x-10 gap-y-6 lg:grid-cols-2 2xl:grid-cols-3">
          {sponsors.map((s) => (
            <li key={s.id} className="space-y-3 border-t border-border pt-4">
              <div className="flex items-start gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {s.logo_url && <img loading="lazy" decoding="async" src={s.logo_url} alt="" className="h-12 w-16 shrink-0 object-contain" />}
                <div className="min-w-0 flex-1"><h3 className="break-words text-lg font-semibold">{s.name}</h3><p className="break-words text-sm text-muted-foreground">{[s.contact_name, s.phone, s.email].filter(Boolean).join(", ") || "No contact yet"}</p></div>
                {edit && <span className="flex"><Button size="icon-sm" variant="ghost" aria-label={`Edit ${s.name}`} onClick={() => setEditing(s)}><Pencil /></Button>
                  <Button size="icon-sm" variant="ghost" aria-label={`Remove ${s.name}`} disabled={!!busy} onClick={async () => { if (await confirmDialog(`Remove ${s.name}?`)) void run("sp-rm", () => hostApi(at(s), "DELETE"), "Sponsor removed"); }}><X /></Button></span>}
              </div>
              <div className="flex flex-wrap items-center gap-2"><strong className="text-lg tabular-nums">{s.amount ? rupees(s.amount) : "No money"}</strong><Badge variant={SPONSOR_STATUS[s.status][1]}>{SPONSOR_STATUS[s.status][0]}</Badge>{s.presenter && <Badge variant="premium">Presents the tournament</Badge>}</div>
              {s.promises.length > 0 && (
                <ul className="space-y-1.5" aria-label={`Promised to ${s.name}`}>
                  {s.promises.map((p, i) => (
                    <li key={i}><label className="flex items-start gap-3 text-sm"><input type="checkbox" className="mt-0.5" checked={p.done} disabled={!edit || !!busy}
                      onChange={(e) => run("sp-done", () => hostApi(at(s), "PATCH", { promises: s.promises.map((row, n) => (n === i ? { ...row, done: e.target.checked } : row)) }))} /><span className={p.done ? "text-muted-foreground line-through" : undefined}>{p.text}</span></label></li>
                  ))}
                </ul>
              )}
              {s.note && <p className="break-words text-sm text-muted-foreground">{s.note}</p>}
              {edit && (s.status === "talking" || s.status === "agreed") && (
                <div className="flex flex-wrap gap-2 border-t border-border pt-3">
                  {s.status === "talking" && <>
                    {s.email && <Button size="sm" disabled={!!busy} onClick={async () => { if (await confirmDialog(`Email the offer to ${s.email}?`)) void run("sp-send", () => hostApi(`${at(s)}/send`, "POST"), "Offer sent"); }}><Mail />Email the offer</Button>}
                    <Button size="sm" variant="outline" onClick={() => copy(s.offer_url, "Offer link")}><Copy />Copy the offer link</Button></>}
                  {s.status === "agreed" && <Button size="sm" disabled={!!busy} onClick={() => run("sp-paid", () => hostApi(at(s), "PATCH", { status: "paid" }), "Marked as paid")}>They paid us</Button>}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {editing && <SponsorDialog sponsor={editing === "new" ? null : editing} base={base} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); void run("reload", async () => undefined, "Saved"); }} />}
    </div>
  );
}

function SponsorDialog({ sponsor, base, onClose, onSaved }: { sponsor: HostSponsor | null; base: string; onClose: () => void; onSaved: () => void }) {
  const { can } = useHost();
  const [form, setForm] = useState({
    name: sponsor?.name || "", contact_name: sponsor?.contact_name || "", email: sponsor?.email || "", phone: sponsor?.phone || "", logo_url: sponsor?.logo_url || "",
    website_url: sponsor?.website_url || "", amount: sponsor?.amount ? String(sponsor.amount) : "", note: sponsor?.note || "", presenter: sponsor?.presenter || false,
    status: sponsor?.status || "talking", promises: (sponsor?.promises || []).map((p) => p.text).join("\n"),
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const patch = (values: Partial<typeof form>) => { setForm((f) => ({ ...f, ...values })); setErrors({}); };
  const text = (key: "name" | "contact_name" | "email" | "phone" | "website_url" | "amount", label: string, more: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <Field id={`s-${key}`} label={label} error={errors[key]}>{(p) => <input {...p} {...more} className={input} value={form[key]} onChange={(e) => patch({ [key]: key === "phone" ? sanitizePhoneInput(e.target.value) : e.target.value })} />}</Field>
  );
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const promises = form.promises.split("\n").map((t) => t.trim()).filter(Boolean).map((t) => ({ text: t, done: sponsor?.promises.find((p) => p.text === t)?.done || false }));
    const { logo_url, ...rest } = form;
    try {
      await hostApi(sponsor ? `${base}/sponsors/${sponsor.id}` : `${base}/sponsors`, sponsor ? "PATCH" : "POST", { ...rest, logo_url, amount: Number(form.amount || 0), promises });
      onSaved();
    } catch (cause) { setErrors({ [errorField(cause) || "form"]: problem(cause) }); setSaving(false); }
  };
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="flex max-h-[92dvh] max-w-xl flex-col" aria-describedby={undefined}>
        <DialogHeader><DialogTitle>{sponsor ? `Edit ${sponsor.name}` : "Add a sponsor"}</DialogTitle></DialogHeader>
        <form className="flex min-h-0 flex-1 flex-col gap-3" onSubmit={save}>
          <div className="-mx-1 min-h-0 flex-1 space-y-3 overflow-y-auto px-1">
            <p className="text-sm text-muted-foreground">Betting, crypto, alcohol, tobacco and money game brands are not allowed.</p>
            <div className="flex gap-3">
              {can("run") && <ImagePick kind="logo" label="Logo" value={safeLink(form.logo_url) || ""} onChange={(url) => patch({ logo_url: url })} className="h-[84px] w-[84px]" />}
              <div className="min-w-0 flex-1 space-y-3">{text("name", "Brand", { maxLength: 80 })}</div>
            </div>
            <div className="grid items-start gap-3 sm:grid-cols-2">
              {text("amount", "They pay you (₹)", { inputMode: "decimal", placeholder: "0 for products only" })}{text("website_url", "Website", { maxLength: 500, placeholder: "brand.com" })}
              {text("contact_name", "Contact person", { maxLength: 120 })}{text("email", "Email", { type: "email", maxLength: 254 })}{text("phone", "Phone", { type: "tel" })}
              <Field id="s-status" label="Status" error={errors.status}>{(p) => <select {...p} className={input} value={form.status} onChange={(e) => patch({ status: e.target.value as HostSponsor["status"] })}>{Object.entries(SPONSOR_STATUS).map(([id, [label]]) => <option key={id} value={id}>{label}</option>)}</select>}</Field>
            </div>
            <Field id="s-promises" label="What they get, one on each line" error={errors.promises}>{(p) => <textarea {...p} rows={4} className={`${input} h-auto py-2 sm:h-auto`} placeholder={"Logo on the stream\nStall at the venue\nTwo Instagram posts"} value={form.promises} onChange={(e) => patch({ promises: e.target.value })} />}</Field>
            <label className="flex items-start gap-3 text-sm"><input type="checkbox" className="mt-0.5" checked={form.presenter} onChange={(e) => patch({ presenter: e.target.checked })} /><span>They present the tournament. Only one brand can.</span></label>
            <Field id="s-note" label="Note for your team" error={errors.note}>{(p) => <input {...p} className={input} maxLength={500} value={form.note} onChange={(e) => patch({ note: e.target.value })} />}</Field>
          </div>
          <FieldError message={errors.form || errors.presenter || errors.logo_url} />
          <DialogFooter><Button type="button" variant="outline" onClick={onClose}>Cancel</Button><Button type="submit" loading={saving} disabled={!form.name.trim()}>Save</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
