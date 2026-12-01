import { Pressable, StyleSheet, Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import type { Zone } from "@/lib/types";
import { C } from "@/theme";

// Positions on a 300x240 field, home plate at bottom center.
const SPOTS: { zone: Zone; x: number; y: number }[] = [
  { zone: "LF", x: 52, y: 70 },
  { zone: "LCF", x: 100, y: 36 },
  { zone: "CF", x: 150, y: 22 },
  { zone: "RCF", x: 200, y: 36 },
  { zone: "RF", x: 248, y: 70 },
  { zone: "3B", x: 86, y: 148 },
  { zone: "SS", x: 118, y: 116 },
  { zone: "2B", x: 182, y: 116 },
  { zone: "1B", x: 214, y: 148 },
  { zone: "P", x: 150, y: 176 },
  { zone: "C", x: 150, y: 222 },
];

/** Tap where the ball went. */
export function ZonePicker({ value, onChange }: { value?: Zone; onChange: (z?: Zone) => void }) {
  return (
    <View style={styles.wrap}>
      <Svg width="100%" height="100%" viewBox="0 0 300 240" style={StyleSheet.absoluteFill}>
        {/* outfield fence arc + foul lines */}
        <Path d="M150 232 L12 94 A196 196 0 0 1 288 94 Z" fill="#17301F" stroke={C.line} strokeWidth={1.5} />
        {/* infield diamond */}
        <Path d="M150 232 L96 178 L150 124 L204 178 Z" fill="#3A2E22" stroke="#5A4A38" strokeWidth={1} />
      </Svg>
      {SPOTS.map((s) => {
        const sel = value === s.zone;
        return (
          <Pressable
            key={s.zone}
            onPress={() => onChange(sel ? undefined : s.zone)}
            hitSlop={6}
            style={[
              styles.spot,
              { left: `${(s.x / 300) * 100}%`, top: `${(s.y / 240) * 100}%` },
              sel && { backgroundColor: C.amber, borderColor: C.amber },
            ]}
          >
            <Text style={[styles.spotText, sel && { color: C.bg }]}>{s.zone}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const SIZE = 40;
const styles = StyleSheet.create({
  wrap: { width: "100%", aspectRatio: 300 / 240 },
  spot: {
    position: "absolute",
    width: SIZE,
    height: SIZE,
    marginLeft: -SIZE / 2,
    marginTop: -SIZE / 2,
    borderRadius: SIZE / 2,
    backgroundColor: "rgba(14,21,18,0.85)",
    borderWidth: 1.5,
    borderColor: C.chalk,
    alignItems: "center",
    justifyContent: "center",
  },
  spotText: { color: C.chalk, fontSize: 11, fontWeight: "800" },
});
