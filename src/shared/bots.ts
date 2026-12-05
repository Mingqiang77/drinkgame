import type { GameAction, GameId, RoomBase } from './types';
import { PUNISH } from './content';
import type { NumberBombState } from './games/numberBomb';
import type { CountdownState } from './games/countdown';
import type { TruthOrDareState } from './games/truthOrDare';
import type { KingState } from './games/king';
import type { ReactionState } from './games/reaction';
import type { NeverState } from './games/neverHave';
import { DICE_PER_PLAYER, type LiarState } from './games/liarsDice';
import type { WheelState } from './games/wheel';

export interface BotStep {
  botId: string;
  action: GameAction;
  delay: number;
}

/**
 * 轮到机器人时该做什么。返回 null 表示当前没有需要机器人处理的动作。
 * 每次状态变化后由服务端调用一次，避免机器人卡住牌桌。
 */
export function botStep(room: RoomBase, rng: () => number = Math.random): BotStep | null {
  if (!room.gameId || !room.game) return null;
  const players = room.players;
  const botAt = (id: string | null | undefined) => players.find((p) => p.id === id && p.bot);

  switch (room.gameId as GameId) {
    case 'dice':
      return null;

    case 'wheel': {
      const s = room.game as WheelState;
      const cur = players[s.turn % players.length];
      if (!cur?.bot) return null;
      if (s.result === null) {
        return { botId: cur.id, action: { type: 'SPIN' }, delay: 900 + rng() * 700 };
      }
      if (s.segments[s.result] === 'pick' && !s.picked) {
        const others = players.filter((p) => p.id !== cur.id);
        const target = others[Math.floor(rng() * others.length)];
        if (target) return { botId: cur.id, action: { type: 'PICK', playerId: target.id }, delay: 800 + rng() * 600 };
      }
      // 机器人转完替大家推进下一位
      return { botId: cur.id, action: { type: 'NEXT' }, delay: 3200 + rng() * 600 };
    }

    case 'numberBomb': {
      const s = room.game as NumberBombState;
      if (s.loser) return null;
      const cur = players[s.turn % players.length];
      if (!cur?.bot) return null;
      const span = s.max - s.min - 1;
      if (span <= 0) return null;
      const n = s.min + 1 + Math.floor(rng() * span);
      return { botId: cur.id, action: { type: 'GUESS', n }, delay: 900 + rng() * 900 };
    }

    case 'countdown': {
      const s = room.game as CountdownState;
      if (s.exploded) return null;
      const holder = botAt(s.holder);
      if (!holder) return null;
      return { botId: holder.id, action: { type: 'PASS' }, delay: 500 + rng() * 800 };
    }

    case 'truthOrDare': {
      const s = room.game as TruthOrDareState;
      const target = botAt(s.target);
      if (!target) return null;
      if (s.stage === 'pick') {
        return {
          botId: target.id,
          action: { type: 'CHOOSE', kind: rng() < 0.5 ? 'truth' : 'dare' },
          delay: 900 + rng() * 600,
        };
      }
      if (s.stage === 'card') {
        return { botId: target.id, action: { type: 'NEXT' }, delay: 2400 + rng() * 800 };
      }
      return null;
    }

    case 'king': {
      const s = room.game as KingState;
      if (s.stage !== 'order' || !s.kingId) return null;
      const kingP = botAt(s.kingId);
      if (!kingP) return null;
      const maxNumber = players.length - 1;
      if (maxNumber < 1) return null;
      const pool = PUNISH.filter((c) => c.level <= room.settings.intensity);
      const card = pool[Math.floor(rng() * pool.length)] ?? PUNISH[0];
      return {
        botId: kingP.id,
        action: { type: 'ORDER', target: 1 + Math.floor(rng() * maxNumber), cardId: card.id },
        delay: 1200 + rng() * 700,
      };
    }

    case 'reaction': {
      const s = room.game as ReactionState;
      if (s.stage !== 'go') return null;
      const bot = players.find((p) => p.bot && s.times[p.id] === undefined && !s.falseStarts.includes(p.id));
      if (!bot) return null;
      const ms = Math.round(180 + rng() * 420);
      return { botId: bot.id, action: { type: 'TAP', ms }, delay: ms + 40 };
    }

    case 'liarsDice': {
      const s = room.game as LiarState;
      if (s.stage !== 'bidding') return null;
      const cur = players[s.turn % players.length];
      if (!cur?.bot) return null;
      const total = players.length * DICE_PER_PLAYER;
      const bid = s.bid;

      if (bid && (bid.count >= Math.ceil(total * 0.55) || rng() < 0.12)) {
        return { botId: cur.id, action: { type: 'CHALLENGE' }, delay: 900 + rng() * 800 };
      }
      let count = bid ? bid.count : 1;
      let face = bid ? bid.face : 1 + Math.floor(rng() * 6);
      if (bid) {
        if (rng() < 0.6 && bid.count < total) {
          count = bid.count + 1;
          face = 1 + Math.floor(rng() * 6);
        } else if (bid.face < 6) {
          face = bid.face + 1;
        } else if (bid.count < total) {
          count = bid.count + 1;
          face = 1;
        }
      }
      if (count > total) return { botId: cur.id, action: { type: 'CHALLENGE' }, delay: 800 };
      return { botId: cur.id, action: { type: 'BID', count, face }, delay: 800 + rng() * 700 };
    }

    case 'neverHave': {
      const s = room.game as NeverState;
      if (s.stage !== 'vote') return null;
      const bot = players.find((p) => p.bot && s.votes[p.id] === undefined);
      if (!bot) return null;
      return { botId: bot.id, action: { type: 'VOTE', did: rng() < 0.55 }, delay: 900 + rng() * 1400 };
    }

    default:
      return null;
  }
}
