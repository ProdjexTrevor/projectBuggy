import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { EMWDATStreamView } from "expo-meta-wearables-dat";
import { useGlasses } from "@/glasses/GlassesProvider";
import { C, R, S } from "@/theme";
import { Button } from "./ui";

/**
 * Live view from the glasses with start/stop and a "snap" button.
 * `onSnap` receives the stored photo file name.
 */
export function GlassesPanel({ onSnap }: { onSnap: (photoName: string) => void }) {
  const g = useGlasses();
  const [busy, setBusy] = useState(false);
  const [snapping, setSnapping] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const ready = g.registrationState === "registered" && (g.connectedDevice || g.isMock);
  const starting = g.streamState === "starting" || g.streamState === "waitingForDevice";

  const toggle = async () => {
    setBusy(true);
    setMsg(null);
    try {
      if (g.isStreaming || starting) await g.stopStream();
      else await g.startStream();
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const snap = async () => {
    setSnapping(true);
    setMsg(null);
    try {
      onSnap(await g.snap());
    } catch (e) {
      setMsg((e as Error).message);
    } finally {
      setSnapping(false);
    }
  };

  if (!ready) {
    return (
      <Pressable style={[styles.wrap, styles.setup]} onPress={() => router.push("/glasses")}>
        <Text style={styles.setupTitle}>Glasses not connected</Text>
        <Text style={styles.setupBody}>Tap to set up your Meta glasses — or keep logging without them.</Text>
      </Pressable>
    );
  }

  return (
    <View style={styles.wrap}>
      <View style={styles.video}>
        {g.isStreaming ? (
          <EMWDATStreamView isActive resizeMode="cover" style={StyleSheet.absoluteFill} />
        ) : (
          <View style={styles.placeholder}>
            {starting ? <ActivityIndicator color={C.amber} /> : null}
            <Text style={styles.placeholderText}>
              {starting ? "Connecting to glasses…" : `${g.isMock ? "Mock glasses" : g.connectedDevice?.name} ready`}
            </Text>
          </View>
        )}
        {g.isStreaming ? (
          <View style={styles.live}>
            <View style={styles.dot} />
            <Text style={styles.liveText}>LIVE</Text>
          </View>
        ) : null}
      </View>
      <View style={styles.row}>
        <Button
          title={g.isStreaming || starting ? "Stop camera" : "Start camera"}
          variant="ghost"
          onPress={toggle}
          disabled={busy}
          style={{ flex: 1 }}
        />
        <Button
          title={snapping ? "Snapping…" : "📸 Snap swing"}
          onPress={snap}
          disabled={!g.isStreaming || snapping}
          style={{ flex: 1 }}
        />
      </View>
      {msg || g.lastError ? <Text style={styles.err}>{msg ?? g.lastError}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: S.sm },
  setup: {
    backgroundColor: C.card,
    borderRadius: R.lg,
    padding: S.lg,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: C.line,
  },
  setupTitle: { color: C.chalk, fontWeight: "700", fontSize: 15 },
  setupBody: { color: C.dim, marginTop: 4, fontSize: 13 },
  video: {
    height: 200,
    borderRadius: R.lg,
    overflow: "hidden",
    backgroundColor: "#000",
  },
  placeholder: { flex: 1, alignItems: "center", justifyContent: "center", gap: S.sm },
  placeholderText: { color: C.dim, fontSize: 14 },
  live: {
    position: "absolute",
    top: 10,
    left: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(0,0,0,0.55)",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: C.out },
  liveText: { color: C.chalk, fontWeight: "800", fontSize: 12, letterSpacing: 1 },
  row: { flexDirection: "row", gap: S.sm },
  err: { color: C.out, fontSize: 13 },
});
