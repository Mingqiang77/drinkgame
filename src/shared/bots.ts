import type { GameAction, GameId, RoomBase } from './types';
import type { Combo } from './games/wuhuaguo';
import { PUNISH } from './content';
import type { NumberBombState } from './games/numberBomb';
import type { CountdownState } from './games/countdown';
import type { TruthOrDareState } from './games/truthOrDare';
import type { KingState } from './games/king';
import type { ReactionState } from './games/reaction';
import type { NeverState } from './games/neverHave';
import { DICE_PER_PLAYER, type LiarState } from './games/liarsDice';
import type { WheelState } from './games/wheel';
import { handTotal, type BlackjackState } from './games/blackjack';
import { cardId, detectSpecial, type Card, type WuState } from './games/wuhuaguo';

export interface BotStep {
  botId: string;
  action: GameAction;
  delay: number;
}

/**
 * 轮到机器人时该做什么。返回 null 表示当前没有需要机器人处理的动作。
 * 每次状态变化后由服务端调用一次，避免机器人卡住牌桌。
 */
function botPick(hand: Card[], last: Combo | null): Card[] | null {
  const byRank = new Map<number, Card[]>();
  for (const c of hand) {
    const list = byRank.get(c.r) ?? [];
    list.push(c);
    byRank.set(c.r, list);
  }
  const ranksAsc = [...byRank.keys()].sort((a, b) => a - b);
  const minRank = last ? last.rank : -1;

  if (!last) {
    const r = ranksAsc[0];
    return r === undefined ? null : [byRank.get(r)![0]];
  }
  const size = last.type === 'pair' ? 2 : last.type === 'triple' ? 3 : 1;
  if (last.type === 'single' || last.type === 'pair' || last.type === 'triple') {
    const r = ranksAsc.find((x) => x > minRank && (byRank.get(x)?.length ?? 0) >= size);
    return r === undefined ? null : byRank.get(r)!.slice(0, size);
  }
  return null;
}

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

    case 'blackjack': {
      const s = room.game as BlackjackState;
      if (s.stage !== 'playing') return null;
      const cur = s.order[s.turn];
      const p = players.find((x) => x.id === cur);
      if (!p?.bot) return null;
      const total = handTotal(s.hands[cur] ?? []);
      const action = total < 16 ? 'HIT' : 'STAND';
      return { botId: cur, action: { type: action }, delay: 700 + rng() * 600 };
    }

    case 'wuhuaguo': {
      const s = room.game as WuState;
      if (s.stage === 'declare') {
        const id = s.order[s.declareTurn];
        const p = players.find((x) => x.id === id);
        if (!p?.bot) return null;
        const special = detectSpecial(s.hands[id] ?? []);
        return {
          botId: id,
          action: { type: special ? 'DECLARE' : 'SKIP_DECLARE' },
          delay: 700 + rng() * 500,
        };
      }
      if (s.stage === 'play') {
        const id = s.order[s.turn];
        const p = players.find((x) => x.id === id);
        if (!p?.bot) return null;
        const hand = s.hands[id] ?? [];
        const last = s.lastPlay && s.lastPlay.playerId !== id ? s.lastPlay.combo : null;
        const pick = botPick(hand, last);
        if (!pick) return { botId: id, action: { type: 'PASS' }, delay: 650 + rng() * 400 };
        return {
          botId: id,
          action: { type: 'PLAY', cards: pick.map(cardId) },
          delay: 850 + rng() * 650,
        };
      }
      return null;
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
