import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import { useStore } from "@/store/useStore";
import { Button, Chip, Input, Label } from "@/components/ui";
import type { Sport } from "@/lib/types";
import { S } from "@/theme";

export default function NewTeam() {
  const addTeam = useStore((s) => s.addTeam);
  const [name, setName] = useState("");
  const [sport, setSport] = useState<Sport>("softball");
  const [isMine, setIsMine] = useState(true);

  const save = () => {
    const id = addTeam({ name: name.trim(), sport, isMine });
    router.replace({ pathname: "/teams/[id]", params: { id } });
  };

  return (
    <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
      <View>
        <Label>Team name</Label>
        <Input value={name} onChangeText={setName} placeholder="e.g. Lady Hawks 14U" autoFocus />
      </View>
      <View>
        <Label>Sport</Label>
        <View style={styles.row}>
          <Chip label="Softball" selected={sport === "softball"} onPress={() => setSport("softball")} />
          <Chip label="Baseball" selected={sport === "baseball"} onPress={() => setSport("baseball")} />
        </View>
      </View>
      <View>
        <Label>Whose team?</Label>
        <View style={styles.row}>
          <Chip label="My team" selected={isMine} onPress={() => setIsMine(true)} />
          <Chip label="Opponent (scouting)" selected={!isMine} onPress={() => setIsMine(false)} />
        </View>
      </View>
      <Button title="Create team" big onPress={save} disabled={!name.trim()} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: S.lg, gap: S.xl },
  row: { flexDirection: "row", gap: S.sm, flexWrap: "wrap" },
});
