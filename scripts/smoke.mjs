// 端到端冒烟测试：4 个 ws 客户端，跑一遍建房、加入、8 个游戏的完整流程。
// 用法：先 npm run dev（或 npm run dev:server），然后 node scripts/smoke.mjs
import WebSocket from 'ws';

const URL = process.env.WS_URL ?? 'ws://127.0.0.1:8787/ws';
const results = [];
const check = (name, cond, extra = '') => {
  results.push({ name, ok: !!cond, extra });
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${cond ? '' : '  ' + extra}`);
};

function makeClient(name) {
  const ws = new WebSocket(URL);
  const c = {
    name,
    ws,
    you: '',
    code: '',
    room: null,
    queue: [],
    waiters: [],
    send(msg) {
      ws.send(JSON.stringify(msg));
    },
    onMessage(m) {
      if (m.t === 'joined') {
        c.you = m.you;
        c.code = m.code;
      }
      if (m.t === 'room') c.room = m.room;
      if (m.t === 'err') c.lastErr = m.msg;
      c.queue.push(m);
      for (const w of c.waiters.slice()) {
        if (w.pred(m, c)) {
          c.waiters = c.waiters.filter((x) => x !== w);
          w.resolve(m);
        }
      }
    },
    waitFor(pred, label = 'msg', timeout = 4000) {
      for (let i = c.queue.length - 1; i >= 0; i--) if (pred(c.queue[i], c)) return Promise.resolve(c.queue[i]);
      return new Promise((resolve, reject) => {
        const w = { pred, resolve };
        c.waiters.push(w);
        setTimeout(() => {
          c.waiters = c.waiters.filter((x) => x !== w);
          reject(new Error(`timeout waiting ${label} for ${name}`));
        }, timeout);
      });
    },
    waitRoom(pred, label = 'room', timeout = 4000) {
      // 只看「最新的 room 快照」，避免命中历史消息
      if (c.room && pred(c.room)) return Promise.resolve({ t: 'room', room: c.room });
      return new Promise((resolve, reject) => {
        const w = { pred: (m) => m.t === 'room' && pred(m.room), resolve };
        c.waiters.push(w);
        setTimeout(() => {
          c.waiters = c.waiters.filter((x) => x !== w);
          reject(new Error(`timeout waiting ${label} for ${name}`));
        }, timeout);
      });
    },
    async act(a) {
      c.send({ t: 'action', a });
    },
    close() {
      ws.close();
    },
  };
  ws.on('message', (d) => {
    try {
      c.onMessage(JSON.parse(d.toString()));
    } catch (e) {
      console.error('bad message', e);
    }
  });
  c.ready = new Promise((res, rej) => {
    ws.on('open', res);
    ws.on('error', rej);
  });
  return c;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const [a, b, cc, d] = ['阿强', '小美', '老王', '大刘'].map(makeClient);
  await Promise.all([a.ready, b.ready, cc.ready, d.ready]);

  a.send({ t: 'create', name: a.name, lang: 'zh' });
  await a.waitFor((m) => m.t === 'joined', 'joined');
  check('创建房间 -> 4 位房号', /^\d{4}$/.test(a.code), a.code);

  b.send({ t: 'join', code: a.code, name: b.name, lang: 'zh' });
  cc.send({ t: 'join', code: a.code, name: cc.name, lang: 'zh' });
  d.send({ t: 'join', code: a.code, name: d.name, lang: 'zh' });
  await Promise.all([b, cc, d].map((c) => c.waitFor((m) => m.t === 'joined', 'joined')));
  await a.waitRoom((r) => r.players.length === 4, '4 players');
  check('3 人加入后房内 4 人', a.room.players.length === 4);

  // 每个客户端看到自己的 id，且房主是 A
  check('房主为创建者', a.room.hostId === a.you);
  check('玩家各自拿到自己的 you', b.you && b.you !== a.you);

  // ---- 命运转盘
  a.send({ t: 'start', gameId: 'wheel' });
  await a.waitRoom((r) => r.gameId === 'wheel', 'wheel start');
  check('转盘：轮到第一位玩家', a.room.game.turn === 0);
  await a.act({ type: 'SPIN' });
  await a.waitRoom((r) => r.game && r.game.result !== null, 'wheel result');
  check('转盘：产生结果扇区', typeof a.room.game.result === 'number');
  const rot = a.room.game.rotation;
  await b.act({ type: 'SPIN' });
  await sleep(300);
  check('转盘：不是自己的回合不能转', a.room.game.rotation === rot);
  await b.act({ type: 'NEXT' });
  await sleep(300);
  check('转盘：别人不能替你点下一位', a.room.game.turn === 0 && a.room.game.result !== null);
  // 如果转到「指定一人」，先点人再推进
  if (a.room.game.segments[a.room.game.result] === 'pick' && !a.room.game.picked) {
    const other = a.room.players.find((p) => p.id !== a.you);
    await a.act({ type: 'PICK', playerId: other.id });
    await a.waitRoom((r) => r.game.picked, 'wheel pick');
  }
  await a.act({ type: 'NEXT' });
  await a.waitRoom((r) => r.game && r.game.turn === 1 && r.game.result === null, 'wheel next');
  check('转盘：下一位换人', a.room.game.turn === 1);
  const turn2 = a.room.players[a.room.game.turn % 4];
  const c2 = [a, b, cc, d].find((c) => c.you === turn2.id);
  await c2.act({ type: 'SPIN' });
  await a.waitRoom((r) => r.game && r.game.rotation > rot, 'wheel spin 2');
  check('转盘：换人后可以继续转', a.room.game.rotation > rot);

  // ---- 数字炸弹
  a.send({ t: 'start', gameId: 'numberBomb' });
  await a.waitRoom((r) => r.gameId === 'numberBomb', 'bomb start');
  check('数字炸弹：secret 对玩家隐藏', a.room.game.secret === -1);
  const min0 = a.room.game.min;
  const max0 = a.room.game.max;
  const cur = a.room.players[a.room.game.turn % 4];
  const curClient = [a, b, cc, d].find((c) => c.you === cur.id);
  const guess = Math.floor((min0 + max0) / 2);
  await curClient.act({ type: 'GUESS', n: guess });
  await a.waitRoom((r) => r.game && r.game.history.length === 1, 'bomb guess');
  check('数字炸弹：未踩中则范围收窄/轮转', a.room.game.history.length === 1);
  // 猜到底，验证踩中后揭示 secret
  for (let i = 0; i < 12; i++) {
    if (a.room.game.loser) break;
    const g = a.room.game;
    const who = a.room.players[g.turn % 4];
    const cl = [a, b, cc, d].find((c) => c.you === who.id);
    const n = Math.floor((g.min + g.max) / 2);
    await cl.act({ type: 'GUESS', n });
    await a.waitRoom((r) => r.game && (r.game.loser || r.game.history.length > i + 1), 'bomb loop');
  }
  check('数字炸弹：有人踩雷', !!a.room.game.loser);
  check('数字炸弹：踩雷后揭示 secret', a.room.game.secret !== -1);
  check('数字炸弹：战报记录损失', Object.values(a.room.stats).some((s) => s.losses > 0));

  // ---- 骰子
  a.send({ t: 'start', gameId: 'dice' });
  await a.waitRoom((r) => r.gameId === 'dice', 'dice start');
  await b.act({ type: 'ROLL' });
  await a.waitRoom((r) => r.game && r.game.stage === 'rolled', 'dice rolled');
  check('骰子：4 人各 2 颗', Object.keys(a.room.game.rolls).length === 4 && Object.values(a.room.game.rolls)[0].length === 2);
  check('骰子：点数最小的被标记', a.room.game.losers.length >= 1);

  // ---- 定时炸弹
  a.send({ t: 'start', gameId: 'countdown' });
  await a.waitRoom((r) => r.gameId === 'countdown', 'countdown start');
  const holder0 = a.room.game.holder;
  const holderClient = [a, b, cc, d].find((c) => c.you === holder0);
  await holderClient.act({ type: 'PASS' });
  await a.waitRoom((r) => r.game.holder !== holder0, 'countdown pass');
  check('定时炸弹：传递后换人', a.room.game.holder !== holder0);
  check('定时炸弹：有爆炸倒计时', a.room.game.deadline > Date.now());

  // ---- 大话骰
  a.send({ t: 'start', gameId: 'liarsDice' });
  await a.waitRoom((r) => r.gameId === 'liarsDice', 'liar start');
  check('大话骰：自己 5 颗骰子可见', a.room.game.dice[a.you]?.length === 5);
  check('大话骰：别人的骰子隐藏', Object.keys(a.room.game.dice).length === 1);

  const clientOfTurn = () => {
    const cur = a.room.players[a.room.game.turn % 4];
    return [a, b, cc, d].find((c) => c.you === cur.id);
  };
  await clientOfTurn().act({ type: 'BID', count: 2, face: 3 });
  await a.waitRoom((r) => r.game.bid?.count === 2 && r.game.bid?.face === 3, 'liar bid');
  check('大话骰：叫数成功并换人', a.room.game.bid.count === 2);
  await clientOfTurn().act({ type: 'BID', count: 1, face: 5 });
  await sleep(300);
  check('大话骰：不能叫得更小', a.room.game.bid.count === 2 && a.room.game.bid.face === 3);
  await clientOfTurn().act({ type: 'BID', count: 5, face: 3 });
  await a.waitRoom((r) => r.game.bid?.count === 5, 'liar raise');
  const challenger = clientOfTurn();
  await challenger.act({ type: 'CHALLENGE' });
  await a.waitRoom((r) => r.game.stage === 'reveal', 'liar reveal');
  check('大话骰：开骰后揭晓所有人的骰子', Object.keys(a.room.game.dice).length === 4);
  check('大话骰：判定输家', !!a.room.game.loser && !!a.room.game.reveal);
  await a.act({ type: 'NEXT' });
  await a.waitRoom((r) => r.game.round === 2, 'liar next');
  check('大话骰：下一轮重新摇骰', a.room.game.stage === 'bidding' && a.room.game.bid === null);

  // ---- 国王游戏
  a.send({ t: 'start', gameId: 'king' });
  await a.waitRoom((r) => r.gameId === 'king', 'king start');
  await a.act({ type: 'DRAW' });
  await a.waitRoom((r) => r.game && r.game.stage === 'order', 'king draw');
  const kingId = a.room.game.kingId;
  const kingClient = [a, b, cc, d].find((c) => c.you === kingId);
  check('国王：抽签选出国王', !!kingId);
  check('国王：号码对他人隐藏', Object.keys(a.room.game.numbers).length <= 1);
  await kingClient.act({ type: 'ORDER', target: 1, cardId: 'pu01' });
  await a.waitRoom((r) => r.game && r.game.stage === 'reveal', 'king reveal');
  check('国王：下令后揭晓', a.room.game.stage === 'reveal' && Object.keys(a.room.game.numbers).length === 3);
  await a.act({ type: 'NEXT' });
  await a.waitRoom((r) => r.game.stage === 'draw', 'king next');
  check('国王：下一轮重置', a.room.game.stage === 'draw');

  // ---- 反应挑战
  a.send({ t: 'start', gameId: 'reaction' });
  await a.waitRoom((r) => r.gameId === 'reaction', 'reaction start');
  await a.act({ type: 'START' });
  await a.waitRoom((r) => r.game && r.game.stage === 'wait', 'reaction wait');
  check('反应挑战：等待变绿', a.room.game.stage === 'wait');
  await a.waitRoom((r) => r.game.stage === 'go', 'reaction go', 8000);
  check('反应挑战：自动变绿', a.room.game.stage === 'go');
  await a.act({ type: 'TAP', ms: 120 });
  await b.act({ type: 'TAP', ms: 180 });
  await cc.act({ type: 'TAP', ms: 150 });
  await d.act({ type: 'TAP', ms: 300 });
  await a.waitRoom((r) => r.game.stage === 'result', 'reaction result');
  check('反应挑战：最慢的人被判定', !!a.room.game.loser);
  check('反应挑战：4 人成绩齐全', Object.keys(a.room.game.times).length === 4);

  // ---- 21 点
  a.send({ t: 'start', gameId: 'blackjack' });
  await a.waitRoom((r) => r.gameId === 'blackjack', 'bj start');
  check('21 点：每人两张牌', a.room.game.hands[a.you]?.length === 2 && a.room.game.hands[b.you]?.length === 2);
  check('21 点：庄家第二张扣着', a.room.game.dealer.length === 1);

  const bjClient = () => {
    const id = a.room.game.order[a.room.game.turn];
    return [a, b, cc, d].find((c) => c.you === id);
  };
  const firstMover = bjClient();
  const firstId = firstMover.you;
  await firstMover.act({ type: 'HIT' });
  await a.waitRoom(
    (r) => r.game.stage === 'reveal' || (r.game.hands[firstId]?.length ?? 0) >= 3,
    'bj hit',
  );
  check('21 点：要牌后手牌增加', (a.room.game.hands[firstId]?.length ?? 0) >= 3 || a.room.game.stage === 'reveal');

  for (let i = 0; i < 12 && a.room.game.stage === 'playing'; i++) {
    await bjClient().act({ type: 'STAND' });
    await sleep(350);
  }
  await a.waitRoom((r) => r.game.stage === 'reveal', 'bj reveal');
  check('21 点：全部停牌后庄家补牌并结算', a.room.game.dealerTotal > 0 && Object.keys(a.room.game.results).length === 4);
  await a.act({ type: 'NEXT' });
  await a.waitRoom((r) => r.game.round === 2, 'bj next');
  check('21 点：下一局重新发牌', a.room.game.hands[a.you]?.length === 2);

  // ---- 五花果
  a.send({ t: 'start', gameId: 'wuhuaguo' });
  await a.waitRoom((r) => r.gameId === 'wuhuaguo', 'whg start');
  await Promise.all([b, cc, d].map((c) => c.waitRoom((r) => r.gameId === 'wuhuaguo', 'whg sync')));
  await sleep(150);
  check('五花果：每人 13 张', Object.values(a.room.game.counts).every((n) => n === 13));
  const whgLeader = a.room.game.leaderId;
  const whgHolder = [a, b, cc, d].find((c) => (c.room?.game?.hands?.[c.you] ?? []).some((card) => card.r === 3 && card.s === 1));
  check('五花果：红桃 3 持有者先手', !!whgHolder && whgHolder.you === whgLeader);
  check('五花果：先声明无花果', a.room.game.stage === 'declare');
  for (let i = 0; i < 10 && a.room.game.stage === 'declare'; i++) {
    const declarer = a.room.game.order[a.room.game.declareTurn];
    const cl = [a, b, cc, d].find((c) => c.you === declarer);
    await cl.act({ type: 'SKIP_DECLARE' });
    await sleep(300);
  }
  await a.waitRoom((r) => r.game.stage === 'play', 'whg play');
  check('五花果：声明完进入出牌', a.room.game.stage === 'play');
  const whgTurn = a.room.game.order[a.room.game.turn];
  const whgClient = [a, b, cc, d].find((c) => c.you === whgTurn);
  const whgHand = whgClient.room.game.hands[whgClient.you];
  const lowest = whgHand.slice().sort((x, y) => x.r - y.r)[0];
  await whgClient.act({ type: 'PLAY', cards: [`${lowest.r}_${lowest.s}`] });
  await a.waitRoom((r) => r.game.counts[whgTurn] === 12, 'whg play card');
  check('五花果：出单张后手牌减一', a.room.game.counts[whgTurn] === 12);
  const n4 = a.room.game.order.length;
  const expectedNext = a.room.game.order[(a.room.game.order.indexOf(whgTurn) - 1 + n4) % n4];
  check('五花果：逆时针轮到下家', a.room.game.order[a.room.game.turn] === expectedNext);

  for (let i = 0; i < 3; i++) {
    const pid = a.room.game.order[a.room.game.turn];
    const cl = [a, b, cc, d].find((c) => c.you === pid);
    await cl.act({ type: 'PASS' });
    await sleep(300);
  }
  await a.waitRoom((r) => r.game.lastPlay === null, 'whg new trick');
  check('五花果：三家都不要后重新开轮', a.room.game.lastPlay === null && a.room.game.order[a.room.game.turn] === whgTurn);

  // ---- 设置 / 无酒精
  await a.send({ t: 'settings', patch: { noAlcohol: true, intensity: 1 } });
  await a.waitRoom((r) => r.settings.noAlcohol === true, 'settings');
  check('房主可切换无酒精模式', a.room.settings.noAlcohol === true);
  await b.send({ t: 'settings', patch: { noAlcohol: false } });
  await sleep(300);
  check('非房主不能改设置', a.room.settings.noAlcohol === true);

  // ---- 人数校验
  a.send({ t: 'lobby' });
  await a.waitRoom((r) => r.phase === 'lobby', 'lobby');
  check('回大厅清空游戏', a.room.gameId === null);

  // ---- 机器人增删
  a.send({ t: 'addBot' });
  await a.waitRoom((r) => r.players.length === 5, 'add bot');
  const botId = a.room.players.find((p) => p.bot)?.id;
  await b.send({ t: 'kick', playerId: botId });
  await sleep(300);
  check('非房主不能移除机器人', a.room.players.some((p) => p.id === botId));
  a.send({ t: 'kick', playerId: botId });
  await a.waitRoom((r) => r.players.length === 4, 'kick bot');
  check('房主可以移除机器人', !a.room.players.some((p) => p.id === botId));

  // ---- 单人 + 机器人
  const e = makeClient('独狼');
  await e.ready;
  e.send({ t: 'create', name: e.name, lang: 'zh' });
  await e.waitFor((m) => m.t === 'joined', 'solo joined');
  e.send({ t: 'start', gameId: 'king' });
  await e.waitRoom((r) => r.gameId === 'king', 'solo king');
  check('单人开国王：自动补到 4 人', e.room.players.length === 4 && e.room.players.filter((p) => p.bot).length === 3);
  await e.act({ type: 'DRAW' });
  await e.waitRoom((r) => r.game && r.game.stage === 'order', 'solo king draw');
  const soloKing = e.room.game.kingId;
  if (soloKing === e.you) {
    await e.act({ type: 'ORDER', target: 1, cardId: 'pu01' });
  }
  await e.waitRoom((r) => r.game && r.game.stage === 'reveal', 'solo king bot order', 6000);
  check('机器人国王会自动下令', e.room.game.stage === 'reveal');

  e.send({ t: 'lobby' });
  await e.waitRoom((r) => r.phase === 'lobby', 'solo lobby');
  e.send({ t: 'start', gameId: 'countdown' });
  await e.waitRoom((r) => r.gameId === 'countdown', 'solo countdown');
  check('单人开定时炸弹：人数足够即可', e.room.players.length >= 3);
  const firstHolder = e.room.game.holder;
  await sleep(2500);
  const holderNow = e.room.players.find((p) => p.id === e.room.game.holder);
  const firstHolderPlayer = e.room.players.find((p) => p.id === firstHolder);
  check(
    '机器人拿到炸弹会自己传出去',
    firstHolderPlayer?.bot ? e.room.game.passes > 0 || e.room.game.exploded : holderNow !== undefined,
  );
  e.close();

  // ---- 机器人转完自动点「下一位」
  const f = makeClient('转盘测试');
  await f.ready;
  f.send({ t: 'create', name: f.name, lang: 'zh' });
  await f.waitFor((m) => m.t === 'joined', 'wheel solo joined');
  f.send({ t: 'start', gameId: 'wheel' });
  await f.waitRoom((r) => r.gameId === 'wheel', 'wheel solo start');
  await f.act({ type: 'SPIN' });
  await f.waitRoom((r) => r.game && r.game.result !== null, 'wheel solo result');
  if (f.room.game.segments[f.room.game.result] === 'pick' && !f.room.game.picked) {
    const other = f.room.players.find((p) => p.id !== f.you);
    await f.act({ type: 'PICK', playerId: other.id });
    await f.waitRoom((r) => r.game.picked, 'wheel solo pick');
  }
  await f.act({ type: 'NEXT' });
  await f.waitRoom((r) => r.game.turn === 1, 'wheel solo next');
  await f.waitRoom((r) => r.game.turn === 0 && r.game.result === null, 'bot advances turn', 15000);
  check('机器人转完会自动点下一位', f.room.game.turn === 0);
  f.close();

  // ---- 离开
  d.send({ t: 'leave' });
  await a.waitRoom((r) => r.players.length === 3, 'player leave');
  check('玩家离开后房间人数 -1', a.room.players.length === 3);

  for (const c of [a, b, cc, d]) c.close();

  const failed = results.filter((r) => !r.ok);
  console.log(`\n${results.length - failed.length}/${results.length} passed`);
  if (failed.length) {
    console.log('FAILED:', failed.map((f) => f.name).join(' | '));
    process.exit(1);
  }
  process.exit(0);
}

main().catch((e) => {
  console.error('SMOKE ERROR', e);
  process.exit(1);
});
