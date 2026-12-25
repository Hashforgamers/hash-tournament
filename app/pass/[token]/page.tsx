"use client";

import { useParams } from "next/navigation";
import { Printer } from "lucide-react";
import { PassCard } from "@/components/pass-card";
import { LinkState, PublicPage, useLink } from "@/components/public-page";
import { Note, shortTime } from "@/components/ui";
import { Button } from "@/components/ui/button";
import type { PublicPass } from "@/lib/api";
import { passView } from "@/lib/pass";

export default function PassPage() {
  const { token } = useParams<{ token: string }>();
  const { data, error, load } = useLink<PublicPass>(`/pass/${token}`);
  if (!data) return <LinkState error={error} onRetry={load} />;
  return (
    <PublicPage>
      <h1 className="sr-only">Pass of {data.name} for {data.event.title}</h1>
      <div className="flex flex-col items-center gap-5">
        <PassCard pass={passView(data.event, data.team, data)} state={data.valid ? "valid" : "void"} />
        {!data.valid ? <Note tone="danger" title="This pass is not valid">{data.event.status === "canceled" ? "The tournament was canceled." : "The team is no longer in this tournament. Ask your captain."}</Note>
          : data.checked_in_at ? <Note tone="success" title={`Checked in, ${shortTime(data.checked_in_at)}`}>This pass was already used at the gate.</Note>
          : <p className="no-print max-w-[340px] text-center text-sm">{data.event.venue_type === "venue" ? "Show this at the gate. It works once, so do not share it." : "Keep this pass. The host can ask for it at check-in."}</p>}
        <Button className="no-print" variant="outline" onClick={() => window.print()}><Printer />Print or save</Button>
      </div>
    </PublicPage>
  );
}
