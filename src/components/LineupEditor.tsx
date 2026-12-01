import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useStore } from "@/store/useStore";
import type { Bats, Player } from "@/lib/types";
import { C, R, S } from "@/theme";
import { Button, Chip, Input, Label } from "./ui";

/**
 * Tap bench players to add them to the batting order (in order).
 * Reorder with ↑/↓, remove with ✕. Quick-add a player who isn't on the roster yet.
 */
export function LineupEditor({
  teamId,
  lineup,
  onChange,
}: {
  teamId: string;
  lineup: string[];
  onChange: (next: string[]) => void;
}) {
  const allPlayers = useStore((s) => s.players);
  const addPlayer = useStore((s) => s.addPlayer);
  const [qName, setQName] = useState("");
  const [qNum, setQNum] = useState("");
  const [qBats, setQBats] = useState<Bats>("R");

  const roster = Object.values(allPlayers)
    .filter((p) => p.teamId === teamId)
    .sort((a, b) => (parseInt(a.number) || 999) - (parseInt(b.number) || 999));
  const bench = roster.filter((p) => !lineup.includes(p.id));

  const move = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= lineup.length) return;
    const next = [...lineup];
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  const quickAdd = () => {
    const id = addPlayer({ teamId, name: qName.trim(), number: qNum.trim(), bats: qBats, notes: "" });
    onChange([...lineup, id]);
    setQName("");
    setQNum("");
  };

  return (
    <View style={{ gap: S.lg }}>
      <View>
        <Label>Batting order · {lineup.length}</Label>
        {lineup.length === 0 ? <Text style={styles.hint}>Tap players below to add them in order.</Text> : null}
        {lineup.map((pid, i) => {
          const p = allPlayers[pid];
          if (!p) return null;
          return (
            <View key={pid} style={styles.slot}>
              <Text style={styles.order}>{i + 1}</Text>
              <PlayerLabel p={p} />
              <Mini label="↑" onPress={() => move(i, -1)} disabled={i === 0} />
              <Mini label="↓" onPress={() => move(i, 1)} disabled={i === lineup.length - 1} />
              <Mini label="✕" onPress={() => onChange(lineup.filter((x) => x !== pid))} />
            </View>
          );
        })}
      </View>

      {bench.length ? (
        <View>
          <Label>Bench — tap to add</Label>
          <View style={styles.benchWrap}>
            {bench.map((p) => (
              <Chip key={p.id} label={`${p.number ? `#${p.number} ` : ""}${p.name}`} onPress={() => onChange([...lineup, p.id])} />
            ))}
          </View>
        </View>
      ) : null}

      <View style={styles.quick}>
        <Label>Quick add player</Label>
        <View style={{ flexDirection: "row", gap: S.sm }}>
          <Input value={qNum} onChangeText={setQNum} placeholder="#" keyboardType="number-pad" style={{ width: 60, textAlign: "center" }} />
          <Input value={qName} onChangeText={setQName} placeholder="Name" style={{ flex: 1 }} />
        </View>
        <View style={{ flexDirection: "row", gap: S.sm, alignItems: "center" }}>
          {(["R", "L", "S"] as Bats[]).map((b) => (
            <Chip key={b} label={b === "S" ? "Switch" : `Bats ${b}`} selected={qBats === b} onPress={() => setQBats(b)} />
          ))}
        </View>
        <Button title="Add & put in order" variant="ghost" onPress={quickAdd} disabled={!qName.trim()} />
      </View>
    </View>
  );
}

function PlayerLabel({ p }: { p: Player }) {
  return (
    <Text style={styles.pname} numberOfLines={1}>
      <Text style={{ color: C.amber }}>{p.number ? `#${p.number} ` : ""}</Text>
      {p.name}
      <Text style={{ color: C.faint }}> · {p.bats}</Text>
    </Text>
  );
}

function Mini({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} hitSlop={6} style={[styles.mini, disabled && { opacity: 0.25 }]}>
      <Text style={styles.miniText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hint: { color: C.dim },
  slot: {
    flexDirection: "row",
    alignItems: "center",
    gap: S.sm,
    backgroundColor: C.card,
    paddingVertical: 10,
    paddingHorizontal: S.md,
    borderRadius: R.md,
    marginBottom: 6,
  },
  order: { color: C.dim, fontWeight: "800", width: 22, fontSize: 16 },
  pname: { color: C.chalk, flex: 1, fontSize: 16, fontWeight: "600" },
  mini: { width: 32, height: 32, borderRadius: 8, backgroundColor: C.cardHi, alignItems: "center", justifyContent: "center" },
  miniText: { color: C.chalk, fontWeight: "700" },
  benchWrap: { flexDirection: "row", flexWrap: "wrap", gap: S.sm },
  quick: { gap: S.sm, backgroundColor: C.card, padding: S.md, borderRadius: R.md },
});
