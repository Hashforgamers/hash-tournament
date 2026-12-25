"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Plus, X } from "lucide-react";
import { ImagePick } from "@/components/image-pick";
import { Field, Pill, Section, area, caption, input, place, problem } from "@/components/ui";
import { Button } from "@/components/ui/button";
import { FieldError, invalidProps } from "@/components/ui/field-error";
import { useHost } from "@/components/shell";
import { errorField } from "@/lib/api";
import { HOST_FIELD_OF, POINT_PRESETS, ROOM_SIZE, defaultPoints, hostErrors, hostPayload, platformFee, type HostErrors, type HostForm } from "@/lib/setup";
import { FORMAT_LABEL, GAMES, cleanPrizes, localDateTime, movedSchedule, rupees, type Format } from "@/lib/tournament-setup";
import { cn } from "@/lib/utils";

const TEAM_SIZES = [["1", "Solo"], ["2", "Duo"], ["4", "Squad of 4"], ["5", "Team of 5"]];
const CHECK_IN = [["", "No check-in"], ["30", "From 30 minutes before"], ["60", "From 1 hour before"], ["120", "From 2 hours before"]];

/** `hasEntries` and `drawn` lock what the API no longer lets change. */
export function OrganizerTournamentForm({ initial, status, hasEntries = false, drawn = false, onSave, onCancel }: {
  initial: HostForm; status: "new" | "draft" | "live"; hasEntries?: boolean; drawn?: boolean;
  /** Saves; throws what the API threw. */
  onSave: (payload: Record<string, unknown>) => Promise<void>; onCancel: () => void;
}) {
  const { me: { organizer, rules }, can } = useHost();
  const [form, setForm] = useState(initial);
  const [checked, setChecked] = useState<"draft" | "published" | null>(null);
  const [server, setServer] = useState<HostErrors>({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState<string | null>(null);
  const [otherSize, setOtherSize] = useState(!TEAM_SIZES.some(([n]) => n === initial.teamSize));
  const publishing = checked === "published" || status === "live";
  const errors: HostErrors = { ...(checked ? hostErrors(form, new Date(), status === "new", publishing, rules.esports) : {}), ...server };

  // The last full start: while a date is typed the field is empty or holds a year such as 0002.
  const lastStart = useRef(initial.start);
  const patch = (values: Partial<HostForm>) => {
    setForm((f) => ({ ...f, ...values }));
    setServer({});
    setError("");
  };
  const text = (key: keyof HostForm, label: string, more: React.InputHTMLAttributes<HTMLInputElement> & { hint?: string } = {}) => {
    const { hint, className, ...rest } = more;
    return (
      <Field id={`t-${key}`} label={label} hint={hint} error={errors[key]} className={className}>
        {(props) => <input {...props} {...rest} className={input} value={form[key] as string} onChange={(e) => patch({ [key]: e.target.value })} />}
      </Field>
    );
  };
  const when = (key: "start" | "end" | "deadline", label: string) => (
    <Field id={`t-${key}`} label={label} error={errors[key]}>
      {(props) => <input {...props} type="datetime-local" className={input} value={localDateTime(form[key])} onChange={(e) => {
        const value = e.target.value ? new Date(e.target.value) : null;
        if (key === "start" && value && value.getFullYear() > 2000) {
          patch({ start: value, ...movedSchedule(value, lastStart.current, form) });
          lastStart.current = value;
        } else patch({ [key]: value });
      }} />}
    </Field>
  );
  const pickGame = (slug: string) => {
    if (!hasEntries) setOtherSize(false);
    const game = GAMES.find((g) => g.slug === slug), points = defaultPoints(slug);
    patch({ game: slug, ...(game && !hasEntries ? { teamSize: String(game.teamSize) } : {}), ...(game && !drawn ? { format: game.format, placement: points.placement.join(", "), kill: String(points.kill) } : {}) });
  };

  const save = async (target: "draft" | "published" | "live") => {
    if (saving) return;
    const publish = target !== "draft";
    const found = hostErrors(form, new Date(), status === "new", publish, rules.esports);
    setChecked(publish ? "published" : "draft");
    const focus = () => setTimeout(() => (document.querySelector<HTMLElement>('[aria-invalid="true"]') || document.querySelector<HTMLElement>('[role="alert"]'))?.scrollIntoView({ block: "center" }), 50);
    if (Object.keys(found).length) { setError("Check the fields marked in red."); focus(); return; }
    setSaving(target);
    try {
      const payload: Record<string, unknown> = hostPayload(form);
      // Check-in may have been opened by hand; only a changed time replaces it.
      if (status !== "new" && form.checkInLead === initial.checkInLead && form.start?.getTime() === initial.start?.getTime()) delete payload.check_in_starts_at;
      await onSave({ ...payload, ...(target === "live" ? {} : { status: target }) });
    } catch (cause) {
      const field = HOST_FIELD_OF[errorField(cause) || ""];
      setError(problem(cause));
      if (field) { setServer({ [field]: problem(cause) }); focus(); }
      setSaving(null);
    }
  };

  const points = form.format === "points_table";
  const roomSize = ROOM_SIZE[form.game];
  const hasPrizes = cleanPrizes(form).length > 0;
  const registered = rules.esports.includes(form.game);
  // A fee is only offered to a college whose account Hash has set up. An old one stays visible, so it can be taken out.
  const mayCharge = organizer.can_charge || initial.charge;
  const fee = organizer.fee_free || status === "live" ? 0 : platformFee(rules, Number(form.teams) || 0, form.charge);
  const mayPublish = organizer.status === "verified";
  return (
    <form onSubmit={(e) => { e.preventDefault(); void save(status === "live" ? "live" : mayPublish && !fee ? "published" : "draft"); }}>
      <Section title="Game and format">
        <div className="flex flex-wrap gap-2">
          {GAMES.map((g) => <Pill key={g.slug} on={form.game === g.slug} onClick={() => pickGame(g.slug)}>{g.label}</Pill>)}
          <Pill on={form.game === "other"} onClick={() => pickGame("other")}>Other game</Pill>
        </div>
        {form.game === "other" && text("otherGame", "Name of the game", { maxLength: 60, className: "max-w-sm" })}
        <div className="grid gap-4 lg:grid-cols-2">
          <div>
            <span className={caption}>How it is played</span>
            <div className="flex flex-wrap gap-2">
              {(["points_table", "single_elimination"] as Format[]).map((id) => <Pill key={id} on={form.format === id} disabled={drawn} onClick={() => patch({ format: id })}>{id === "points_table" ? "Groups with points" : FORMAT_LABEL[id]}</Pill>)}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">{drawn ? "The teams are drawn, so this can no longer change." : points ? "Many teams in one room, placement and kill points. For BGMI, Free Fire and similar." : "Two teams in a match, the loser goes out. For Valorant, CS2 and similar."}</p>
          </div>
          <div>
            <span className={caption}>Team size</span>
            <div className="flex flex-wrap items-center gap-2">
              {TEAM_SIZES.map(([n, label]) => <Pill key={n} on={!otherSize && form.teamSize === n} disabled={hasEntries} onClick={() => { setOtherSize(false); patch({ teamSize: n }); }}>{label}</Pill>)}
              <Pill on={otherSize} disabled={hasEntries} onClick={() => setOtherSize(true)}>Other size</Pill>
              {otherSize && <input aria-label="Players in a team" type="number" min={1} max={20} className={cn(input, "w-20")} disabled={hasEntries} value={form.teamSize} onChange={(e) => patch({ teamSize: e.target.value })} {...invalidProps(errors.teamSize, "t-teamSize-error")} />}
            </div>
            <FieldError id="t-teamSize-error" message={errors.teamSize} className="mt-1" />
            {hasEntries && <p className="mt-1 text-xs text-muted-foreground">Teams have entered, so the team size and the fee can no longer change.</p>}
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {text("teams", "Teams that can enter", { type: "number", min: 2, max: 512, hint: points && roomSize ? `${roomSize} teams usually fit in one room, so ${roomSize * 4} teams make 4 groups.` : undefined })}
          {text("substitutes", "Substitutes in a team", { type: "number", min: 0, max: 19 })}
          {text("maps", "Maps", { maxLength: 300, placeholder: "Erangel, Miramar", hint: "With a comma between them" })}
        </div>
        {points && (
          <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
            <Field id="t-placement" label="Points from first place down" error={errors.placement}>
              {(props) => <><input {...props} className={input} value={form.placement} onChange={(e) => patch({ placement: e.target.value })} />
                <span className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">Official tables: {POINT_PRESETS.map((p) => <button key={p.id} type="button" className="min-h-9 font-medium text-primary hover:underline" onClick={() => patch({ placement: p.system.placement.join(", "), kill: String(p.system.kill) })}>{p.label}</button>)}</span></>}
            </Field>
            {text("kill", "Points for a kill", { inputMode: "decimal" })}
          </div>
        )}
      </Section>

      <Section title="Name and time">
        {text("title", "Tournament name", { maxLength: 100, placeholder: "Night Raid Cup, season 2" })}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {when("start", "Starts")}{when("end", "Ends (about)")}{when("deadline", "Entries close")}
          <Field id="t-checkInLead" label="Check-in by the teams" error={errors.checkInLead}>
            {(props) => <select {...props} className={input} value={form.checkInLead} onChange={(e) => patch({ checkInLead: e.target.value })}>
              {(CHECK_IN.some(([m]) => m === form.checkInLead) ? CHECK_IN : [...CHECK_IN, [form.checkInLead, `From ${form.checkInLead} minutes before`]]).map(([m, label]) => <option key={m} value={m}>{label}</option>)}
            </select>}
          </Field>
        </div>
        <div>
          <span className={caption}>Where is it played?</span>
          <div className="flex flex-wrap gap-2"><Pill on={form.venueType === "online"} onClick={() => patch({ venueType: "online" })}>Online</Pill><Pill on={form.venueType === "venue"} onClick={() => patch({ venueType: "venue" })}>At a venue</Pill></div>
        </div>
        {form.venueType === "venue" ? text("venue", "Address", { maxLength: 300 }) : text("server", "Server or region", { maxLength: 80, placeholder: "Asia", className: "max-w-sm" })}
      </Section>

      <Section title="Prizes and entry" hint="Hash does not hold any money. You pay the winners yourself, and your public page shows which prizes were paid.">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {form.prizes.map((p, i) => (
            <div key={i} className="flex items-center gap-2">
              <span className="w-8 shrink-0 text-xs font-semibold">{place(i + 1)}</span>
              <input aria-label={`Prize for ${place(i + 1)} place`} className={input} maxLength={130} placeholder={["5000", "3000", "Gaming mouse"][i] || "Prize"} value={p}
                onChange={(e) => patch({ prizes: form.prizes.map((row, n) => (n === i ? e.target.value : row)) })} {...invalidProps(errors.prizes, "t-prizes-error")} />
              <Button type="button" variant="ghost" size="icon-sm" aria-label={`Remove ${place(i + 1)} prize`} onClick={() => patch({ prizes: form.prizes.filter((_, n) => n !== i) })}><X /></Button>
            </div>
          ))}
        </div>
        {form.prizes.length < 10 && <Button type="button" size="sm" variant="outline" onClick={() => patch({ prizes: form.prizes.length ? [...form.prizes, ""] : ["", "", ""] })}><Plus />{form.prizes.length ? `${place(form.prizes.length + 1)} place` : "Add prizes"}</Button>}
        <FieldError id="t-prizes-error" message={errors.prizes} />
        {hasPrizes && (
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <span className={caption}>Who gives the prizes?</span>
              <div className="flex gap-2"><Pill on={form.prizeSource === "cafe"} onClick={() => patch({ prizeSource: "cafe" })}>We do</Pill><Pill on={form.prizeSource === "sponsor"} onClick={() => patch({ prizeSource: "sponsor" })}>A sponsor</Pill></div>
            </div>
            {form.prizeSource === "sponsor" && text("sponsor", "Sponsor's name", { maxLength: 120 })}
          </div>
        )}
        <div>
          <span className={caption}>Entry</span>
          {mayCharge ? <>
            <div className="flex flex-wrap items-center gap-2">
              <Pill on={!form.charge} disabled={hasEntries} onClick={() => patch({ charge: false })}>Free</Pill>
              <Pill on={form.charge} disabled={hasEntries || (hasPrizes && !form.charge && !registered)} onClick={() => patch({ charge: true })}>Entry fee</Pill>
              {form.charge && <span className="flex items-center gap-2 text-sm">₹<input aria-label="Fee for each team" inputMode="decimal" disabled={hasEntries} className={cn(input, "w-24")} value={form.fee} onChange={(e) => patch({ fee: e.target.value })} {...invalidProps(errors.fee, "t-fee-error")} />a team</span>}
            </div>
            <FieldError id="t-fee-error" message={errors.fee} className="mt-1" />
            <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
              {registered ? "This game is registered as an e-sport, so a fee and prizes can go together."
                : hasPrizes ? "With prizes, entry must be free. India's online gaming law treats prizes with a paid entry as an online money game."
                : "A tournament with a fee cannot have prizes. Teams pay your college account directly, and you mark each one as paid."}
            </p>
          </> : <p className="max-w-2xl text-sm">Entry is free for players. {organizer.kind === "college" ? "You can charge after your college gave its payment account and Hash has set it up." : "Only a verified college can charge for entry."}</p>}
        </div>
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" className="mt-1" checked={form.approval} onChange={(e) => patch({ approval: e.target.checked })} />
          <span>I accept each team myself<span className="block text-xs text-muted-foreground">Off: a team is in as soon as it enters{form.charge ? " and you mark its fee as paid" : ""}.</span></span>
        </label>
      </Section>

      <Section title="Rules and page">
        <Field id="t-rules" label="Rules" error={errors.rules}>{(props) => <textarea {...props} rows={5} maxLength={10000} className={area} value={form.rules} onChange={(e) => patch({ rules: e.target.value })} />}</Field>
        <Field id="t-description" label="About this tournament (optional)" error={errors.description}>{(props) => <textarea {...props} rows={2} maxLength={5000} className={area} value={form.description} onChange={(e) => patch({ description: e.target.value })} />}</Field>
        <div className="grid gap-3 sm:grid-cols-2">
          {text("stream", "Stream link (optional)", { maxLength: 500, placeholder: "youtube.com/@yourchannel/live" })}
          {text("discord", "Discord for teams (optional)", { maxLength: 500, placeholder: "discord.gg/yourserver" })}
        </div>
        <div><span className={caption}>Banner (optional)</span><ImagePick kind="banner" label="Choose a wide picture" value={form.banner} onChange={(banner, bannerId) => patch({ banner, bannerId })} className="h-36 w-72" /><FieldError message={errors.banner} /></div>
      </Section>

      <div className="sticky bottom-[58px] z-20 -mx-4 flex flex-wrap items-center justify-end gap-2 border-t border-border bg-card px-4 py-3 sm:-mx-6 sm:px-6 lg:bottom-0 lg:-mx-8 lg:px-8">
        {error ? <p role="alert" className="mr-auto text-sm font-medium text-red-300">{error}</p>
          : fee > 0 && <p className="mr-auto text-sm">Platform fee<span className="hidden sm:inline"> for this size</span>: <strong>{rupees(fee)}</strong><span className="hidden sm:inline">. You pay it after you save the draft.</span> {can("fees") && <Link href="/billing" target="_blank" className="hidden font-semibold sm:inline text-primary hover:underline">All fees</Link>}</p>}
        <Button type="button" variant="ghost" className="hidden sm:inline-flex" onClick={onCancel}>Cancel</Button>
        {status === "live" ? <Button type="submit" disabled={!!saving}>{saving ? "Saving…" : "Save"}</Button> : <>
          <Button type="button" variant={mayPublish && !fee ? "outline" : "default"} disabled={!!saving} onClick={() => save("draft")}>{saving === "draft" ? "Saving…" : "Save draft"}</Button>
          {mayPublish && !fee && <Button type="submit" disabled={!!saving}>{saving === "published" ? "Publishing…" : <span>Publish<span className="hidden sm:inline"> and open entries</span></span>}</Button>}
        </>}
      </div>
    </form>
  );
}
