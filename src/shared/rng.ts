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

/** 昵称最多 10 个字符 */
export const NAME_MAX = 10;

const WIDE = /[\u2e80-\u9fff\uac00-\ud7af\u3040-\u30ff\uff00-\uffef]/;

/** 估算一段文字的显示宽度（以「一个汉字」为单位） */
export function emWidth(name: string): number {
  let w = 0;
  for (const ch of name) w += WIDE.test(ch) ? 1 : 0.58;
  return Math.max(0.4, w);
}

/** 头像里放下整个昵称所需字号：最多 3 行，字号随字数收缩 */
export function avatarFontSize(name: string, size: number): number {
  const em = emWidth(name);
  const inner = Math.max(8, size - 8); // 去掉边框与内边距
  const lines = em <= 2.2 ? 1 : em <= 5 ? 2 : 3;
  const perLine = Math.max(1, Math.ceil(em / lines));
  const font = Math.min(size * 0.44, (inner * 0.97) / perLine, (inner * 0.92) / lines);
  return Math.max(6, font);
}

/** 头像底色由昵称决定，同一个人每次进来颜色一致 */
export function colorOf(name: string): string {
  let h = 2166136261;
  for (const ch of name) {
    h ^= ch.codePointAt(0) ?? 0;
    h = Math.imul(h, 16777619);
  }
  return PLAYER_COLORS[Math.abs(h) % PLAYER_COLORS.length];
}
