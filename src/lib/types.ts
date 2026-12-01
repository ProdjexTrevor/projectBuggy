export type Sport = "baseball" | "softball";
export type Bats = "R" | "L" | "S";

export interface Team {
  id: string;
  name: string;
  sport: Sport;
  /** true for your own team, false for opponents you scout */
  isMine: boolean;
  createdAt: number;
}

export interface Player {
  id: string;
  teamId: string;
  name: string;
  number: string;
  bats: Bats;
  notes: string;
  createdAt: number;
}

export interface Game {
  id: string;
  teamId: string;
  opponent: string;
  sport: Sport;
  date: number;
  /** batting order, player ids */
  lineup: string[];
  /** index into lineup of the batter currently up */
  currentIndex: number;
  inning: number;
  isFinal: boolean;
}

export type ResultCode =
  | "1B"
  | "2B"
  | "3B"
  | "HR"
  | "BB"
  | "HBP"
  | "K"
  | "KL"
  | "GO"
  | "FO"
  | "LO"
  | "PO"
  | "E"
  | "FC"
  | "SAC";

/** Where the ball went. Infield + outfield spots. */
export type Zone =
  | "P"
  | "C"
  | "1B"
  | "2B"
  | "SS"
  | "3B"
  | "LF"
  | "LCF"
  | "CF"
  | "RCF"
  | "RF";

export type SwingTag =
  | "late"
  | "early"
  | "rolled_over"
  | "under_it"
  | "chased"
  | "took_strike"
  | "barreled"
  | "good_approach";

export interface AtBat {
  id: string;
  gameId: string;
  playerId: string;
  inning: number;
  result: ResultCode;
  zone?: Zone;
  rbi: number;
  tags: SwingTag[];
  notes: string;
  /** photo file names stored in the app's documents/photos folder */
  photos: string[];
  createdAt: number;
}

// ---------- Pitch sessions ----------

export type PitchType = string; // short code, e.g. "FB", "CB", "DR"
export type Call = "strike" | "ball";

export interface ZoneBox {
  /** inches above the ground */
  bottom: number;
  top: number;
}

export interface PitchSession {
  id: string;
  sport: Sport;
  /** roster player, if picked */
  pitcherId?: string;
  /** free-text name when not on a roster */
  pitcherName: string;
  /** 10, 20 or 30 */
  target: number;
  zone: ZoneBox;
  trackUmpire: boolean;
  createdAt: number;
  completedAt?: number;
}

export interface Pitch {
  id: string;
  sessionId: string;
  /** inches from the center of the plate, catcher's view (+ = 1st base side) */
  x: number;
  /** inches above the ground */
  y: number;
  type: PitchType;
  /** what the rulebook zone says */
  call: Call;
  /** what the umpire called, when tracked */
  umpCall?: Call;
  photo?: string;
  createdAt: number;
}
