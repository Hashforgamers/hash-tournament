"use client";

import { useMemo } from "react";
import { Copy, Download, ExternalLink, Share2 } from "lucide-react";
import { toast } from "sonner";
import { input } from "@/components/ui";
import { Button } from "@/components/ui/button";
import {
  QR_SOURCE, SHARE_SOURCE, WEBSITE_URL, canvasToPngBlob, downloadBlob, fileSafeName, renderQrCanvas,
} from "@/lib/poster-output";
import type { EventItem } from "@/lib/types";
import { encodeQr, qrSvgPath } from "@/lib/qr-code";
import { cupPath, gameLabel, rupees } from "@/lib/tournament-setup";

export function ShareTab({ event, host }: { event: EventItem; host: string }) {
  const url = `${WEBSITE_URL}${cupPath(event.id)}`;
  const shareUrl = `${url}?${new URLSearchParams(SHARE_SOURCE)}`;
  const qrUrl = `${url}?${new URLSearchParams(QR_SOURCE)}`;
  const qr = useMemo(() => encodeQr(qrUrl, "Q"), [qrUrl]);
  if (event.status === "draft") return <p className="py-10 text-center text-sm text-muted-foreground">Publish the tournament to get its link and QR.</p>;

  const when = new Date(event.start_at).toLocaleString("en-IN", { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit" });
  const entry = event.registration_fee ? `Entry ${rupees(event.registration_fee)} for each ${(event.max_team_size || 1) === 1 ? "player" : "team"}` : "Free entry";
  const text = `${event.title}${host ? ` by ${host}` : ""}\n${gameLabel(event.game)}, ${when}\n${entry}\nEnter here:`;
  const guard = (task: () => Promise<void> | void) => async () => {
    try { await task(); } catch (e) { toast.error(e instanceof Error ? e.message : "Something went wrong. Try again."); }
  };

  return (
    <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_240px]">
      <div className="space-y-4">
        <div>
          <label htmlFor="cup-url" className="mb-1 block text-sm font-semibold">Link for players</label>
          <div className="flex flex-wrap gap-2">
            <input id="cup-url" readOnly value={url} onFocus={(e) => e.currentTarget.select()} className={`${input} flex-1 basis-56`} />
            <Button type="button" variant="outline" onClick={guard(async () => { await navigator.clipboard.writeText(shareUrl); toast.success("Link copied"); })}><Copy />Copy</Button>
            <Button type="button" variant="outline" asChild><a href={url} target="_blank" rel="noopener noreferrer"><ExternalLink />Open</a></Button>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" asChild><a href={`https://wa.me/?text=${encodeURIComponent(`${text} ${shareUrl}`)}`} target="_blank" rel="noopener noreferrer"><Share2 />Share on WhatsApp</a></Button>
          <Button type="button" variant="outline" onClick={guard(async () => downloadBlob(await canvasToPngBlob(renderQrCanvas(qrUrl)), `tournament-${fileSafeName(event.title)}-qr.png`))}><Download />QR only</Button>
        </div>
        <p className="text-xs text-muted-foreground">
          {event.visibility === false ? "This tournament is hidden, so players cannot open the link." : "Players open the link, log in and enter. The tournament is also on your page and on the tournaments page of the Hash website."}
        </p>
      </div>
      <div className="mx-auto w-full max-w-[240px] rounded-lg bg-white p-3">
        <svg viewBox={`-2 -2 ${qr.size + 4} ${qr.size + 4}`} role="img" aria-label={`QR code for ${url}`} className="block h-auto w-full" shapeRendering="crispEdges">
          <path d={qrSvgPath(qr)} fill="#000" />
        </svg>
      </div>
    </div>
  );
}
