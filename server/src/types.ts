export type CardColor = 'red' | 'blue' | 'neutral' | 'assassin';
export type Team = 'red' | 'blue';
export type Role = 'spymaster' | 'operative';
export type GamePhase = 'lobby' | 'playing' | 'game_over';

export interface Card {
  id: number;
  word: string;
  color: CardColor;
  revealed: boolean;
}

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

export interface GameState {
  roomCode: string;
  phase: GamePhase;
  cards: Card[];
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

export interface Room {
  code: string;
  hostId: string;
  gameState: GameState;
  disconnectTimers: Map<string, ReturnType<typeof setTimeout>>;
}

export interface JoinRoomPayload {
  roomCode?: string;
  playerName: string;
}

export interface SelectRolePayload {
  roomCode: string;
  team: Team;
  role: Role;
}

export interface StartGamePayload {
  roomCode: string;
  customWords?: string[];
}

export interface GiveCluePayload {
  roomCode: string;
  word: string;
  count: number;
}

export interface GuessCardPayload {
  roomCode: string;
  cardId: number;
}

export interface EndTurnPayload {
  roomCode: string;
}

export interface NewGamePayload {
  roomCode: string;
  customWords?: string[];
}
