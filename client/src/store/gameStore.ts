import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type CardColor = 'red' | 'blue' | 'neutral' | 'assassin';
export type Team = 'red' | 'blue';
export type Role = 'spymaster' | 'operative';
export type GamePhase = 'lobby' | 'playing' | 'game_over';

export interface ClientCard {
  id: number;
  word: string;
  color: CardColor | null;
  revealed: boolean;
}

export interface Player {
  id: string;
  name: string;
  team: Team | null;
  role: Role | null;
  connected: boolean;
}

export interface Clue {
  word: string;
  count: number;
  team: Team;
}

export interface GameLogEntry {
  type: 'clue' | 'guess' | 'turn_end' | 'game_over';
  team: Team | null;
  content: string;
  timestamp: number;
}

export interface ClientGameState {
  roomCode: string;
  phase: GamePhase;
  cards: ClientCard[];
  players: Player[];
  currentTeam: Team;
  firstTeam: Team;
  currentClue: Clue | null;
  guessesRemaining: number;
  redRemaining: number;
  blueRemaining: number;
  winner: Team | null;
  winReason: string | null;
  gameLog: GameLogEntry[];
  hostId: string;
}

export interface Toast {
  id: string;
  message: string;
  type: 'info' | 'success' | 'error' | 'warning';
}

export interface CustomCategory {
  name: string;
  words: string[];
  active: boolean;
}

interface GameStore {
  mySocketId: string | null;
  playerName: string;
  connected: boolean;
  gameState: ClientGameState | null;
  toasts: Toast[];
  customCategories: CustomCategory[];

  setMySocketId: (id: string) => void;
  setPlayerName: (name: string) => void;
  setConnected: (connected: boolean) => void;
  setGameState: (state: ClientGameState) => void;
  addToast: (toast: Omit<Toast, 'id'>) => void;
  removeToast: (id: string) => void;
  addCustomCategory: (category: CustomCategory) => void;
  removeCustomCategory: (name: string) => void;
  toggleCategoryActive: (name: string) => void;
  resetGame: () => void;
}

export const useGameStore = create<GameStore>()(
  persist(
    (set) => ({
      mySocketId: null,
      playerName: '',
      connected: false,
      gameState: null,
      toasts: [],
      customCategories: [],

      setMySocketId: (id) => set({ mySocketId: id }),
      setPlayerName: (name) => set({ playerName: name }),
      setConnected: (connected) => set({ connected }),
      setGameState: (state) => set({ gameState: state }),

      addToast: (toast) =>
        set((s) => ({
          toasts: [
            ...s.toasts,
            { ...toast, id: `${Date.now()}-${Math.random()}` },
          ].slice(-5),
        })),

      removeToast: (id) =>
        set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),

      addCustomCategory: (category) =>
        set((s) => {
          if (s.customCategories.length >= 10) return s;
          const exists = s.customCategories.find(
            (c) => c.name.toLowerCase() === category.name.toLowerCase()
          );
          if (exists) return s;
          return { customCategories: [...s.customCategories, category] };
        }),

      removeCustomCategory: (name) =>
        set((s) => ({
          customCategories: s.customCategories.filter(
            (c) => c.name.toLowerCase() !== name.toLowerCase()
          ),
        })),

      toggleCategoryActive: (name) =>
        set((s) => ({
          customCategories: s.customCategories.map((c) =>
            c.name.toLowerCase() === name.toLowerCase() ? { ...c, active: !c.active } : c
          ),
        })),

      resetGame: () => set({ gameState: null }),
    }),
    {
      name: 'codenames-store',
      partialize: (s) => ({
        playerName: s.playerName,
        customCategories: s.customCategories,
      }),
    }
  )
);
