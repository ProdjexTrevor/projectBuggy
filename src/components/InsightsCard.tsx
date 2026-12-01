import { Pressable, StyleSheet, Text, View } from "react-native";
import type { Insights } from "@/lib/stats";
import { speak } from "@/lib/speak";
import type { Player } from "@/lib/types";
import { C, R, S } from "@/theme";

/** The "who's up" card: last time, today, season, tendencies, coaching tips. */
export function InsightsCard({
  player,
  insights,
  compact,
  todayLabel = "TODAY",
}: {
  player: Player;
  insights: Insights;
  compact?: boolean;
  todayLabel?: string;
}) {
  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <Text style={styles.num}>{player.number || "–"}</Text>
        <View style={{ flex: 1 }}>
          <Text style={styles.name} numberOfLines={1}>
            {player.name}
          </Text>
          <Text style={styles.bats}>Bats {player.bats === "S" ? "switch" : player.bats}</Text>
        </View>
        <Pressable onPress={() => speak(insights.spoken)} style={styles.speak} accessibilityLabel="Read scouting report aloud">
          <Text style={{ fontSize: 20 }}>🔊</Text>
        </Pressable>
      </View>

      {insights.lastTime ? (
        <View style={styles.block}>
          <Text style={styles.k}>LAST TIME UP</Text>
          <Text style={styles.big}>{insights.lastTime}</Text>
        </View>
      ) : (
        <View style={styles.block}>
          <Text style={styles.k}>LAST TIME UP</Text>
          <Text style={[styles.big, { color: C.dim }]}>No history yet</Text>
        </View>
      )}

      {!compact ? (
        <View style={styles.cols}>
          <View style={{ flex: 1 }}>
            <Text style={styles.k}>{todayLabel}</Text>
            <Text style={styles.v}>{insights.today}</Text>
          </View>
          <View style={{ flex: 1.4 }}>
            <Text style={styles.k}>AVG / OBP / SLG</Text>
            <Text style={styles.v}>{insights.season}</Text>
          </View>
        </View>
      ) : null}

      {insights.tendencies.length ? (
        <View style={styles.block}>
          <Text style={styles.k}>TENDENCIES</Text>
          {insights.tendencies.map((t) => (
            <Text key={t} style={styles.bullet}>
              • {t}
            </Text>
          ))}
        </View>
      ) : null}

      {insights.tips.length ? (
        <View style={[styles.block, styles.tipBox]}>
          <Text style={[styles.k, { color: C.amber }]}>SWING FEEDBACK</Text>
          {insights.tips.map((t) => (
            <Text key={t} style={styles.bullet}>
              {t}
            </Text>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: C.card,
    borderRadius: R.lg,
    padding: S.lg,
    gap: S.md,
    borderWidth: 1,
    borderColor: C.amberDim,
  },
  head: { flexDirection: "row", alignItems: "center", gap: S.md },
  num: { color: C.amber, fontSize: 40, fontWeight: "900", minWidth: 56, textAlign: "center", fontVariant: ["tabular-nums"] },
  name: { color: C.chalk, fontSize: 24, fontWeight: "800" },
  bats: { color: C.dim, fontSize: 13, marginTop: 2 },
  speak: { backgroundColor: C.cardHi, borderRadius: 999, width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  block: { gap: 4 },
  k: { color: C.faint, fontSize: 11, fontWeight: "800", letterSpacing: 1.2 },
  big: { color: C.chalk, fontSize: 17, fontWeight: "600", lineHeight: 23 },
  v: { color: C.chalk, fontSize: 14, fontWeight: "600", marginTop: 2 },
  cols: { flexDirection: "row", gap: S.md },
  bullet: { color: C.chalk, fontSize: 14, lineHeight: 20 },
  tipBox: { backgroundColor: "rgba(245,180,60,0.08)", borderRadius: R.sm, padding: S.md, marginHorizontal: -4 },
});
