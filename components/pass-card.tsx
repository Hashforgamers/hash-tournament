import { Qr } from "@/components/qr";
import { cn } from "@/lib/utils";

export interface PassView { player: string; team: string; code: string; url: string; title: string; when: string; place: string }

/** What a player shows at the gate. The same card is printed for a lanyard. */
export function PassCard({ pass, state = "valid", className }: { pass: PassView; state?: "valid" | "used" | "void"; className?: string }) {
  return (
    <article aria-label={`Pass of ${pass.player}`} className={cn("flex w-full max-w-[340px] flex-col overflow-hidden rounded-[22px] bg-rail text-white shadow-[0_18px_40px_-18px_rgb(40_16_79/0.6)] [print-color-adjust:exact]", className)}>
      <div className="flex justify-center pt-3.5"><span className="pass-slot" /></div>
      <div className="px-5 pb-4 pt-3">
        <p className="narrow break-words text-xl font-bold leading-tight">{pass.title}</p>
        <p className="mt-1 text-sm text-white/80">{pass.when}<br />{pass.place}</p>
      </div>
      <div className="relative mx-5 rounded-lg bg-white p-2">
        <Qr value={pass.url} label={`QR code of the pass for ${pass.player}`} className={cn("block w-full", state === "void" && "opacity-10")} />
        {state === "void" && <p className="absolute inset-0 grid place-items-center text-center text-xl font-bold text-red-700">Not valid</p>}
      </div>
      <div className={cn("mt-4 flex items-end justify-between gap-3 px-5 py-4 text-foreground", state === "void" ? "bg-red-200" : "bg-go")}>
        <div className="min-w-0">
          <p className="narrow break-words text-2xl font-extrabold leading-[1.05]">{pass.player}</p>
          <p className="mt-0.5 break-words text-sm font-semibold">{pass.team}</p>
        </div>
        <p className="shrink-0 text-right text-xs leading-tight">Code<br /><strong className="text-base tabular-nums tracking-wide">{pass.code.slice(0, 4)} {pass.code.slice(4)}</strong></p>
      </div>
    </article>
  );
}
