import type { GameId, Lang } from './shared/types';

export interface RuleText {
  tagline: string;
  duration: string;
  steps: string[];
  result: string;
  tips: string[];
}

const zh: Record<GameId, RuleText> = {
  wheel: {
    tagline: '轮流转，转到哪条谁就执行。',
    duration: '约 15 秒 / 人',
    steps: [
      '按顺序轮流：轮到谁，就只有谁的手机能点「转」（其他人按钮是灰的）。',
      '停下后按结果执行，共 21 格：以喝酒为主（一口 / 半杯 / 一口闷 / 两口 / 三口 / 全场喝 / 上家喝 / 下家喝 / 对面碰杯 / 5 秒喝完…），夹杂小任务（左手 / 闭眼 / 站着 / 定住 10 秒 / 拍手 / 深蹲 / 倒酒），还有指定一人和免死金牌。',
      '转到「指定一人」：转盘的人点一个玩家，被点到的人喝。',
      '转到「全场喝」所有人一起喝；「免死金牌」是转盘的人下次免罚。',
    ],
    result: '执行完点「下一位」，轮到下一个人转，一圈圈来。',
    tips: ['只有当前玩家能转，别人抢不了。', '没有要当众表演的项目，内向的朋友也不用硬撑。', '开了无酒精模式后，所有「喝」都会换成水。'],
  },
  numberBomb: {
    tagline: '1–100 里埋着一颗雷，谁踩谁喝。',
    duration: '1–3 分钟',
    steps: [
      '系统在 1–100 之间藏一个数字，所有人都看不到。',
      '按顺序轮流报一个数，必须落在当前的安全范围内。',
      '没踩中，范围会收窄：报小了就抬高下限，报大了就压低上限，然后换下一位。',
      '报中隐藏数字即引爆，本局结束。',
    ],
    result: '踩中的人受罚。房主点「重新埋雷」开始下一局。',
    tips: ['范围越收越窄，越到后面越刺激。', '人少的时候可以开局前约定只玩 1–50。'],
  },
  dice: {
    tagline: '一人两颗骰子，点数最小的喝。',
    duration: '约 30 秒',
    steps: [
      '每位玩家各拿两颗骰子。',
      '任意玩家点「开摇」，系统一次性摇完所有人的骰子。',
      '比较每人两颗骰子的点数之和。',
      '合计最小的人受罚；并列最小就一起喝。',
    ],
    result: '点数最小者喝。房主点「再摇一轮」继续。',
    tips: ['人越多越容易并列，记得一起喝。'],
  },
  countdown: {
    tagline: '手机挨个传，别在手上炸了。',
    duration: '10–30 秒',
    steps: [
      '开局时炸弹在第一位玩家手上，引信长度随机 9–25 秒。',
      '拿到炸弹的人点「传给下一位」，按玩家顺序往下传。',
      '倒计时所有人可见，到 0 就爆炸。',
      '爆炸瞬间，手机在谁手上，谁就中弹。',
    ],
    result: '拿在手上的人受罚。房主点「重新开始」再来一局。',
    tips: ['别想拖时间，引信长度是随机的。', '最后几秒可以一起喊倒计时，气氛最足。'],
  },
  truthOrDare: {
    tagline: '二选一：真心话，或者大冒险。',
    duration: '1–2 分钟',
    steps: [
      '轮到的玩家选择「真心话」或「大冒险」。',
      '系统按当前惩罚强度抽一张卡。',
      '必须完成卡面内容，做不到就自罚一口。',
      '完成后换下一位。',
    ],
    result: '完成即通过，跳过要自罚。',
    tips: ['惩罚强度调到「轻」更适合刚认识的人。'],
  },
  liarsDice: {
    tagline: '叫数吹牛，不信就开，输的人喝。',
    duration: '2–5 分钟 / 局',
    steps: [
      '每人 5 颗骰子，只能看自己的。',
      '轮流叫「N 个 X 点」，表示你猜全场至少有 N 颗 X 点。',
      '下家必须叫得更大：个数更多，或个数相同但点数更大。',
      '不信上家就点「开」，亮出所有人的骰子一起数。',
    ],
    result: '实际数量 ≥ 叫的数量：开的人判断错，开的人喝；否则叫的人喝。',
    tips: ['1 是万能骰，可以当任何点数；但叫「1 个 1」时只数 1。', '手里没有某个点数时，可以故意叫大，引对方来开。'],
  },
  king: {
    tagline: '抽签当国王，点名下令。',
    duration: '1–2 分钟 / 轮',
    steps: [
      '房主点「抽签」，系统随机选出一名国王。',
      '其余玩家每人分到一个号码（1 到人数减一），只有自己能看见。',
      '国王选一个号码 + 一条惩罚，点「下令」。',
      '揭晓号码，被点到的人执行惩罚。',
    ],
    result: '被号码点到的人受罚，然后抽下一轮。',
    tips: ['国王没有号码，所以不会点到自己。', '号码每轮重抽，别拿上一轮的记。'],
  },
  reaction: {
    tagline: '变绿就点，最慢的喝。',
    duration: '约 20 秒 / 局',
    steps: [
      '房主点「开始」，屏幕先变红，表示准备。',
      '随机 1.8–5.2 秒后屏幕变绿。',
      '变绿后立刻点屏幕上的大按钮。',
      '提前点算抢跑，抢跑的人当场自罚一口。',
    ],
    result: '所有人都点完后，反应最慢的人喝。',
    tips: ['红了千万别点，抢跑直接罚。', '尽量都用同一个 Wi-Fi，网络延迟会影响成绩。'],
  },
  wuhuaguo: {
    tagline: '4 人一副牌，先出完的人赢；无花果直接获胜。',
    duration: '5–10 分钟 / 局',
    steps: [
      '4 人各发 13 张，第一局由拿到红桃 3 的人先出，之后每局由上局赢家先出。',
      '出牌逆时针轮转，牌型有：单张、对子、三张、顺子（4 张以上连续）、炸弹（四张）。',
      '下家要压过上家：同牌型比点数，炸弹最大；压不过就点「不要」。',
      '其他人都不要时，最后出牌的人开始新一轮。',
      '无花果（四张 3 / 四张 2 / 六对半 / A–K 完整顺子 / 只有 3–10）：发牌后按顺序亮牌确认，成立直接赢。',
    ],
    result: '先出完手牌的人赢；输家按剩牌数喝，剩最多的喝两口，其余各一口。无花果成立时其余三人各喝一口。',
    tips: ['顺子不含 2，A 可以接在 K 后面。', '手上牌型不齐时别急着亮无花果，先数清楚。'],
  },
  blackjack: {
    tagline: '和庄家比点数，别超过 21。',
    duration: '1–2 分钟 / 局',
    steps: [
      '每人发两张明牌，庄家一张明牌、一张暗牌。',
      '按顺序轮流选择：要牌（再加一张）或停牌（不再要牌）。',
      '超过 21 点立刻爆牌，当场喝一口。',
      '所有人都停牌后，庄家补牌到 17 点，然后比大小。',
    ],
    result: '点数比庄家小、或者爆牌的人喝一口；赢和平局不喝，庄家爆牌全场免喝。',
    tips: ['16 点以下基本要牌，17 点以上可以停。', 'A 可以当 1 或 11，别把自己算爆了。'],
  },
  neverHave: {
    tagline: '做过的举手，喝一口。',
    duration: '1–2 分钟 / 题',
    steps: [
      '系统给出一句「我从未…」。',
      '做过的选「做过」，没做过的选「没做过」。',
      '揭晓前，别人的选择对你是不可见的。',
      '全员投完自动揭晓，做过的都要喝。',
    ],
    result: '做过的人喝一口；房主也可以提前揭晓。',
    tips: ['不想喝，可以用讲一个故事来代替。', '题目会按惩罚强度过滤，调「重」会更刺激。'],
  },
};

