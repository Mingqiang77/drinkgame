import type { Ctx, Effect, GameDef, GameAction, ReduceResult } from '../types';

/** 3-10 = 3..10, J=11, Q=12, K=13, A=14, 2=15 */
export interface Card {
  r: number;
  s: number; // 0 ♠ 1 ♥ 2 ♣ 3 ♦
}

export type ComboType = 'single' | 'pair' | 'triple' | 'straight' | 'bomb';

export interface Combo {
  type: ComboType;
  rank: number;
  len: number;
}

export type SpecialKind = 'four3' | 'four2' | 'sixPairs' | 'bigStraight' | 'lowOnly';

export interface WuState {
  round: number;
  order: string[];
  hands: Record<string, Card[]>;
  leaderId: string;
  turn: number;
  stage: 'declare' | 'play' | 'finished';
  declareTurn: number;
  declaresDone: number;
  lastPlay: { playerId: string; combo: Combo; cards: Card[] } | null;
  passes: number;
  /** 本局是否已经有人出过牌（决定是否提示先手） */
  firstPlayed: boolean;
  winner: string | null;
  special: SpecialKind | null;
  losers: { playerId: string; cardsLeft: number }[];
  /** 只给客户端看的手牌张数（别人的手牌不下发） */
  counts?: Record<string, number>;
}

export const cardId = (c: Card) => `${c.r}_${c.s}`;
export const cardRank = (r: number) => (r === 15 ? '2' : r === 14 ? 'A' : r === 13 ? 'K' : r === 12 ? 'Q' : r === 11 ? 'J' : String(r));
export const suitChar = (s: number) => ['♠', '♥', '♣', '♦'][s] ?? '♠';

