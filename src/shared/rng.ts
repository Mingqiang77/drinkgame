/** Small deterministic-friendly RNG helpers shared by server and client. */

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pick<T>(list: T[], rng: () => number): T {
  return list[Math.floor(rng() * list.length)];
}

export function shuffle<T>(list: T[], rng: () => number): T[] {
  const out = list.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function uid(prefix = ''): string {
  const rnd =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return prefix + rnd;
}

export const PLAYER_COLORS = [
  '#FF2E88',
  '#FFB020',
  '#38E8FF',
  '#B06BFF',
  '#5BFF9E',
  '#FF6A3D',
  '#FFE45C',
  '#7C8CFF',
  '#FF8FD2',
  '#63D6B7',
  '#FFC48C',
  '#9AE86B',
];

export const AVATARS = ['🍺', '🍷', '🥃', '🍸', '🥂', '🍹', '🫧', '🎲', '🔥', '💀', '👑', '🦄', '🐙', '🌶️', '🍋', '🧊'];
