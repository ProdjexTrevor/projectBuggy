import { Image, StyleSheet, Text, View } from "react-native";
import { describeResult, ordinal, resultInfo, tagLabel } from "@/lib/results";
import { photoUri } from "@/lib/photos";
import type { AtBat } from "@/lib/types";
import { C, kindColor, R, S } from "@/theme";

export function AtBatRow({ ab, context }: { ab: AtBat; context?: string }) {
  const info = resultInfo(ab.result);
  const color = kindColor[info.kind];
  return (
    <View style={styles.row}>
      <View style={[styles.badge, { borderColor: color }]}>
        <Text style={[styles.badgeText, { color }]}>{info.short}</Text>
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={styles.title}>
          {describeResult(ab.result, ab.zone)}
          {ab.rbi ? ` · ${ab.rbi} RBI` : ""}
        </Text>
        <Text style={styles.sub}>
          {context ? `${context} · ` : ""}
          {ordinal(ab.inning)} inning
        </Text>
        {ab.tags.length ? <Text style={styles.tags}>{ab.tags.map(tagLabel).join(" · ")}</Text> : null}
        {ab.notes ? <Text style={styles.notes}>{ab.notes}</Text> : null}
        {ab.photos.length ? (
          <View style={styles.photos}>
            {ab.photos.map((p) => (
              <Image key={p} source={{ uri: photoUri(p) }} style={styles.photo} />
            ))}
          </View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    gap: S.md,
    paddingVertical: S.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: C.line,
  },
  badge: {
    width: 44,
    height: 44,
    borderRadius: R.sm,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: { fontWeight: "800", fontSize: 15 },
  title: { color: C.chalk, fontSize: 15, fontWeight: "600" },
  sub: { color: C.dim, fontSize: 13 },
  tags: { color: C.amber, fontSize: 12, fontWeight: "600" },
  notes: { color: C.chalk, fontSize: 13, fontStyle: "italic" },
  photos: { flexDirection: "row", gap: 6, marginTop: 6, flexWrap: "wrap" },
  photo: { width: 96, height: 72, borderRadius: 6, backgroundColor: "#000" },
});
