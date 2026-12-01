import { Pressable, StyleSheet, Text, View } from "react-native";
import { RESULTS } from "@/lib/results";
import type { ResultCode } from "@/lib/types";
import { C, kindColor, R } from "@/theme";

/** 5-column grid of big tap targets — usable one-handed in the dugout. */
export function ResultPad({ value, onChange }: { value: ResultCode | null; onChange: (c: ResultCode) => void }) {
  return (
    <View style={styles.grid}>
      {RESULTS.map((r) => {
        const sel = value === r.code;
        const color = kindColor[r.kind];
        return (
          <Pressable
            key={r.code}
            onPress={() => onChange(r.code)}
            accessibilityLabel={r.label}
            style={({ pressed }) => [
              styles.cell,
              { borderColor: sel ? color : C.line, backgroundColor: sel ? color : C.cardHi },
              pressed && { opacity: 0.7 },
            ]}
          >
            <Text style={[styles.code, { color: sel ? C.bg : color }]}>{r.short}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  cell: {
    width: "18.4%",
    aspectRatio: 1.25,
    borderRadius: R.md,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  code: { fontSize: 18, fontWeight: "800" },
});
