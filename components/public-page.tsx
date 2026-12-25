"use client";

import { useCallback, useEffect, useState } from "react";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { HashLoader } from "@/components/ui/hash-loader";
import { publicApi } from "@/lib/api";
import { WEBSITE_URL } from "@/lib/poster-output";
import { ApiError } from "@/lib/http";
import { problem } from "./ui";

/** Loads what a private link opens. `save` replaces it with the answer of a write. */
export function useLink<T>(path: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<{ text: string; gone: boolean } | null>(null);
  const load = useCallback(async () => {
    try { setData(await publicApi<T>(path)); setError(null); } catch (cause) { setError({ text: problem(cause), gone: cause instanceof ApiError && cause.status === 404 }); }
  }, [path]);
  useEffect(() => { void load(); }, [load]);
  return { data, setData, error, load };
}

/** The frame of every page that opens without signing in. */
export function PublicPage({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="no-print border-b border-white/10 px-4 py-3">
        <div className="mx-auto max-w-2xl"><Brand /></div>
      </header>
      <main className="mx-auto w-full max-w-2xl flex-1 space-y-5 px-4 py-8">{children}</main>
      <footer className="no-print mx-auto w-full max-w-2xl px-4 pb-8 text-sm text-muted-foreground">
        The host runs this tournament. Hash for Gamers provides the software and is not a party to payments between players, hosts and sponsors. <a className="font-semibold text-primary hover:underline" href="/terms">Terms</a>, <a className="font-semibold text-primary hover:underline" href={WEBSITE_URL}>hashforgamers.com</a>
      </footer>
    </div>
  );
}

export function LinkState({ error, onRetry }: { error: { text: string; gone: boolean } | null; onRetry: () => void }) {
  if (!error) return <PublicPage><HashLoader label="Opening…" /></PublicPage>;
  return (
    <PublicPage>
      <div className="space-y-4 py-14 text-center"><h1 className="font-display text-2xl">{error.gone ? "This link does not work" : "This page could not open"}</h1><p>{error.gone ? "It may be old or incomplete. Ask the person who sent it for a new one." : error.text}</p>
        {!error.gone && <Button onClick={onRetry}>Try again</Button>}</div>
    </PublicPage>
  );
}
