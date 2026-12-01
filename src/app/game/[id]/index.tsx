import { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { router, Stack, useLocalSearchParams } from "expo-router";
import * as Haptics from "expo-haptics";
import { atBatsFor, useStore } from "@/store/useStore";
import { AtBatRow } from "@/components/AtBatRow";
import { GlassesPanel } from "@/components/GlassesPanel";
import { InsightsCard } from "@/components/InsightsCard";
import { ResultPad } from "@/components/ResultPad";
import { ZonePicker } from "@/components/ZonePicker";
import { Button, Chip, Empty, Input, Label } from "@/components/ui";
import { deletePhoto, photoUri } from "@/lib/photos";
import { resultInfo, SWING_TAGS } from "@/lib/results";
import { speak } from "@/lib/speak";
import { buildInsights } from "@/lib/stats";
import type { ResultCode, SwingTag, Zone } from "@/lib/types";
import { C, R, S } from "@/theme";

export default function LiveGame() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const game = useStore((s) => s.games[id]);
  const games = useStore((s) => s.games);
  const team = useStore((s) => (game ? s.teams[game.teamId] : undefined));
  const players = useStore((s) => s.players);
  const atBats = useStore((s) => s.atBats);
  const autoAnnounce = useStore((s) => s.settings.autoAnnounce);
  const { updateGame, advanceBatter, logAtBat, deleteAtBat, setSetting } = useStore.getState();

  // Draft for the at-bat being logged right now
  const [result, setResult] = useState<ResultCode | null>(null);
  const [zone, setZone] = useState<Zone | undefined>();
  const [rbi, setRbi] = useState(0);
  const [tags, setTags] = useState<SwingTag[]>([]);
  const [notes, setNotes] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [showCamera, setShowCamera] = useState(true);

  const batterId = game?.lineup[game.currentIndex];
  const batter = batterId ? players[batterId] : undefined;

  const insights = useMemo(() => {
    if (!game || !batter) return null;
    return buildInsights({ player: batter, allAtBats: atBatsFor(atBats, batter.id), game, games });
  }, [game, batter, atBats, games]);

  // Announce the new batter through the glasses/phone speaker when the batter changes.
  const lastAnnounced = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!batterId || !insights) return;
    if (lastAnnounced.current === undefined) {
      lastAnnounced.current = batterId; // don't talk the moment the screen opens
      return;
    }
    if (lastAnnounced.current !== batterId) {
      lastAnnounced.current = batterId;
      if (autoAnnounce && !game?.isFinal) speak(insights.spoken);
    }
  }, [batterId, insights, autoAnnounce, game?.isFinal]);

  const todays = useMemo(
    () =>
      Object.values(atBats)
        .filter((a) => a.gameId === id)
        .sort((a, b) => b.createdAt - a.createdAt),
    [atBats, id]
  );

  if (!game) return <Empty title="Game not found" />;

  const resetDraft = () => {
    setResult(null);
    setZone(undefined);
    setRbi(0);
    setTags([]);
    setNotes("");
    setPhotos([]);
  };

  const save = () => {
    if (!result || !batter) return;
    logAtBat({
      gameId: id,
      playerId: batter.id,
      inning: game.inning,
      result,
      zone: resultInfo(result).hasZone ? zone : undefined,
      rbi,
      tags,
      notes: notes.trim(),
      photos,
    });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    resetDraft();
    advanceBatter(id);
  };

  const undo = (abId: string) => {
    const ab = atBats[abId];
    Alert.alert("Delete this at-bat?", undefined, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          ab?.photos.forEach(deletePhoto);
          deleteAtBat(abId);
        },
      },
    ]);
  };

  const toggleTag = (t: SwingTag) => setTags((cur) => (cur.includes(t) ? cur.filter((x) => x !== t) : [...cur, t]));
  const info = result ? resultInfo(result) : null;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={90}>
      <Stack.Screen
        options={{
          title: `vs ${game.opponent}`,
          headerRight: () => (
            <View style={styles.inning}>
              <Pressable hitSlop={8} onPress={() => updateGame(id, { inning: Math.max(1, game.inning - 1) })}>
                <Text style={styles.inningBtn}>−</Text>
              </Pressable>
              <Text style={styles.inningText}>Inn {game.inning}</Text>
              <Pressable hitSlop={8} onPress={() => updateGame(id, { inning: game.inning + 1 })}>
                <Text style={styles.inningBtn}>+</Text>
              </Pressable>
            </View>
          ),
        }}
      />
      <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
        {/* Batting order strip */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
          {game.lineup.map((pid, i) => {
            const p = players[pid];
            const active = i === game.currentIndex;
            return (
              <Pressable
                key={pid}
                onPress={() => updateGame(id, { currentIndex: i })}
                style={[styles.slot, active && styles.slotActive]}
              >
                <Text style={[styles.slotText, active && { color: C.bg }]}>
                  {i + 1}. {p?.number ? `#${p.number}` : p?.name.split(" ")[0] ?? "?"}
                </Text>
              </Pressable>
            );
          })}
          <Pressable
            onPress={() => router.push({ pathname: "/game/[id]/lineup", params: { id } })}
            style={styles.slot}
          >
            <Text style={[styles.slotText, { color: C.amber }]}>Edit</Text>
          </Pressable>
        </ScrollView>

        {showCamera ? (
          <GlassesPanel onSnap={(name) => setPhotos((cur) => [...cur, name])} />
        ) : null}
        <Pressable onPress={() => setShowCamera((v) => !v)}>
          <Text style={styles.toggle}>{showCamera ? "Hide camera" : "Show glasses camera"}</Text>
        </Pressable>

        {batter && insights ? (
          <InsightsCard player={batter} insights={insights} />
        ) : (
          <Empty title="No batter" body="Add players to the lineup to start logging." />
        )}

        {batter && !game.isFinal ? (
          <View style={styles.logCard}>
            <Label>Result</Label>
            <ResultPad value={result} onChange={(c) => { setResult(c); Haptics.selectionAsync(); }} />

            {info?.hasZone ? (
              <View>
                <Label>Where did it go?</Label>
                <ZonePicker value={zone} onChange={setZone} />
              </View>
            ) : null}

            <View style={styles.rbiRow}>
              <Text style={styles.rbiLabel}>RBI</Text>
              {[0, 1, 2, 3, 4].map((n) => (
                <Chip key={n} label={String(n)} selected={rbi === n} onPress={() => setRbi(n)} />
              ))}
            </View>

            <View>
              <Label>Swing notes</Label>
              <View style={styles.wrap}>
                {SWING_TAGS.map((t) => (
                  <Chip
                    key={t.tag}
                    label={t.label}
                    selected={tags.includes(t.tag)}
                    color={t.positive ? C.hit : C.amber}
                    onPress={() => toggleTag(t.tag)}
                  />
                ))}
              </View>
            </View>

            <Input value={notes} onChangeText={setNotes} placeholder="Notes (pitch, count, anything to remember)" multiline />

            {photos.length ? (
              <View style={styles.wrap}>
                {photos.map((p) => (
                  <Pressable key={p} onLongPress={() => { deletePhoto(p); setPhotos((cur) => cur.filter((x) => x !== p)); }}>
                    <Image source={{ uri: photoUri(p) }} style={styles.thumb} />
                  </Pressable>
                ))}
              </View>
            ) : null}

            <Button title={`Save · next batter`} big onPress={save} disabled={!result} />
          </View>
        ) : null}

        <View>
          <Label>This game · {todays.length} PA</Label>
          {todays.length === 0 ? (
            <Text style={{ color: C.dim }}>Nothing logged yet.</Text>
          ) : (
            todays.map((a) => (
              <Pressable key={a.id} onLongPress={() => undo(a.id)}>
                <AtBatRow ab={a} context={players[a.playerId]?.name ?? "Player"} />
              </Pressable>
            ))
          )}
          {todays.length ? <Text style={styles.hint}>Long-press an at-bat to delete it.</Text> : null}
        </View>

        <View style={styles.settingRow}>
          <Text style={{ color: C.chalk, flex: 1 }}>Read next batter aloud automatically</Text>
          <Switch value={autoAnnounce} onValueChange={(v) => setSetting("autoAnnounce", v)} trackColor={{ true: C.amber }} />
        </View>

        <Button
          title={game.isFinal ? "Reopen game" : "End game"}
          variant="ghost"
          onPress={() => updateGame(id, { isFinal: !game.isFinal })}
        />
        {team ? <Text style={styles.footer}>{team.name} · {game.sport}</Text> : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  page: { padding: S.lg, gap: S.lg, paddingBottom: 80 },
  inning: { flexDirection: "row", alignItems: "center", gap: 10 },
  inningBtn: { color: C.amber, fontSize: 22, fontWeight: "700", paddingHorizontal: 4 },
  inningText: { color: C.chalk, fontWeight: "700", fontVariant: ["tabular-nums"] },
  slot: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 999, backgroundColor: C.card, borderWidth: 1, borderColor: C.line },
  slotActive: { backgroundColor: C.amber, borderColor: C.amber },
  slotText: { color: C.chalk, fontWeight: "700", fontSize: 13 },
  toggle: { color: C.faint, fontSize: 13, textAlign: "center", marginTop: -S.sm },
  logCard: { backgroundColor: C.card, borderRadius: R.lg, padding: S.lg, gap: S.lg },
  rbiRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  rbiLabel: { color: C.dim, fontWeight: "700", marginRight: 6 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: S.sm },
  thumb: { width: 110, height: 82, borderRadius: R.sm, backgroundColor: "#000" },
  hint: { color: C.faint, fontSize: 12, marginTop: S.sm },
  settingRow: { flexDirection: "row", alignItems: "center", backgroundColor: C.card, padding: S.md, borderRadius: R.md },
  footer: { color: C.faint, textAlign: "center", fontSize: 12, textTransform: "capitalize" },
});
