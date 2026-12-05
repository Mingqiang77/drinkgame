import type { GameDef, GameAction, ReduceResult } from '../types';

export interface NumberBombState {
  min: number;
  max: number;
  secret: number;
  turn: number;
  last: { playerId: string; n: number } | null;
  loser: string | null;
  history: { playerId: string; n: number }[];
}

function fresh(rng: () => number): NumberBombState {
  return {
    min: 1,
    max: 100,
    secret: 1 + Math.floor(rng() * 100),
    turn: 0,
    last: null,
    loser: null,
    history: [],
  };
}

export const numberBomb: GameDef<NumberBombState> = {
  id: 'numberBomb',
  minPlayers: 2,
  maxPlayers: 12,
  init: (ctx) => fresh(ctx.rng),
  reduce(state, action: GameAction, ctx): ReduceResult<NumberBombState> | null {
    if (action.type === 'RESET') return { state: fresh(ctx.rng) };
    if (action.type !== 'GUESS' || state.loser) return null;

    const n = Number(action.n);
    if (!Number.isInteger(n) || n <= state.min || n >= state.max) return null;

    const playerId = ctx.players[state.turn % ctx.players.length].id;
    const history = [...state.history, { playerId, n }];

    if (n === state.secret) {
      return {
        state: {
          ...state,
          loser: playerId,
          last: { playerId, n },
          history,
        },
        effects: [
          { type: 'stats', playerId, losses: 1 },
          { type: 'log', key: 'log.bombHit', params: { name: ctx.players[state.turn % ctx.players.length].name, n } },
        ],
      };
    }

    return {
      state: {
        ...state,
        min: n < state.secret ? n : state.min,
        max: n > state.secret ? n : state.max,
        turn: (state.turn + 1) % ctx.players.length,
        last: { playerId, n },
        history,
      },
    };
  },
  view(state, viewerId, room) {
    const hidden = state.loser === null;
    return {
      ...state,
      secret: hidden ? -1 : state.secret,
      history: state.history,
    };
  },
};
