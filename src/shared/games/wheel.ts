import type { Ctx, Effect, GameDef, GameAction, ReduceResult } from '../types';

export type WheelSeg =
  | 'sip'
  | 'half'
  | 'shot'
  | 'double'
  | 'triple'
  | 'all'
  | 'all2'
  | 'opposite'
  | 'prev'
  | 'next'
  | 'fast'
  | 'lastHand'
  | 'eyesClosed'
  | 'stand'
  | 'freeze'
  | 'clap'
  | 'water'
  | 'squat'
  | 'refill'
  | 'pick'
  | 'immune';

export interface WheelState {
  segments: WheelSeg[];
  rotation: number;
  /** 转到的扇区，null 表示这一轮还没转 */
  result: number | null;
  /** 「指定一人」选中的玩家 */
  picked: string | null;
  /** 当前该谁转 */
  turn: number;
  nonce: number;
}

const SEGMENTS: WheelSeg[] = [
  'sip',
  'pick',
  'half',
  'lastHand',
  'triple',
  'opposite',
  'double',
  'eyesClosed',
  'shot',
  'all',
  'prev',
  'fast',
  'next',
  'freeze',
  'water',
  'clap',
  'squat',
  'stand',
  'refill',
  'all2',
  'immune',
];

function spin(state: WheelState, rng: () => number): WheelState {
  const len = state.segments.length;
  const step = 360 / len;
  const idx = Math.floor(rng() * len);
  const center = idx * step + step / 2 + (rng() - 0.5) * step * 0.5;
  const current = ((state.rotation % 360) + 360) % 360;
  const delta = ((((-center - current) % 360) + 360) % 360);
  return {
    ...state,
    rotation: state.rotation + 360 * 6 + delta,
    result: idx,
    picked: null,
    nonce: state.nonce + 1,
  };
}

export const wheel: GameDef<WheelState> = {
  id: 'wheel',
  minPlayers: 2,
  maxPlayers: 12,
  init: () => ({ segments: SEGMENTS, rotation: 0, result: null, picked: null, turn: 0, nonce: 0 }),

  reduce(state: WheelState, action: GameAction, ctx): ReduceResult<WheelState> | null {
    const n = ctx.players.length;
    if (!n) return null;
    const current = ctx.players[state.turn % n];

    if (action.type === 'SPIN') {
      if (state.result !== null) return null;
      if (ctx.playerId !== current.id) return null;
      const next = spin(state, ctx.rng);
      const seg = next.segments[next.result as number];
      return { state: next, effects: sipEffects(seg, state.turn, ctx) };
    }

    if (action.type === 'PICK') {
      if (state.result === null) return null;
      if (state.segments[state.result] !== 'pick' || state.picked) return null;
      if (ctx.playerId !== current.id) return null;
      const target = String(action.playerId ?? '');
      if (target === current.id || !ctx.players.some((p) => p.id === target)) return null;
      return {
        state: { ...state, picked: target },
        effects: [{ type: 'stats', playerId: target, sips: 1 }],
      };
    }

    if (action.type === 'NEXT') {
      // 只有当前玩家能推进；他掉线了才允许别人跳过，避免整桌卡住
      const canAdvance = ctx.playerId === current.id || !current.connected;
      if (!canAdvance) return null;
      if (state.result === null && current.connected) return null;
      if (state.result !== null && state.segments[state.result] === 'pick' && !state.picked) return null;
      return {
        state: { ...state, result: null, picked: null, turn: (state.turn + 1) % n },
      };
    }

    return null;
  },

  view: (state) => state,
};

/** 记一口酒，用于战报统计 */
function sipEffects(seg: WheelSeg, turn: number, ctx: Ctx): Effect[] {
  const n = ctx.players.length;
  if (!n) return [];
  const cur = ctx.players[turn % n];
  const nextP = ctx.players[(turn + 1) % n];
  const prevP = ctx.players[(turn - 1 + n) % n];
  const oppositeP = n > 1 ? ctx.players[(turn + Math.floor(n / 2)) % n] : cur;
  const self = (sips: number) => [{ type: 'stats' as const, playerId: cur.id, sips }];

  switch (seg) {
    case 'sip':
    case 'lastHand':
    case 'eyesClosed':
    case 'stand':
      return self(1);
    case 'half':
    case 'double':
    case 'fast':
      return self(2);
    case 'triple':
    case 'shot':
      return self(3);
    case 'all':
      return ctx.players.map((p) => ({ type: 'stats' as const, playerId: p.id, sips: 1 }));
    case 'all2':
      return ctx.players.map((p) => ({ type: 'stats' as const, playerId: p.id, sips: 2 }));
    case 'next':
      return nextP ? [{ type: 'stats', playerId: nextP.id, sips: 1 }] : [];
    case 'prev':
      return prevP ? [{ type: 'stats', playerId: prevP.id, sips: 1 }] : [];
    case 'opposite':
      return oppositeP && oppositeP.id !== cur.id
        ? [
            { type: 'stats', playerId: cur.id, sips: 1 },
            { type: 'stats', playerId: oppositeP.id, sips: 1 },
          ]
        : self(1);
    default:
      return [];
  }
}
