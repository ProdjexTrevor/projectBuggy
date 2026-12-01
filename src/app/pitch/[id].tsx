import { useMemo, useState, type ReactNode } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import { router, Stack, useLocalSearchParams } from "expo-router";
import * as Haptics from "expo-haptics";
import { pitchesFor, useStore } from "@/store/useStore";
import { GlassesPanel } from "@/components/GlassesPanel";
import { DOT, StrikeZone, type PlotPoint } from "@/components/StrikeZone";
import { Button, Chip, Empty, Label } from "@/components/ui";
import { deletePhoto } from "@/lib/photos";
import { callPitch, convexHull, pct, PITCH_TYPES, summarize, verdict } from "@/lib/pitch";
import { speak } from "@/lib/speak";
import type { Call, Pitch, PitchSession } from "@/lib/types";
import { C, R, S } from "@/theme";

export default function PitchSessionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const session = useStore((s) => s.pitchSessions[id]);
  const allPitches = useStore((s) => s.pitches);
  const callAloud = useStore((s) => s.settings.callPitchesAloud);
  const { logPitch, deletePitch, updatePitchSession, deletePitchSession, setSetting } = useStore.getState();

  const pitches = useMemo(() => pitchesFor(allPitches, id), [allPitches, id]);
  const [pending, setPending] = useState<{ x: number; y: number } | null>(null);
  const [type, setType] = useState<string>("FB");
  const [umpCall, setUmpCall] = useState<Call | null>(null);
  const [photo, setPhoto] = useState<string | undefined>();
  const [showCamera, setShowCamera] = useState(false);
  const [showSummary, setShowSummary] = useState(false);

  if (!session) return <Empty title="Session not found" />;

  const strikes = pitches.filter((p) => p.call === "strike").length;
  const done = pitches.length >= session.target || !!session.completedAt;
  const pendingCall = pending ? callPitch(pending.x, pending.y, session.zone, session.sport) : null;

  const record = () => {
    if (!pending || !pendingCall) return;
    if (session.trackUmpire && !umpCall) return;
    logPitch({
      sessionId: id,
      x: pending.x,
      y: pending.y,
      type,
      call: pendingCall,
      umpCall: session.trackUmpire ? umpCall ?? undefined : undefined,
      photo,
    });
    Haptics.notificationAsync(
      pendingCall === "strike" ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning
    );
    if (callAloud) speak(pendingCall === "strike" ? "Strike" : "Ball");
    setPending(null);
    setUmpCall(null);
    setPhoto(undefined);
    if (pitches.length + 1 >= session.target) {
      updatePitchSession(id, { completedAt: Date.now() });
      setShowSummary(true);
    }
  };

  const undo = () => {
    const last = pitches[pitches.length - 1];
    if (!last) return;
    if (last.photo) deletePhoto(last.photo);
    deletePitch(last.id);
    if (session.completedAt) updatePitchSession(id, { completedAt: undefined });
    setShowSummary(false);
  };

  const remove = () =>
    Alert.alert("Delete this session?", "All of its pitches will be removed.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => {
          pitches.forEach((p) => p.photo && deletePhoto(p.photo));
          deletePitchSession(id);
          router.back();
        },
      },
    ]);

  const livePoints: PlotPoint[] = pitches.map((p, i) => dotFor(p, session.trackUmpire, String(i + 1)));

  if (done && (showSummary || session.completedAt)) {
    return (
      <Summary
        session={session}
        pitches={pitches}
        onUndo={undo}
        onDelete={remove}
        onNew={() => router.replace("/pitch/new")}
      />
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Stack.Screen options={{ title: session.pitcherName }} />

      <View style={styles.counterRow}>
        <Text style={styles.counter}>
          Pitch <Text style={{ color: C.amber }}>{Math.min(pitches.length + 1, session.target)}</Text> of {session.target}
        </Text>
        <Text style={styles.running}>
          {strikes} strikes · {pitches.length - strikes} balls
        </Text>
      </View>
      <View style={styles.progress}>
        <View style={[styles.progressFill, { width: `${(pitches.length / session.target) * 100}%` }]} />
      </View>

      <Text style={styles.hint}>Tap where the pitch crossed the plate (catcher's view).</Text>
      <StrikeZone zone={session.zone} sport={session.sport} points={livePoints} pending={pending} onTap={(x, y) => setPending({ x, y })} />

      <View style={[styles.callBanner, pendingCall === "strike" ? styles.strikeBanner : pendingCall === "ball" ? styles.ballBanner : null]}>
        <Text style={[styles.callText, !pendingCall && { color: C.faint }]}>
          {pendingCall === "strike" ? "STRIKE" : pendingCall === "ball" ? "BALL" : "Tap the zone"}
        </Text>
        {pending ? (
          <Text style={styles.callSub}>
            {Math.abs(pending.x).toFixed(1)}" {pending.x === 0 ? "" : pending.x > 0 ? "to 1B side" : "to 3B side"} · {pending.y.toFixed(1)}" high
          </Text>
        ) : null}
      </View>

      <View>
        <Label>Pitch type</Label>
        <View style={styles.wrap}>
          {PITCH_TYPES[session.sport].map((t) => (
            <Chip key={t.code} label={`${t.code} · ${t.label}`} selected={type === t.code} onPress={() => setType(t.code)} />
          ))}
        </View>
      </View>

      {session.trackUmpire ? (
        <View>
          <Label>Umpire called it</Label>
          <View style={{ flexDirection: "row", gap: S.sm }}>
            <Button title="Ball" variant={umpCall === "ball" ? "primary" : "ghost"} onPress={() => setUmpCall("ball")} style={{ flex: 1 }} />
            <Button title="Strike" variant={umpCall === "strike" ? "primary" : "ghost"} onPress={() => setUmpCall("strike")} style={{ flex: 1 }} />
          </View>
        </View>
      ) : null}

      <Button
        title={photo ? "Record pitch · 📸 attached" : "Record pitch"}
        big
        onPress={record}
        disabled={!pending || (session.trackUmpire && !umpCall)}
      />

      <View style={{ flexDirection: "row", gap: S.sm }}>
        <Button title="Undo last" variant="ghost" onPress={undo} disabled={!pitches.length} style={{ flex: 1 }} />
        <Button title="Finish early" variant="ghost" onPress={() => { updatePitchSession(id, { completedAt: Date.now() }); setShowSummary(true); }} disabled={!pitches.length} style={{ flex: 1 }} />
      </View>

      <Pressable onPress={() => setShowCamera((v) => !v)}>
        <Text style={styles.toggle}>{showCamera ? "Hide glasses camera" : "Show glasses camera"}</Text>
      </Pressable>
      {showCamera ? <GlassesPanel onSnap={setPhoto} /> : null}

      <View style={styles.settingRow}>
        <Text style={{ color: C.chalk, flex: 1 }}>Call "Ball" / "Strike" out loud</Text>
        <Switch value={callAloud} onValueChange={(v) => setSetting("callPitchesAloud", v)} trackColor={{ true: C.amber }} />
      </View>
    </ScrollView>
  );
}

function dotFor(p: Pitch, byUmpire: boolean, fallbackLabel: string): PlotPoint {
  const v = byUmpire ? verdict(p) : null;
  const d = v ? DOT[v] : DOT[p.call];
  return { key: p.id, x: p.x, y: p.y, label: p.type || fallbackLabel, color: d.color, textColor: d.text };
}

// ---------------- Summary ----------------

function Summary({
  session,
  pitches,
  onUndo,
  onDelete,
  onNew,
}: {
  session: PitchSession;
  pitches: Pitch[];
  onUndo: () => void;
  onDelete: () => void;
  onNew: () => void;
}) {
  const s = summarize(pitches, session.zone);
  const zonePoints = pitches.map((p) => dotFor(p, false, ""));
  const umpPoints = pitches.map((p) => dotFor(p, true, ""));
  const calledStrikes = pitches.filter((p) => p.umpCall === "strike").map((p) => ({ x: p.x, y: p.y }));
  const hull = convexHull(calledStrikes);

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Stack.Screen options={{ title: `${session.pitcherName} · ${pitches.length} pitches` }} />

      <View style={styles.headline}>
        <Big label="Strike %" value={pct(s.strikes, s.total)} color={C.hit} />
        <Big label="Strikes" value={String(s.strikes)} />
        <Big label="Balls" value={String(s.balls)} />
        <Big label="Best run" value={`${s.bestStreak}`} />
      </View>

      <View style={styles.grid}>
        <ChartCard title="Rulebook Zone">
          <StrikeZone zone={session.zone} sport={session.sport} points={zonePoints} />
          <Legend
            rows={[
              { color: DOT.strike.color, text: `Strike: ${pct(s.strikes, s.total)}` },
              { color: DOT.ball.color, text: `Ball: ${pct(s.balls, s.total)}` },
            ]}
          />
        </ChartCard>

        {session.trackUmpire ? (
          <ChartCard title="Umpire vs Actual Zone">
            <StrikeZone zone={session.zone} sport={session.sport} points={umpPoints} />
            <Legend
              rows={[
                { color: DOT.match.color, text: `Match: ${pct(s.match, s.judged)}` },
                { color: DOT.miss.color, text: `Umpire Miss: ${pct(s.miss, s.judged)}` },
                { color: DOT.gift.color, text: `Umpire Gift: ${pct(s.gift, s.judged)}` },
              ]}
            />
          </ChartCard>
        ) : null}

        {session.trackUmpire && hull.length >= 3 ? (
          <ChartCard title="Called Strike Zone">
            <StrikeZone zone={session.zone} sport={session.sport} points={[]} hull={hull} />
            <Text style={styles.legendNote}>
              <Text style={{ color: "#F5D547" }}>Yellow</Text> = the zone the umpire actually called. Blue = rulebook zone.
            </Text>
          </ChartCard>
        ) : null}

        <ChartCard title="Location">
          <StrikeZone zone={session.zone} sport={session.sport} points={[]} cellCounts={s.cells} />
          <Text style={styles.legendNote}>Pitches in each ninth of the zone. {s.total - s.cells.flat().reduce((a, b) => a + b, 0)} outside.</Text>
        </ChartCard>
      </View>

      <View style={styles.card}>
        <Label>By pitch type</Label>
        <View style={styles.tableHead}>
          <Text style={[styles.th, { flex: 1, textAlign: "left" }]}>Pitch</Text>
          <Text style={styles.th}>Thrown</Text>
          <Text style={styles.th}>Strike %</Text>
        </View>
        {s.byType.map((t) => (
          <View key={t.code} style={styles.tr}>
            <Text style={[styles.td, { flex: 1, textAlign: "left" }]}>
              {t.code} <Text style={{ color: C.dim }}>{PITCH_TYPES[session.sport].find((x) => x.code === t.code)?.label ?? ""}</Text>
            </Text>
            <Text style={styles.td}>{t.total}</Text>
            <Text style={[styles.td, { color: t.strikes / t.total >= 0.6 ? C.hit : C.chalk }]}>{pct(t.strikes, t.total)}</Text>
          </View>
        ))}
      </View>

      <View style={styles.card}>
        <Label>Pitch by pitch</Label>
        {pitches.map((p, i) => {
          const v = verdict(p);
          return (
            <View key={p.id} style={styles.tr}>
              <Text style={[styles.td, { width: 28, color: C.dim, textAlign: "left" }]}>{i + 1}</Text>
              <Text style={[styles.td, { width: 36, textAlign: "left" }]}>{p.type}</Text>
              <Text style={[styles.td, { flex: 1, textAlign: "left", color: p.call === "strike" ? C.hit : C.chalk }]}>{p.call === "strike" ? "Strike" : "Ball"}</Text>
              {v ? (
                <Text style={[styles.td, { width: 90, color: v === "match" ? C.hit : v === "gift" ? "#F5D547" : C.chalk }]}>
                  {v === "match" ? "Match" : v === "gift" ? "Ump gift" : "Ump miss"}
                </Text>
              ) : null}
            </View>
          );
        })}
      </View>

      <Button title="New session" big onPress={onNew} />
      <View style={{ flexDirection: "row", gap: S.sm }}>
        <Button title="Undo last pitch" variant="ghost" onPress={onUndo} style={{ flex: 1 }} />
        <Button title="Delete session" variant="danger" onPress={onDelete} style={{ flex: 1 }} />
      </View>
    </ScrollView>
  );
}

