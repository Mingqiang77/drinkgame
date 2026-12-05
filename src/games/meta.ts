import type { GameId } from '../shared/types';

export const GAME_ORDER: GameId[] = [
  'wheel',
  'numberBomb',
  'dice',
  'countdown',
  'liarsDice',
  'king',
  'reaction',
  'blackjack',
  'wuhuaguo',
];

/** i18n key prefix for each game */
export const GAME_KEY: Record<GameId, string> = {
  wheel: 'wheel',
  numberBomb: 'bomb',
  dice: 'dice',
  countdown: 'countdown',
  truthOrDare: 'tod',
  liarsDice: 'liar',
  king: 'king',
  reaction: 'reaction',
  neverHave: 'never',
  blackjack: 'bj',
  wuhuaguo: 'whg',
};

export const GAME_EMOJI: Record<GameId, string> = {
  wheel: '🎡',
  numberBomb: '💣',
  dice: '🎲',
  countdown: '⏱️',
  truthOrDare: '🃏',
  liarsDice: '🤫',
  king: '👑',
  reaction: '⚡',
  neverHave: '🙊',
  blackjack: '♠️',
  wuhuaguo: '🍇',
};
