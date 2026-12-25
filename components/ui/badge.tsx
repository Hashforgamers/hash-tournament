import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

/** A status, square like a stamp. Buttons are rounder, so nobody tries to press it. */
const badgeVariants = cva("inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-sm px-1.5 py-px font-sans text-xs font-semibold normal-case tracking-normal", {
  variants: {
    variant: {
      neutral: "bg-muted text-muted-foreground",
      info: "bg-primary/10 text-primary",
      success: "bg-emerald-500/15 text-emerald-300",
      warning: "bg-amber-500/15 text-amber-200",
      danger: "bg-red-500/15 text-red-300",
      premium: "bg-white/15 text-white",
    },
  },
  defaultVariants: { variant: "neutral" },
})

export function Badge({ className, variant, ...props }: React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />
}
