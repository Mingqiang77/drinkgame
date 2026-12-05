export type Lang = 'zh' | 'en';

export type GameId =
  | 'wheel'
  | 'numberBomb'
  | 'dice'
  | 'countdown'
  | 'truthOrDare'
  | 'liarsDice'
  | 'king'
  | 'reaction'
  | 'neverHave'
  | 'blackjack'
  | 'wuhuaguo';

export type Intensity = 1 | 2 | 3;

export interface Player {
  id: string;
  name: string;
  avatar: string;
  color: string;
  connected: boolean;
  joinedAt: number;
  bot?: boolean;
}

export interface RoomSettings {
  intensity: Intensity;
  noAlcohol: boolean;
  lang: Lang;
}

export interface LogEntry {
  id: string;
  at: number;
  key: string;
  params?: Record<string, string | number>;
}

export type StatsKey = 'sips' | 'losses';

export interface RoomBase {
  code: string;
  hostId: string;
  phase: 'lobby' | 'playing';
  players: Player[];
  settings: RoomSettings;
  gameId: GameId | null;
  game: unknown | null;
  round: number;
  log: LogEntry[];
  stats: Record<string, { sips: number; losses: number }>;
  createdAt: number;
  /** server timestamp at broadcast, used for clock sync */
  now: number;
}

export type GameAction = { type: string } & Record<string, unknown>;

export interface Ctx {
  now: number;
  rng: () => number;
  players: Player[];
  playerId: string;
  settings: RoomSettings;
}

export type Effect =
  | { type: 'schedule'; at: number; action: GameAction }
  | { type: 'stats'; playerId: string; sips?: number; losses?: number }
  | { type: 'log'; key: string; params?: Record<string, string | number> };

export interface ReduceResult<S> {
  state: S;
  effects?: Effect[];
}

export interface GameDef<S> {
  id: GameId;
  minPlayers: number;
  maxPlayers: number;
  init: (ctx: Omit<Ctx, 'playerId'>) => S;
  reduce: (state: S, action: GameAction, ctx: Ctx) => ReduceResult<S> | null;
  view: (state: S, viewerId: string, room: { players: Player[] }) => S;
  /** Effects scheduled right after the game starts (timers etc.). */
  startEffects?: (state: S, ctx: { now: number }) => Effect[];
}

/** Wire protocol ------------------------------------------------------- */

export type C2S =
  | { t: 'create'; name: string; lang: Lang }
  | { t: 'join'; code: string; name: string; lang: Lang; token?: string }
  | { t: 'start'; gameId: GameId }
  | { t: 'action'; a: GameAction }
  | { t: 'lobby' }
  | { t: 'settings'; patch: Partial<RoomSettings> }
  | { t: 'kick'; playerId: string }
  | { t: 'addBot' }
  | { t: 'rename'; name: string }
  | { t: 'leave' };

export type S2C =
  | { t: 'joined'; you: string; code: string }
  | { t: 'room'; room: RoomBase; you: string }
  | { t: 'err'; msg: string }
  | { t: 'left' };
