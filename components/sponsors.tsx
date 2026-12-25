"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { invalidProps } from "@/components/ui/field-error";
import { MAX_SPONSORS, type SponsorInput } from "@/lib/tournament-setup";
import { cn } from "@/lib/utils";

const input = "h-10 w-full rounded-lg border border-border bg-card px-3 text-[13px] text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/60 disabled:opacity-60";

/** Brands on the tournament page and poster. A logo is uploaded as soon as it is picked. */
export function Sponsors({ rows, upload, onChange, onBlur, invalid }: {
  rows: SponsorInput[]; upload: (logo: File) => Promise<{ url: string }>; onChange: (update: (rows: SponsorInput[]) => SponsorInput[]) => void;
  onBlur: () => void; invalid: ReturnType<typeof invalidProps>;
}) {
  const [busy, setBusy] = useState<number | null>(null);
  const [problem, setProblem] = useState("");
  const change = (i: number, values: Partial<SponsorInput>) => onChange((all) => all.map((row, n) => (n === i ? { ...row, ...values } : row)));
  const pick = async (i: number, file?: File) => {
    if (!file) return;
    setProblem("");
    if (file.size > 5 * 1024 * 1024) return setProblem("A logo can be at most 5 MB.");
    setBusy(i);
    try {
      change(i, { logo: (await upload(file)).url });
    } catch (cause) {
      setProblem(cause instanceof Error ? cause.message : "The logo could not upload. Try again.");
    } finally {
      setBusy(null);
    }
  };
  return (
    <div className="space-y-2">
      {rows.map((s, i) => (
        <div key={i} className="space-y-2 rounded-lg border border-border bg-card/40 p-2.5">
          <div className="flex items-center gap-2">
            <label title="Choose a logo" className="flex h-[34px] w-16 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-lg border border-dashed border-border bg-white/90 text-[11px] font-medium text-neutral-700 focus-within:ring-2 focus-within:ring-primary/60">
              {busy === i ? "…" : s.logo
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={s.logo} alt="" className="max-h-full max-w-full object-contain p-0.5" /> : "Logo"}
              <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" aria-label={`Logo of sponsor ${i + 1}`} disabled={busy !== null}
                onChange={(e) => { const file = e.target.files?.[0]; e.target.value = ""; void pick(i, file); }} />
            </label>
            <input aria-label={`Name of sponsor ${i + 1}`} className={input} maxLength={80} placeholder="Brand name" value={s.name}
              onChange={(e) => change(i, { name: e.target.value })} onBlur={onBlur} {...invalid} />
            <Button type="button" variant="ghost" size="icon-sm" aria-label={`Remove sponsor ${i + 1}`} disabled={busy !== null}
              onClick={() => onChange((all) => all.filter((_, n) => n !== i))}><X /></Button>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <input aria-label={`Website of sponsor ${i + 1}`} className={cn(input, "min-w-[180px] flex-1")} maxLength={500} inputMode="url" placeholder="Website (optional), brand.com"
              value={s.url} onChange={(e) => change(i, { url: e.target.value })} onBlur={onBlur} />
            <label className="flex items-center gap-2 text-xs text-foreground">
              <input type="checkbox" checked={s.main} onChange={(e) => onChange((all) => all.map((row, n) => ({ ...row, main: n === i && e.target.checked })))} />
              Presented by this brand
            </label>
          </div>
        </div>
      ))}
      {problem && <p role="alert" className="text-xs font-medium text-red-400">{problem}</p>}
      {rows.length < MAX_SPONSORS && (
        <Button type="button" size="sm" variant="outline" disabled={busy !== null}
          onClick={() => onChange((all) => [...all, { name: "", url: "", logo: "", main: false }])}><Plus />Add sponsor</Button>
      )}
    </div>
  );
}
