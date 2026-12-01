import { useEffect, useMemo, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { useStore } from "@/store/useStore";
import { LineupEditor } from "@/components/LineupEditor";
import { Button, Chip, Input, Label } from "@/components/ui";
import { S } from "@/theme";

export default function NewGame() {
  const teams = useStore((s) => s.teams);
  const createGame = useStore((s) => s.createGame);
  const teamList = useMemo(
    () => Object.values(teams).sort((a, b) => Number(b.isMine) - Number(a.isMine) || a.name.localeCompare(b.name)),
    [teams]
  );

  const [teamId, setTeamId] = useState(teamList[0]?.id ?? "");
  const [opponent, setOpponent] = useState("");
  const [lineup, setLineup] = useState<string[]>([]);

  // Changing teams resets the order
  useEffect(() => setLineup([]), [teamId]);

  const team = teams[teamId];
  const start = () => {
    const id = createGame({ teamId, opponent: opponent.trim() || "Opponent", sport: team.sport, lineup });
    router.replace({ pathname: "/game/[id]", params: { id } });
  };

  return (
    <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
      <View>
        <Label>Which lineup are you tracking?</Label>
        <View style={styles.row}>
          {teamList.map((t) => (
            <Chip key={t.id} label={t.name} selected={teamId === t.id} onPress={() => setTeamId(t.id)} />
          ))}
        </View>
      </View>
      <View>
        <Label>Opponent</Label>
        <Input value={opponent} onChangeText={setOpponent} placeholder="e.g. Blue Valley Storm" />
      </View>
      {team ? <LineupEditor teamId={teamId} lineup={lineup} onChange={setLineup} /> : null}
      <Button title="Play ball" big onPress={start} disabled={!team || lineup.length === 0} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: S.lg, gap: S.xl, paddingBottom: 60 },
  row: { flexDirection: "row", flexWrap: "wrap", gap: S.sm },
});
