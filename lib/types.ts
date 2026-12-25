// ─── Types ────────────────────────────────────────────────────────────────────

export type EventStatus       = 'draft' | 'published' | 'ongoing' | 'completed' | 'canceled';
export type PaymentStatus     = 'pending' | 'paid' | 'failed' | 'refunded';
export type RegistrationStatus = 'pending' | 'confirmed' | 'rejected' | 'canceled';
export type TournamentFormat =
  | 'points_table'
  | 'single_elimination'
  | 'double_elimination'
  | 'swiss'
  | 'round_robin'
  | 'group_playoffs'
  | 'ladder'
  | 'daily_cup';
export type VetoMode = 'none' | 'bo1_ban_until_decider' | 'bo3_ban_pick_decider';

export interface PrizeRow {
  rank: number;
  /** What the prize is when it is not cash, e.g. "Gaming mouse". */
  label: string;
  amount: number;
}

export interface Sponsor { name: string; logo_url: string; url: string; presenter: boolean }

export interface EventPayload {
  title: string;
  description?: string | null;
  start_at: string;
  end_at: string;
  registration_fee?: number;
  currency?: string;
  game?: string;
  format?: TournamentFormat;
  prize_pool?: number;
  prize_breakdown?: PrizeRow[];
  prize_source?: 'cafe' | 'sponsor';
  sponsor_name?: string | null;
  sponsors?: Sponsor[];
  payment_mode?: 'at_cafe' | 'online';
  /** Set once the host accepts the notice about charging a fee on a tournament with a prize. */
  accept_fee_with_prize?: boolean;
  team_size?: number;
  match_rules?: string | null;
  region?: string | null;
  server?: string | null;
  check_in_starts_at?: string | null;
  check_in_ends_at?: string | null;
  map_pool?: string[];
  veto_mode?: VetoMode;
  registration_deadline?: string | null;
  capacity_team?: number;
  capacity_player?: number;
  min_team_size?: number;
  max_team_size?: number;
  allow_solo?: boolean;
  allow_individual?: boolean;
  visibility?: boolean;
  status?: EventStatus;
  qr_code_url?: string;
  banner_image_url?: string | null;
  banner_public_id?: string | null;
}

export interface EventItem {
  id: string;
  title: string;
  description?: string | null;
  status: EventStatus;
  start_at: string;
  end_at: string;
  registration_fee?: number;
  currency?: string;
  game?: string;
  format?: TournamentFormat;
  prize_pool?: number;
  team_size?: number;
  match_rules?: string | null;
  region?: string | null;
  server?: string | null;
  check_in_starts_at?: string | null;
  check_in_ends_at?: string | null;
  map_pool?: string[];
  veto_mode?: VetoMode;
  capacity_team?: number | null;
  capacity_player?: number | null;
  min_team_size?: number;
  max_team_size?: number;
  allow_solo?: boolean;
  allow_individual?: boolean;
  visibility?: boolean;
  banner_image_url?: string | null;
  banner_public_id?: string | null;
  registration_deadline?: string | null;
  payment_mode?: 'at_cafe' | 'online';
  prize_source?: 'cafe' | 'sponsor';
  sponsor_name?: string | null;
  sponsors?: Sponsor[];
  prize_breakdown?: PrizeRow[];
  has_prize?: boolean;
  fee_prize_ack_at?: string | null;
  cancel_reason?: string | null;
  /** Entries that are not removed, and how many of them are confirmed. */
  entries_count?: number;
  confirmed_count?: number;
}

export interface Registration {
  id: string;
  event_id: string;
  team_id: string;
  team_name?: string | null;
  contact_name: string | null;
  contact_phone: string | null;
  contact_email: string | null;
  waiver_signed: boolean;
  payment_status: PaymentStatus;
  status: RegistrationStatus;
  checked_in_at?: string | null;
  seed_number?: number | null;
  notes: string | null;
  source?: 'online' | 'walk_in';
  points?: number | null;
  players?: string[];
  created_at: string;
  payment_reference?: string | null;
  payment_sent_at?: string | null;
}

export interface EntryInput {
  team_name?: string;
  contact_name?: string;
  contact_phone?: string;
  contact_email?: string;
  players?: string[];
  notes?: string;
  paid?: boolean;
  checked_in?: boolean;
  status?: 'confirmed' | 'canceled';
}

export interface Standing {
  team_id: string;
  team_name: string | null;
  /** The same rank twice means the teams are tied. */
  rank: number;
  points?: number;
}

export interface PublishedWinner {
  team_id: string;
  rank: number;
  team: { name: string | null };
  verified_snapshot: string | null;
}

export interface TeamItem {
  id: string;
  name: string;
  created_by_user: number | string | null;
  created_at: string;
  is_individual: boolean;
  member_count?: number;
}

export interface WinnerInput {
  team_id: string;
  rank: number;
  verified_snapshot?: string | null;
}

export interface BannerUploadResult {
  url: string;
  public_id: string;
}

export type MatchStatus =
  | 'pending'
  | 'ready'
  | 'lobby_created'
  | 'in_progress'
  | 'awaiting_results'
  | 'disputed'
  | 'completed'
  | 'admin_closed';

export interface TournamentMatch {
  id: string;
  event_id: string;
  round_number: number;
  match_number: number;
  status: MatchStatus;
  team_a_id: string | null;
  team_b_id: string | null;
  team_a_name?: string | null;
  team_b_name?: string | null;
  winner_team_id: string | null;
  winner_team_name?: string | null;
  team_a_score?: number | null;
  team_b_score?: number | null;
  is_bye?: boolean;
  scheduled_at?: string | null;
  lobby_instructions?: string | null;
  map_name?: string | null;
  server_region?: string | null;
  admin_notes?: string | null;
  map_pool?: string[];
  veto_mode?: VetoMode;
  team_a_captain_confirmed_at?: string | null;
  team_b_captain_confirmed_at?: string | null;
  observer_user_id?: number | null;
  stream_url?: string | null;
  match_timer_started_at?: string | null;
}

export interface BracketRound {
  round_number: number;
  matches: TournamentMatch[];
}

export interface TournamentBracket {
  event_id: string;
  rounds: BracketRound[];
}

export interface TournamentDetail {
  event: EventItem;
  registrations: Registration[];
  teams: TeamItem[];
  matches: TournamentMatch[];
  standings?: Standing[];
}
