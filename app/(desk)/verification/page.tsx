"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Check, FileUp } from "lucide-react";
import { toast } from "sonner";
import { AccountText } from "@/components/account";
import { PageHeader } from "@/components/page-header";
import { PayFee } from "@/components/pay-fee";
import { STATUS, useHost } from "@/components/shell";
import { Empty, Field, Note, day, input, problem, shortTime } from "@/components/ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field-error";
import { HashLoader } from "@/components/ui/hash-loader";
import { errorField, hostApi, uploadDocument, type DocumentKind, type HostDocument, type Me, type Verification } from "@/lib/api";
import { PROFILE_MISSING } from "@/lib/setup";
import { rupees } from "@/lib/tournament-setup";
import { cn } from "@/lib/utils";

const DOCUMENTS: Record<DocumentKind, { title: string; hint: string }> = {
  pan: { title: "PAN card", hint: "Of the person or the organization that hosts." },
  id_proof: { title: "Photo ID", hint: "Of the contact person. Aadhaar is optional, any of these works." },
  committee_letter: { title: "Letter from the college", hint: "On the college letterhead, signed by the committee, naming you as the organizer." },
};
const IDS = [["driving_licence", "Driving licence"], ["passport", "Passport"], ["voter_id", "Voter ID"], ["aadhaar", "Aadhaar (masked copy)"]] as const;

function Step({ n, title, done, children }: { n: number; title: string; done: boolean; children: React.ReactNode }) {
  return (
    <li className="grid gap-x-10 gap-y-4 border-t border-border py-7 lg:grid-cols-[260px_minmax(0,1fr)] xl:grid-cols-[320px_minmax(0,1fr)]">
      <div className="flex items-start gap-3.5">
      <span aria-hidden className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-full font-bold", done ? "bg-go text-foreground" : "bg-primary/10 text-primary")}>{done ? <Check className="h-5 w-5" /> : n}</span>
      <h2 className="pt-1.5 text-lg font-bold leading-snug">{title}{done && <span className="sr-only"> (done)</span>}</h2>
      </div>
      <div className="min-w-0 space-y-4 lg:pt-1.5">{children}</div>
    </li>
  );
}