function Big({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <View style={styles.big}>
      <Text style={[styles.bigVal, color && { color }]}>{value}</Text>
      <Text style={styles.bigLabel}>{label}</Text>
    </View>
  );
}

function ChartCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.chartCard}>
      <Text style={styles.chartTitle}>{title}</Text>
      {children}
    </View>
  );
}

function Legend({ rows }: { rows: { color: string; text: string }[] }) {
  return (
    <View style={{ gap: 2, marginTop: S.sm }}>
      {rows.map((r) => (
        <View key={r.text} style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: r.color }} />
          <Text style={{ color: C.chalk, fontSize: 13, fontWeight: "600" }}>{r.text}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { padding: S.lg, gap: S.lg, paddingBottom: 80 },
  counterRow: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between" },
  counter: { color: C.chalk, fontSize: 22, fontWeight: "800" },
  running: { color: C.dim, fontWeight: "700", fontVariant: ["tabular-nums"] },
  progress: { height: 6, backgroundColor: C.card, borderRadius: 3, overflow: "hidden", marginTop: -S.sm },
  progressFill: { height: "100%", backgroundColor: C.amber },
  hint: { color: C.dim, fontSize: 13, textAlign: "center" },
  callBanner: { alignItems: "center", paddingVertical: S.md, borderRadius: R.md, backgroundColor: C.card },
  strikeBanner: { backgroundColor: "rgba(47,191,91,0.18)" },
  ballBanner: { backgroundColor: "rgba(242,240,230,0.10)" },
  callText: { color: C.chalk, fontSize: 28, fontWeight: "900", letterSpacing: 2 },
  callSub: { color: C.dim, fontSize: 12, marginTop: 2 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: S.sm },
  toggle: { color: C.faint, fontSize: 13, textAlign: "center" },
  settingRow: { flexDirection: "row", alignItems: "center", backgroundColor: C.card, padding: S.md, borderRadius: R.md },
  headline: { flexDirection: "row", gap: S.sm },
  big: { flex: 1, backgroundColor: C.card, borderRadius: R.md, paddingVertical: S.md, alignItems: "center" },
  bigVal: { color: C.chalk, fontSize: 22, fontWeight: "900", fontVariant: ["tabular-nums"] },
  bigLabel: { color: C.dim, fontSize: 11, fontWeight: "700", marginTop: 2, textTransform: "uppercase" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: S.sm },
  chartCard: { width: "48.5%", backgroundColor: "#3A3D42", borderRadius: R.md, padding: S.sm, paddingBottom: S.md },
  chartTitle: { color: C.chalk, fontWeight: "800", fontSize: 14, textAlign: "center", marginVertical: S.sm },
  legendNote: { color: C.dim, fontSize: 12, marginTop: S.sm, lineHeight: 16 },
  card: { backgroundColor: C.card, borderRadius: R.md, padding: S.lg },
  tableHead: { flexDirection: "row", paddingBottom: 6, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.line },
  th: { color: C.faint, fontSize: 12, fontWeight: "700", width: 70, textAlign: "right" },
  tr: { flexDirection: "row", alignItems: "center", paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.line },
  td: { color: C.chalk, fontSize: 14, width: 70, textAlign: "right", fontVariant: ["tabular-nums"] },
});
