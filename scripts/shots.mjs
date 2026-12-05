// 用 headless Edge + CDP 自动走一遍界面并截图
// 用法：先启动 msedge --headless=new --remote-debugging-port=9222，再 node scripts/shots.mjs
import WebSocket from 'ws';
import fs from 'node:fs';
import path from 'node:path';

const CDP = 'http://127.0.0.1:9222';
const OUT = path.resolve('.shots');
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function newPage(url) {
  const res = await fetch(`${CDP}/json/new?${encodeURIComponent(url)}`, { method: 'PUT' });
  if (!res.ok) throw new Error(`new page failed: ${res.status}`);
  return res.json();
}

function connect(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl, { maxPayload: 256 * 1024 * 1024 });
    const pending = new Map();
    let id = 0;
    ws.on('open', () => {
      const send = (method, params = {}) =>
        new Promise((res) => {
          const i = ++id;
          pending.set(i, res);
          ws.send(JSON.stringify({ id: i, method, params }));
        });
      resolve({ send, ws });
    });
    ws.on('message', (d) => {
      const m = JSON.parse(d.toString());
      if (m.id && pending.has(m.id)) {
        pending.get(m.id)(m);
        pending.delete(m.id);
      }
    });
    ws.on('error', reject);
  });
}

async function setup(pageInfo, width = 390, height = 844) {
  const p = await connect(pageInfo.webSocketDebuggerUrl);
  await p.send('Page.enable');
  await p.send('Runtime.enable');
  await p.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: true });
  await p.send('Page.reload', { ignoreCache: true });
  await sleep(900);
  await p.send('Runtime.evaluate', { expression: 'localStorage.clear()' });
  await p.send('Page.reload', { ignoreCache: true });
  await sleep(1600);
  return p;
}

async function ev(p, expr) {
  const r = await p.send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 300));
  return r.result?.result?.value;
}

async function waitFor(p, expr, label = expr, timeout = 5000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    if (await ev(p, expr)) return true;
    await sleep(150);
  }
  throw new Error(`waitFor timeout: ${label}`);
}

async function shot(p, name) {
  const r = await p.send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(OUT, `${name}.png`), Buffer.from(r.result.data, 'base64'));
  console.log('shot', name);
}

async function typeName(p, name) {
  await ev(p, `document.querySelectorAll('input')[0].focus()`);
  await p.send('Input.insertText', { text: name });
  await sleep(120);
}

const clickText = (text) => `(() => {
  const b = [...document.querySelectorAll('button')].find(x => x.textContent.includes(${JSON.stringify(text)}));
  if (!b) return false;
  b.click();
  return true;
})()`;

async function goLobby(p) {
  if (await ev(p, `!!document.querySelector('.gamehead')`)) {
    await ev(p, `document.querySelector('.gamehead .icon-btn')?.click()`);
  }
  await waitFor(p, `document.querySelectorAll('.game-tile').length === 8`, 'lobby tiles');
  await sleep(250);
}

async function startTile(p, index) {
  await waitFor(p, `document.querySelectorAll('.game-tile').length === 8`, 'lobby tiles');
  await ev(p, `document.querySelectorAll('.game-tile')[${index}].click()`);
  await waitFor(p, `!!document.querySelector('.gamehead')`, 'game view');
  await sleep(450);
}

function spawnBot(code, name) {
  const ws = new WebSocket('ws://127.0.0.1:8787/ws');
  return new Promise((resolve) => {
    ws.on('open', () => {
      ws.send(JSON.stringify({ t: 'join', code, name, lang: 'zh' }));
      resolve(ws);
    });
  });
}

async function main() {
  const a = await setup(await newPage('http://127.0.0.1:5173/'));
  await sleep(400);
  await shot(a, '01-home');

  await typeName(a, '阿强');
  await ev(a, clickText('创建房间'));
  await waitFor(a, `!!document.querySelector('.code-big')`, 'lobby');
  const code = await ev(a, `(document.querySelector('.code-big')?.firstChild?.textContent ?? '').trim()`);
  console.log('room code:', code);
  if (!/^\d{4}$/.test(code)) throw new Error('no room code');

  // 用不同 origin（localhost vs 127.0.0.1）隔离 localStorage，模拟两台手机
  const b = await setup(await newPage(`http://localhost:5173/?code=${code}`));
  await typeName(b, '小美');
  await ev(b, clickText('加入'));
  await sleep(900);
  await shot(a, '02-lobby');
  await shot(b, '03-lobby-player');

  // 转盘
  await startTile(a, 0);
  await shot(a, '04-wheel');
  await ev(a, clickText('转'));
  await sleep(5200);
  await shot(a, '05-wheel-result');

  // 骰子
  await goLobby(a);
  await startTile(a, 2);
  await ev(a, clickText('开摇'));
  await sleep(900);
  await shot(a, '06-dice');

  // 数字炸弹
  await goLobby(a);
  await startTile(a, 1);
  await shot(a, '07-bomb');

  // 真心话大冒险
  await goLobby(a);
  await startTile(a, 4);
  await shot(a, '08-tod');
  await ev(a, clickText('大冒险'));
  await sleep(700);
  await shot(b, '09-tod-card');

  // 加两个机器人，凑够 4 人，解锁国王/定时炸弹
  const botC = await spawnBot(code, '老王');
  const botD = await spawnBot(code, '大刘');
  await sleep(500);

  // 国王
  await goLobby(a);
  await startTile(a, 5);
  await shot(a, '10-king-draw');
  await ev(a, clickText('抽签'));
  await sleep(800);
  await shot(a, '11-king-order');

  // 定时炸弹
  await goLobby(a);
  await startTile(a, 3);
  await shot(a, '12-countdown');

  // 反应挑战
  await goLobby(a);
  await startTile(a, 6);
  await ev(a, clickText('开始'));
  await sleep(400);
  await shot(a, '13-reaction-wait');
  await sleep(5600);
  await shot(a, '14-reaction-go');

  // 我从未
  await goLobby(a);
  await startTile(a, 7);
  await sleep(300);
  await shot(a, '15-never');
  await ev(a, clickText('做过'));
  await ev(b, clickText('没做过'));
  await sleep(400);
  await ev(a, clickText('揭晓'));
  await sleep(700);
  await shot(a, '16-never-reveal');

  // 分享弹窗
  await goLobby(a);
  await ev(a, clickText('邀请'));
  await sleep(800);
  await shot(a, '17-share');

  botC.close();
  botD.close();
  a.ws.close();
  b.ws.close();
  console.log('done');
  process.exit(0);
}

main().catch((e) => {
  console.error('SHOTS ERROR', e);
  process.exit(1);
});