export default function VerificationPage() {
  const { me, setMe, reload, can } = useHost();
  const { organizer } = me;
  const [data, setData] = useState<Verification | null>(null);
  const [error, setError] = useState("");
  const [terms, setTerms] = useState(false);
  const load = useCallback(async () => {
    try { setData(await hostApi<Verification>("/verification")); setError(""); } catch (cause) { setError(problem(cause)); }
  }, []);
  useEffect(() => { if (can("owner")) void load(); }, [load]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!can("owner")) return <Empty>Only an owner can see the verification.</Empty>;
  if (!data) return error ? <Empty>{error}</Empty> : <HashLoader label="Loading…" />;
  const open = organizer.status === "draft" || organizer.status === "rejected";
  const college = organizer.kind === "college";
  const gaps = organizer.missing.filter((key) => key in PROFILE_MISSING);
  const changed = async (next: Verification) => { setData(next); await reload(); };
  const doc = (kind: DocumentKind) => data.documents.find((d) => d.kind === kind);
  const has = (kind: DocumentKind) => Boolean(doc(kind)) && doc(kind)!.status !== "rejected";
  // Hash verified some hosts before it asked for documents and a fee. Nothing is missing for them.
  const verified = organizer.status === "verified";
  const early = verified && !data.fee_paid_at && !data.needed.some(has);
  let n = 0;

  return (
    <>
      <PageHeader title={<span className="flex flex-wrap items-center gap-3">Verification <Badge variant={STATUS[organizer.status].tone}>{STATUS[organizer.status].label}</Badge></span>}
        description={open ? "Hash checks every host. You can create tournaments after that." : undefined} />
      {organizer.status === "rejected" && organizer.review_note && <Note tone="warning" title="Hash asked for changes">{organizer.review_note}</Note>}
      {organizer.status === "submitted" && <Note title="Hash is checking your application">You get an email with the answer.</Note>}
      {verified && <Note tone="success" title={`${organizer.name} is verified`}>Players see the verified badge on your page and on every tournament.{early && " Hash checked you before it asked for documents and a fee, so you do not have to send or pay anything."}</Note>}

      <ol>
        <Step n={++n} title="Who you are" done={verified || !gaps.length}>
          {gaps.length ? <><p className="text-sm">{verified ? "Your public page would look better with" : "Still missing"}: {gaps.map((key) => PROFILE_MISSING[key]).join(", ")}.</p><Button asChild variant={verified ? "outline" : "default"}><Link href="/profile">{verified ? "Add them" : "Fill in your details"}</Link></Button></>
            : <p className="text-sm">{organizer.name}, {organizer.city}. {open && <Link href="/profile" className="font-semibold text-primary hover:underline">Change details</Link>}</p>}
        </Step>

        {!early && <Step n={++n} title="Documents" done={data.needed.every(has)}>
          <p className="max-w-2xl text-sm text-muted-foreground">Hash staff look at them once and then delete the files. Players never see them.</p>
          <div className="grid items-start gap-x-10 gap-y-6 md:grid-cols-2 2xl:grid-cols-3">{data.needed.map((kind) => <DocumentBox key={kind} kind={kind} doc={doc(kind)} open={open} onChange={changed} />)}</div>
        </Step>}

        {college && <Step n={++n} title={verified && !data.committee.confirmed_at ? "Approval from the college, only if you want to charge for entry" : "Approval from the college"} done={Boolean(data.committee.confirmed_at)}><Committee data={data} open={open || verified} onChange={changed} /></Step>}

        {!early && <Step n={++n} title="Verification fee" done={!data.fee || Boolean(data.fee_paid_at)}>
          {data.fee_paid_at ? <p className="text-sm">Paid on {day(data.fee_paid_at)}. You pay this only once.</p>
            : !data.fee ? <p className="text-sm">You have nothing to pay.</p>
            : <>
              <p className="max-w-2xl text-sm">{rupees(data.fee)} once, GST included. It pays for the check, so it is not returned when Hash cannot verify you.</p>
              {open && <PayFee path="/verification/fee" amount={data.fee} onDone={async () => { await load(); await reload(); }} />}
            </>}
        </Step>}

        <Step n={++n} title="Terms and application" done={!open}>
          {!open ? <p className="text-sm">{organizer.terms_at ? <>You accepted the <Link href="/terms" className="font-semibold text-primary hover:underline">host terms</Link> on {day(organizer.terms_at)}.</> : "Hash verified this account."}</p> : <>
            <label className="flex max-w-2xl items-start gap-3 text-sm">
              <input type="checkbox" className="mt-0.5" checked={terms} onChange={(e) => setTerms(e.target.checked)} />
              <span>I accept the <Link href="/terms" target="_blank" className="font-semibold text-primary hover:underline">host terms</Link>. I run my tournaments, pay every prize I announce, and Hash only provides the software.</span>
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <Button disabled={!terms || organizer.missing.length > 0} onClick={async () => {
                try { setMe(await hostApi<Me>("/apply", "POST", { accept_terms: true })); toast.success("Sent to Hash"); window.scrollTo({ top: 0 }); } catch (cause) { toast.error(problem(cause)); await reload(); await load(); }
              }}>{organizer.status === "rejected" ? "Send again" : "Send to Hash"}</Button>
              {organizer.missing.length > 0 && <span className="text-sm text-muted-foreground">Finish the steps above first.</span>}
            </div>
          </>}
        </Step>
      </ol>
    </>
  );
}

