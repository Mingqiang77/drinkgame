import type { GameDef, GameAction, ReduceResult } from '../types';

export type WheelSeg = 'sip' | 'half' | 'shot' | 'all' | 'pick' | 'immune' | 'truth' | 'dare';

export interface WheelState {
  segments: WheelSeg[];
  rotation: number;
  result: number | null;
  nonce: number;
}

const SEGMENTS: WheelSeg[] = ['sip', 'truth', 'half', 'pick', 'dare', 'all', 'shot', 'immune'];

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
    nonce: state.nonce + 1,
  };
}

export const wheel: GameDef<WheelState> = {
  id: 'wheel',
  minPlayers: 2,
  maxPlayers: 12,
  init: () => ({ segments: SEGMENTS, rotation: 0, result: null, nonce: 0 }),
  reduce(state: WheelState, action: GameAction, ctx): ReduceResult<WheelState> | null {
    if (action.type === 'SPIN') return { state: spin(state, ctx.rng) };
    return null;
  },
  view: (state) => state,
};
