import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 text-center">
      <h1 className="text-lg font-semibold">This page does not exist</h1>
      <Button asChild><Link href="/">Go to your tournaments</Link></Button>
    </main>
  );
}
