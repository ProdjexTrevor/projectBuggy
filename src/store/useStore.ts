import AsyncStorage from "@react-native-async-storage/async-storage";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { AtBat, Game, Pitch, PitchSession, Player, Sport, Team } from "@/lib/types";

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

interface State {
  teams: Record<string, Team>;
  players: Record<string, Player>;
  games: Record<string, Game>;
  atBats: Record<string, AtBat>;
  pitchSessions: Record<string, PitchSession>;
  pitches: Record<string, Pitch>;
  settings: { autoAnnounce: boolean; callPitchesAloud: boolean };

  addTeam: (t: { name: string; sport: Sport; isMine: boolean }) => string;
  updateTeam: (id: string, patch: Partial<Team>) => void;
  deleteTeam: (id: string) => void;

  addPlayer: (p: Omit<Player, "id" | "createdAt">) => string;
  updatePlayer: (id: string, patch: Partial<Player>) => void;
  deletePlayer: (id: string) => void;

  createGame: (g: { teamId: string; opponent: string; sport: Sport; lineup: string[] }) => string;
  updateGame: (id: string, patch: Partial<Game>) => void;
  deleteGame: (id: string) => void;
  /** move to the next batter in the order, wrapping around */
  advanceBatter: (gameId: string) => void;

  logAtBat: (a: Omit<AtBat, "id" | "createdAt">) => string;
  updateAtBat: (id: string, patch: Partial<AtBat>) => void;
  deleteAtBat: (id: string) => void;

  createPitchSession: (s: Omit<PitchSession, "id" | "createdAt">) => string;
  updatePitchSession: (id: string, patch: Partial<PitchSession>) => void;
  deletePitchSession: (id: string) => void;
  logPitch: (p: Omit<Pitch, "id" | "createdAt">) => string;
  deletePitch: (id: string) => void;

  setSetting: <K extends keyof State["settings"]>(k: K, v: State["settings"][K]) => void;
}

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      teams: {},
      players: {},
      games: {},
      atBats: {},
      pitchSessions: {},
      pitches: {},
      settings: { autoAnnounce: true, callPitchesAloud: true },

      addTeam: (t) => {
        const id = uid();
        set((s) => ({ teams: { ...s.teams, [id]: { ...t, id, createdAt: Date.now() } } }));
        return id;
      },
      updateTeam: (id, patch) =>
        set((s) => ({ teams: { ...s.teams, [id]: { ...s.teams[id], ...patch } } })),
      deleteTeam: (id) =>
        set((s) => {
          const teams = { ...s.teams };
          delete teams[id];
          const players = Object.fromEntries(Object.entries(s.players).filter(([, p]) => p.teamId !== id));
          return { teams, players };
        }),

      addPlayer: (p) => {
        const id = uid();
        set((s) => ({ players: { ...s.players, [id]: { ...p, id, createdAt: Date.now() } } }));
        return id;
      },
      updatePlayer: (id, patch) =>
        set((s) => ({ players: { ...s.players, [id]: { ...s.players[id], ...patch } } })),
      deletePlayer: (id) =>
        set((s) => {
          const players = { ...s.players };
          delete players[id];
          return { players };
        }),

      createGame: (g) => {
        const id = uid();
        const game: Game = { ...g, id, date: Date.now(), currentIndex: 0, inning: 1, isFinal: false };
        set((s) => ({ games: { ...s.games, [id]: game } }));
        return id;
      },
      updateGame: (id, patch) =>
        set((s) => ({ games: { ...s.games, [id]: { ...s.games[id], ...patch } } })),
      deleteGame: (id) =>
        set((s) => {
          const games = { ...s.games };
          delete games[id];
          const atBats = Object.fromEntries(Object.entries(s.atBats).filter(([, a]) => a.gameId !== id));
          return { games, atBats };
        }),
      advanceBatter: (gameId) => {
        const g = get().games[gameId];
        if (!g || g.lineup.length === 0) return;
        get().updateGame(gameId, { currentIndex: (g.currentIndex + 1) % g.lineup.length });
      },

      logAtBat: (a) => {
        const id = uid();
        set((s) => ({ atBats: { ...s.atBats, [id]: { ...a, id, createdAt: Date.now() } } }));
        return id;
      },
      updateAtBat: (id, patch) =>
        set((s) => ({ atBats: { ...s.atBats, [id]: { ...s.atBats[id], ...patch } } })),
      deleteAtBat: (id) =>
        set((s) => {
          const atBats = { ...s.atBats };
          delete atBats[id];
          return { atBats };
        }),

      createPitchSession: (ps) => {
        const id = uid();
        set((s) => ({ pitchSessions: { ...s.pitchSessions, [id]: { ...ps, id, createdAt: Date.now() } } }));
        return id;
      },
      updatePitchSession: (id, patch) =>
        set((s) => ({ pitchSessions: { ...s.pitchSessions, [id]: { ...s.pitchSessions[id], ...patch } } })),
      deletePitchSession: (id) =>
        set((s) => {
          const pitchSessions = { ...s.pitchSessions };
          delete pitchSessions[id];
          const pitches = Object.fromEntries(Object.entries(s.pitches).filter(([, p]) => p.sessionId !== id));
          return { pitchSessions, pitches };
        }),
      logPitch: (p) => {
        const id = uid();
        set((s) => ({ pitches: { ...s.pitches, [id]: { ...p, id, createdAt: Date.now() } } }));
        return id;
      },
      deletePitch: (id) =>
        set((s) => {
          const pitches = { ...s.pitches };
          delete pitches[id];
          return { pitches };
        }),

      setSetting: (k, v) => set((s) => ({ settings: { ...s.settings, [k]: v } })),
    }),
    {
      name: "swingscout-v1",
      storage: createJSONStorage(() => AsyncStorage),
      version: 1,
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<State>;
        return { ...current, ...p, settings: { ...current.settings, ...(p.settings ?? {}) } };
      },
    }
  )
);

/** at-bats for one player, oldest first */
export function atBatsFor(atBats: Record<string, AtBat>, playerId: string) {
  return Object.values(atBats)
    .filter((a) => a.playerId === playerId)
    .sort((a, b) => a.createdAt - b.createdAt);
}

/** pitches for one session, in the order thrown */
export function pitchesFor(pitches: Record<string, Pitch>, sessionId: string) {
  return Object.values(pitches)
    .filter((p) => p.sessionId === sessionId)
    .sort((a, b) => a.createdAt - b.createdAt);
}
