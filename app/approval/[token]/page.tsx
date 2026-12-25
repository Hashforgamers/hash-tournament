"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { AccountFields, AccountText, accountPayload, emptyAccount } from "@/components/account";
import { confirmDialog } from "@/components/confirm-dialog";
import { LinkState, PublicPage, useLink } from "@/components/public-page";
import { Note, day, panel, problem } from "@/components/ui";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field-error";
import { errorField, publicApi, type PublicApproval } from "@/lib/api";

/** A faculty member decides here for the college, from a link in the official college mailbox. */
export default function ApprovalPage() {
  const { token } = useParams<{ token: string }>();
  const { data, setData, error, load } = useLink<PublicApproval>(`/approval/${token}`);
  const [fees, setFees] = useState(true);
  const [draft, setDraft] = useState(emptyAccount);
  const [terms, setTerms] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  if (!data) return <LinkState error={error} onRetry={load} />;
  const college = data.college || "The college";
  const answer = async (accept: boolean) => {
    if (!accept && !(await confirmDialog("Refuse this request? The team is told that the college does not approve."))) return;
    try {
      setData(await publicApi<PublicApproval>(`/approval/${token}`, "POST", { accept, terms, ...(accept && fees ? { payment: accountPayload(draft) } : {}) }));
      window.scrollTo({ top: 0 });
    } catch (cause) { setErrors({ [errorField(cause) || "form"]: problem(cause) }); }
  };
  if (data.confirmed_at) {
    return (
      <PublicPage>
        <Note tone="success" title={`${college} is approved`}>Thank you, {data.name}. You approved it on {day(data.confirmed_at)}.</Note>
        <section className={`${panel} space-y-2`}>
          <h1 className="text-xl font-bold">What happens next</h1>
          <p>Hash checks the application. {data.payment ? <>After the check, teams pay entry fees to <AccountText account={data.payment} />.</> : "Entry to the tournaments is free, because you gave no account."}</p>
          <p className="text-sm text-muted-foreground">To change the account or withdraw the approval, write to support@hashforgamers.co.in from this email address.</p>
        </section>
      </PublicPage>
    );
  }
  if (data.answered) return <PublicPage><Note title="You refused the request"><h1 className="font-normal">The team cannot host in the name of {college}.</h1></Note></PublicPage>;
  return (
    <PublicPage>
      <header>
        <h1 className="narrow break-words text-3xl font-extrabold">Does {college} approve these tournaments?</h1>
        <p className="mt-2">{data.person || "A student"} wants to host esports tournaments on Hash in the name of {college}{data.city ? `, ${data.city}` : ""}, and named you, {data.name} ({data.role}), as the person who can approve it.</p>
        {data.about && <blockquote className="mt-3 break-words border-l-[3px] border-border pl-3 text-sm text-muted-foreground">{data.about}</blockquote>}
      </header>
      <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); void answer(true); }}>
        <section className={`${panel} space-y-3`}>
          <h2 className="text-xl font-bold">College account for entry fees</h2>
          <p className="text-sm">Players pay entry fees straight to this account. Hash never receives the money. Enter an account of the college, not of a person.</p>
          <label className="flex items-start gap-3 text-sm"><input type="checkbox" className="mt-0.5" checked={!fees} onChange={(e) => { setFees(!e.target.checked); setErrors({}); }} /><span>Our tournaments are free to enter, so we need no account</span></label>
          {fees && <AccountFields value={draft} onChange={(v) => { setDraft(v); setErrors({}); }} errors={errors} nameLabel="Account holder (the college)" />}
        </section>
        <section className={`${panel} space-y-3`}>
          <h2 className="text-xl font-bold">Terms</h2>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            <li>The college is the organizer. Hash only provides the software.</li><li>The college gives receipts and refunds and handles its taxes.</li>
            <li>A tournament with an entry fee has no prizes.</li><li>The college is responsible for its venue and its students.</li>
          </ul>
          <label className="flex items-start gap-3 text-sm"><input type="checkbox" className="mt-0.5" checked={terms} onChange={(e) => { setTerms(e.target.checked); setErrors({}); }} /><span>I may act for {college}, and I accept the <a href="/terms#college" target="_blank" className="font-semibold text-primary hover:underline">terms for colleges</a> and the <a href="/terms" target="_blank" className="font-semibold text-primary hover:underline">host terms</a>.</span></label>
          <FieldError message={errors.terms || errors.form} />
          <div className="flex flex-wrap gap-2"><Button type="submit" size="lg" disabled={!terms}>Approve for {college}</Button><Button type="button" size="lg" variant="outline" onClick={() => answer(false)}>Refuse</Button></div>
        </section>
      </form>
    </PublicPage>
  );
}
