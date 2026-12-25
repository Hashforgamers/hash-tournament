"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { pageView } from "@/lib/analytics";

export function Analytics() {
  const path = usePathname();
  useEffect(() => { if (path) pageView(path); }, [path]);
  return null;
}
