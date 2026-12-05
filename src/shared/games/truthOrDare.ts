import type { Ctx, GameDef, GameAction, ReduceResult } from '../types';
import { DARES, TRUTHS, type Card } from '../content';

export interface TruthOrDareState {
  target: string;
  stage: 'pick' | 'card';
  kind: 'truth' | 'dare' | null;
  cardId: string | null;
  used: string[];
  round: number;
}

function draw(pool: Card[], used: string[], intensity: number, rng: () => number): Card {
  let avail = pool.filter((x) => x.level <= intensity && !used.includes(x.id));
  if (!avail.length) avail = pool.filter((x) => x.level <= intensity);
  return avail[Math.floor(rng() * avail.length)] ?? pool[0];
}

function nextTarget(players: { id: string }[], current: string): string {
  const i = players.findIndex((p) => p.id === current);
  return players[(i + 1) % players.length]?.id ?? current;
}

export const truthOrDare: GameDef<TruthOrDareState> = {
  id: 'truthOrDare',
  minPlayers: 2,
  maxPlayers: 12,
  init: (ctx) => ({
    target: ctx.players[0]?.id ?? '',
    stage: 'pick',
    kind: null,
    cardId: null,
    used: [],
    round: 1,
  }),
  reduce(state, action: GameAction, ctx: Ctx): ReduceResult<TruthOrDareState> | null {
    if (action.type === 'CHOOSE') {
      if (state.stage !== 'pick') return null;
      const kind = action.kind === 'dare' ? 'dare' : 'truth';
      const card = draw(kind === 'truth' ? TRUTHS : DARES, state.used, ctx.settings.intensity, ctx.rng);
      return {
        state: { ...state, stage: 'card', kind, cardId: card.id, used: [...state.used, card.id] },
        effects: [{ type: 'log', key: 'log.card', params: { name: nameOf(ctx, state.target) } }],
      };
    }
    if (action.type === 'NEXT') {
      return {
        state: {
          ...state,
          target: nextTarget(ctx.players, state.target),
          stage: 'pick',
          kind: null,
          cardId: null,
          round: state.round + 1,
        },
      };
    }
    if (action.type === 'SKIP') {
      return {
        state: {
          ...state,
          target: nextTarget(ctx.players, state.target),
          stage: 'pick',
          kind: null,
          cardId: null,
          round: state.round + 1,
        },
        effects: [{ type: 'stats', playerId: state.target, sips: 1 }],
      };
    }
    return null;
  },
  view: (state) => state,
};

function nameOf(ctx: Ctx, id: string) {
  return ctx.players.find((p) => p.id === id)?.name ?? '';
}
