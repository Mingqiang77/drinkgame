// 快速验证：同一浏览器两个标签页 = 两个玩家
import WebSocket from 'ws';

const CDP = 'http://127.0.0.1:9222';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function page(url) {
  const res = await fetch(`${CDP}/json/new?${encodeURIComponent(url)}`, { method: 'PUT' });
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
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    return r.result.result?.value;
  };
  await send('Runtime.enable');
  await send('Runtime.evaluate', { expression: 'localStorage.clear(); sessionStorage.clear()' });
  await send('Page.reload');
  await sleep(1500);
  return { ws, ev, send };
}

const typeName = async (p, name) => {
  await p.ev(`document.querySelectorAll('input')[0].focus()`);
  await p.send('Input.insertText', { text: name });
  await sleep(150);
};

const a = await page('http://127.0.0.1:5173/');
await typeName(a, '阿强');
await a.ev(`[...document.querySelectorAll('button')].find(b=>b.textContent.includes('创建房间')).click()`);
await sleep(900);
const code = await a.ev(`(document.querySelector('.code-big')?.firstChild?.textContent ?? '').trim()`);

const b = await page('http://127.0.0.1:5173/');
await typeName(b, '小美');
await b.ev(`document.querySelectorAll('input')[1].focus()`);
await b.send('Input.insertText', { text: code });
await sleep(200);
await b.ev(`[...document.querySelectorAll('button')].find(b=>b.textContent.includes('加入')).click()`);
await sleep(1000);

const countA = await a.ev(`document.querySelectorAll('.pcard').length`);
const nameB = await b.ev(`document.querySelector('.pcard-name')?.textContent`);
const youDiff = await a.ev(`JSON.stringify({a: localStorage.getItem('drinkgame.session.v1'), code: sessionStorage.getItem('drinkgame.tab.v1')})`);
console.log('lobby players on tab A:', countA);
console.log('tab B sees first player:', nameB);
console.log('tab A storage:', youDiff);
a.ws.close();
b.ws.close();
process.exit(countA === 2 ? 0 : 1);