function freshDeck(rng: () => number): Card[] {
  const deck: Card[] = [];
  for (let r = 3; r <= 15; r++) for (let s = 0; s < 4; s++) deck.push({ r, s });
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function sortHand(cards: Card[]): Card[] {
  return cards.slice().sort((a, b) => b.r - a.r || a.s - b.s);
}

function deal(players: { id: string }[], rng: () => number, leaderId: string, round: number): WuState {
  const deck = freshDeck(rng);
  const hands: Record<string, Card[]> = {};
  players.forEach((p, i) => {
    hands[p.id] = sortHand(deck.slice(i * 13, i * 13 + 13));
  });
  const order = players.map((p) => p.id);
  const leader = order.includes(leaderId) ? leaderId : order[0];
  const leaderIdx = order.indexOf(leader);
  return {
    round,
    order,
    hands,
    leaderId: leader,
    turn: leaderIdx,
    stage: 'declare',
    declareTurn: leaderIdx,
    declaresDone: 0,
    lastPlay: null,
    passes: 0,
    firstPlayed: false,
    winner: null,
    special: null,
    losers: [],
  };
}

/** 发完牌后，谁手上有红桃 3 谁先出 */
function leaderWithHeart3(state: WuState): string {
  return state.order.find((id) => (state.hands[id] ?? []).some((c) => c.r === 3 && c.s === 1)) ?? state.order[0];
}

export function detectSpecial(cards: Card[]): SpecialKind | null {
  const counts = new Map<number, number>();
  for (const c of cards) counts.set(c.r, (counts.get(c.r) ?? 0) + 1);

  if (counts.get(3) === 4) return 'four3';
  if (counts.get(15) === 4) return 'four2';
  if (cards.length !== 13) return null;

  const values = [...counts.values()];
  const pairs = values.filter((v) => v === 2).length;
  const singles = values.filter((v) => v === 1).length;
  if (pairs === 6 && singles === 1) return 'sixPairs';
  if (counts.size === 13) return 'bigStraight';
  if ([...counts.keys()].every((r) => r >= 3 && r <= 10)) return 'lowOnly';
  return null;
}

export function parseCombo(cards: Card[]): Combo | null {
  if (!cards.length) return null;
  const ranks = cards.map((c) => c.r).sort((a, b) => a - b);
  const counts = new Map<number, number>();
  for (const r of ranks) counts.set(r, (counts.get(r) ?? 0) + 1);

  if (cards.length === 1) return { type: 'single', rank: ranks[0], len: 1 };
  if (cards.length === 2 && counts.size === 1) return { type: 'pair', rank: ranks[0], len: 2 };
  if (cards.length === 3 && counts.size === 1) return { type: 'triple', rank: ranks[0], len: 3 };
  if (cards.length === 4 && counts.size === 1) return { type: 'bomb', rank: ranks[0], len: 4 };

  if (cards.length >= 4 && counts.size === cards.length) {
    const consecutive = ranks.every((r, i) => i === 0 || r === ranks[i - 1] + 1);
    const noTwo = !ranks.includes(15);
    if (consecutive && noTwo) return { type: 'straight', rank: ranks[ranks.length - 1], len: cards.length };
  }
  return null;
}

export function canBeat(a: Combo, b: Combo | null): boolean {
  if (!b) return true;
  if (a.type === 'bomb' && b.type !== 'bomb') return true;
  if (a.type !== 'bomb' && b.type === 'bomb') return false;
  if (a.type !== b.type) return false;
  if (a.type === 'straight' && a.len !== b.len) return false;
  return a.rank > b.rank;
}

function nextTurn(state: WuState): { turn: number; lastPlay: WuState['lastPlay']; passes: number } {
  const n = state.order.length;
  const turn = (state.turn - 1 + n) % n; // 逆时针
  let lastPlay = state.lastPlay;
  let passes = state.passes;
  if (lastPlay && state.order[turn] === lastPlay.playerId) {
    lastPlay = null;
    passes = 0;
  }
  return { turn, lastPlay, passes };
}

function loserEffects(players: string[], cardsLeft: Record<string, number>): Effect[] {
  const values = players.map((id) => cardsLeft[id] ?? 0);
  const max = Math.max(0, ...values);
  return players.map((id) => ({ type: 'stats' as const, playerId: id, sips: (cardsLeft[id] ?? 0) === max ? 2 : 1 }));
}

export const wuhuaguo: GameDef<WuState> = {
  id: 'wuhuaguo',
  minPlayers: 4,
  maxPlayers: 4,

  init: (ctx) => {
    const state = deal(ctx.players, ctx.rng, '', 1);
    const leader = leaderWithHeart3(state);
    const idx = state.order.indexOf(leader);
    return { ...state, leaderId: leader, turn: idx, declareTurn: idx };
  },

  reduce(state, action: GameAction, ctx): ReduceResult<WuState> | null {
    const n = state.order.length;

    if (action.type === 'NEXT') {
      if (state.stage !== 'finished') return null;
      const leader = state.winner ?? state.leaderId;
      return { state: deal(ctx.players, ctx.rng, leader, state.round + 1) };
    }

    if (state.stage === 'declare') {
      const declarer = state.order[state.declareTurn];
      if (ctx.playerId !== declarer) return null;

      if (action.type === 'DECLARE') {
        const special = detectSpecial(state.hands[declarer] ?? []);
        if (!special) {
          // 假报：无事发生，继续问下一位
          return { state: { ...state, declareTurn: (state.declareTurn - 1 + n) % n, declaresDone: state.declaresDone + 1 } };
        }
        const others = state.order.filter((id) => id !== declarer);
        return {
          state: { ...state, stage: 'finished', winner: declarer, special },
          effects: others.map((id) => ({ type: 'stats' as const, playerId: id, sips: 1 })),
        };
      }

      if (action.type === 'SKIP_DECLARE') {
        const done = state.declaresDone + 1;
        if (done >= n) {
          return { state: { ...state, stage: 'play', declaresDone: done } };
        }
        return { state: { ...state, declareTurn: (state.declareTurn - 1 + n) % n, declaresDone: done } };
      }
      return null;
    }

    if (state.stage !== 'play') return null;
    const current = state.order[state.turn];
    if (ctx.playerId !== current) return null;

    if (action.type === 'PASS') {
      if (!state.lastPlay) return null;
      const advanced = nextTurn({ ...state, passes: state.passes + 1 });
      return { state: { ...state, ...advanced } };
    }

    if (action.type === 'PLAY') {
      const ids = Array.isArray(action.cards) ? (action.cards as string[]) : [];
      const hand = state.hands[current] ?? [];
      const chosen: Card[] = [];
      const rest = hand.slice();
      for (const id of ids) {
        const idx = rest.findIndex((c) => cardId(c) === id);
        if (idx === -1) return null;
        chosen.push(rest[idx]);
        rest.splice(idx, 1);
      }
      const combo = parseCombo(chosen);
      if (!combo) return null;
      const lead = !state.lastPlay;
      if (!lead && !canBeat(combo, state.lastPlay!.combo)) return null;

      if (!rest.length) {
        const others = state.order.filter((id) => id !== current);
        const cardsLeft: Record<string, number> = {};
        for (const id of others) cardsLeft[id] = (state.hands[id] ?? []).length;
        const losers = others.map((id) => ({ playerId: id, cardsLeft: cardsLeft[id] }));
        return {
          state: {
            ...state,
            hands: { ...state.hands, [current]: [] },
            stage: 'finished',
            winner: current,
            losers,
          },
          effects: loserEffects(others, cardsLeft),
        };
      }

      const hands = { ...state.hands, [current]: sortHand(rest) };
      const advanced = nextTurn({
        ...state,
        hands,
        lastPlay: { playerId: current, combo, cards: chosen },
        passes: 0,
        firstPlayed: true,
      });
      return { state: { ...state, hands, firstPlayed: true, ...advanced } };
    }

    return null;
  },

  view(state, viewerId) {
    if (state.stage === 'finished') return state;
    const hands: Record<string, Card[]> = {};
    const counts: Record<string, number> = {};
    for (const id of state.order) {
      counts[id] = (state.hands[id] ?? []).length;
      hands[id] = id === viewerId ? state.hands[id] ?? [] : [];
    }
    return { ...state, hands, counts };
  },
};
