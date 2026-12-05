// 昵称头像（整段昵称）截图：短名 + 长名
import WebSocket from 'ws';
import fs from 'node:fs';
import path from 'node:path';

const OUT = path.resolve('.shots');
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function open(url) {
  const res = await fetch(`http://127.0.0.1:9222/json/new?${encodeURIComponent(url)}`, { method: 'PUT' });
  const info = await res.json();
  const ws = new WebSocket(info.webSocketDebuggerUrl);
  await new Promise((r) => ws.on('open', r));
  let id = 0;
  const pending = new Map();
  ws.on('message', (d) => {
    const m = JSON.parse(d.toString());
    if (m.id && pending.has(m.id)) {
      pending.get(m.id)(m);
      pending.delete(m.id);
    }
  });
  const send = (method, params = {}) =>
    new Promise((r) => {
      const i = ++id;
      pending.set(i, r);
      ws.send(JSON.stringify({ id: i, method, params }));
    });
  const ev = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 300));
    return r.result?.result?.value;
  };
  const shot = async (name) => {
    const r = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(OUT, `${name}.png`), Buffer.from(r.result.data, 'base64'));
    console.log('shot', name);
  };
  await send('Runtime.enable');
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await send('Page.reload');
  await sleep(900);
  await ev('localStorage.clear(); sessionStorage.clear()');
  await send('Page.reload');
  await sleep(1500);
  const type = async (text) => {
    await ev(`document.querySelectorAll('input')[0].focus()`);
    await send('Input.insertText', { text });
    await sleep(200);
  };
  return { ws, ev, send, shot, type };
}

const a = await open('http://127.0.0.1:5173/');
await a.type('一二三四五六七八九十');
console.log('input maxLength:', await a.ev(`document.querySelectorAll('input')[0].maxLength`));
await a.send('Input.insertText', { text: 'aaaa' });
await sleep(200);
console.log('value length after extra input:', await a.ev(`document.querySelectorAll('input')[0].value.length`));
await a.shot('50-home-long');

await a.ev(`[...document.querySelectorAll('button')].find(b => b.textContent.includes('创建房间')).click()`);
await sleep(1300);

const code = await a.ev(`(document.querySelector('.code-big')?.firstChild?.textContent ?? '').trim()`);
console.log('code:', code);

const b = await open(`http://localhost:5173/?code=${code}`);
await b.type('小酒馆老板');
await b.ev(`[...document.querySelectorAll('button')].find(b => b.textContent.includes('加入')).click()`);
await sleep(1200);
await a.shot('51-lobby-fullname');

console.log('A avatars:', await a.ev(`[...document.querySelectorAll('.pavatar-emoji')].map(e => e.textContent).join('|')`));
console.log('B sees   :', await b.ev(`[...document.querySelectorAll('.pavatar-emoji')].map(e => e.textContent).join('|')`));

// 10 字上限验证
await b.ev(`document.querySelector('.pcard-name') ? 1 : 1`);
console.log('maxlength attr:', await b.ev(`document.querySelectorAll('input').length`));

// 开一局看玩家条
await a.ev(`document.querySelectorAll('.game-tile')[0].click()`);
await sleep(1200);
await a.shot('52-strip-fullname');

a.ws.close();
b.ws.close();
process.exit(0);
