"use client"

import { Toaster as Sonner } from "sonner"

export function Toaster() {
  return <Sonner theme="light" position="bottom-center" offset={24} mobileOffset={{ bottom: 84, left: 16, right: 16 }} richColors closeButton toastOptions={{ style: { fontFamily: "inherit", fontSize: 15 } }} />
}
