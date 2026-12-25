"use client";

import { Field, Pill, input } from "@/components/ui";
import type { Account } from "@/lib/api";

export type AccountDraft = { name: string; way: "upi" | "bank"; upi: string; account: string; ifsc: string };
export const emptyAccount: AccountDraft = { name: "", way: "upi", upi: "", account: "", ifsc: "" };
export const accountPayload = (d: AccountDraft): Account => (d.way === "upi" ? { name: d.name.trim(), upi: d.upi.trim() } : { name: d.name.trim(), account: d.account.trim(), ifsc: d.ifsc.trim() });

/** Where money should be sent: a UPI ID or a bank account. */
export function AccountFields({ value, onChange, errors, nameLabel = "Name on the account" }: { value: AccountDraft; onChange: (value: AccountDraft) => void; errors: Record<string, string>; nameLabel?: string }) {
  const field = (key: "name" | "upi" | "account" | "ifsc", label: string, more: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <Field id={`a-${key}`} label={label} error={errors[key]}>{(p) => <input {...p} autoComplete="off" autoCapitalize="none" {...more} className={input} value={value[key]} onChange={(e) => onChange({ ...value, [key]: e.target.value })} />}</Field>
  );
  return (
    <div className="space-y-3">
      <div role="group" aria-label="Pay to" className="flex gap-2"><Pill on={value.way === "upi"} onClick={() => onChange({ ...value, way: "upi" })}>UPI</Pill><Pill on={value.way === "bank"} onClick={() => onChange({ ...value, way: "bank" })}>Bank account</Pill></div>
      <div className="grid items-start gap-3 sm:grid-cols-2">
        {field("name", nameLabel, { maxLength: 120, autoCapitalize: "words" })}
        {value.way === "upi" ? field("upi", "UPI ID", { maxLength: 130, placeholder: "name@bank" }) : <>
          {field("account", "Account number", { inputMode: "numeric", maxLength: 22 })}{field("ifsc", "IFSC", { maxLength: 11, autoCapitalize: "characters" })}</>}
      </div>
    </div>
  );
}

export function AccountText({ account: a }: { account: Account }) {
  return <strong className="break-all">{[a.name, a.upi, a.account && `account ${a.account}, IFSC ${a.ifsc}`].filter(Boolean).join(", ")}</strong>;
}

