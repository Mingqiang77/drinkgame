import type { GameDef, GameId } from '../types';
import { wheel } from './wheel';
import { numberBomb } from './numberBomb';
import { dice } from './dice';
import { countdown } from './countdown';
import { truthOrDare } from './truthOrDare';
import { liarsDice } from './liarsDice';
import { king } from './king';
import { reaction } from './reaction';
import { neverHave } from './neverHave';
import { blackjack } from './blackjack';
import { wuhuaguo } from './wuhuaguo';

/* eslint-disable @typescript-eslint/no-explicit-any */
export const GAMES: Record<GameId, GameDef<any>> = {
  wheel,
  numberBomb,
  dice,
  countdown,
  truthOrDare,
  liarsDice,
  king,
  reaction,
  neverHave,
  blackjack,
  wuhuaguo,
};

export const GAME_IDS: GameId[] = [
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

export const GAME_CATEGORY: Record<GameId, 'wheel' | 'dice' | 'reaction' | 'qa' | 'card'> = {
  wheel: 'wheel',
  numberBomb: 'qa',
  dice: 'dice',
  countdown: 'reaction',
  truthOrDare: 'card',
  liarsDice: 'dice',
  king: 'card',
  reaction: 'reaction',
  neverHave: 'qa',
  blackjack: 'card',
  wuhuaguo: 'card',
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

export function canPlay(id: GameId, playerCount: number): boolean {
  const g = GAMES[id];
  return playerCount >= g.minPlayers && playerCount <= g.maxPlayers;
}
