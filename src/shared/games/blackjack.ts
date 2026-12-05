import type { Ctx, Effect, GameDef, GameAction, ReduceResult } from '../types';

export interface BJCard {
  /** 1=A, 2-10, 11=J, 12=Q, 13=K */
  r: number;
  /** 0=♠ 1=♥ 2=♣ 3=♦ */
  s: number;
}

export type BJStatus = 'playing' | 'stand' | 'bust';
export type BJResult = 'win' | 'lose' | 'push' | 'bust';

export interface BlackjackState {
  round: number;
  order: string[];
  hands: Record<string, BJCard[]>;
  status: Record<string, BJStatus>;
  dealer: BJCard[];
  turn: number;
  stage: 'playing' | 'reveal';
  results: Record<string, BJResult>;
  dealerBust: boolean;
  dealerTotal: number;
}

export function handTotal(cards: BJCard[]): number {
  let sum = 0;
  let aces = 0;
  for (const c of cards) {
    if (c.r === 1) {
      sum += 11;
      aces += 1;
    } else if (c.r >= 11) sum += 10;
    else sum += c.r;
  }
  while (sum > 21 && aces > 0) {
    sum -= 10;
    aces -= 1;
  }
  return sum;
}

function draw(rng: () => number): BJCard {
  return { r: 1 + Math.floor(rng() * 13), s: Math.floor(rng() * 4) };
}

function fresh(players: { id: string }[], rng: () => number, round: number): BlackjackState {
  const order = players.map((p) => p.id);
  const hands: Record<string, BJCard[]> = {};
  const status: Record<string, BJStatus> = {};
  for (const id of order) {
    hands[id] = [draw(rng), draw(rng)];
    status[id] = 'playing';
  }
  return {
    round,
    order,
    hands,
    status,
    dealer: [draw(rng), draw(rng)],
    turn: 0,
    stage: 'playing',
    results: {},
    dealerBust: false,
    dealerTotal: 0,
  };
}

function playable(id: string, ctx: Ctx): boolean {
  return ctx.players.some((p) => p.id === id && p.connected);
}

/** 轮到下一位还能玩的玩家；都结束了就比牌 */
function advance(state: BlackjackState, ctx: Ctx, effects: Effect[]): ReduceResult<BlackjackState> {
  const n = state.order.length;
  for (let step = 1; step <= n; step++) {
    const idx = (state.turn + step) % n;
    const id = state.order[idx];
    if (state.status[id] === 'playing' && state.hands[id] && playable(id, ctx)) {
      return { state: { ...state, turn: idx }, effects };
    }
  }
  return finish(state, ctx, effects);
}

function finish(state: BlackjackState, ctx: Ctx, effects: Effect[]): ReduceResult<BlackjackState> {
  const dealer = state.dealer.slice();
  while (handTotal(dealer) < 17) dealer.push(draw(ctx.rng));
  const dealerTotal = handTotal(dealer);
  const dealerBust = dealerTotal > 21;

  const results: Record<string, BJResult> = {};
  const extra: Effect[] = [];
  for (const id of state.order) {
    const hand = state.hands[id];
    if (!hand) continue;
    const st = state.status[id];
    const t = handTotal(hand);
    let res: BJResult;
    if (st === 'bust') res = 'bust';
    else if (dealerBust) res = 'win';
    else if (t > dealerTotal) res = 'win';
    else if (t === dealerTotal) res = 'push';
    else res = 'lose';
    results[id] = res;
    // 爆牌在要牌时已经记过一口，这里只补输的人
    if (res === 'lose') extra.push({ type: 'stats', playerId: id, sips: 1 });
  }

  return {
    state: { ...state, dealer, dealerTotal, dealerBust, results, stage: 'reveal' },
    effects: [...effects, ...extra],
  };
}

export const blackjack: GameDef<BlackjackState> = {
  id: 'blackjack',
  minPlayers: 2,
  maxPlayers: 8,
  init: (ctx) => fresh(ctx.players, ctx.rng, 1),

  reduce(state, action: GameAction, ctx): ReduceResult<BlackjackState> | null {
    if (action.type === 'NEXT') {
      if (state.stage !== 'reveal') return null;
      return { state: fresh(ctx.players, ctx.rng, state.round + 1) };
    }
    if (state.stage !== 'playing') return null;
    const current = state.order[state.turn];
    if (!current || ctx.playerId !== current) return null;

    if (action.type === 'HIT') {
      const card = draw(ctx.rng);
      const hand = [...(state.hands[current] ?? []), card];
      const hands = { ...state.hands, [current]: hand };

      if (handTotal(hand) > 21) {
        const status = { ...state.status, [current]: 'bust' as BJStatus };
        return advance({ ...state, hands, status }, ctx, [{ type: 'stats', playerId: current, sips: 1 }]);
      }
      return { state: { ...state, hands } };
    }

    if (action.type === 'STAND') {
      const status = { ...state.status, [current]: 'stand' as BJStatus };
      return advance({ ...state, status }, ctx, []);
    }

    return null;
  },

  view(state, _viewerId) {
    if (state.stage === 'reveal') return state;
    // 庄家第二张扣着
    return { ...state, dealer: state.dealer.slice(0, 1), dealerTotal: 0, dealerBust: false };
  },
};
