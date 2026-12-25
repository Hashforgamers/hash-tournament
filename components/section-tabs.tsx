"use client"
import { useEffect, useRef } from "react"
import { cn } from "@/lib/utils"

export type SectionTab<T extends string> = { id: T; label: string; /** Hidden when 0. */ badge?: number | null; badgeTone?: "default" | "warn" }

export function SectionTabs<T extends string>({ tabs, value, onChange, label }: { tabs: SectionTab<T>[]; value: T; onChange: (id: T) => void; label: string }) {
  const list = useRef<HTMLDivElement>(null)
  // On a phone the row scrolls, so the open tab is brought into view.
  useEffect(() => {
    const row = list.current, open = row?.querySelector<HTMLElement>('[aria-selected="true"]')
    if (row && open) row.scrollTo({ left: open.offsetLeft - row.clientWidth / 2 + open.clientWidth / 2 })
  }, [value])
  return (
    <div ref={list} role="tablist" aria-label={label} className="no-bar relative -mx-4 flex gap-1 overflow-x-auto border-b border-border px-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
      {tabs.map(({ id, label: text, badge, badgeTone }) => {
        const active = id === value
        return (
          <button key={id} type="button" role="tab" aria-selected={active} onClick={() => onChange(id)}
            className={cn("-mb-px flex min-h-11 shrink-0 items-center gap-2 rounded-t-lg border-b-[3px] px-3 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary",
              active ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}>
            {text}
            {!!badge && <span className={cn("min-w-[22px] rounded-full px-1.5 text-center text-xs font-bold tabular-nums", badgeTone === "warn" ? "bg-amber-500/20 text-amber-200" : "bg-muted text-muted-foreground")}>{badge}</span>}
          </button>
        )
      })}
    </div>
  )
}
