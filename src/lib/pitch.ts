import type { Call, Pitch, Sport, ZoneBox as Zone } from "./types";

/** Home plate is 17 inches wide. */
export const PLATE_HALF = 8.5;

/** Ball radius in inches: baseball ~2.9" diameter, softball ~3.8". */
export const ballRadius = (sport: Sport) => (sport === "softball" ? 1.9 : 1.45);

/**
 * Starting zone heights (inches off the ground) for a typical high-school-size hitter.
 * Coaches can adjust per session to fit the batter.
 *  - Baseball: hollow below the kneecap to the midpoint between shoulders and belt.
 *  - Softball: top of the knees to the armpits.
 */
export const defaultZone = (sport: Sport): Zone =>
  sport === "softball" ? { bottom: 20, top: 44 } : { bottom: 19, top: 42 };

export const PITCH_TYPES: Record<Sport, { code: string; label: string }[]> = {
  baseball: [
    { code: "FB", label: "Fastball" },
    { code: "CB", label: "Curveball" },
    { code: "SL", label: "Slider" },
    { code: "CH", label: "Changeup" },
    { code: "CT", label: "Cutter" },
    { code: "SI", label: "Sinker" },
    { code: "SP", label: "Splitter" },
  ],
  softball: [
    { code: "FB", label: "Fastball" },
    { code: "CH", label: "Changeup" },
    { code: "DR", label: "Drop" },
    { code: "RI", label: "Rise" },
    { code: "CB", label: "Curve" },
    { code: "SC", label: "Screw" },
  ],
};

/**
 * Rulebook call: a strike if any part of the ball touches the zone box.
 * (Distance from the ball's center to the nearest point of the zone ≤ ball radius.)
 */
export function callPitch(x: number, y: number, zone: Zone, sport: Sport): Call {
  const r = ballRadius(sport);
  const dx = Math.max(Math.abs(x) - PLATE_HALF, 0);
  const dy = Math.max(zone.bottom - y, 0, y - zone.top);
  return dx * dx + dy * dy <= r * r ? "strike" : "ball";
}

export type Verdict = "match" | "miss" | "gift";

/**
 * Compares the umpire to the rulebook zone, PitchGrader-style:
 *  - match: umpire agreed with the zone
 *  - miss:  true strike called a ball (umpire missed a strike)
 *  - gift:  true ball called a strike (umpire gave the pitcher one)
 */
export function verdict(p: Pitch): Verdict | null {
  if (!p.umpCall) return null;
  if (p.umpCall === p.call) return "match";
  return p.call === "strike" ? "miss" : "gift";
}

/** Which ninth of the zone (row 0 = top, col 0 = 3rd-base side), or null if outside. */
export function zoneCell(x: number, y: number, zone: Zone): { row: number; col: number } | null {
  if (Math.abs(x) > PLATE_HALF || y < zone.bottom || y > zone.top) return null;
  const col = Math.min(2, Math.floor(((x + PLATE_HALF) / (PLATE_HALF * 2)) * 3));
  const row = Math.min(2, Math.floor(((zone.top - y) / (zone.top - zone.bottom)) * 3));
  return { row, col };
}

export interface SessionSummary {
  total: number;
  strikes: number;
  balls: number;
  strikePct: number | null;
  /** only pitches with an umpire call */
  judged: number;
  match: number;
  miss: number;
  gift: number;
  byType: { code: string; total: number; strikes: number }[];
  /** 3x3 counts of pitches inside the zone */
  cells: number[][];
  /** longest run of consecutive strikes */
  bestStreak: number;
}

export function summarize(pitches: Pitch[], zone: Zone): SessionSummary {
  const s: SessionSummary = {
    total: pitches.length,
    strikes: 0,
    balls: 0,
    strikePct: null,
    judged: 0,
    match: 0,
    miss: 0,
    gift: 0,
    byType: [],
    cells: [
      [0, 0, 0],
      [0, 0, 0],
      [0, 0, 0],
    ],
    bestStreak: 0,
  };
  const types = new Map<string, { total: number; strikes: number }>();
  let streak = 0;
  for (const p of pitches) {
    const isStrike = p.call === "strike";
    if (isStrike) s.strikes++;
    else s.balls++;
    streak = isStrike ? streak + 1 : 0;
    s.bestStreak = Math.max(s.bestStreak, streak);
    const v = verdict(p);
    if (v) {
      s.judged++;
      s[v]++;
    }
    const t = types.get(p.type) ?? { total: 0, strikes: 0 };
    t.total++;
    if (isStrike) t.strikes++;
    types.set(p.type, t);
    const cell = zoneCell(p.x, p.y, zone);
    if (cell) s.cells[cell.row][cell.col]++;
  }
  s.strikePct = s.total ? s.strikes / s.total : null;
  s.byType = [...types.entries()]
    .map(([code, v]) => ({ code, ...v }))
    .sort((a, b) => b.total - a.total);
  return s;
}

/**
 * Convex hull of the points the umpire called strikes — a rough picture of
 * the zone the umpire was actually calling. Monotone chain algorithm.
 */
export function convexHull(points: { x: number; y: number }[]) {
  const pts = [...points].sort((a, b) => a.x - b.x || a.y - b.y);
  if (pts.length < 3) return pts;
  const cross = (o: (typeof pts)[0], a: (typeof pts)[0], b: (typeof pts)[0]) =>
    (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const lower: typeof pts = [];
  for (const p of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
    lower.push(p);
  }
  const upper: typeof pts = [];
  for (const p of [...pts].reverse()) {
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
    upper.push(p);
  }
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

export const pct = (n: number, d: number) => (d === 0 ? "--" : `${((n / d) * 100).toFixed(1)}%`);
