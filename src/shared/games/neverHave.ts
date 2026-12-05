import type { GameDef, GameAction, ReduceResult } from '../types';
import { NEVERS, type Card } from '../content';

export interface NeverState {
  round: number;
  cardId: string;
  stage: 'vote' | 'reveal';
  votes: Record<string, boolean>;
  used: string[];
}

function drawCard(used: string[], intensity: number, rng: () => number): Card {
  let avail = NEVERS.filter((x) => x.level <= intensity && !used.includes(x.id));
  if (!avail.length) avail = NEVERS.filter((x) => x.level <= intensity);
  return avail[Math.floor(rng() * avail.length)] ?? NEVERS[0];
}

export const neverHave: GameDef<NeverState> = {
  id: 'neverHave',
  minPlayers: 2,
  maxPlayers: 12,
  init: (ctx) => {
    const card = drawCard([], ctx.settings.intensity, ctx.rng);
    return { round: 1, cardId: card.id, stage: 'vote', votes: {}, used: [card.id] };
  },
  reduce(state, action: GameAction, ctx): ReduceResult<NeverState> | null {
    if (action.type === 'VOTE') {
      if (state.stage !== 'vote') return null;
      const votes = { ...state.votes, [ctx.playerId]: Boolean(action.did) };
      const allVoted = ctx.players.every((p) => votes[p.id] !== undefined);
      if (!allVoted) return { state: { ...state, votes } };
      return { state: { ...state, votes, stage: 'reveal' }, effects: revealEffects(votes) };
    }
    if (action.type === 'REVEAL') {
      if (state.stage !== 'vote') return null;
      return { state: { ...state, stage: 'reveal' }, effects: revealEffects(state.votes) };
    }
    if (action.type === 'NEXT') {
      const card = drawCard(state.used, ctx.settings.intensity, ctx.rng);
      return {
        state: { round: state.round + 1, cardId: card.id, stage: 'vote', votes: {}, used: [...state.used, card.id] },
      };
    }
    return null;
  },
  view(state, viewerId) {
    if (state.stage === 'reveal') return state;
    const votes: Record<string, boolean> = {};
    if (state.votes[viewerId] !== undefined) votes[viewerId] = state.votes[viewerId];
    return { ...state, votes };
  },
};

function revealEffects(votes: Record<string, boolean>) {
  return Object.entries(votes)
    .filter(([, did]) => did)
    .map(([playerId]) => ({ type: 'stats' as const, playerId, sips: 1 }));
}
