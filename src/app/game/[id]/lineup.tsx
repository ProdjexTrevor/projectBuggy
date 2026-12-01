import { ScrollView } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useStore } from "@/store/useStore";
import { LineupEditor } from "@/components/LineupEditor";
import { Button, Empty } from "@/components/ui";
import { S } from "@/theme";

/** Mid-game lineup changes: subs, re-ordering, late arrivals. */
export default function EditLineup() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const game = useStore((s) => s.games[id]);
  const updateGame = useStore((s) => s.updateGame);
  if (!game) return <Empty title="Game not found" />;

  const onChange = (lineup: string[]) => {
    // keep the same batter up if they're still in the order
    const current = game.lineup[game.currentIndex];
    const idx = lineup.indexOf(current);
    updateGame(id, { lineup, currentIndex: idx >= 0 ? idx : Math.min(game.currentIndex, Math.max(0, lineup.length - 1)) });
  };

  return (
    <ScrollView contentContainerStyle={{ padding: S.lg, gap: S.xl, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
      <LineupEditor teamId={game.teamId} lineup={game.lineup} onChange={onChange} />
      <Button title="Done" big onPress={() => router.back()} />
    </ScrollView>
  );
}
