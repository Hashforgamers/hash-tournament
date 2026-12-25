import { Check } from "lucide-react";
import type { HostTab, runSheet } from "@/lib/setup";
import { cn } from "@/lib/utils";

/** The tournament from start to end, with the step that is open now. Each step opens its tab. */
export function RunSheet({ steps, onOpen }: { steps: ReturnType<typeof runSheet>; onOpen: (tab: HostTab) => void }) {
  return (
    <ol aria-label="Steps of the tournament" className="flex">
      {steps.map((s, i) => (
        <li key={s.id} aria-current={s.state === "now" ? "step" : undefined} className="min-w-0 flex-1 last:flex-none">
          <button type="button" onClick={() => onOpen(s.tab)} className="group w-full rounded-lg pb-1 pr-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
            <span className="flex items-center" aria-hidden>
              <span className={cn("grid h-6 w-6 shrink-0 place-items-center rounded-full border-2", s.state === "done" ? "border-go bg-go text-black" : s.state === "now" ? "border-primary bg-primary" : "border-foreground/25 bg-background")}>
                {s.state === "done" ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : s.state === "now" && <span className="h-2 w-2 rounded-full bg-black" />}</span>
              {i < steps.length - 1 && <span className={cn("-mr-2 h-[3px] flex-1", s.state === "done" ? "bg-go" : "bg-foreground/15")} />}
            </span>
            <span className={cn("mt-1.5 block text-sm font-semibold group-hover:underline", s.state === "later" && "text-muted-foreground")}>{s.label}{s.state === "done" && <span className="sr-only"> done</span>}</span>
            <span className="block text-xs text-muted-foreground">{s.note}</span>
          </button>
        </li>
      ))}
    </ol>
  );
}
