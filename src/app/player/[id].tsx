import { useMemo, useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, View } from "react-native";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { atBatsFor, useStore } from "@/store/useStore";
import { AtBatRow } from "@/components/AtBatRow";
import { InsightsCard } from "@/components/InsightsCard";
import { Button, Card, Chip, Empty, Input, Label } from "@/components/ui";
import { buildInsights } from "@/lib/stats";
import type { Bats, Game } from "@/lib/types";
import { C, S } from "@/theme";

export default function PlayerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const player = useStore((s) => s.players[id]);
  const games = useStore((s) => s.games);
  const atBats = useStore((s) => s.atBats);
  const updatePlayer = useStore((s) => s.updatePlayer);
  const deletePlayer = useStore((s) => s.deletePlayer);
  const [editing, setEditing] = useState(false);

  const abs = useMemo(() => atBatsFor(atBats, id), [atBats, id]);

  const insights = useMemo(() => {
    if (!player) return null;
    // Use the most recent game as "today" context, or a placeholder.
    const lastGame = abs.length ? games[abs[abs.length - 1].gameId] : undefined;
    const ctx: Game = lastGame ?? {
      id: "_",
      teamId: player.teamId,
      opponent: "",
      sport: "softball",
      date: 0,
      lineup: [],
      currentIndex: 0,
      inning: 1,
      isFinal: true,
    };
    return buildInsights({ player, allAtBats: abs, game: ctx, games });
  }, [player, abs, games]);

  if (!player || !insights) return <Empty title="Player not found" />;

  // Newest game first, at-bats in order within a game
  const byGame = new Map<string, typeof abs>();
  for (const a of abs) byGame.set(a.gameId, [...(byGame.get(a.gameId) ?? []), a]);
  const groups = [...byGame.entries()].sort(
    (a, b) => (games[b[0]]?.date ?? 0) - (games[a[0]]?.date ?? 0)
  );

  return (
    <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: player.name }} />
      <InsightsCard
        player={player}
        insights={{ ...insights, today: abs.length ? insights.today : "—" }}
        todayLabel="LAST GAME"
      />

      {editing ? (
        <Card style={{ gap: S.md }}>
          <Label>Edit player</Label>
          <View style={{ flexDirection: "row", gap: S.sm }}>
            <Input
              value={player.number}
              onChangeText={(v) => updatePlayer(id, { number: v })}
              keyboardType="number-pad"
              style={{ width: 64, textAlign: "center" }}
            />
            <Input value={player.name} onChangeText={(v) => updatePlayer(id, { name: v })} style={{ flex: 1 }} />
          </View>
          <View style={{ flexDirection: "row", gap: S.sm }}>
            {(["R", "L", "S"] as Bats[]).map((b) => (
              <Chip key={b} label={b === "S" ? "Switch" : b} selected={player.bats === b} onPress={() => updatePlayer(id, { bats: b })} />
            ))}
          </View>
          <Input
            value={player.notes}
            onChangeText={(v) => updatePlayer(id, { notes: v })}
            placeholder="Scouting notes (e.g. bunts with runner on 1st)"
            multiline
            style={{ minHeight: 70 }}
          />
          <Button title="Done" onPress={() => setEditing(false)} />
        </Card>
      ) : (
        <>
          {player.notes ? (
            <Card>
              <Label>Notes</Label>
              <Text style={{ color: C.chalk, lineHeight: 20 }}>{player.notes}</Text>
            </Card>
          ) : null}
          <Button title="Edit player" variant="ghost" onPress={() => setEditing(true)} />
        </>
      )}

      <View>
        <Label>At-bat history · {abs.length}</Label>
        {groups.length === 0 ? (
          <Empty title="No at-bats yet" body="They'll show up here once you log them during a game." />
        ) : (
          groups.map(([gameId, list]) => {
            const g = games[gameId];
            return (
              <View key={gameId} style={{ marginBottom: S.lg }}>
                <Text style={styles.gameHead}>
                  {g ? `vs ${g.opponent} · ${new Date(g.date).toLocaleDateString()}` : "Game"}
                </Text>
                {list.map((a) => (
                  <AtBatRow key={a.id} ab={a} />
                ))}
              </View>
            );
          })
        )}
      </View>

      <Button
        title="Delete player"
        variant="danger"
        onPress={() =>
          Alert.alert("Delete player?", "Their logged at-bats stay in game history.", [
            { text: "Cancel", style: "cancel" },
            {
              text: "Delete",
              style: "destructive",
              onPress: () => {
                deletePlayer(id);
                router.back();
              },
            },
          ])
        }
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: S.lg, gap: S.lg, paddingBottom: 60 },
  gameHead: { color: C.amber, fontWeight: "700", fontSize: 13, marginBottom: 2 },
});
