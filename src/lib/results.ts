import type { ResultCode, SwingTag, Zone } from "./types";

export type ResultKind = "hit" | "out" | "walk" | "strikeout" | "reach";
export type Contact = "ground" | "fly" | "line" | "none";

export interface ResultInfo {
  code: ResultCode;
  label: string;
  short: string;
  kind: ResultKind;
  /** counts as an official at-bat */
  isAB: boolean;
  /** total bases, for slugging */
  bases: number;
  contact: Contact;
  /** whether asking "where did it go" makes sense */
  hasZone: boolean;
}

export const RESULTS: ResultInfo[] = [
  { code: "1B", label: "Single", short: "1B", kind: "hit", isAB: true, bases: 1, contact: "line", hasZone: true },
  { code: "2B", label: "Double", short: "2B", kind: "hit", isAB: true, bases: 2, contact: "line", hasZone: true },
  { code: "3B", label: "Triple", short: "3B", kind: "hit", isAB: true, bases: 3, contact: "fly", hasZone: true },
  { code: "HR", label: "Home run", short: "HR", kind: "hit", isAB: true, bases: 4, contact: "fly", hasZone: true },
  { code: "BB", label: "Walk", short: "BB", kind: "walk", isAB: false, bases: 0, contact: "none", hasZone: false },
  { code: "HBP", label: "Hit by pitch", short: "HBP", kind: "walk", isAB: false, bases: 0, contact: "none", hasZone: false },
  { code: "K", label: "Strikeout swinging", short: "K", kind: "strikeout", isAB: true, bases: 0, contact: "none", hasZone: false },
  { code: "KL", label: "Strikeout looking", short: "KL", kind: "strikeout", isAB: true, bases: 0, contact: "none", hasZone: false },
  { code: "GO", label: "Groundout", short: "GO", kind: "out", isAB: true, bases: 0, contact: "ground", hasZone: true },
  { code: "FO", label: "Flyout", short: "FO", kind: "out", isAB: true, bases: 0, contact: "fly", hasZone: true },
  { code: "LO", label: "Lineout", short: "LO", kind: "out", isAB: true, bases: 0, contact: "line", hasZone: true },
  { code: "PO", label: "Popout", short: "PO", kind: "out", isAB: true, bases: 0, contact: "fly", hasZone: true },
  { code: "E", label: "Reached on error", short: "E", kind: "reach", isAB: true, bases: 0, contact: "ground", hasZone: true },
  { code: "FC", label: "Fielder's choice", short: "FC", kind: "reach", isAB: true, bases: 0, contact: "ground", hasZone: true },
  { code: "SAC", label: "Sacrifice", short: "SAC", kind: "out", isAB: false, bases: 0, contact: "none", hasZone: true },
];

const BY_CODE = Object.fromEntries(RESULTS.map((r) => [r.code, r])) as Record<ResultCode, ResultInfo>;
export const resultInfo = (code: ResultCode) => BY_CODE[code];

export const ZONE_LABEL: Record<Zone, string> = {
  P: "pitcher",
  C: "catcher",
  "1B": "first",
  "2B": "second",
  SS: "short",
  "3B": "third",
  LF: "left",
  LCF: "left-center",
  CF: "center",
  RCF: "right-center",
  RF: "right",
};

export const SWING_TAGS: { tag: SwingTag; label: string; positive?: boolean }[] = [
  { tag: "late", label: "Late" },
  { tag: "early", label: "Early / out front" },
  { tag: "rolled_over", label: "Rolled over" },
  { tag: "under_it", label: "Under it" },
  { tag: "chased", label: "Chased" },
  { tag: "took_strike", label: "Took strike 3 / watched" },
  { tag: "barreled", label: "Barreled", positive: true },
  { tag: "good_approach", label: "Good approach", positive: true },
];

export const tagLabel = (t: SwingTag) => SWING_TAGS.find((s) => s.tag === t)?.label ?? t;

/** "Groundout to short", "Double to left-center", "Walk" */
export function describeResult(code: ResultCode, zone?: Zone) {
  const info = resultInfo(code);
  if (!zone || !info.hasZone) return info.label;
  return `${info.label} to ${ZONE_LABEL[zone]}`;
}

export function ordinal(n: number) {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}
