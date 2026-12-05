import type { GameDef, GameAction, ReduceResult } from '../types';
import { PUNISH } from '../content';

export interface KingState {
  kingId: string | null;
  stage: 'draw' | 'order' | 'reveal';
  numbers: Record<string, number>;
  order: { target: number; cardId: string } | null;
  round: number;
}

export const king: GameDef<KingState> = {
  id: 'king',
  minPlayers: 4,
  maxPlayers: 12,
  init: () => ({ kingId: null, stage: 'draw', numbers: {}, order: null, round: 1 }),
  reduce(state, action: GameAction, ctx): ReduceResult<KingState> | null {
    if (action.type === 'DRAW') {
      if (ctx.players.length < 4) return null;
      const kingId = ctx.players[Math.floor(ctx.rng() * ctx.players.length)].id;
      const others = ctx.players.filter((p) => p.id !== kingId);
      const nums = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].slice(0, others.length);
      for (let i = nums.length - 1; i > 0; i--) {
        const j = Math.floor(ctx.rng() * (i + 1));
        [nums[i], nums[j]] = [nums[j], nums[i]];
      }
      const numbers: Record<string, number> = {};
      others.forEach((p, i) => (numbers[p.id] = nums[i]));
      return {
        state: { ...state, kingId, stage: 'order', numbers, order: null },
        effects: [{ type: 'log', key: 'log.kingDrawn', params: { name: nameOf(ctx, kingId) } }],
      };
    }

    if (action.type === 'ORDER') {
      if (state.stage !== 'order' || ctx.playerId !== state.kingId) return null;
      const target = Number(action.target);
      const cardId = String(action.cardId ?? '');
      const maxNumber = ctx.players.length - 1;
      if (!Number.isInteger(target) || target < 1 || target > maxNumber) return null;
      if (!PUNISH.some((c) => c.id === cardId)) return null;
      const victim = Object.entries(state.numbers).find(([, num]) => num === target)?.[0];
      return {
        state: { ...state, order: { target, cardId }, stage: 'reveal' },
        effects: victim ? [{ type: 'stats', playerId: victim, sips: 1 }] : [],
      };
    }

    if (action.type === 'NEXT') {
      return { state: { ...state, kingId: null, stage: 'draw', numbers: {}, order: null, round: state.round + 1 } };
    }
    return null;
  },
  view(state, viewerId) {
    if (state.stage === 'reveal') return state;
    const own = state.numbers[viewerId];
    const numbers: Record<string, number> = {};
    if (own !== undefined) numbers[viewerId] = own;
    return { ...state, numbers };
  },
};

function nameOf(ctx: { players: { id: string; name: string }[] }, id: string) {
  return ctx.players.find((p) => p.id === id)?.name ?? '';
}
