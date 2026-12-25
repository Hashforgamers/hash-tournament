"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Brand } from "@/components/brand";
import { PassCard } from "@/components/pass-card";
import { Field, input, problem } from "@/components/ui";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field-error";
import { hostApi, hostToken, saveHostToken } from "@/lib/api";
import { WEBSITE_URL } from "@/lib/poster-output";
import { emailError } from "@/lib/validation";

const DAY = [
  ["Take entries", "Share one link. Teams enter on their phone and you accept them."],
  ["Open the gate", "Every player gets a pass by email. Scan it with any phone or tablet."],
  ["Play the matches", "Draw groups or a bracket and send each room only to the teams that play."],
  ["Settle disputes", "A team writes to you, you decide, and the team gets your answer in writing."],
  ["Publish and pay", "Results go public. Winners tell you where to send the prize."],
];
const SAMPLE = { player: "Aarav Nair", team: "Team Meteor", code: "4F7A29C1", url: WEBSITE_URL, title: "Campus Clash 2026", when: "Tue, 29 Dec, 11:00 am", place: "Main auditorium" };

export default function Login() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [wait, setWait] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => { if (hostToken()) router.replace("/"); }, [router]);
  useEffect(() => {
    if (!wait) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  const attempt = async (action: () => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    setError("");
    try { await action(); } catch (cause) { setError(problem(cause)); }
    setBusy(false);
  };
  const send = () => attempt(async () => {
    const bad = emailError(email.trim());
    if (bad) throw new Error(bad);
    const { resend_in } = await hostApi<{ resend_in: number }>("/auth/code", "POST", { email: email.trim() });
    setSent(true);
    setCode("");
    setWait(resend_in);
  });
  const verify = () => attempt(async () => {
    const { token } = await hostApi<{ token: string }>("/auth/verify", "POST", { email: email.trim(), code });
    saveHostToken(token);
    router.replace("/");
  });

  return (
    <div className="min-h-dvh">
      <header className="relative overflow-hidden">
        <Image src="/hero.webp" alt="" fill priority sizes="100vw" className="object-cover opacity-30" />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/75 to-black" />
        <div className="relative mx-auto max-w-[1500px] px-4 pb-14 pt-4 sm:px-8 lg:pb-20">
          <nav aria-label="Main" className="flex items-center justify-between gap-6"><Brand /><a className="font-tech whitespace-nowrap text-white/75 hover:text-white" href={`${WEBSITE_URL}/host-a-tournament`}>How it works</a></nav>
          <div className="mt-10 grid items-center gap-10 lg:mt-16 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-16">
            <div>
              <h1 className="font-display text-[clamp(3.2rem,8vw,7rem)] !leading-[0.92]"><span className="block">Your cup.</span><span className="brand-text block">One desk.</span></h1>
              <p className="mt-5 max-w-xl text-lg text-white/75">Run your esports tournament from the first entry to the last prize. For colleges, clubs and esports teams that Hash has checked.</p>
              <div className="mt-8 max-w-lg rounded-xl border border-white/10 bg-card/90 p-6">
                <h2 className="text-xl font-bold">{sent ? "Check your email" : "Sign in or apply as a host"}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{sent ? <>We sent a 6-digit code to <strong className="text-foreground">{email.trim()}</strong>.</> : "We email you a code. You need no password."}</p>
                <form className="mt-4 grid gap-3" onSubmit={(e) => { e.preventDefault(); void (sent ? verify() : send()); }}>
                  {sent ? (
                    <Field id="code" label="Code">{(p) => <input {...p} key="code" autoFocus inputMode="numeric" autoComplete="one-time-code" maxLength={6} className={`${input} text-xl font-bold tabular-nums tracking-[0.3em] sm:text-xl`}
                      value={code} onChange={(e) => { setCode(e.target.value.replace(/\D/g, "").slice(0, 6)); setError(""); }} />}</Field>
                  ) : (
                    <Field id="email" label="Email">{(p) => <input {...p} key="email" type="email" autoComplete="email" maxLength={254} placeholder="you@yourcollege.edu" className={input}
                      value={email} onChange={(e) => { setEmail(e.target.value); setError(""); }} />}</Field>
                  )}
                  <FieldError message={error} />
                  <Button type="submit" size="lg" loading={busy} disabled={sent && code.length !== 6}>{sent ? "Sign in" : "Email me a code"}</Button>
                  {sent && (
                    <div className="flex justify-between">
                      <Button type="button" variant="link" onClick={() => { setSent(false); setError(""); }}>Use another email</Button>
                      <Button type="button" variant="link" disabled={busy || wait > 0} onClick={send}>{wait ? `Send again in ${wait}s` : "Send again"}</Button>
                    </div>
                  )}
                </form>
              </div>
            </div>
            <div className="hidden lg:block" aria-hidden="true"><PassCard pass={SAMPLE} className="rotate-3" /></div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1500px] space-y-16 px-4 py-14 sm:px-8">
        <section>
          <h2 className="font-display text-4xl sm:text-5xl">What happens on the day</h2>
          <ol className="mt-6 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-5">
            {DAY.map(([title, text], i) => (
              <li key={title} className="border-t-[3px] border-primary pt-3"><h3 className="text-lg font-bold"><span className="mr-2 text-primary">{i + 1}</span>{title}</h3><p className="mt-1 text-sm text-muted-foreground">{text}</p></li>
            ))}
          </ol>
        </section>
        <section className="grid gap-8 lg:grid-cols-2 lg:gap-16">
          <div>
            <h2 className="font-display text-4xl sm:text-5xl">Who can host</h2>
            <p className="mt-3">You can create a tournament after Hash has verified you. Send your PAN and one ID, and pay the verification fee once. A college also needs approval from a faculty member, sent from the official college email.</p>
            <p className="mt-3">Entry is free for players. Only a verified college can charge for entry, and players pay that college directly.</p>
          </div>
          <div>
            <h2 className="font-display text-4xl sm:text-5xl">What Hash does with money</h2>
            <p className="mt-3">You pay Hash a fixed platform fee by tournament size, and you see it before you publish. Hash takes no share of anything else.</p>
            <p className="mt-3">Entry fees, sponsor money and prizes never pass through Hash. The host collects, pays and answers for them.</p>
          </div>
        </section>
        <footer className="flex flex-wrap gap-x-6 gap-y-1 border-t border-border pt-5 text-sm">
          <Link className="inline-flex min-h-9 items-center font-semibold text-primary hover:underline" href="/terms">Host terms</Link><Link className="inline-flex min-h-9 items-center font-semibold text-primary hover:underline" href="/terms#college">College terms</Link>
          <a className="inline-flex min-h-9 items-center font-semibold text-primary hover:underline" href={`${WEBSITE_URL}/tournaments`}>Tournaments to play</a>
          <a className="inline-flex min-h-9 items-center font-semibold text-primary hover:underline" href="https://dashboard.hashforgamers.com/login">Gaming cafe sign-in</a>
        </footer>
      </main>
    </div>
  );
}
