"use client";

import { Analytics } from "@/components/analytics";
import { ConfirmDialogHost } from "@/components/confirm-dialog";
import { Toaster } from "@/components/ui/sonner";

export function Providers({ children }: { children: React.ReactNode }) {
  return <>{children}<ConfirmDialogHost /><Toaster /><Analytics /></>;
}
