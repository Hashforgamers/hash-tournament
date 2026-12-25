"use client";

import { useCallback, useState } from "react";
import { toast } from "sonner";
import { FieldError, invalidProps } from "@/components/ui/field-error";
import { cn } from "@/lib/utils";

export const input = "h-11 w-full min-w-0 rounded-lg border border-border bg-white/[0.05] px-3.5 text-base text-foreground placeholder:text-muted-foreground/70 hover:border-foreground/30 focus:outline-none focus:border-white/50 focus:ring-1 focus:ring-white/50 disabled:bg-muted/60 disabled:opacity-70 aria-[invalid=true]:border-red-400 sm:h-10 sm:text-sm";
export const area = "w-full rounded-lg border border-border bg-white/[0.05] px-3.5 py-2.5 text-base text-foreground placeholder:text-muted-foreground/70 hover:border-foreground/30 focus:outline-none focus:border-white/50 focus:ring-1 focus:ring-white/50 disabled:bg-muted/60 aria-[invalid=true]:border-red-400 sm:text-sm";
export const caption = "mb-1 block text-sm font-semibold text-foreground";
export const panel = "rounded-xl border border-border bg-card p-4 sm:p-5";

/** A list over the full width of the page: rows with a line between them, no box. */
export const rows = "-mx-4 divide-y divide-border border-y border-border sm:-mx-6 lg:-mx-8";
export const rowPad = "px-4 sm:px-6 lg:px-8";

export const shortTime = (iso: string) => new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
export const place = (n: number) => `${n}${n % 100 > 10 && n % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] || "th"}`;
export const problem = (cause: unknown) => (cause instanceof Error ? cause.message : "Something went wrong. Try again.");

/** Label, input and its error. `children` gets the props the input needs. */
export function Field({ id, label, hint, error, className, children }: {
  id: string; label: string; hint?: string; error?: string; className?: string;
  children: (props: { id: string } & ReturnType<typeof invalidProps>) => React.ReactNode;
}) {
  return (
    <div className={className}>
      <label className={caption} htmlFor={id}>{label}</label>
      {children({ id, ...invalidProps(error, `${id}-error`) })}
      <FieldError id={`${id}-error`} message={error} className="mt-1" />
      {hint && !error && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="border-y border-border py-14 text-center text-sm text-muted-foreground">{children}</p>;
}

/** One part of a page: its title on the left, its content over the rest of the width. */
export function Section({ title, hint, children }: { title: React.ReactNode; hint?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="grid gap-x-10 gap-y-4 border-t border-border py-7 lg:grid-cols-[220px_minmax(0,1fr)] xl:grid-cols-[280px_minmax(0,1fr)]">
      <div><h2 className="text-lg font-bold leading-snug">{title}</h2>{hint && <div className="mt-1 text-sm text-muted-foreground">{hint}</div>}</div>
      <div className="min-w-0 space-y-5">{children}</div>
    </section>
  );
}

/** One choice out of a few. */
export function Pill({ on, className, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { on: boolean }) {
  return (
    <button type="button" aria-pressed={on} {...props}
      className={cn("min-h-11 rounded-full border px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-10",
        on ? "border-white bg-white text-black" : "border-border bg-card text-foreground hover:border-foreground/40", className)} />
  );
}

const NOTE = { info: "border-primary/25 bg-primary/5", warning: "border-amber-400/30 bg-amber-500/10", danger: "border-red-400/30 bg-red-500/10", success: "border-emerald-400/30 bg-emerald-500/10" };

/** A message that belongs to the page, not to one field. */
export function Note({ tone = "info", title, className, children, action }: { tone?: keyof typeof NOTE; title?: React.ReactNode; className?: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div role="status" className={cn("flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm", NOTE[tone], className)}>
      <div className="min-w-0 flex-1 basis-60 break-words">{title && <p className="font-semibold">{title}</p>}{children}</div>
      {action}
    </div>
  );
}

export const day = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
export const longTime = (iso: string) => new Date(iso).toLocaleString("en-IN", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

/** Copies text and says so. */
export async function copy(text: string, what = "Link") {
  try { await navigator.clipboard.writeText(text); toast.success(`${what} copied`); } catch { toast.error("Your browser did not allow copying. Select the text and copy it."); }
}

/** Runs a write, shows its error as a toast, then reloads. Resolves to false when it failed. */
export type Run = (key: string, action: () => Promise<unknown>, done?: string) => Promise<boolean>;

export function useRun(reload: () => Promise<unknown>): { run: Run; busy: string | null } {
  const [busy, setBusy] = useState<string | null>(null);
  const run: Run = useCallback(async (key, action, done) => {
    setBusy(key);
    let ok = true;
    try {
      await action();
    } catch (cause) {
      toast.error(problem(cause));
      ok = false;
    }
    // Also after an error: a teammate may have changed it.
    await reload().catch(() => undefined);
    setBusy(null);
    if (ok && done) toast.success(done);
    return ok;
  }, [reload]);
  return { run, busy };
}
