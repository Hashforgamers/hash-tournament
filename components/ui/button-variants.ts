import { cva } from "class-variance-authority"

// Kept outside button.tsx (a client component) so server components can use the styles.
// 44px high on a phone, 40px with a mouse; inputs use the same heights.
export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ring-offset-background disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-[18px] [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-white text-black hover:bg-primary",
        destructive: "bg-red-600 text-white hover:bg-red-500",
        outline: "border border-white/25 text-foreground hover:border-white hover:bg-white hover:text-black",
        ghost: "text-muted-foreground hover:bg-muted hover:text-foreground",
        link: "h-auto p-0 text-primary underline-offset-4 hover:underline",
        dark: "bg-black text-white hover:bg-black/75",
        go: "bg-go text-black hover:bg-go/80",
        "soft-success": "bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25",
      },
      size: {
        default: "h-11 px-5 sm:h-10",
        sm: "h-10 px-3 sm:h-9 sm:px-3.5",
        lg: "h-12 px-6 text-base",
        icon: "h-11 w-11 sm:h-10 sm:w-10",
        "icon-sm": "h-10 w-10 sm:h-9 sm:w-9",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  }
)
