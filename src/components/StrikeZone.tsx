import { useState } from "react";
import { Pressable, StyleSheet, type GestureResponderEvent } from "react-native";
import Svg, { Circle, G, Line, Polygon, Rect, Text as SvgText } from "react-native-svg";
import { PLATE_HALF, ballRadius } from "@/lib/pitch";
import type { Sport, ZoneBox as Zone } from "@/lib/types";
import { C } from "@/theme";

// The drawing works in real inches, catcher's view. World window:
const X_MIN = -22;
const X_MAX = 22;
const Y_TOP = 60; // inches off the ground at the top of the drawing
const Y_BOTTOM = 2;
const W = X_MAX - X_MIN;
const H = Y_TOP - Y_BOTTOM;

const sx = (x: number) => x - X_MIN;
const sy = (y: number) => Y_TOP - y;

export interface PlotPoint {
  key: string;
  x: number;
  y: number;
  label: string;
  /** dot fill */
  color: string;
  /** label text color */
  textColor?: string;
}

export const DOT = {
  strike: { color: "#2FBF5B", text: "#0B1A10" },
  ball: { color: "#F2F0E6", text: "#1A1A1A" },
  match: { color: "#2FBF5B", text: "#0B1A10" },
  miss: { color: "#F2F0E6", text: "#1A1A1A" },
  gift: { color: "#F5D547", text: "#2A2200" },
};

/**
 * Strike zone drawing in the PitchGrader style: blue 3×3 zone, home plate below,
 * labeled dots for each pitch. Pass `onTap` to let the coach place a pitch.
 */
export function StrikeZone({
  zone,
  sport,
  points,
  pending,
  onTap,
  hull,
  cellCounts,
  compact,
}: {
  zone: Zone;
  sport: Sport;
  points: PlotPoint[];
  pending?: { x: number; y: number } | null;
  onTap?: (x: number, y: number) => void;
  /** outline of the zone the umpire actually called */
  hull?: { x: number; y: number }[];
  /** 3×3 pitch counts to print inside the zone cells */
  cellCounts?: number[][];
  compact?: boolean;
}) {
  const [width, setWidth] = useState(0);
  const r = Math.max(ballRadius(sport), 1.9); // a touch larger than life so labels fit
  const zx = sx(-PLATE_HALF);
  const zy = sy(zone.top);
  const zw = PLATE_HALF * 2;
  const zh = zone.top - zone.bottom;

  const handlePress = (e: GestureResponderEvent) => {
    if (!onTap || width === 0) return;
    const scale = W / width;
    const { locationX, locationY } = e.nativeEvent;
    const x = locationX * scale + X_MIN;
    const y = Y_TOP - locationY * scale;
    // round to the nearest quarter inch
    onTap(Math.round(x * 4) / 4, Math.round(y * 4) / 4);
  };

  const plateY = 8;

  return (
    <Pressable
      onPress={handlePress}
      disabled={!onTap}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={[styles.wrap, compact && { maxWidth: 220 }]}
      accessibilityLabel={onTap ? "Strike zone. Tap where the pitch crossed the plate." : "Strike zone chart"}
    >
      <Svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`} style={StyleSheet.absoluteFill}>
        {/* zone */}
        <Rect x={zx} y={zy} width={zw} height={zh} fill="#3B8BF2" opacity={0.9} />
        {[1, 2].map((i) => (
          <G key={i}>
            <Line x1={zx + (zw * i) / 3} y1={zy} x2={zx + (zw * i) / 3} y2={zy + zh} stroke="#1F5FB8" strokeWidth={0.18} />
            <Line x1={zx} y1={zy + (zh * i) / 3} x2={zx + zw} y2={zy + (zh * i) / 3} stroke="#1F5FB8" strokeWidth={0.18} />
          </G>
        ))}
        {cellCounts
          ? cellCounts.map((row, ri) =>
              row.map((n, ci) =>
                n ? (
                  <SvgText
                    key={`${ri}-${ci}`}
                    x={zx + (zw * (ci + 0.5)) / 3}
                    y={zy + (zh * (ri + 0.5)) / 3 + 0.9}
                    fontSize={2.4}
                    fontWeight="700"
                    fill="rgba(255,255,255,0.45)"
                    textAnchor="middle"
                  >
                    {n}
                  </SvgText>
                ) : null
              )
            )
          : null}

        {/* home plate, catcher's view */}
        <Polygon
          points={[
            [sx(-PLATE_HALF), sy(plateY)],
            [sx(PLATE_HALF), sy(plateY)],
            [sx(PLATE_HALF), sy(plateY - 1.6)],
            [sx(0), sy(plateY - 3.4)],
            [sx(-PLATE_HALF), sy(plateY - 1.6)],
          ]
            .map((p) => p.join(","))
            .join(" ")}
          fill="#E9E7DF"
        />

        {/* the umpire's called zone */}
        {hull && hull.length >= 3 ? (
          <Polygon
            points={hull.map((p) => `${sx(p.x)},${sy(p.y)}`).join(" ")}
            fill="none"
            stroke="#F5D547"
            strokeWidth={0.35}
            strokeLinejoin="round"
          />
        ) : null}

        {/* pitches */}
        {points.map((p) => (
          <G key={p.key}>
            <Circle cx={sx(p.x)} cy={sy(p.y)} r={r} fill={p.color} stroke="rgba(0,0,0,0.35)" strokeWidth={0.12} />
            <SvgText
              x={sx(p.x)}
              y={sy(p.y) + 0.55}
              fontSize={1.5}
              fontWeight="700"
              fill={p.textColor ?? "#111"}
              textAnchor="middle"
            >
              {p.label}
            </SvgText>
          </G>
        ))}

        {/* where the coach just tapped */}
        {pending ? (
          <G>
            <Circle cx={sx(pending.x)} cy={sy(pending.y)} r={r + 0.6} fill="none" stroke={C.amber} strokeWidth={0.4} />
            <Circle cx={sx(pending.x)} cy={sy(pending.y)} r={0.45} fill={C.amber} />
          </G>
        ) : null}
      </Svg>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { width: "100%", aspectRatio: W / H, alignSelf: "center", backgroundColor: "#4A4D52", borderRadius: 10, overflow: "hidden" },
});

