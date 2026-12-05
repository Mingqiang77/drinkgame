import WebSocket from 'ws';

const CDP = 'http://127.0.0.1:9222';
const res = await fetch(`${CDP}/json/new?${encodeURIComponent('http://127.0.0.1:5173/')}`, { method: 'PUT' });
const page = await res.json();
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => ws.on('open', r));

let id = 0;
const pending = new Map();
const logs = [];
ws.on('message', (d) => {
  const m = JSON.parse(d.toString());
  if (m.id && pending.has(m.id)) {
    pending.get(m.id)(m);
    pending.delete(m.id);
  } else if (m.method === 'Runtime.consoleAPICalled') {
    logs.push(`[${m.params.type}] ` + m.params.args.map((a) => a.value ?? a.description ?? a.type).join(' '));
  } else if (m.method === 'Runtime.exceptionThrown') {
    logs.push('[exception] ' + (m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text));
  }
});
const send = (method, params = {}) =>
  new Promise((r) => {
    const i = ++id;
    pending.set(i, r);
    ws.send(JSON.stringify({ id: i, method, params }));
  });

await send('Runtime.enable');
await send('Log.enable');
await send('Page.enable');
await send('Page.reload', { ignoreCache: true });
await new Promise((r) => setTimeout(r, 2500));

const out = await send('Runtime.evaluate', {
  expression: `({
    title: document.title,
    rootLen: document.getElementById('root')?.innerHTML.length ?? -1,
    text: document.body.innerText.slice(0, 300),
    overlay: !!document.querySelector('vite-error-overlay'),
    scripts: [...document.querySelectorAll('script')].map(s => s.src)
  })`,
  returnByValue: true,
});
console.log(JSON.stringify(out.result.result.value, null, 2));
console.log('--- logs ---');
console.log(logs.join('\n') || '(none)');
ws.close();
process.exit(0);
