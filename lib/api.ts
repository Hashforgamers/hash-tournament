import { trackStep } from "@/lib/analytics";
import { ApiError, httpJson } from "@/lib/http";
import type { EventItem, PrizeRow, Registration, Standing, TournamentMatch } from "@/lib/types";

/** Same origin: proxy.ts forwards it to hfg-dashboard. */
const BASE = "/api/host";
const TOKEN = "hash_organizer_token_v1";

export type HostStatus = "draft" | "submitted" | "verified" | "rejected" | "suspended";
export type HostRole = "owner" | "manager" | "referee" | "gate" | "finance";
/** What a role may do. The API sends the list and checks it again on every call. */
export type Can = "owner" | "view" | "run" | "results" | "gate" | "money" | "fees" | "sponsors" | "disputes";

export interface Organizer {
  id: number; name: string; slug: string | null; kind: string; contact_name: string | null; phone: string | null; city: string | null;
  about: string | null; logo_url: string | null; website_url: string | null; instagram_url: string | null; discord_url: string | null;
  youtube_url: string | null; experience: string | null; registration_number: string | null; games: string[]; status: HostStatus;
  review_note: string | null; verified_at: string | null; missing: string[]; terms_at: string | null; fee_free: boolean; can_charge: boolean;
}
export interface HostMember { id: number; email: string; name: string | null; role: HostRole; can: Can[]; last_login_at: string | null }
export interface Rules { verification_fee: number; platform_fees: { teams: number; free: number; paid: number }[]; dispute_days: number; esports: string[] }
export interface Me { member: HostMember; organizer: Organizer; rules: Rules }

export type Account = { name: string; upi?: string; account?: string; ifsc?: string };
export type DocumentKind = "pan" | "id_proof" | "committee_letter";
export interface HostDocument {
  id: string; kind: DocumentKind; id_type: string | null; file_name: string; status: "waiting" | "accepted" | "rejected"; note: string | null;
  uploaded_at: string; has_file: boolean;
}
export interface Verification {
  fee: number; fee_paid_at: string | null; documents: HostDocument[]; needed: DocumentKind[]; left: string[];
  committee: { name: string | null; role: string | null; email: string | null; asked_at: string | null; confirmed_at: string | null; terms: string | null };
  payment: { details: Account | null; set_at: string | null };
}
export interface HashPayment { id: string; purpose: "verification" | "platform"; description: string; amount: number; status: "paid" | "refund_due" | "refunded"; payment_id: string | null; paid_at: string | null }

export type DisputeTopic = "result" | "cheating" | "prize" | "payment" | "other";
export interface Dispute {
  id: string; registration_id: string; topic: DisputeTopic; body: string; proof_url: string | null; status: "open" | "decided" | "escalated" | "closed";
  decision: string | null; decided_at: string | null; decided_by?: string | null; appeal: string | null; escalated_at: string | null;
  final_decision: string | null; closed_at: string | null; created_at: string; team?: string;
}
export interface HostSponsor {
  id: string; name: string; presenter: boolean; logo_url: string | null; website_url: string | null; contact_name: string | null; email: string | null;
  phone: string | null; amount: number; promises: { text: string; done: boolean }[]; note: string | null; status: "talking" | "agreed" | "paid" | "declined"; offer_url: string;
}
export interface GatePass { id: string; name: string; code: string; checked_in_at: string | null }
export interface GateList {
  event: { id: string; title: string; venue: string | null; start_at: string; venue_type: string; status: string };
  teams: { registration_id: string; team: string; players: GatePass[] }[]; players: number; inside: number;
}
export interface ScanResult { result: "in" | "used"; team: string; player: GatePass; checked_in_by: string | null; inside: number; of: number }

/** Pages that open with a private link. */
export interface PublicEvent {
  id: string; title: string; game: string; start_at: string; status: string; venue_type: string; venue: string | null; host: string; host_slug: string | null; banner: string | null;
}
export interface PublicEntry {
  event: PublicEvent; team: string; status: string; approval: boolean; fee: number; payment_status: string; pay_to: Account | null;
  payment_reference: string | null; payment_sent_at: string | null; pay_note: string; passes: (GatePass & { token: string })[]; disputes: Dispute[]; dispute_until: string | null;
  prize: (PrizeRow & { paid_at: string | null; reference: string | null; confirmed_at: string | null; send_to: { name: string; to: string } | null }) | null;
}
export interface PublicPass extends GatePass { token: string; team: string; valid: boolean; event: PublicEvent }
export interface PublicOffer { event: PublicEvent; name: string; logo_url: string | null; amount: number; presenter: boolean; promises: string[]; status: string; open: boolean }
export interface PublicApproval {
  college: string | null; city: string | null; person: string | null; about: string | null; name: string | null; role: string | null; payment: Account | null; confirmed_at: string | null; answered?: boolean;
}

