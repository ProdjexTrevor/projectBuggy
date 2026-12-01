import { describeResult, ordinal, resultInfo, tagLabel } from "./results";
import type { AtBat, Bats, Game, Player, SwingTag, Zone } from "./types";

export interface Line {
  pa: number;
  ab: number;
  h: number;
  bb: number;
  k: number;
  tb: number;
  rbi: number;
  hr: number;
}

export function computeLine(abs: AtBat[]): Line {
  const line: Line = { pa: 0, ab: 0, h: 0, bb: 0, k: 0, tb: 0, rbi: 0, hr: 0 };
  for (const a of abs) {
    const r = resultInfo(a.result);
    line.pa++;
    if (r.isAB) line.ab++;
    if (r.kind === "hit") line.h++;
    if (r.kind === "walk") line.bb++;
    if (r.kind === "strikeout") line.k++;
    if (a.result === "HR") line.hr++;
    line.tb += r.bases;
    line.rbi += a.rbi;
  }
  return line;
}

const rate = (n: number, d: number) => (d === 0 ? null : n / d);
/** .333 style, or "---" when there's no data */
export const fmtAvg = (v: number | null) =>
  v === null ? "---" : v >= 1 ? v.toFixed(3) : v.toFixed(3).replace(/^0/, "");
export const fmtPct = (v: number | null) => (v === null ? "--" : `${Math.round(v * 100)}%`);

export function slash(line: Line) {
  return {
    avg: rate(line.h, line.ab),
    obp: rate(line.h + line.bb, line.pa),
    slg: rate(line.tb, line.ab),
    kRate: rate(line.k, line.pa),
  };
}

/** "1-for-3, BB, 2 RBI" */
export function gameLineText(abs: AtBat[]) {
  if (abs.length === 0) return "First time up today";
  const l = computeLine(abs);
  const parts = [`${l.h}-for-${l.ab}`];
  if (l.hr) parts.push(l.hr === 1 ? "HR" : `${l.hr} HR`);
  if (l.bb) parts.push(l.bb === 1 ? "BB" : `${l.bb} BB`);
  if (l.k) parts.push(l.k === 1 ? "K" : `${l.k} K`);
  if (l.rbi) parts.push(`${l.rbi} RBI`);
  return parts.join(", ");
}

type Side = "pull" | "center" | "oppo";
const LEFT_SIDE: Zone[] = ["3B", "SS", "LF", "LCF"];
const RIGHT_SIDE: Zone[] = ["1B", "2B", "RF", "RCF"];

function sideOf(zone: Zone, bats: Bats): Side | null {
  if (bats === "S") return null;
  if (LEFT_SIDE.includes(zone)) return bats === "R" ? "pull" : "oppo";
  if (RIGHT_SIDE.includes(zone)) return bats === "R" ? "oppo" : "pull";
  return "center";
}

const TIPS: Partial<Record<SwingTag, string>> = {
  late: "Getting beat — start the load earlier and keep the stride short.",
  early: "Out front — let the ball travel and stay back on off-speed.",
  rolled_over: "Rolling over — keep hands inside the ball and stay through it.",
  under_it: "Getting under it — level the path and focus on the top half of the ball.",
  chased: "Expanding the zone — sit on one pitch and spit on the rest early in the count.",
  took_strike: "Getting caught looking — be ready to swing at anything close with two strikes.",
};

export interface Insights {
  lastTime: string | null;
  today: string;
  season: string;
  tendencies: string[];
  tips: string[];
  spoken: string;
}

