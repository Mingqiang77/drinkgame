// 规则弹窗截图
import WebSocket from 'ws';
import fs from 'node:fs';
import path from 'node:path';

const OUT = path.resolve('.shots');
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const res = await fetch(`http://127.0.0.1:9222/json/new?${encodeURIComponent('http://127.0.0.1:5173/')}`, { method: 'PUT' });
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
await sleep(1600);

await ev(`document.querySelectorAll('input')[0].focus()`);
await send('Input.insertText', { text: '独狼' });
await sleep(150);
await ev(`[...document.querySelectorAll('button')].find(b => b.textContent.includes('创建房间')).click()`);
await sleep(1200);
await shot('30-lobby-info');

await ev(`document.querySelectorAll('.gt-info')[4].click()`);
await sleep(700);
await shot('31-rules-sheet');

await ev(`document.querySelector('.backdrop').click()`);
await sleep(400);

await ev(`document.querySelectorAll('.game-tile')[6].click()`);
await sleep(1200);
await ev(`[...document.querySelectorAll('.gamehead .icon-btn')].pop().click()`);
await sleep(700);
await shot('32-rules-ingame');

const scrolled = await ev(`(() => { const b = document.querySelector('.sheet'); if (!b) return null; b.scrollTop = b.scrollHeight; return b.scrollHeight; })()`);
await sleep(400);
await shot('33-rules-bottom');
console.log('sheet scrollHeight:', scrolled);

ws.close();
process.exit(0);