export interface PointsSystem { placement: number[]; kill: number }
export interface HostEvent extends Omit<EventItem, "prize_source" | "payment_mode"> {
  prize_source?: string; payment_mode?: string; qr_code_url?: string | null;
  venue_type: "online" | "venue"; venue: string | null; stream_url: string | null; discord_url: string | null;
  entry_approval: boolean; points_system: PointsSystem | null;
  attention?: { pending: number; disputes: number; prizes_due: number; playing: boolean };
}
export interface CaptainReport {
  team_id: string; team_name: string | null; winner_team_id: string | null; team_a_score: number | null; team_b_score: number | null;
  screenshot_url: string | null; notes: string | null; created_at: string;
}
export interface HostMatch extends TournamentMatch {
  room_id: string | null; room_password: string | null; room_released_at: string | null;
  reports: CaptainReport[]; disputes: { team_name: string | null; reason: string | null; created_at: string }[];
}
export interface GroupRow {
  registration_id: string; team_id: string; team_name: string; group_number: number; slot_number: number; rank: number; played: number;
  wins: number; placement_points: number; kills: number; penalty: number; points: number;
}
export interface Lobby {
  id: string; group_number: number; match_number: number; map_name: string | null; scheduled_at: string | null; room_id: string | null;
  room_password: string | null; room_released_at: string | null; results_at: string | null;
  results: { registration_id: string; placement: number; kills: number; penalty: number; points: number }[];
}
export interface Group { group_number: number; name: string; standings: GroupRow[]; lobbies: Lobby[] }
export interface Stage { id: string; position: number; name: string; group_count: number; finished: boolean; groups: Group[] }
export interface PrizeWinner {
  rank: number; team_id: string; team_name: string | null; prize: PrizeRow | null; prize_paid_at: string | null; prize_reference: string | null;
  prize_confirmed_at: string | null; send_to?: Account | null;
}
export interface Activity { id: number; actor: string; action: string; event_id: string | null; created_at: string }
export interface HostDetail {
  event: HostEvent; registrations: Registration[]; matches: HostMatch[]; stages: Stage[]; standings: Standing[]; winners: PrizeWinner[];
  announcements: { id: number; body: string; created_at: string }[]; activity: Activity[];
  disputes: Dispute[]; sponsors: HostSponsor[]; platform: { fee: number; paid: number; due: number };
}

export const hostToken = () => { try { return localStorage.getItem(TOKEN) || ""; } catch { return ""; } };
export const saveHostToken = (token: string) => localStorage.setItem(TOKEN, token);
export const clearHostToken = () => { try { localStorage.removeItem(TOKEN); } catch { /* storage is off */ } };

/** The code of an API error, such as "has_results". */
export const errorCode = (error: unknown) => (error instanceof ApiError ? (error.details as { code?: string } | null)?.code : undefined);
export const errorField = (error: unknown) => (error instanceof ApiError ? (error.details as { field?: string } | null)?.field : undefined);

export async function hostApi<T = { ok: boolean }>(path: string, method: "GET" | "POST" | "PATCH" | "PUT" | "DELETE" = "GET", body?: unknown): Promise<T> {
  try {
    const answer = await httpJson<T>(BASE + path, {
      method,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${hostToken()}` },
      body: body === undefined ? undefined : JSON.stringify(body),
      timeoutMs: 30_000, // the first call may wake the server
      retries: method === "GET" ? 1 : 0,
    });
    trackStep(method, path, body);
    return answer;
  } catch (error) {
    if (errorCode(error) === "signed_out") {
      clearHostToken();
      if (!window.location.pathname.startsWith("/login")) window.location.replace("/login");
    }
    throw error;
  }
}

/** A page behind a private link. Nobody is signed in there. */
export const publicApi = <T,>(path: string, method: "GET" | "POST" | "PUT" = "GET", body?: unknown) =>
  httpJson<T>(`${BASE}/public${path}`, {
    method, headers: { "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body), timeoutMs: 30_000, retries: method === "GET" ? 1 : 0,
  });

export const uploadDocument = (values: { file: File; kind: DocumentKind; id_type?: string; number?: string }) => {
  const form = new FormData();
  Object.entries({ ...values, consent: "1" }).forEach(([key, value]) => { if (value) form.append(key, value); });
  return httpJson<Verification>(`${BASE}/verification/documents`, {
    method: "POST", headers: { Authorization: `Bearer ${hostToken()}` }, body: form, timeoutMs: 60_000, retries: 0,
  });
};

export async function uploadHostImage(file: File, kind: "banner" | "logo") {
  if (file.size > 5 * 1024 * 1024) throw new Error("The picture can be at most 5 MB");
  const form = new FormData();
  form.append("image", file);
  form.append("kind", kind);
  return httpJson<{ url: string; public_id: string }>(`${BASE}/upload`, {
    method: "POST", headers: { Authorization: `Bearer ${hostToken()}` }, body: form, timeoutMs: 40_000, retries: 0,
  });
}
