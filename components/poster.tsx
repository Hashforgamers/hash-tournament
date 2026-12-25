"use client";

import { useEffect, useState } from "react";
import { Download, FileText, Plus, Printer } from "lucide-react";
import { toast } from "sonner";
import { ImagePick } from "@/components/image-pick";
import { useHost } from "@/components/shell";
import type { PanelProps } from "@/components/teams";
import { Pill, caption, input, problem } from "@/components/ui";
import { Button } from "@/components/ui/button";
import { hostApi, type Me } from "@/lib/api";
import { QR_SOURCE, WEBSITE_URL, canvasToPdfBlob, canvasToPngBlob, downloadBlob, fileSafeName, printCanvas } from "@/lib/poster-output";
import { loadLogo, renderCupPoster, type PosterLook } from "@/lib/tournament-poster";
import { cupPath, gameLabel, prizeText, rupees } from "@/lib/tournament-setup";

const SHOWN = 6;
const LOGO = "h-24 w-36";

/** The poster as it will be printed, with the logos on it next to it. */
export function PosterPanel({ detail, run, busy, base }: PanelProps) {
  const { me, setMe, can } = useHost();
  const { event } = detail;
  const [look, setLook] = useState<PosterLook>("dark");
  const [preview, setPreview] = useState("");
  const [working, setWorking] = useState(false);
  const [adding, setAdding] = useState<{ name: string; logo: string } | null>(null);
  const active = me.organizer.status !== "suspended";
  const editSponsors = active && can("sponsors") && can("run"); // uploading needs "run"
  const shown = detail.sponsors.filter((s) => s.status === "agreed" || s.status === "paid");
  const talking = detail.sponsors.filter((s) => s.status === "talking");

  const draw = async (scale: number) => {
    const date = (iso: string, options: Intl.DateTimeFormatOptions) => new Date(iso).toLocaleString("en-IN", options);
    const url = `${WEBSITE_URL}${cupPath(event.id)}`, size = event.team_size || event.max_team_size || 1;
    const brands = event.sponsors || [], presenter = brands.find((s) => s.presenter);
    const [host, first, ...others] = await Promise.all([
      loadLogo(me.organizer.name, me.organizer.logo_url), presenter ? loadLogo(presenter.name, presenter.logo_url) : null,
      ...brands.filter((s) => s !== presenter).map((s) => loadLogo(s.name, s.logo_url)),
    ]);
    return renderCupPoster({
      title: event.title, host: host!, presenter: first, sponsors: others.map((s) => s!), knockout: event.format !== "points_table",
      game: `${gameLabel(event.game)}, ${size === 1 ? "solo" : `teams of ${size}`}`,
      day: date(event.start_at, { weekday: "long", day: "numeric", month: "long" }), time: date(event.start_at, { hour: "numeric", minute: "2-digit" }),
      place: (event.venue_type === "venue" && event.venue) || "Online", entry: event.registration_fee ? `Entry ${rupees(event.registration_fee)} a ${size === 1 ? "player" : "team"}` : "Free entry",
      closes: event.registration_deadline ? `Enter by ${date(event.registration_deadline, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}` : "",
      prizes: (event.prize_breakdown || []).slice(0, 3).map((p) => ({ rank: ["First prize", "Second prize", "Third prize"][p.rank - 1] || `Place ${p.rank}`, prize: prizeText(p) })),
      action: size === 1 ? "Scan to enter" : "Scan to enter your team", url, qrUrl: `${url}?${new URLSearchParams(QR_SOURCE)}`,
    }, look, scale);
  };
  // The page reloads its data every 20 seconds, so the preview is only drawn again when something on it changed.
  const content = JSON.stringify([look, me.organizer.name, me.organizer.logo_url, event.title, event.game, event.start_at, event.registration_deadline, event.venue_type,
    event.venue, event.registration_fee, event.team_size, event.prize_breakdown, event.sponsors, event.format]);
  useEffect(() => {
    let current = true;
    draw(0.8).then((canvas) => { if (current) setPreview(canvas.toDataURL("image/png")); }, () => undefined);
    return () => { current = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [content]);

  const file = `tournament-${fileSafeName(event.title)}`;
  const output = (task: (canvas: HTMLCanvasElement) => Promise<void> | void) => async () => {
    setWorking(true);
    try { await task(await draw(2)); } catch (cause) { toast.error(problem(cause)); }
    setWorking(false);
  };
  const saveHostLogo = (url: string) => run("host-logo", async () => setMe(await hostApi<Me>("/profile", "PATCH", { logo_url: url })), url ? "Logo saved" : "Logo removed");
  const addSponsor = async () => {
    if (!adding) return;
    if (await run("sp-add", () => hostApi(`${base}/sponsors`, "POST", { name: adding.name.trim(), logo_url: adding.logo, status: "agreed" }), "Sponsor added")) setAdding(null);
  };

  return (
    <div className="grid items-start gap-x-10 gap-y-8 md:grid-cols-[minmax(0,1fr)_minmax(240px,360px)]">
      <div className="min-w-0 space-y-7">
        <div>
          <span className={caption}>Your logo</span>
          <ImagePick kind="logo" label="Add your logo" value={me.organizer.logo_url || ""} disabled={!active || !can("owner") || !!busy} onChange={saveHostLogo} className={LOGO} />
          <p className="mt-2 text-sm text-muted-foreground">{can("owner") ? "It is also on your public page and on all your tournaments." : "Only an owner can change it."}</p>
        </div>
        {can("sponsors") && <div>
          <span className={caption}>Sponsors</span>
          <ul className="flex flex-wrap gap-x-5 gap-y-4">
            {shown.map((s) => (
              <li key={s.id} className="w-36">
                <ImagePick kind="logo" label={`Add logo of ${s.name}`} value={s.logo_url || ""} disabled={!editSponsors || !!busy} className={LOGO}
                  onChange={(url) => run("sp-logo", () => hostApi(`${base}/sponsors/${s.id}`, "PATCH", { logo_url: url }), url ? "Logo saved" : "Logo removed")} />
                <p className="mt-1 break-words text-sm">{s.name}</p>
              </li>
            ))}
            {editSponsors && !adding && shown.length < SHOWN && (
              <li><button type="button" onClick={() => setAdding({ name: "", logo: "" })} className={`${LOGO} flex flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-border bg-card text-sm font-semibold text-primary hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary`}><Plus className="h-4 w-4" />Add sponsor</button></li>
            )}
          </ul>
          {adding && (
            <form className="mt-4 flex flex-wrap items-end gap-4" onSubmit={(e) => { e.preventDefault(); void addSponsor(); }}>
              <ImagePick kind="logo" label="Choose the logo" value={adding.logo} onChange={(logo) => setAdding((a) => a && { ...a, logo })} className={LOGO} />
              <div className="min-w-0 flex-1 basis-56 space-y-3">
                <div><label htmlFor="poster-sponsor" className={caption}>Name of the sponsor</label><input id="poster-sponsor" autoFocus required maxLength={80} className={input} value={adding.name} onChange={(e) => { const name = e.target.value; setAdding((a) => a && { ...a, name }); }} /></div>
                <div className="flex gap-2"><Button type="submit" disabled={!!busy || !adding.name.trim()}>Add to the poster</Button><Button type="button" variant="outline" onClick={() => setAdding(null)}>Cancel</Button></div>
              </div>
            </form>
          )}
          <p className="mt-3 text-sm text-muted-foreground">
            {talking.length > 0 ? `${talking.map((s) => s.name).join(", ")}: not on the poster until the offer is accepted. ` : ""}Money and promises of each sponsor are under the Sponsors tab.{shown.length > SHOWN ? ` The poster shows the first ${SHOWN}.` : ""}
          </p>
        </div>}
        <div>
          <span className={caption}>Look</span>
          <div className="flex flex-wrap gap-2"><Pill on={look === "dark"} onClick={() => setLook("dark")}>Full colour</Pill><Pill on={look === "light"} onClick={() => setLook("light")}>White, uses less ink</Pill></div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" disabled={working} onClick={output((canvas) => printCanvas(canvas, event.title))}><Printer />Print poster</Button>
          <Button type="button" variant="outline" disabled={working} onClick={output((canvas) => downloadBlob(canvasToPdfBlob(canvas), `${file}.pdf`))}><FileText />Poster PDF</Button>
          <Button type="button" variant="outline" disabled={working} onClick={output(async (canvas) => downloadBlob(await canvasToPngBlob(canvas), `${file}.png`))}><Download />Poster picture</Button>
        </div>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {preview ? <img src={preview} alt={`Poster of ${event.title}`} className="mx-auto w-full max-w-[360px] border border-border" /> : <div className="mx-auto aspect-[210/297] w-full max-w-[360px] bg-muted" />}
    </div>
  );
}
