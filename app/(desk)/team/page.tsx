"use client";

import { useCallback, useEffect, useState } from "react";
import { LogOut, Plus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { confirmDialog } from "@/components/confirm-dialog";
import { useHost } from "@/components/shell";
import { Empty, Field, input, problem, rowPad, rows, Section, shortTime, useRun } from "@/components/ui";
import { ActivityList } from "@/components/updates";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { HashLoader } from "@/components/ui/hash-loader";
import { clearHostToken, errorField, hostApi, type Activity, type HostMember, type HostRole } from "@/lib/api";
import { cn } from "@/lib/utils";

const ROLES: [HostRole, string, string][] = [
  ["owner", "Owner", "Everything, also the team, verification and payment details of winners."],
  ["manager", "Manager", "Runs tournaments: entries, draw, results, disputes, sponsors and fees."],
  ["referee", "Referee", "Check-in, rooms, match results and disputes."],
  ["gate", "Gate", "Only scans passes at the entrance. Sees no phone numbers and no money."],
  ["finance", "Finance", "Entry fees, prizes, sponsors and fees to Hash. Cannot change matches."],
];

export default function TeamPage() {
  const router = useRouter();
  const { me, can } = useHost();
  const [team, setTeam] = useState<HostMember[] | null>(null);
  const [log, setLog] = useState<Activity[]>([]);
  const [form, setForm] = useState({ email: "", name: "", role: "referee" as HostRole });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const load = useCallback(async () => {
    const [members, activity] = await Promise.all([hostApi<HostMember[]>("/team"), hostApi<Activity[]>("/activity")]);
    setTeam(members);
    setLog(activity);
  }, []);
  useEffect(() => { load().catch((cause) => setErrors({ form: problem(cause) })); }, [load]);
  const { run, busy } = useRun(load);
  const owner = can("owner") && me.organizer.status !== "suspended";

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    let failed: unknown;
    setErrors({});
    await run("add", async () => {
      try {
        const added = await hostApi<{ email_sent?: boolean }>("/team", "POST", form);
        if (added.email_sent === false) toast.warning("Added, but the email could not be sent. Tell them to sign in here with this email address.");
      } catch (cause) { failed = cause; }
    });
    if (failed) setErrors({ [errorField(failed) || "email"]: problem(failed) });
    else setForm({ email: "", name: "", role: "referee" });
  };

  if (!can("view")) return <Empty>Your role only opens the gate.</Empty>;
  if (!team) return <div className="py-16 text-center">{errors.form ? <p role="alert" className="text-sm text-red-300">{errors.form}</p> : <HashLoader label="Loading team…" />}</div>;
  return (
    <>
      <PageHeader title="Team and roles" description="Everyone signs in with their own email on their own phone, tablet or laptop. You see who did what." />
      {owner && (
        <form onSubmit={add} className="grid items-start gap-3 border-t border-border pt-5 sm:grid-cols-[1.4fr_1fr_1fr_auto]">
          <Field id="m-email" label="Email" error={errors.email}>{(p) => <input {...p} type="email" className={input} maxLength={254} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />}</Field>
          <Field id="m-name" label="Name" error={errors.name}>{(p) => <input {...p} className={input} maxLength={120} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />}</Field>
          <Field id="m-role" label="Role" error={errors.role}>{(p) => <select {...p} className={input} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as HostRole })}>{ROLES.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select>}</Field>
          <Button type="submit" className="sm:mt-[27px]" disabled={!!busy || !form.email.trim()}><Plus />Invite</Button>
          <p className="text-sm text-muted-foreground sm:col-span-4">{ROLES.find(([id]) => id === form.role)![2]}</p>
        </form>
      )}
      <ul className={rows}>
        {team.map((m) => (
          <li key={m.id} className={`${rowPad} flex items-center gap-3 py-3`}>
            <span className="min-w-0 flex-1 break-words lg:grid lg:grid-cols-3 lg:items-center lg:gap-6">
              <span className="block text-sm font-semibold">{m.name || m.email}{m.id === me.member.id && <span className="font-normal text-muted-foreground"> (you)</span>}</span>
              {m.name ? <span className="block truncate text-xs text-muted-foreground lg:text-sm" title={m.email}>{m.email}</span> : <span className="hidden lg:block" />}
              <span className="block text-xs text-muted-foreground lg:text-sm">{m.last_login_at ? `Last here ${shortTime(m.last_login_at)}` : "Has not signed in yet"}</span>
            </span>
            {owner ? <select aria-label={`Role of ${m.name || m.email}`} className={cn(input, "w-32")} value={m.role} disabled={!!busy}
              onChange={(e) => run(`role-${m.id}`, () => hostApi(`/team/${m.id}`, "PATCH", { role: e.target.value }), "Role changed")}>{ROLES.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select>
              : <Badge variant="neutral">{ROLES.find(([id]) => id === m.role)?.[1]}</Badge>}
            {owner && m.id === me.member.id && <span className="hidden w-9 lg:block" />}
            {owner && m.id !== me.member.id && <Button type="button" size="icon-sm" variant="ghost" aria-label={`Remove ${m.name || m.email}`} disabled={!!busy}
              onClick={async () => { if (await confirmDialog(`Remove ${m.name || m.email}? They are signed out at once.`)) void run(`rm-${m.id}`, () => hostApi(`/team/${m.id}`, "DELETE"), "Removed"); }}><X /></Button>}
          </li>
        ))}
      </ul>
      <div>
      <Section title="What each role can do">
        <dl className="grid gap-x-10 gap-y-4 sm:grid-cols-2 2xl:grid-cols-5">{ROLES.map(([id, label, text]) => <div key={id}><dt className="font-semibold">{label}</dt><dd className="text-sm text-muted-foreground">{text}</dd></div>)}</dl>
      </Section>
      <Section title="Your sign-in" hint="Use this when you lost a phone.">
        <Button type="button" size="sm" variant="outline" disabled={!!busy} onClick={async () => {
          if (!(await confirmDialog("Sign out on every phone and computer where you are signed in?"))) return;
          if (await run("out", () => hostApi("/auth/sign-out-everywhere", "POST"))) { clearHostToken(); router.replace("/login"); }
        }}><LogOut />Sign me out everywhere</Button>
      </Section>
      {log.length > 0 && (
        <Section title="Latest changes"><ActivityList rows={log} /></Section>
      )}
      </div>
    </>
  );
}
