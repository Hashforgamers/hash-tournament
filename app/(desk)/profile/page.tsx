"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { ImagePick } from "@/components/image-pick";
import { useHost } from "@/components/shell";
import { Field, Pill, Section, area, caption, input, problem } from "@/components/ui";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field-error";
import { WEBSITE_URL } from "@/lib/poster-output";
import { errorField, hostApi, type Me, type Organizer } from "@/lib/api";
import { KINDS } from "@/lib/setup";
import { GAMES } from "@/lib/tournament-setup";
import { sanitizePhoneInput } from "@/lib/validation";
import { cn } from "@/lib/utils";

type TextKey = "name" | "contact_name" | "phone" | "city" | "about" | "logo_url" | "website_url" | "instagram_url" | "discord_url" | "youtube_url" | "experience" | "registration_number";
const TEXTS: TextKey[] = ["name", "contact_name", "phone", "city", "about", "logo_url", "website_url", "instagram_url", "discord_url", "youtube_url", "experience", "registration_number"];
type Form = Record<TextKey, string> & { kind: string; games: string[]; other: string };

const fromOrganizer = (o: Organizer): Form => ({
  ...(Object.fromEntries(TEXTS.map((key) => [key, o[key] || ""])) as Record<TextKey, string>), kind: o.kind || "community",
  games: o.games.filter((g) => GAMES.some((known) => known.slug === g)), other: o.games.filter((g) => !GAMES.some((known) => known.slug === g)).join(", "),
});

export default function ProfilePage() {
  const router = useRouter();
  const { me, setMe, can } = useHost();
  const { organizer } = me;
  const [form, setForm] = useState<Form>(() => fromOrganizer(organizer));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const locked = !can("owner") || organizer.status === "suspended";
  const applying = organizer.status === "draft" || organizer.status === "rejected";

  const patch = (values: Partial<Form>) => { setForm((f) => ({ ...f, ...values })); setErrors({}); };
  const text = (key: TextKey, label: string, more: { placeholder?: string; hint?: string; max?: number; className?: string; disabled?: boolean } = {}) => (
    <Field id={`o-${key}`} label={label} hint={more.hint} error={errors[key]} className={more.className}>
      {(props) => <input {...props} className={input} maxLength={more.max || 300} placeholder={more.placeholder} disabled={locked || more.disabled} value={form[key]}
        onChange={(e) => patch({ [key]: key === "phone" ? sanitizePhoneInput(e.target.value) : e.target.value })} />}
    </Field>
  );
  const submit = async () => {
    if (saving) return;
    setSaving(true);
    setErrors({});
    try {
      const values = Object.fromEntries(TEXTS.map((key) => [key, form[key].trim()]));
      const next = await hostApi<Me>("/profile", "PATCH", { ...values, kind: form.kind, games: [...form.games, ...form.other.split(",").map((g) => g.trim()).filter(Boolean)] });
      setMe(next);
      setForm(fromOrganizer(next.organizer));
      toast.success("Saved");
      if (applying) router.push("/verification");
    } catch (cause) {
      setErrors({ [errorField(cause) || "form"]: problem(cause) });
      setTimeout(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(), 50);
    } finally {
      setSaving(false);
    }
  };
  const known = ["name", "contact_name", "phone", "city", "about", "website_url", "instagram_url", "discord_url", "youtube_url", "games", "experience", "registration_number", "logo_url"];
  const loose = Object.entries(errors).find(([key]) => !known.includes(key))?.[1];

  return (
    <form onSubmit={(e) => { e.preventDefault(); void submit(); }} >
      <PageHeader title="Organization"
        actions={organizer.status === "verified" && organizer.slug && <Button type="button" variant="outline" asChild><a href={`${WEBSITE_URL}/organizers/${organizer.slug}`} target="_blank" rel="noopener noreferrer"><ExternalLink />Public page</a></Button>} />

      <div className="mt-5" />
      <Section title="What players see" hint="Your name and logo are on every tournament and on your public page.">
        <div className="flex flex-wrap items-start gap-4">
          <ImagePick kind="logo" label="Logo" value={form.logo_url} disabled={locked} onChange={(url) => patch({ logo_url: url })} className="h-20 w-20" />
          <div className="grid min-w-[240px] flex-1 gap-3 sm:grid-cols-2">
            {text("name", "Name", { max: 120, placeholder: "Night Raid Esports", disabled: organizer.status === "verified", hint: organizer.status === "verified" ? "Ask Hash to change a verified name." : undefined })}
            {text("city", "City", { max: 80, placeholder: "Mumbai" })}
          </div>
        </div>
        <div>
          <span className={caption}>What are you?</span>
          <div className="flex flex-wrap gap-2">{KINDS.map(([id, label]) => <Pill key={id} on={form.kind === id} disabled={locked || organizer.status !== "draft" && organizer.status !== "rejected"} onClick={() => patch({ kind: id })}>{label}</Pill>)}</div>
        </div>
        <Field id="o-about" label="About" error={errors.about}>
          {(props) => <textarea {...props} rows={3} maxLength={2000} className={area} disabled={locked} placeholder="Who you are and what tournaments you run" value={form.about} onChange={(e) => patch({ about: e.target.value })} />}
        </Field>
        <div>
          <span className={caption}>Games you run</span>
          <div className="flex flex-wrap gap-2">{GAMES.map((g) => <Pill key={g.slug} on={form.games.includes(g.slug)} disabled={locked}
            onClick={() => patch({ games: form.games.includes(g.slug) ? form.games.filter((x) => x !== g.slug) : [...form.games, g.slug] })}>{g.label}</Pill>)}</div>
          <input aria-label="Other games" className={cn(input, "mt-2 max-w-sm")} maxLength={200} disabled={locked} placeholder="Other games, with a comma between them" value={form.other} onChange={(e) => patch({ other: e.target.value })} />
          <FieldError message={errors.games} className="mt-1" />
        </div>
      </Section>
      <Section title="Links" hint="At least one, so players can find your community.">
        <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">
          {text("instagram_url", "Instagram", { placeholder: "instagram.com/yourpage" })}
          {text("discord_url", "Discord", { placeholder: "discord.gg/yourserver" })}
          {text("youtube_url", "YouTube", { placeholder: "youtube.com/@yourchannel" })}
          {text("website_url", "Website", { placeholder: "yourteam.com" })}
        </div>
      </Section>

      <Section title="Only for Hash" hint="Players never see this.">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {text("contact_name", "Contact person", { max: 120 })}
          {text("phone", "Phone number", { max: 20, hint: "Hash may call to check who you are." })}
          {text("registration_number", "Company or GST number (if you have one)", { max: 80 })}
        </div>
        <Field id="o-experience" label="Tournaments you ran before" error={errors.experience} hint="Links to past brackets, streams or result posts make the check faster.">
          {(props) => <textarea {...props} rows={3} maxLength={2000} className={area} disabled={locked} value={form.experience} onChange={(e) => patch({ experience: e.target.value })} />}
        </Field>
      </Section>

      {!locked && (
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-4">
          <FieldError message={loose} className="mr-auto" />
          <Button type="submit" loading={saving}>{applying ? "Save and continue" : "Save"}</Button>
        </div>
      )}
      {!can("owner") && <p className="text-xs text-muted-foreground">Only an owner can change this.</p>}
    </form>
  );
}
