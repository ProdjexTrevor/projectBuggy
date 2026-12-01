import { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { useGlasses } from "@/glasses/GlassesProvider";
import { GlassesPanel } from "@/components/GlassesPanel";
import { Button, Card, Label } from "@/components/ui";
import { speak } from "@/lib/speak";
import { C, S } from "@/theme";

/** Step-by-step connection: register with Meta AI → camera permission → stream test. */
export default function GlassesSetup() {
  const g = useGlasses();
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const run = (fn: () => Promise<unknown>) => async () => {
    setErr(null);
    setBusy(true);
    try {
      await fn();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const registered = g.registrationState === "registered";
  const cameraOk = g.permissionStatus === "granted";
  const connected = !!g.connectedDevice || g.isMock;

  return (
    <ScrollView contentContainerStyle={styles.page}>
      {g.configError ? (
        <Card style={{ borderColor: C.out }}>
          <Text style={{ color: C.out, fontWeight: "700" }}>Glasses SDK failed to start</Text>
          <Text style={styles.body}>{g.configError.message}</Text>
          <Text style={styles.body}>
            This usually means the app is running in Expo Go. Install the development build made with EAS instead.
          </Text>
        </Card>
      ) : null}

      <Step
        n={1}
        done={registered}
        title="Connect SwingScout to Meta AI"
        body="Opens the Meta AI app so you can approve SwingScout. Glasses must already be paired in Meta AI with Developer Mode on."
      >
        {registered ? (
          <Button title="Disconnect" variant="ghost" onPress={run(g.unregister)} disabled={busy} />
        ) : (
          <Button
            title={g.registrationState === "registering" ? "Waiting for Meta AI…" : "Connect"}
            onPress={run(g.register)}
            disabled={busy || !g.isConfigured || g.registrationState === "registering"}
          />
        )}
      </Step>

      <Step n={2} done={cameraOk} title="Allow camera access" body="Meta AI asks once whether SwingScout can use the glasses camera.">
        {!cameraOk ? <Button title="Allow camera" onPress={run(g.requestCamera)} disabled={busy || !registered} /> : null}
      </Step>

      <Step
        n={3}
        done={connected}
        title="Glasses connected"
        body={
          connected
            ? `${g.isMock ? "Mock glasses (phone camera)" : g.connectedDevice?.name} · ${g.devices.length} device(s) known`
            : "Put the glasses on and open the arms. They connect over Bluetooth through Meta AI."
        }
      />

      <View>
        <Label>Test the camera</Label>
        <GlassesPanel onSnap={() => speak("Got it.")} />
      </View>

      <Card style={{ gap: S.sm }}>
        <Label>Test the speakers</Label>
        <Text style={styles.body}>
          Scouting reports are read aloud on whatever audio device the iPhone is using. Connect the glasses as a
          Bluetooth audio device in iPhone Settings to hear them in the glasses.
        </Text>
        <Button title="Play test" variant="ghost" onPress={() => speak("Now batting, number twelve. Last time: double to left center.")} />
      </Card>

      <Card style={{ gap: S.sm }}>
        <Label>No glasses handy?</Label>
        <Text style={styles.body}>
          Mock mode pretends your iPhone's back camera is the glasses, so you can try the whole flow. Development builds only.
        </Text>
        {g.isMock ? (
          <Button title="Turn off mock mode" variant="ghost" onPress={run(g.stopMock)} disabled={busy} />
        ) : (
          <Button title="Use phone camera as glasses" variant="ghost" onPress={run(g.startMock)} disabled={busy || !g.isConfigured} />
        )}
      </Card>

      {err ? <Text style={{ color: C.out }}>{err}</Text> : null}
    </ScrollView>
  );
}

function Step({
  n,
  done,
  title,
  body,
  children,
}: {
  n: number;
  done: boolean;
  title: string;
  body: string;
  children?: React.ReactNode;
}) {
  return (
    <Card style={{ gap: S.sm }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: S.sm }}>
        <View style={[styles.badge, done && { backgroundColor: C.hit, borderColor: C.hit }]}>
          <Text style={[styles.badgeText, done && { color: C.bg }]}>{done ? "✓" : n}</Text>
        </View>
        <Text style={styles.title}>{title}</Text>
      </View>
      <Text style={styles.body}>{body}</Text>
      {children}
    </Card>
  );
}

const styles = StyleSheet.create({
  page: { padding: S.lg, gap: S.lg, paddingBottom: 60 },
  title: { color: C.chalk, fontWeight: "700", fontSize: 16, flex: 1 },
  body: { color: C.dim, lineHeight: 20 },
  badge: { width: 28, height: 28, borderRadius: 14, borderWidth: 1.5, borderColor: C.dim, alignItems: "center", justifyContent: "center" },
  badgeText: { color: C.chalk, fontWeight: "800" },
});
