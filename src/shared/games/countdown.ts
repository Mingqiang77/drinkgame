import type { GameDef, GameAction, ReduceResult } from '../types';

export interface CountdownState {
  holder: string;
  startedAt: number;
  deadline: number;
  exploded: boolean;
  loser: string | null;
  passes: number;
}

function fresh(now: number, rng: () => number, players: { id: string }[]): CountdownState {
  const fuse = 9000 + Math.floor(rng() * 16000);
  return {
    holder: players[0]?.id ?? '',
    startedAt: now,
    deadline: now + fuse,
    exploded: false,
    loser: null,
    passes: 0,
  };
}

export const countdown: GameDef<CountdownState> = {
  id: 'countdown',
  minPlayers: 3,
  maxPlayers: 12,
  init: (ctx) => fresh(ctx.now, ctx.rng, ctx.players),
  startEffects: (state, _ctx) => [{ type: 'schedule', at: state.deadline, action: { type: 'BOOM' } }],
  reduce(state, action: GameAction, ctx): ReduceResult<CountdownState> | null {
    if (action.type === 'RESET') return { state: fresh(ctx.now, ctx.rng, ctx.players) };
    if (action.type === 'BOOM') {
      if (state.exploded) return null;
      return {
        state: { ...state, exploded: true, loser: state.holder },
        effects: [
          { type: 'stats', playerId: state.holder, losses: 1 },
          { type: 'log', key: 'log.boom', params: { name: ctx.players.find((p) => p.id === state.holder)?.name ?? '' } },
        ],
      };
    }
    if (action.type === 'PASS') {
      if (state.exploded || ctx.now >= state.deadline) return null;
      const order = ctx.players.map((p) => p.id);
      const i = order.indexOf(state.holder);
      const next = order[(i + 1) % order.length];
      return { state: { ...state, holder: next, passes: state.passes + 1 } };
    }
    return null;
  },
  view: (state) => state,
};
