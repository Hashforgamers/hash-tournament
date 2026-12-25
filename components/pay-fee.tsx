"use client";

import { toast } from "sonner";
import { useHost } from "@/components/shell";
import { problem } from "@/components/ui";
import { Button } from "@/components/ui/button";
import { payHash } from "@/lib/checkout";
import { rupees } from "@/lib/tournament-setup";

/** Opens Razorpay for a fee to Hash and says how it went. `onDone` runs after every attempt, because a payment can also finish later. */
export function PayFee({ path, amount, label = "Pay", onDone, disabled }: { path: string; amount: number; label?: string; onDone: (paid: boolean) => Promise<unknown> | void; disabled?: boolean }) {
  const { me } = useHost();
  return (
    <Button type="button" disabled={disabled} onClick={async () => {
      let paid = false;
      try {
        paid = await payHash(path, me.member.email);
        if (paid) toast.success("Payment received");
        else toast.info("Nothing was paid");
      } catch (cause) { toast.error(problem(cause)); }
      await onDone(paid);
    }}>{label} {rupees(amount)}</Button>
  );
}