export function buildInsights(params: {
  player: Player;
  allAtBats: AtBat[]; // this player's at-bats, any order
  game: Game;
  games: Record<string, Game>;
}): Insights {
  const { player, game, games } = params;
  const abs = [...params.allAtBats].sort((a, b) => a.createdAt - b.createdAt);
  const todays = abs.filter((a) => a.gameId === game.id);
  const last = abs[abs.length - 1];

  let lastTime: string | null = null;
  if (last) {
    const g = games[last.gameId];
    const where =
      last.gameId === game.id ? `in the ${ordinal(last.inning)}` : g ? `vs ${g.opponent}` : "last game";
    lastTime = `${describeResult(last.result, last.zone)} ${where}`;
    if (last.notes) lastTime += ` — ${last.notes}`;
  }

  const line = computeLine(abs);
  const s = slash(line);
  const season =
    line.pa === 0
      ? "No at-bats logged yet"
      : `${fmtAvg(s.avg)} / ${fmtAvg(s.obp)} / ${fmtAvg(s.slg)} · ${line.pa} PA · K ${fmtPct(s.kRate)}`;

  // Tendencies
  const tendencies: string[] = [];
  const battedBalls = abs.filter((a) => a.zone && resultInfo(a.result).hasZone);
  const sides = battedBalls
    .map((a) => sideOf(a.zone!, player.bats))
    .filter((x): x is Side => x !== null);
  if (sides.length >= 4) {
    const pull = sides.filter((x) => x === "pull").length / sides.length;
    const oppo = sides.filter((x) => x === "oppo").length / sides.length;
    if (pull >= 0.6) tendencies.push(`Pull hitter — ${fmtPct(pull)} of balls in play to the pull side`);
    else if (oppo >= 0.5) tendencies.push(`Goes the other way — ${fmtPct(oppo)} oppo`);
    else tendencies.push("Sprays the ball to all fields");
  }
  const contacted = abs.map((a) => resultInfo(a.result).contact).filter((c) => c !== "none");
  if (contacted.length >= 4) {
    const gb = contacted.filter((c) => c === "ground").length / contacted.length;
    const fb = contacted.filter((c) => c === "fly").length / contacted.length;
    if (gb >= 0.55) tendencies.push(`Ground-ball hitter (${fmtPct(gb)} on the ground)`);
    else if (fb >= 0.5) tendencies.push(`Elevates the ball (${fmtPct(fb)} in the air)`);
  }
  const ks = abs.filter((a) => resultInfo(a.result).kind === "strikeout");
  if (ks.length >= 2) {
    const looking = ks.filter((a) => a.result === "KL").length;
    if (looking / ks.length >= 0.5) tendencies.push(`${looking} of ${ks.length} strikeouts looking`);
  }
  if (line.pa >= 5 && s.kRate !== null && s.kRate >= 0.35) {
    tendencies.push(`Strikes out a lot (${fmtPct(s.kRate)} of PAs)`);
  }

  // Swing tags → coaching tips. Weight recent at-bats.
  const recent = abs.slice(-8);
  const tagCounts = new Map<SwingTag, number>();
  for (const a of recent) for (const t of a.tags) tagCounts.set(t, (tagCounts.get(t) ?? 0) + 1);
  const tips: string[] = [];
  const ranked = [...tagCounts.entries()].filter(([t]) => TIPS[t]).sort((a, b) => b[1] - a[1]);
  for (const [t, n] of ranked.slice(0, 2)) {
    tips.push(n >= 2 ? `${TIPS[t]} (${tagLabel(t).toLowerCase()} ${n} of last ${recent.length})` : TIPS[t]!);
  }
  if (tips.length === 0 && (tagCounts.get("barreled") ?? 0) >= 2) {
    tips.push("Seeing it well — stay with the same approach.");
  }

  // What gets read aloud through the glasses / phone speaker
  const spokenParts = [`Now batting, number ${player.number}, ${player.name}.`];
  if (lastTime) spokenParts.push(`Last time: ${lastTime.split(" — ")[0]}.`);
  if (todays.length) spokenParts.push(`Today ${gameLineText(todays).replace("-for-", " for ")}.`);
  if (tendencies[0]) spokenParts.push(tendencies[0].split(" — ")[0].split(" (")[0] + ".");
  if (tips[0]) {
    const tip = tips[0].split(" (")[0];
    const action = tip.split(" — ")[1] ?? tip;
    spokenParts.push(action.charAt(0).toUpperCase() + action.slice(1));
  }

  return {
    lastTime,
    today: gameLineText(todays),
    season,
    tendencies,
    tips,
    spoken: spokenParts.join(" "),
  };
}
