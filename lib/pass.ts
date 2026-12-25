import { longTime } from "@/components/ui";
import type { PassView } from "@/components/pass-card";
import type { GatePass, PublicEvent } from "@/lib/api";

export const passUrl = (token: string) => `${window.location.origin}/pass/${token}`;

export function passView(event: PublicEvent, team: string, pass: GatePass & { token: string }): PassView {
  return { player: pass.name, team, code: pass.code, url: passUrl(pass.token), title: event.title, when: longTime(event.start_at),
    place: event.venue_type === "venue" && event.venue ? event.venue : `Online, hosted by ${event.host}` };
}
