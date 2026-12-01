import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { GlassesProvider } from "@/glasses/GlassesProvider";
import { C } from "@/theme";

export default function RootLayout() {
  return (
    <GlassesProvider>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: C.bg },
          headerTintColor: C.chalk,
          headerTitleStyle: { fontWeight: "700" },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: C.bg },
        }}
      >
        <Stack.Screen name="index" options={{ title: "SwingScout" }} />
        <Stack.Screen name="glasses" options={{ title: "Meta glasses", presentation: "modal" }} />
        <Stack.Screen name="teams/new" options={{ title: "New team", presentation: "modal" }} />
        <Stack.Screen name="teams/[id]" options={{ title: "Roster" }} />
        <Stack.Screen name="player/[id]" options={{ title: "Player" }} />
        <Stack.Screen name="game/new" options={{ title: "New game", presentation: "modal" }} />
        <Stack.Screen name="game/[id]/index" options={{ title: "Game" }} />
        <Stack.Screen name="game/[id]/lineup" options={{ title: "Lineup", presentation: "modal" }} />
        <Stack.Screen name="pitch/new" options={{ title: "Pitch session", presentation: "modal" }} />
        <Stack.Screen name="pitch/[id]" options={{ title: "Pitch session" }} />
      </Stack>
    </GlassesProvider>
  );
}
