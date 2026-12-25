import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

/** A status, square like a stamp. Buttons are rounder, so nobody tries to press it. */
const badgeVariants = cva("inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-sm px-1.5 py-px text-xs font-semibold", {
  variants: {
    variant: {
      neutral: "bg-muted text-muted-foreground",
      info: "bg-primary/10 text-primary",
      success: "bg-green-100 text-green-800",
      warning: "bg-amber-100 text-amber-900",
      danger: "bg-red-100 text-red-800",
      premium: "bg-foreground text-white",
    },
  },
  defaultVariants: { variant: "neutral" },
})

export function Badge({ className, variant, ...props }: React.HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />
}
