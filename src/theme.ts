// Dugout palette: dark turf, chalk lines, scoreboard amber.
export const C = {
  bg: "#0E1512",
  card: "#16211C",
  cardHi: "#1E2C25",
  line: "#2A3B33",
  chalk: "#F2F0E6",
  dim: "#9BAAA2",
  faint: "#66766E",
  amber: "#F5B43C",
  amberDim: "#5A4520",
  hit: "#4CC38A",
  out: "#E5675A",
  walk: "#6AA9F0",
  reach: "#C9A0F0",
};

export const kindColor = {
  hit: C.hit,
  out: C.out,
  strikeout: C.out,
  walk: C.walk,
  reach: C.reach,
} as const;

export const S = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 };
export const R = { sm: 8, md: 12, lg: 18 };
