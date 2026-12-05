import type { GameDef, GameAction, ReduceResult } from '../types';

export interface DiceState {
  round: number;
  rolls: Record<string, number[]>;
  stage: 'idle' | 'rolled';
  losers: string[];
}

const ROLL_MODE = 'min'; // lowest total drinks

export const dice: GameDef<DiceState> = {
  id: 'dice',
  minPlayers: 2,
  maxPlayers: 8,
  init: () => ({ round: 1, rolls: {}, stage: 'idle', losers: [] }),
  reduce(state, action: GameAction, ctx): ReduceResult<DiceState> | null {
    if (action.type === 'ROLL') {
      if (state.stage === 'rolled') return null;
      const rolls: Record<string, number[]> = {};
      for (const p of ctx.players) {
        rolls[p.id] = [1 + Math.floor(ctx.rng() * 6), 1 + Math.floor(ctx.rng() * 6)];
      }
      const totals = ctx.players.map((p) => ({
        id: p.id,
        total: rolls[p.id][0] + rolls[p.id][1],
      }));
      const best = Math.min(...totals.map((t) => t.total));
      const losers = totals.filter((t) => t.total === best).map((t) => t.id);
      const effects = losers.map((id) => ({ type: 'stats' as const, playerId: id, losses: 1 }));
      return { state: { ...state, rolls, stage: 'rolled', losers }, effects };
    }
    if (action.type === 'NEW_ROUND') {
      return { state: { ...state, round: state.round + 1, rolls: {}, stage: 'idle', losers: [] } };
    }
    return null;
  },
  view: (state) => state,
};