function DocumentBox({ kind, doc, open, onChange }: { kind: DocumentKind; doc?: HostDocument; open: boolean; onChange: (next: Verification) => Promise<void> }) {
  const [editing, setEditing] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [type, setType] = useState<string>("driving_licence");
  const [number, setNumber] = useState("");
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const { title, hint } = DOCUMENTS[kind];
  const form = open && (!doc || doc.status === "rejected" || editing);
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return setErrors({ file: "Choose a file" });
    if (file.size > 5 * 1024 * 1024) return setErrors({ file: "The file can be at most 5 MB" });
    setSaving(true);
    setErrors({});
    try {
      await onChange(await uploadDocument({ file, kind, id_type: kind === "id_proof" ? type : "", number }));
      setEditing(false); setFile(null); setNumber(""); setConsent(false);
    } catch (cause) { setErrors({ [errorField(cause) || "file"]: problem(cause) }); }
    setSaving(false);
  };
  return (
    <section className="space-y-3" aria-label={title}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-bold">{title}</h3>
        {doc ? <Badge variant={doc.status === "accepted" ? "success" : doc.status === "rejected" ? "danger" : "info"}>{doc.status === "accepted" ? "Accepted" : doc.status === "rejected" ? "Send it again" : "Received"}</Badge> : <Badge>Missing</Badge>}
      </div>
      {doc?.status === "rejected" && doc.note && <p className="text-sm font-medium text-red-700">{doc.note}</p>}
      {!form ? (
        <p className="break-words text-sm text-muted-foreground">{doc ? <>{doc.file_name}, {shortTime(doc.uploaded_at)}. {open && doc.status === "waiting" && <Button type="button" variant="link" onClick={() => setEditing(true)}>Replace</Button>}</> : "Not sent."}</p>
      ) : (
        <form onSubmit={save} className="space-y-3">
          <p className="text-sm text-muted-foreground">{hint}</p>
          {kind === "id_proof" && <Field id="d-type" label="Kind of ID" error={errors.id_type}>{(p) => <select {...p} className={input} value={type} onChange={(e) => { setType(e.target.value); setNumber(""); }}>{IDS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select>}</Field>}
          {kind !== "committee_letter" && (
            <Field id={`d-number-${kind}`} label={kind === "pan" ? "PAN" : type === "aadhaar" ? "Last 4 digits" : "Number on the document"} error={errors.number}
              hint={kind === "id_proof" && type === "aadhaar" ? "Upload the masked copy, where the first 8 digits are hidden." : undefined}>
              {(p) => <input {...p} className={input} autoComplete="off" maxLength={kind === "pan" ? 10 : type === "aadhaar" ? 4 : 24} inputMode={kind === "id_proof" && type === "aadhaar" ? "numeric" : undefined} placeholder={kind === "pan" ? "ABCDE1234F" : undefined} value={number} onChange={(e) => setNumber(e.target.value.toUpperCase())} />}
            </Field>
          )}
          <div>
            <label className="flex min-h-14 cursor-pointer items-center gap-3 rounded-lg border border-dashed border-foreground/30 bg-card px-3 py-2 text-sm font-semibold focus-within:ring-2 focus-within:ring-primary hover:border-primary">
              <FileUp className="h-5 w-5 shrink-0 text-primary" /><span className="min-w-0 break-words">{file ? file.name : "Choose a PDF, JPG or PNG"}</span>
              <input type="file" accept="application/pdf,image/jpeg,image/png" className="sr-only" aria-label={`File of the ${title}`} onChange={(e) => { setFile(e.target.files?.[0] || null); setErrors({}); }} />
            </label>
            <FieldError message={errors.file || errors.kind} className="mt-1" />
          </div>
          <label className="flex items-start gap-3 text-sm"><input type="checkbox" className="mt-0.5" checked={consent} onChange={(e) => setConsent(e.target.checked)} /><span>Hash may use this document to check who I am.</span></label>
          <div className="flex gap-2"><Button type="submit" loading={saving} disabled={!consent}>Upload</Button>{editing && <Button type="button" variant="ghost" onClick={() => setEditing(false)}>Keep the old one</Button>}</div>
        </form>
      )}
    </section>
  );
}

function Committee({ data, open, onChange }: { data: Verification; open: boolean; onChange: (next: Verification) => Promise<void> }) {
  const { committee, payment } = data;
  const [form, setForm] = useState({ name: committee.name || "", role: committee.role || "", email: committee.email || "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [editing, setEditing] = useState(!committee.asked_at);
  const field = (key: keyof typeof form, label: string, more: object = {}) => <Field id={`c-${key}`} label={label} error={errors[key]}>{(p) => <input {...p} {...more} className={input} value={form[key]} onChange={(e) => { setForm({ ...form, [key]: e.target.value }); setErrors({}); }} />}</Field>;
  if (committee.confirmed_at) {
    return (
      <div className="space-y-2 text-sm">
        <p>{committee.name}, {committee.role}, approved it on {day(committee.confirmed_at)} and accepted the college terms.</p>
        <p>{payment.set_at ? <>Entry fees go to <AccountText account={payment.details!} />. Hash set this up.</> : payment.details ? "Hash checks the payment account that the college entered. After that you can charge for entry." : "The college entered no payment account, so entry to your tournaments is free."}</p>
      </div>
    );
  }
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    try { await onChange(await hostApi<Verification>("/verification/committee", "POST", form)); toast.success(`Email sent to ${form.email.trim()}`); setEditing(false); } catch (cause) { setErrors({ [errorField(cause) || "email"]: problem(cause) }); }
  };
  return (
    <div className="space-y-3">
      <p className="max-w-2xl text-sm">A faculty member approves this from the official college email. That person reads the <Link href="/terms#college" target="_blank" className="font-semibold text-primary hover:underline">college terms</Link> and enters the college account for entry fees. You cannot enter that account yourself.</p>
      {committee.asked_at && !editing ? (
        <div className="flex flex-wrap items-center gap-3 text-sm"><span>Waiting for {committee.name} ({committee.email}), asked {shortTime(committee.asked_at)}.</span>{open && <Button type="button" size="sm" variant="outline" onClick={() => setEditing(true)}>Send again or change</Button>}</div>
      ) : open && (
        <form onSubmit={send} className="grid items-start gap-3 md:grid-cols-3">
          {field("name", "Name", { maxLength: 120, autoComplete: "off" })}{field("role", "Position", { maxLength: 120, placeholder: "Dean of student affairs" })}{field("email", "Official college email", { type: "email", maxLength: 254, placeholder: "dean@yourcollege.edu.in" })}
          <Button type="submit" className="md:col-span-3 md:justify-self-start" disabled={!form.name.trim() || !form.role.trim() || !form.email.trim()}>Send the approval email</Button>
        </form>
      )}
    </div>
  );
}
