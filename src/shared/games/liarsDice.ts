import type { GameDef, GameAction, ReduceResult } from '../types';

export const DICE_PER_PLAYER = 5;

export interface LiarBid {
  count: number;
  face: number;
  playerId: string;
}

export interface LiarReveal {
  actual: number;
  bidder: string;
  challenger: string;
  loser: string;
  success: boolean;
}

export interface LiarState {
  round: number;
  dice: Record<string, number[]>;
  turn: number;
  bid: LiarBid | null;
  stage: 'bidding' | 'reveal';
  reveal: LiarReveal | null;
  loser: string | null;
}

function roll(players: { id: string }[], rng: () => number): Record<string, number[]> {
  const dice: Record<string, number[]> = {};
  for (const p of players) {
    dice[p.id] = Array.from({ length: DICE_PER_PLAYER }, () => 1 + Math.floor(rng() * 6));
  }
  return dice;
}

/** 1 是万能骰（叫 1 时只数 1） */
export function countFace(dice: Record<string, number[]>, face: number): number {
  let n = 0;
  for (const arr of Object.values(dice)) {
    for (const d of arr) {
      if (d === face) n++;
      else if (face !== 1 && d === 1) n++;
    }
  }
  return n;
}

function fresh(players: { id: string }[], rng: () => number, turn: number, round: number): LiarState {
  return {
    round,
    dice: roll(players, rng),
    turn: turn % Math.max(1, players.length),
    bid: null,
    stage: 'bidding',
    reveal: null,
    loser: null,
  };
}

export const liarsDice: GameDef<LiarState> = {
  id: 'liarsDice',
  minPlayers: 2,
  maxPlayers: 8,
  init: (ctx) => fresh(ctx.players, ctx.rng, 0, 1),

  reduce(state, action: GameAction, ctx): ReduceResult<LiarState> | null {
    const n = ctx.players.length;
    if (!n) return null;
    const actor = ctx.playerId;
    const isTurn = ctx.players[state.turn % n]?.id === actor;
    const maxCount = n * DICE_PER_PLAYER;

    if (action.type === 'BID') {
      if (state.stage !== 'bidding' || !isTurn) return null;
      const count = Number(action.count);
      const face = Number(action.face);
      if (!Number.isInteger(count) || count < 1 || count > maxCount) return null;
      if (!Number.isInteger(face) || face < 1 || face > 6) return null;
      const prev = state.bid;
      if (prev) {
        const higher = count > prev.count || (count === prev.count && face > prev.face);
        if (!higher) return null;
      }
      return {
        state: {
          ...state,
          bid: { count, face, playerId: actor },
          turn: (state.turn + 1) % n,
        },
      };
    }

    if (action.type === 'CHALLENGE') {
      if (state.stage !== 'bidding' || !state.bid || !isTurn) return null;
      const actual = countFace(state.dice, state.bid.face);
      const success = actual >= state.bid.count;
      const loser = success ? actor : state.bid.playerId;
      const reveal: LiarReveal = {
        actual,
        bidder: state.bid.playerId,
        challenger: actor,
        loser,
        success,
      };
      return {
        state: { ...state, stage: 'reveal', reveal, loser },
        effects: [
          { type: 'stats', playerId: loser, losses: 1 },
          {
            type: 'log',
            key: 'log.liar',
            params: {
              bidder: nameOf(ctx, state.bid.playerId),
              challenger: nameOf(ctx, actor),
              actual,
            },
          },
        ],
      };
    }

    if (action.type === 'NEXT') {
      if (state.stage !== 'reveal') return null;
      const nextTurn = ((state.turn % n) + 1) % n;
      return { state: fresh(ctx.players, ctx.rng, nextTurn, state.round + 1) };
    }

    return null;
  },

  view(state, viewerId) {
    if (state.stage === 'reveal') return state;
    const dice: Record<string, number[]> = {};
    const own = state.dice[viewerId];
    if (own) dice[viewerId] = own;
    return { ...state, dice };
  },
};

function nameOf(ctx: { players: { id: string; name: string }[] }, id: string) {
  return ctx.players.find((p) => p.id === id)?.name ?? '';
}
