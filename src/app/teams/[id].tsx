import { useMemo, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { atBatsFor, useStore } from "@/store/useStore";
import { Button, Card, Chip, Empty, Input, Label } from "@/components/ui";
import { computeLine, fmtAvg, slash } from "@/lib/stats";
import type { Bats } from "@/lib/types";
import { C, R, S } from "@/theme";

export default function TeamScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const team = useStore((s) => s.teams[id]);
  const allPlayers = useStore((s) => s.players);
  const atBats = useStore((s) => s.atBats);
  const addPlayer = useStore((s) => s.addPlayer);
  const deleteTeam = useStore((s) => s.deleteTeam);

  const [name, setName] = useState("");
  const [number, setNumber] = useState("");
  const [bats, setBats] = useState<Bats>("R");

  const players = useMemo(
    () =>
      Object.values(allPlayers)
        .filter((p) => p.teamId === id)
        .sort((a, b) => (parseInt(a.number) || 999) - (parseInt(b.number) || 999)),
    [allPlayers, id]
  );

  if (!team) return <Empty title="Team not found" />;

  const add = () => {
    addPlayer({ teamId: id, name: name.trim(), number: number.trim(), bats, notes: "" });
    setName("");
    setNumber("");
  };

  const confirmDelete = () =>
    Alert.alert("Delete team?", `This removes ${team.name} and its players.`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          deleteTeam(id);
          router.back();
        },
      },
    ]);

  return (
    <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: team.name }} />

      <Card style={{ gap: S.md }}>
        <Label>Add player</Label>
        <View style={{ flexDirection: "row", gap: S.sm }}>
          <Input
            value={number}
            onChangeText={setNumber}
            placeholder="#"
            keyboardType="number-pad"
            style={{ width: 64, textAlign: "center" }}
          />
          <Input value={name} onChangeText={setName} placeholder="Player name" style={{ flex: 1 }} returnKeyType="done" onSubmitEditing={() => name.trim() && add()} />
        </View>
        <View style={{ flexDirection: "row", gap: S.sm, alignItems: "center" }}>
          <Text style={{ color: C.dim, marginRight: 4 }}>Bats</Text>
          {(["R", "L", "S"] as Bats[]).map((b) => (
            <Chip key={b} label={b === "S" ? "Switch" : b} selected={bats === b} onPress={() => setBats(b)} />
          ))}
        </View>
        <Button title="Add to roster" onPress={add} disabled={!name.trim()} />
      </Card>

      <View>
        <Label>
          Roster · {players.length}
        </Label>
        {players.length === 0 ? (
          <Empty title="No players yet" body="Add each player once — their at-bats follow them from game to game." />
        ) : (
          players.map((p) => {
            const s = slash(computeLine(atBatsFor(atBats, p.id)));
            return (
              <Pressable
                key={p.id}
                onPress={() => router.push({ pathname: "/player/[id]", params: { id: p.id } })}
                style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}
              >
                <Text style={styles.num}>{p.number || "–"}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{p.name}</Text>
                  <Text style={styles.sub}>Bats {p.bats}</Text>
                </View>
                <Text style={styles.avg}>{fmtAvg(s.avg)}</Text>
              </Pressable>
            );
          })
        )}
      </View>

      <Button title="Delete team" variant="danger" onPress={confirmDelete} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: S.lg, gap: S.xl, paddingBottom: 60 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: S.md,
    backgroundColor: C.card,
    padding: S.md,
    borderRadius: R.md,
    marginBottom: S.sm,
  },
  num: { color: C.amber, fontWeight: "800", fontSize: 20, width: 40, textAlign: "center" },
  name: { color: C.chalk, fontSize: 16, fontWeight: "700" },
  sub: { color: C.dim, fontSize: 13 },
  avg: { color: C.chalk, fontVariant: ["tabular-nums"], fontWeight: "700" },
});
