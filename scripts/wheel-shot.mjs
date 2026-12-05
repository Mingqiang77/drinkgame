// 转盘回合制 + 指定一人 截图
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
await sleep(1500);

await ev(`document.querySelectorAll('input')[0].focus()`);
await send('Input.insertText', { text: '阿强' });
await sleep(150);
await ev(`[...document.querySelectorAll('button')].find(b => b.textContent.includes('创建房间')).click()`);
await sleep(1200);

// 加一个真人玩家，避免全是机器人
const code = await ev(`(document.querySelector('.code-big')?.firstChild?.textContent ?? '').trim()`);
const page2 = await fetch(`http://127.0.0.1:9222/json/new?${encodeURIComponent(`http://localhost:5173/?code=${code}`)}`, { method: 'PUT' }).then((r) => r.json());
const ws2 = new WebSocket(page2.webSocketDebuggerUrl);
await new Promise((r) => ws2.on('open', r));
let id2 = 0;
const pending2 = new Map();
ws2.on('message', (d) => {
  const m = JSON.parse(d.toString());
  if (m.id && pending2.has(m.id)) {
    pending2.get(m.id)(m);
    pending2.delete(m.id);
  }
});
const send2 = (method, params = {}) =>
  new Promise((r) => {
    const i = ++id2;
    pending2.set(i, r);
    ws2.send(JSON.stringify({ id: i, method, params }));
  });
const ev2 = async (expr) => {
  const r = await send2('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  return r.result?.result?.value;
};
await send2('Runtime.enable');
await send2('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
await send2('Page.reload');
await sleep(1200);
await ev2('localStorage.clear(); sessionStorage.clear()');
await send2('Page.reload');
await sleep(1200);
await ev2(`document.querySelectorAll('input')[0].focus()`);
await send2('Input.insertText', { text: '小美' });
await sleep(120);
await ev2(`[...document.querySelectorAll('button')].find(b => b.textContent.includes('加入')).click()`);
await sleep(900);

await ev(`document.querySelectorAll('.game-tile')[0].click()`);
await sleep(1200);
await shot('60-wheel-turn');

const spinBtn = `(() => { const b=[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='转！'); return !!b && !b.disabled; })()`;
const clickSpin = `[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='转！').click()`;
const clickNext = `(() => { const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('下一位')); if (b) b.click(); })()`;

// 最多转 20 次，直到转到「指定一人」
let picked = false;
for (let i = 0; i < 20 && !picked; i++) {
  if (await ev(spinBtn)) await ev(clickSpin);
  else if (await ev2(spinBtn)) await ev2(clickSpin);
  else {
    await sleep(1500);
    continue;
  }
  await sleep(5200);
  if (i === 0) await shot('61-wheel-result');

  const pickOnA = await ev(`!!document.querySelector('.wheel-pick')`);
  const pickOnB = await ev2(`!!document.querySelector('.wheel-pick')`);
  if (pickOnA || pickOnB) {
    await shot('62-wheel-pick');
    if (pickOnA) await ev(`document.querySelector('.wheel-pick-item').click()`);
    else await ev2(`document.querySelector('.wheel-pick-item').click()`);
    await sleep(800);
    await shot('63-wheel-picked');
    console.log('picked:', await ev(`document.querySelector('.wheel-turn')?.textContent`));
    picked = true;
    break;
  }
  await ev(clickNext);
  await sleep(900);
}
console.log('pick reached:', picked);
console.log('turn text:', await ev(`document.querySelector('.wheel-turn')?.textContent`));

ws.close();
ws2.close();
process.exit(0);
