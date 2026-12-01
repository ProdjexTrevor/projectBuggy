import { useMemo, useState } from "react";
import { ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import { router } from "expo-router";
import { useStore } from "@/store/useStore";
import { Button, Chip, Input, Label } from "@/components/ui";
import { defaultZone } from "@/lib/pitch";
import type { Sport } from "@/lib/types";
import { C, R, S } from "@/theme";

const SIZES = [10, 20, 30];

export default function NewPitchSession() {
  const teams = useStore((s) => s.teams);
  const players = useStore((s) => s.players);
  const createPitchSession = useStore((s) => s.createPitchSession);

  const myTeams = Object.values(teams);
  const firstSport = myTeams.find((t) => t.isMine)?.sport ?? myTeams[0]?.sport ?? "softball";

  const [sport, setSport] = useState<Sport>(firstSport);
  const [pitcherId, setPitcherId] = useState<string | undefined>();
  const [pitcherName, setPitcherName] = useState("");
  const [target, setTarget] = useState(20);
  const [trackUmpire, setTrackUmpire] = useState(false);
  const [zone, setZone] = useState(defaultZone(firstSport));

  const roster = useMemo(
    () =>
      Object.values(players)
        .filter((p) => teams[p.teamId]?.sport === sport)
        .sort((a, b) => a.name.localeCompare(b.name)),
    [players, teams, sport]
  );

  const changeSport = (s: Sport) => {
    setSport(s);
    setZone(defaultZone(s));
    setPitcherId(undefined);
  };

  const start = () => {
    const name = pitcherId ? players[pitcherId]?.name ?? "" : pitcherName.trim();
    const id = createPitchSession({
      sport,
      pitcherId,
      pitcherName: name || "Pitcher",
      target,
      zone,
      trackUmpire,
    });
    router.replace({ pathname: "/pitch/[id]", params: { id } });
  };

  const nudge = (key: "bottom" | "top", d: number) =>
    setZone((z) => {
      const next = { ...z, [key]: z[key] + d };
      return next.top - next.bottom >= 12 ? next : z;
    });

  return (
    <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
      <View>
        <Label>Sport</Label>
        <View style={styles.row}>
          <Chip label="Softball" selected={sport === "softball"} onPress={() => changeSport("softball")} />
          <Chip label="Baseball" selected={sport === "baseball"} onPress={() => changeSport("baseball")} />
        </View>
      </View>

      <View>
        <Label>Pitcher</Label>
        {roster.length ? (
          <View style={[styles.row, { marginBottom: S.sm }]}>
            {roster.map((p) => (
              <Chip
                key={p.id}
                label={`${p.number ? `#${p.number} ` : ""}${p.name}`}
                selected={pitcherId === p.id}
                onPress={() => setPitcherId(pitcherId === p.id ? undefined : p.id)}
              />
            ))}
          </View>
        ) : null}
        {!pitcherId ? (
          <Input value={pitcherName} onChangeText={setPitcherName} placeholder={roster.length ? "…or type a name" : "Pitcher's name"} />
        ) : null}
      </View>

      <View>
        <Label>Session length</Label>
        <View style={styles.row}>
          {SIZES.map((n) => (
            <Chip key={n} label={`${n} pitches`} selected={target === n} onPress={() => setTarget(n)} />
          ))}
        </View>
      </View>

      <View style={styles.card}>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>Log the umpire's call too</Text>
            <Text style={styles.cardBody}>Compare each call to the rulebook zone: Match, Umpire Miss, Umpire Gift.</Text>
          </View>
          <Switch value={trackUmpire} onValueChange={setTrackUmpire} trackColor={{ true: C.amber }} />
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Strike zone height</Text>
        <Text style={styles.cardBody}>
          Inches off the ground. Defaults fit a high-school-size hitter — adjust for a smaller or taller batter.
        </Text>
        <Stepper label="Top" value={zone.top} onMinus={() => nudge("top", -1)} onPlus={() => nudge("top", 1)} />
        <Stepper label="Bottom" value={zone.bottom} onMinus={() => nudge("bottom", -1)} onPlus={() => nudge("bottom", 1)} />
      </View>

      <Button title="Start session" big onPress={start} disabled={!pitcherId && !pitcherName.trim()} />
    </ScrollView>
  );
}

function Stepper({ label, value, onMinus, onPlus }: { label: string; value: number; onMinus: () => void; onPlus: () => void }) {
  return (
    <View style={styles.stepper}>
      <Text style={{ color: C.chalk, flex: 1, fontWeight: "600" }}>{label}</Text>
      <Button title="−" variant="ghost" onPress={onMinus} style={styles.stepBtn} />
      <Text style={styles.stepVal}>{value}"</Text>
      <Button title="+" variant="ghost" onPress={onPlus} style={styles.stepBtn} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { padding: S.lg, gap: S.xl, paddingBottom: 60 },
  row: { flexDirection: "row", flexWrap: "wrap", gap: S.sm },
  card: { backgroundColor: C.card, borderRadius: R.md, padding: S.lg, gap: S.sm },
  cardTitle: { color: C.chalk, fontWeight: "700", fontSize: 15 },
  cardBody: { color: C.dim, fontSize: 13, lineHeight: 18, marginTop: 2 },
  stepper: { flexDirection: "row", alignItems: "center", gap: S.sm, marginTop: S.sm },
  stepBtn: { width: 44, paddingHorizontal: 0 },
  stepVal: { color: C.chalk, fontWeight: "800", fontSize: 17, width: 44, textAlign: "center", fontVariant: ["tabular-nums"] },
});
