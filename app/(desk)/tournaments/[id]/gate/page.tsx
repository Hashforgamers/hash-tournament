"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Camera, CameraOff, Search } from "lucide-react";
import { toast } from "sonner";
import { confirmDialog } from "@/components/confirm-dialog";
import { PageHeader } from "@/components/page-header";
import { Scanner } from "@/components/scanner";
import { useHost } from "@/components/shell";
import { Empty, input, problem, shortTime } from "@/components/ui";
import { Button } from "@/components/ui/button";
import { HashLoader } from "@/components/ui/hash-loader";
import { hostApi, type GateList, type GatePass, type ScanResult } from "@/lib/api";
import { cn } from "@/lib/utils";

type Shown = { ok: true; scan: ScanResult } | { ok: false; text: string };

export default function GatePage() {
  const id = useParams().id as string;
  const base = `/tournaments/${id}`;
  const { can } = useHost();
  const [list, setList] = useState<GateList | null>(null);
  const [error, setError] = useState("");
  const [camera, setCamera] = useState(false);
  const [shown, setShown] = useState<Shown | null>(null);
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState("");
  const working = useRef(false);

  const load = useCallback(async () => {
    try { setList(await hostApi<GateList>(`${base}/gate`)); setError(""); } catch (cause) { setError(problem(cause)); }
  }, [base]);
  useEffect(() => {
    void load();
    const timer = setInterval(() => { if (!document.hidden) void load(); }, 20_000); // other people scan at the same time
    return () => clearInterval(timer);
  }, [load]);

  const scan = async (code: string) => {
    if (working.current) return;
    working.current = true;
    setBusy(true);
    try {
      const result = await hostApi<ScanResult>(`${base}/gate/scan`, "POST", { code });
      setShown({ ok: true, scan: result });
      navigator.vibrate?.(result.result === "in" ? 80 : [80, 60, 80]);
      setSearch("");
    } catch (cause) { setShown({ ok: false, text: problem(cause) }); navigator.vibrate?.([200, 80, 200]); }
    working.current = false;
    setBusy(false);
    void load();
  };
  const undo = async (p: GatePass) => {
    if (!(await confirmDialog(`Mark ${p.name} as not here? The pass works again.`))) return;
    try { await hostApi(`${base}/gate/${p.id}`, "DELETE"); toast.success("Undone"); setShown(null); } catch (cause) { toast.error(problem(cause)); }
    await load();
  };

  if (!can("gate")) return <Empty>Your role cannot open the gate.</Empty>;
  if (!list) return error ? <Empty>{error}</Empty> : <HashLoader label="Opening the gate…" />;
  const needle = search.trim().toLowerCase(), code = needle.replace(/[^0-9a-z]/g, "");
  const teams = list.teams.map((t) => ({ ...t, players: !needle || t.team.toLowerCase().includes(needle) ? t.players : t.players.filter((p) => p.name.toLowerCase().includes(needle) || (code.length >= 3 && p.code.toLowerCase().startsWith(code))) })).filter((t) => t.players.length);
  const closed = !["published", "ongoing"].includes(list.event.status);
  return (
    <>
      <PageHeader title="Gate" description={<>{can("view") ? <Link href={base} className="font-semibold text-primary hover:underline">{list.event.title}</Link> : list.event.title}{list.event.venue ? `, ${list.event.venue}` : ""}</>}
        actions={<p className="text-sm"><strong className="narrow text-3xl font-extrabold tabular-nums">{list.inside}</strong> of {list.players} players are in</p>} />
      <div className="grid items-start gap-x-10 gap-y-5 border-t border-border pt-5 lg:grid-cols-[minmax(0,400px)_minmax(0,1fr)]">
        <div className="space-y-3 lg:sticky lg:top-6">
          <div aria-live="assertive">{shown && <Result shown={shown} onUndo={undo} />}</div>
          {camera && <Scanner paused={busy} onCode={scan} />}
          <Button size="lg" className="w-full" variant={camera ? "outline" : "default"} disabled={closed} onClick={() => { setCamera(!camera); setShown(null); }}>{camera ? <><CameraOff />Close the camera</> : <><Camera />Scan passes</>}</Button>
          {closed && <p className="text-sm text-muted-foreground">Entries are closed for this tournament.</p>}
        </div>
        <section aria-label="Players">
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (code.length === 8) void scan(code); }}>
            <div className="relative min-w-0 flex-1"><Search aria-hidden className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><input aria-label="Name, team or code" className={`${input} pl-9`} placeholder="Name, team or code" autoComplete="off" value={search} onChange={(e) => setSearch(e.target.value)} /></div>
            {/^[0-9a-f]{8}$/.test(code) && <Button type="submit" loading={busy}>Check code</Button>}
          </form>
          {!list.teams.length ? <p className="py-8 text-center text-sm text-muted-foreground">No team is confirmed yet.</p> : !teams.length ? <p className="py-8 text-center text-sm text-muted-foreground">Nobody fits this search.</p> : (
            <ul className="mt-5 grid items-start gap-x-10 gap-y-6 xl:grid-cols-2 2xl:grid-cols-3">
              {teams.map((t) => (
                <li key={t.registration_id}>
                  <h2 className="narrow flex items-baseline justify-between gap-3 border-b border-border pb-1 text-lg font-bold"><span className="break-words">{t.team}</span><span className="text-sm font-semibold tabular-nums text-muted-foreground">{t.players.filter((p) => p.checked_in_at).length}/{t.players.length}</span></h2>
                  <ul>
                    {t.players.map((p) => (
                      <li key={p.id} className="flex min-h-12 items-center justify-between gap-3 border-b border-border/60 py-1.5 last:border-0">
                        <span className="min-w-0"><span className="block break-words font-medium">{p.name}</span><span className="text-xs tabular-nums text-muted-foreground">{p.checked_in_at ? `In since ${shortTime(p.checked_in_at)}` : p.code}</span></span>
                        {p.checked_in_at ? <Button size="sm" variant="ghost" onClick={() => undo(p)}>Undo</Button> : <Button size="sm" variant="outline" disabled={busy || closed} onClick={() => scan(p.code)}>Let in</Button>}
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}

/** Large and in one colour, so the person at the door reads it from a distance. The words say the same as the colour. */
function Result({ shown, onUndo }: { shown: Shown; onUndo: (p: GatePass) => void }) {
  const fresh = shown.ok && shown.scan.result === "in";
  return (
    <div className={cn("rounded-xl p-5", fresh ? "bg-go" : shown.ok ? "bg-amber-300" : "bg-red-700 text-white")}>
      <p className="narrow text-3xl font-extrabold">{fresh ? "Let in" : shown.ok ? "Already used" : "Stop"}</p>
      {shown.ok ? <>
        <p className="narrow mt-2 break-words text-2xl font-bold">{shown.scan.player.name}</p>
        <p className="break-words">{shown.scan.team}, {shown.scan.inside} of {shown.scan.of} players are in</p>
        {!fresh && <p className="mt-1">Used {shown.scan.player.checked_in_at && shortTime(shown.scan.player.checked_in_at)}{shown.scan.checked_in_by && `, scanned by ${shown.scan.checked_in_by}`}. Ask for an ID.</p>}
        {fresh && <button type="button" className="mt-2 text-sm font-semibold underline" onClick={() => onUndo(shown.scan.player)}>Undo</button>}
      </> : <p className="mt-1 text-lg">{shown.text}</p>}
    </div>
  );
}
