import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps, type ViewStyle } from "react-native";
import { C, R, S } from "@/theme";

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Label({ children }: { children: ReactNode }) {
  return <Text style={styles.label}>{children}</Text>;
}

export function Button({
  title,
  onPress,
  variant = "primary",
  disabled,
  style,
  big,
}: {
  title: string;
  onPress: () => void;
  variant?: "primary" | "ghost" | "danger";
  disabled?: boolean;
  style?: ViewStyle;
  big?: boolean;
}) {
  const bg = variant === "primary" ? C.amber : variant === "danger" ? "transparent" : C.cardHi;
  const fg = variant === "primary" ? C.bg : variant === "danger" ? C.out : C.chalk;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.btn,
        big && styles.btnBig,
        { backgroundColor: bg, opacity: disabled ? 0.4 : pressed ? 0.75 : 1 },
        variant === "danger" && { borderWidth: 1, borderColor: C.out },
        style,
      ]}
    >
      <Text style={[styles.btnText, big && styles.btnTextBig, { color: fg }]}>{title}</Text>
    </Pressable>
  );
}

export function Chip({
  label,
  selected,
  onPress,
  color = C.amber,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  color?: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        selected && { backgroundColor: color, borderColor: color },
        pressed && { opacity: 0.7 },
      ]}
    >
      <Text style={[styles.chipText, selected && { color: C.bg }]}>{label}</Text>
    </Pressable>
  );
}

export function Input(props: TextInputProps) {
  return <TextInput placeholderTextColor={C.faint} {...props} style={[styles.input, props.style]} />;
}

export function Empty({ title, body }: { title: string; body?: string }) {
  return (
    <View style={{ padding: S.xl, alignItems: "center", gap: S.sm }}>
      <Text style={{ color: C.chalk, fontSize: 17, fontWeight: "600" }}>{title}</Text>
      {body ? <Text style={{ color: C.dim, textAlign: "center", lineHeight: 20 }}>{body}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: C.card,
    borderRadius: R.lg,
    padding: S.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: C.line,
  },
  label: {
    color: C.dim,
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1.2,
    textTransform: "uppercase",
    marginBottom: S.sm,
  },
  btn: {
    paddingVertical: 12,
    paddingHorizontal: S.lg,
    borderRadius: R.md,
    alignItems: "center",
    justifyContent: "center",
  },
  btnBig: { paddingVertical: 16 },
  btnText: { fontSize: 15, fontWeight: "700" },
  btnTextBig: { fontSize: 17 },
  chip: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: C.card,
  },
  chipText: { color: C.chalk, fontSize: 14, fontWeight: "600" },
  input: {
    backgroundColor: C.cardHi,
    color: C.chalk,
    borderRadius: R.md,
    paddingHorizontal: S.md,
    paddingVertical: 12,
    fontSize: 16,
  },
});