const en: Record<GameId, RuleText> = {
  wheel: {
    tagline: 'Take turns: spin, and the result hits you.',
    duration: '~15 sec per player',
    steps: [
      'Take turns. Only the player whose turn it is can tap “Spin” — everyone else sees a greyed button.',
      'Whatever it lands on applies — 21 slices, mostly drinking (sip / half / shot / two / three / everyone / previous / next / opposite toast / 5-second finish…) plus small tasks (left hand / eyes closed / standing / freeze 10s / clap / squats / refill), and pick-someone / immunity.',
      '“Pick someone”: the spinner chooses a player, and that player drinks.',
      '“Everyone drinks” hits the whole table; “Immunity” saves the spinner from their next penalty.',
    ],
    result: 'Tap “Next player” when done — the turn moves on.',
    tips: ['Only the current player can spin, so nobody can jump the queue.', 'Nothing to perform in front of the group — introverts can relax.', 'In no-alcohol mode every drink becomes water.'],
  },
  numberBomb: {
    tagline: 'A bomb hides in 1–100. Guess it and you drink.',
    duration: '1–3 min',
    steps: [
      'The app hides a number between 1 and 100. Nobody can see it.',
      'Take turns guessing a number inside the current safe range.',
      'Miss, and the range narrows: a low guess raises the floor, a high guess lowers the ceiling.',
      'Hit the number and it explodes — the round ends.',
    ],
    result: 'The one who hits it drinks. The host resets for a new round.',
    tips: ['The range shrinks every turn, so late guesses get tense.', 'With few players, agree on 1–50 before you start.'],
  },
  dice: {
    tagline: 'Two dice each — lowest total drinks.',
    duration: '~30 sec',
    steps: [
      'Every player gets two dice.',
      'Anyone taps “Roll” and the app rolls for everyone at once.',
      'Compare the sum of each player’s two dice.',
      'Lowest total drinks. Ties all drink together.',
    ],
    result: 'Lowest score drinks. The host rolls the next round.',
    tips: ['More players means more ties — drink together.'],
  },
  countdown: {
    tagline: 'Pass the phone before it blows.',
    duration: '10–30 sec',
    steps: [
      'The bomb starts with the first player. Its fuse is a random 9–25 seconds.',
      'Whoever holds it taps “Pass it on” and it moves to the next player.',
      'Everyone sees the countdown; at zero it explodes.',
      'Whoever is holding the phone at that moment is hit.',
    ],
    result: 'The holder drinks. The host restarts for another round.',
    tips: ['No stalling — the fuse length is random.', 'Count down out loud in the last few seconds.'],
  },
  truthOrDare: {
    tagline: 'Pick one: truth, or dare.',
    duration: '1–2 min',
    steps: [
      'The player in turn picks Truth or Dare.',
      'The app draws a card matching the current intensity.',
      'Do it — or take a penalty sip if you refuse.',
      'Then pass the turn to the next player.',
    ],
    result: 'Completing passes; skipping costs a sip.',
    tips: ['Set intensity to Mild when people just met.'],
  },
  liarsDice: {
    tagline: 'Bid higher or call the bluff — the loser drinks.',
    duration: '2–5 min per round',
    steps: [
      'Everyone gets 5 dice and can only see their own.',
      'Take turns bidding “N × face”, claiming there are at least N dice of that face on the table.',
      'The next bid must be higher: more dice, or the same count with a higher face.',
      'Do not believe the bidder? Tap “Call!” and all dice are revealed.',
    ],
    result: 'If the real count is at least the bid, the caller was wrong and drinks; otherwise the bidder drinks.',
    tips: ['Ones are wild and count as any face — except when the bid is on ones.', 'Bid high on a face you do not have to bait a challenge.'],
  },
  king: {
    tagline: 'Draw for king, then name a number.',
    duration: '1–2 min per round',
    steps: [
      'The host taps “Draw lots” and the app picks a king at random.',
      'Everyone else gets a secret number from 1 to players minus one.',
      'The king picks a number plus a punishment, then taps “Command”.',
      'Numbers are revealed and that player does the punishment.',
    ],
    result: 'Whoever holds the called number takes the punishment; then draw again.',
    tips: ['The king has no number, so they can never pick themselves.', 'Numbers are re-drawn every round — no memory tricks.'],
  },
  reaction: {
    tagline: 'Tap when it turns green — slowest drinks.',
    duration: '~20 sec',
    steps: [
      'The host taps “Start” and the screen turns red — get ready.',
      'After a random 1.8–5.2 seconds it turns green.',
      'Tap the big button the instant it turns green.',
      'Tapping early is a false start: instant penalty sip.',
    ],
    result: 'When everyone has tapped, the slowest reaction drinks.',
    tips: ['Never tap on red — false starts are punished on the spot.', 'Stay on the same Wi-Fi; network lag affects your time.'],
  },
  wuhuaguo: {
    tagline: 'Four-player climbing game — empty your hand first. A special hand wins instantly.',
    duration: '5–10 min per round',
    steps: [
      'Deal 13 cards each. The holder of the 3 of hearts leads the first round; the winner leads the next.',
      'Play counter-clockwise with singles, pairs, triples, straights (4+ consecutive) and bombs (four of a kind).',
      'Beat the previous play with the same type and a higher rank; bombs beat everything. If you cannot beat it, pass.',
      'When everyone passes, the last player to play starts a new trick.',
      'Special hands (four 3s / four 2s / six pairs + one / A–K straight / only 3–10): after the deal, players declare in order and reveal to confirm. A valid one wins instantly.',
    ],
    result: 'First to empty their hand wins. Losers drink by cards left — most cards drinks 2, the rest 1 each. A special hand makes the other three drink 1 each.',
    tips: ['Straights exclude 2s; A can follow K.', 'Do not rush a special-hand call — count your cards first.'],
  },
  blackjack: {
    tagline: 'Beat the dealer without going over 21.',
    duration: '1–2 min per round',
    steps: [
      'Everyone gets two cards; the dealer shows one and hides one.',
      'Take turns: Hit for another card, or Stand and stop.',
      'Go over 21 and you bust — take a sip right away.',
      'When everyone stands, the dealer draws to 17 and hands are compared.',
    ],
    result: 'Lower than the dealer, or busted: take a sip. Win or push: no drink. Dealer busts: nobody drinks.',
    tips: ['Hit on 16 or less, stand on 17 or more.', 'Aces count as 1 or 11 — do not blow past 21.'],
  },
  neverHave: {
    tagline: 'If you have done it, take a sip.',
    duration: '1–2 min per prompt',
    steps: [
      'The app shows a “Never have I ever…” prompt.',
      'Pick “I have” or “I haven’t” — nobody sees your answer yet.',
      'Once everyone has voted, answers are revealed.',
      'Everyone who has done it drinks.',
    ],
    result: 'Players who answered “I have” drink. The host can reveal early.',
    tips: ['Not drinking? Tell a story instead.', 'Prompts are filtered by intensity — Spicy gets wilder.'],
  },
};

export const RULES: Record<Lang, Record<GameId, RuleText>> = { zh, en };
