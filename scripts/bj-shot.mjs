// 21 点截图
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
  await fetch(`http://127.0.0.1:9222/json/activate/${info.id}`);
  await sleep(500);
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
await send('Input.insertText', { text: '阿强' });
await sleep(150);
await ev(`[...document.querySelectorAll('button')].find(b => b.textContent.includes('创建房间')).click()`);
await sleep(1200);
await ev(`[...document.querySelectorAll('button')].find(b => b.textContent.includes('机器人')).click()`);
await sleep(600);

await ev(`document.querySelectorAll('.game-tile')[7].click()`);
await sleep(1200);
await shot('100-bj-play');

// 停牌，等机器人打完
const stand = `[...document.querySelectorAll('button')].find(x=>x.textContent.includes('停牌'))`;
if (await ev(`!!${stand}`)) await ev(`${stand}.click()`);
await sleep(1200);
if (await ev(`!!${stand}`)) await ev(`${stand}.click()`);
for (let i = 0; i < 12; i++) {
  if (await ev(`!!document.querySelector('.bj-results')`)) break;
  await sleep(700);
}
await shot('101-bj-reveal');
console.log('results:', await ev(`document.querySelectorAll('.bj-result-row').length`));

ws.close();
process.exit(0);
