// 转盘等待状态截图：非当前玩家看到「等待转动」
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
  return { ws, ev, send, shot };
}

const a = await open('http://127.0.0.1:5173/');
await a.ev(`document.querySelectorAll('input')[0].focus()`);
await a.send('Input.insertText', { text: '阿强' });
await sleep(150);
await a.ev(`[...document.querySelectorAll('button')].find(b => b.textContent.includes('创建房间')).click()`);
await sleep(1200);
const code = await a.ev(`(document.querySelector('.code-big')?.firstChild?.textContent ?? '').trim()`);

const b = await open(`http://localhost:5173/?code=${code}`);
await b.ev(`document.querySelectorAll('input')[0].focus()`);
await b.send('Input.insertText', { text: '小美' });
await sleep(150);
await b.ev(`[...document.querySelectorAll('button')].find(b => b.textContent.includes('加入')).click()`);
await sleep(1000);

await a.ev(`document.querySelectorAll('.game-tile')[0].click()`);
await sleep(1000);

// 阿强转
await a.ev(`[...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='转！').click()`);
await sleep(5200);
await b.shot('70-wait-next');
console.log('B 看到的按钮:', await b.ev(`[...document.querySelectorAll('button')].map(b=>b.textContent.trim()).filter(Boolean).join('|')`));

// 阿强点下一位
await a.ev(`[...document.querySelectorAll('button')].find(x=>x.textContent.includes('下一位')).click()`);
await sleep(1000);
await a.shot('71-wait-turn');
await b.shot('72-my-turn');
console.log('A 等待文案:', await a.ev(`document.querySelector('.waiting-box')?.textContent`));
console.log('B 能转:', await b.ev(`!![...document.querySelectorAll('button')].find(x=>x.textContent.trim()==='转！')`));

a.ws.close();
b.ws.close();
process.exit(0);
