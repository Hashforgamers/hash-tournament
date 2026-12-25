"use client";

import { ThemeProvider } from "next-themes";
import { ConfirmDialogHost } from "@/components/confirm-dialog";
import { Toaster } from "@/components/ui/sonner";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" forcedTheme="dark" enableSystem={false}>
      {children}<ConfirmDialogHost /><Toaster theme="dark" position="top-right" richColors closeButton />
    </ThemeProvider>
  );
}
