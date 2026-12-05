import type { GameDef, GameAction, ReduceResult } from '../types';

export interface ReactionState {
  stage: 'idle' | 'wait' | 'go' | 'result';
  goAt: number | null;
  times: Record<string, number>;
  falseStarts: string[];
  loser: string | null;
  round: number;
}

export const reaction: GameDef<ReactionState> = {
  id: 'reaction',
  minPlayers: 2,
  maxPlayers: 8,
  init: () => ({ stage: 'idle', goAt: null, times: {}, falseStarts: [], loser: null, round: 1 }),
  reduce(state, action: GameAction, ctx): ReduceResult<ReactionState> | null {
    if (action.type === 'START') {
      const goAt = ctx.now + 1800 + Math.floor(ctx.rng() * 3400);
      return {
        state: { stage: 'wait', goAt, times: {}, falseStarts: [], loser: null, round: state.round },
        effects: [{ type: 'schedule', at: goAt, action: { type: 'GO' } }],
      };
    }
    if (action.type === 'GO') {
      if (state.stage !== 'wait') return null;
      return { state: { ...state, stage: 'go' } };
    }
    if (action.type === 'TAP') {
      const ms = Math.max(0, Number(action.ms) || 0);
      if (state.stage === 'wait') {
        if (state.falseStarts.includes(ctx.playerId)) return null;
        return {
          state: { ...state, falseStarts: [...state.falseStarts, ctx.playerId] },
          effects: [
            { type: 'stats', playerId: ctx.playerId, sips: 1 },
            { type: 'log', key: 'log.falseStart', params: { name: nameOf(ctx, ctx.playerId) } },
          ],
        };
      }
      if (state.stage !== 'go') return null;
      const times = { ...state.times, [ctx.playerId]: ms };
      const active = ctx.players.filter((p) => !state.falseStarts.includes(p.id));
      const done = active.length > 0 && active.every((p) => times[p.id] !== undefined);
      if (!done) return { state: { ...state, times } };
      return finish({ ...state, times }, ctx.players.length);
    }
    if (action.type === 'END') {
      if (state.stage !== 'go' && state.stage !== 'wait') return null;
      return finish(state, ctx.players.length);
    }
    if (action.type === 'NEXT') {
      return { state: { stage: 'idle', goAt: null, times: {}, falseStarts: [], loser: null, round: state.round + 1 } };
    }
    return null;
  },
  view(state, viewerId) {
    if (state.stage === 'result') return state;
    const times: Record<string, number> = {};
    if (state.times[viewerId] !== undefined) times[viewerId] = state.times[viewerId];
    return { ...state, times };
  },
};

function finish(state: ReactionState, playerCount: number): ReduceResult<ReactionState> {
  const entries = Object.entries(state.times);
  let loser: string | null = null;
  if (entries.length) {
    const slowest = Math.max(...entries.map(([, ms]) => ms));
    loser = entries.find(([, ms]) => ms === slowest)?.[0] ?? null;
  }
  const effects = loser ? [{ type: 'stats' as const, playerId: loser, losses: 1 }] : [];
  return { state: { ...state, stage: 'result', loser, times: state.times }, effects };
}

function nameOf(ctx: { players: { id: string; name: string }[] }, id: string) {
  return ctx.players.find((p) => p.id === id)?.name ?? '';
}
