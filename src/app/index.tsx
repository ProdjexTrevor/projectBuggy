import { useMemo } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Link, router } from "expo-router";
import { useGlasses } from "@/glasses/GlassesProvider";
import { useStore } from "@/store/useStore";
import { Button, Card, Empty, Label } from "@/components/ui";
import { C, R, S } from "@/theme";

export default function Home() {
  const teams = useStore((s) => s.teams);
  const players = useStore((s) => s.players);
  const games = useStore((s) => s.games);
  const atBats = useStore((s) => s.atBats);
  const pitchSessions = useStore((s) => s.pitchSessions);
  const pitches = useStore((s) => s.pitches);
  const g = useGlasses();

  const teamList = useMemo(
    () => Object.values(teams).sort((a, b) => Number(b.isMine) - Number(a.isMine) || a.name.localeCompare(b.name)),
    [teams]
  );
  const gameList = useMemo(() => Object.values(games).sort((a, b) => b.date - a.date), [games]);
  const live = gameList.filter((x) => !x.isFinal);
  const past = gameList.filter((x) => x.isFinal).slice(0, 10);
  const sessions = useMemo(
    () => Object.values(pitchSessions).sort((a, b) => b.createdAt - a.createdAt).slice(0, 8),
    [pitchSessions]
  );

  const glassesText =
    g.registrationState !== "registered"
      ? "Not set up"
      : g.isMock
        ? "Mock mode (phone camera)"
        : g.connectedDevice
          ? `${g.connectedDevice.name} connected`
          : "Registered · not connected";
  const glassesOk = g.registrationState === "registered" && (g.connectedDevice || g.isMock);

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Pressable onPress={() => router.push("/glasses")} style={styles.glasses}>
        <View style={[styles.dot, { backgroundColor: glassesOk ? C.hit : C.faint }]} />
        <Text style={styles.glassesText}>🕶 {glassesText}</Text>
        <Text style={styles.chev}>›</Text>
      </Pressable>

      <Button
        title="⚾ Start a game"
        big
        onPress={() => router.push(teamList.length ? "/game/new" : "/teams/new")}
      />
      <Button title="🎯 Pitch session (balls & strikes)" variant="ghost" big onPress={() => router.push("/pitch/new")} />
      {teamList.length === 0 ? (
        <Text style={styles.hint}>Add a team and its players first — then build a lineup and start tracking.</Text>
      ) : null}

      {live.length ? (
        <View>
          <Label>In progress</Label>
          {live.map((game) => (
            <GameRow
              key={game.id}
              title={`${teams[game.teamId]?.name ?? "Team"} vs ${game.opponent}`}
              sub={`Inning ${game.inning} · ${Object.values(atBats).filter((a) => a.gameId === game.id).length} PA logged`}
              live
              onPress={() => router.push({ pathname: "/game/[id]", params: { id: game.id } })}
            />
          ))}
        </View>
      ) : null}

      <View>
        <View style={styles.sectionHead}>
          <Label>Teams</Label>
          <Link href="/teams/new" style={styles.link}>
            + Add team
          </Link>
        </View>
        {teamList.length === 0 ? (
          <Card>
            <Empty title="No teams yet" body="Add your team, plus any opponents you want to scout." />
          </Card>
        ) : (
          teamList.map((t) => {
            const count = Object.values(players).filter((p) => p.teamId === t.id).length;
            return (
              <GameRow
                key={t.id}
                title={t.name}
                sub={`${t.isMine ? "My team" : "Opponent"} · ${t.sport} · ${count} player${count === 1 ? "" : "s"}`}
                onPress={() => router.push({ pathname: "/teams/[id]", params: { id: t.id } })}
              />
            );
          })
        )}
      </View>

      {sessions.length ? (
        <View>
          <Label>Pitch sessions</Label>
          {sessions.map((ps) => {
            const list = Object.values(pitches).filter((p) => p.sessionId === ps.id);
            const k = list.filter((p) => p.call === "strike").length;
            return (
              <GameRow
                key={ps.id}
                title={`${ps.pitcherName} · ${list.length}/${ps.target} pitches`}
                sub={`${list.length ? Math.round((k / list.length) * 100) : 0}% strikes · ${new Date(ps.createdAt).toLocaleDateString()}`}
                live={!ps.completedAt && list.length < ps.target}
                onPress={() => router.push({ pathname: "/pitch/[id]", params: { id: ps.id } })}
              />
            );
          })}
        </View>
      ) : null}

      {past.length ? (
        <View>
          <Label>Recent games</Label>
          {past.map((game) => (
            <GameRow
              key={game.id}
              title={`${teams[game.teamId]?.name ?? "Team"} vs ${game.opponent}`}
              sub={new Date(game.date).toLocaleDateString()}
              onPress={() => router.push({ pathname: "/game/[id]", params: { id: game.id } })}
            />
          ))}
        </View>
      ) : null}
    </ScrollView>
  );
}

function GameRow({ title, sub, live, onPress }: { title: string; sub: string; live?: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}>
      <View style={{ flex: 1 }}>
        <Text style={styles.rowTitle}>{title}</Text>
        <Text style={styles.rowSub}>{sub}</Text>
      </View>
      {live ? <Text style={styles.liveTag}>LIVE</Text> : null}
      <Text style={styles.chev}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { padding: S.lg, gap: S.xl, paddingBottom: 60 },
  glasses: {
    flexDirection: "row",
    alignItems: "center",
    gap: S.sm,
    backgroundColor: C.card,
    padding: S.md,
    borderRadius: R.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: C.line,
  },
  dot: { width: 10, height: 10, borderRadius: 5 },
  glassesText: { color: C.chalk, flex: 1, fontWeight: "600" },
  chev: { color: C.faint, fontSize: 22 },
  hint: { color: C.dim, textAlign: "center", marginTop: -S.md },
  sectionHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" },
  link: { color: C.amber, fontWeight: "700" },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: S.sm,
    backgroundColor: C.card,
    padding: S.lg,
    borderRadius: R.md,
    marginBottom: S.sm,
  },
  rowTitle: { color: C.chalk, fontSize: 16, fontWeight: "700" },
  rowSub: { color: C.dim, fontSize: 13, marginTop: 2, textTransform: "none" },
  liveTag: { color: C.bg, backgroundColor: C.amber, fontWeight: "800", fontSize: 11, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, overflow: "hidden" },
});
