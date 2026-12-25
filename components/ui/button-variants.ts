import { cva } from "class-variance-authority"

// Kept outside button.tsx (a client component) so server components can use the styles.
// 44px high on a phone, 40px with a mouse; inputs use the same heights.
export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-[18px] [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-white hover:bg-rail",
        destructive: "bg-red-700 text-white hover:bg-red-800",
        outline: "border border-border bg-card text-foreground hover:border-foreground/40 hover:bg-muted/50",
        ghost: "text-muted-foreground hover:bg-muted hover:text-foreground",
        link: "h-auto p-0 text-primary underline-offset-4 hover:underline",
        go: "bg-go text-foreground hover:bg-go/80",
        "soft-success": "bg-green-100 text-green-800 hover:bg-green-200",
      },
      size: {
        default: "h-11 px-4 sm:h-10",
        sm: "h-10 px-3 sm:h-8 sm:px-2.5",
        lg: "h-12 px-6 text-base",
        icon: "h-11 w-11 sm:h-10 sm:w-10",
        "icon-sm": "h-10 w-10 sm:h-8 sm:w-8",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  }
)
