"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { LinkState, PublicPage, useLink } from "@/components/public-page";
import { Note, longTime, panel, problem } from "@/components/ui";
import { Button } from "@/components/ui/button";
import { publicApi, type PublicOffer } from "@/lib/api";
import { WEBSITE_URL } from "@/lib/poster-output";
import { gameLabel, rupees } from "@/lib/tournament-setup";

export default function SponsorPage() {
  const { token } = useParams<{ token: string }>();
  const { data, setData, error, load } = useLink<PublicOffer>(`/sponsor/${token}`);
  const [sure, setSure] = useState(false);
  if (!data) return <LinkState error={error} onRetry={load} />;
  const { event } = data;
  const answer = async (accept: boolean) => {
    try { setData(await publicApi<PublicOffer>(`/sponsor/${token}`, "POST", { accept })); } catch (cause) { toast.error(problem(cause)); await load(); }
  };
  const agreed = data.status === "agreed" || data.status === "paid";
  return (
    <PublicPage>
      <header>
        <h1 className="narrow break-words text-3xl font-extrabold">{event.host} would like {data.name} as a sponsor</h1>
        <p className="mt-1">{event.title}, {gameLabel(event.game)}, {longTime(event.start_at)}, {event.venue_type === "venue" ? event.venue : "online"}</p>
        {event.host_slug && <a className="mt-1 inline-block text-sm font-semibold text-primary hover:underline" href={`${WEBSITE_URL}/organizers/${event.host_slug}`} target="_blank" rel="noopener noreferrer">See the host&apos;s page</a>}
      </header>
      {agreed ? <Note tone="success" title="You accepted this offer">{data.status === "paid" ? `${event.host} received your payment.` : `${event.host} contacts you about the payment.`} Your brand shows on the tournament page.</Note>
        : data.status === "declined" ? <Note title="You refused this offer">Contact {event.host} if you change your mind.</Note>
        : !data.open && <Note title="This offer is closed">Contact {event.host}.</Note>}
      <section className={`${panel} space-y-5`}>
        <div className="flex items-center justify-between gap-4 border-b border-border pb-4">
          <div><p className="text-sm text-muted-foreground">You pay {event.host}</p><p className="narrow text-4xl font-extrabold tabular-nums">{data.amount ? rupees(data.amount) : "No money"}</p></div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {data.logo_url && <img src={data.logo_url} alt={`Logo of ${data.name}`} className="h-16 max-w-[130px] object-contain" />}
        </div>
        <div>
          <h2 className="text-lg font-bold">What {data.name} gets</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {data.presenter && <li>The tournament is presented by {data.name}</li>}
            <li>Your name, logo and link on the tournament page and poster</li>
            {data.promises.map((text) => <li key={text} className="break-words">{text}</li>)}
          </ul>
        </div>
        <p className="text-sm text-muted-foreground">This is an agreement between you and {event.host}. Pay {event.host} directly. Hash does not collect sponsor money and is not a party to it.</p>
        {data.open && (
          <div className="space-y-3 border-t border-border pt-4">
            <label className="flex items-start gap-3 text-sm"><input type="checkbox" className="mt-0.5" checked={sure} onChange={(e) => setSure(e.target.checked)} /><span>I may decide this for {data.name}.</span></label>
            <div className="flex flex-wrap gap-2"><Button size="lg" disabled={!sure} onClick={() => answer(true)}>Accept the offer</Button><Button size="lg" variant="outline" disabled={!sure} onClick={() => answer(false)}>Refuse</Button></div>
          </div>
        )}
      </section>
    </PublicPage>
  );
}
