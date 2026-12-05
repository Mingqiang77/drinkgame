import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { WebSocketServer, WebSocket } from 'ws';
import { GAMES } from '../src/shared/games/index.ts';
import type {
  C2S,
  Effect,
  GameAction,
  GameId,
  LogEntry,
  Player,
  RoomBase,
  RoomSettings,
  S2C,
} from '../src/shared/types.ts';
import { colorOf, NAME_MAX, uid } from '../src/shared/rng.ts';
import { botStep } from '../src/shared/bots.ts';

const PORT = Number(process.env.PORT ?? 8787);
const MAX_PLAYERS = 12;

interface Room extends RoomBase {
  sockets: Map<string, WebSocket>;
  timers: Set<ReturnType<typeof setTimeout>>;
  botTimer?: ReturnType<typeof setTimeout>;
}

const BOT_NAMES = ['小酒', '阿呆', '干杯', '酒神', '杯子', '老K', '波波', '一口闷', '干饭', '阿飘'];

const rooms = new Map<string, Room>();
const sessions = new WeakMap<WebSocket, { code?: string; playerId?: string }>();

/* ------------------------------------------------------------------ utils */

function newCode(): string {
  for (let i = 0; i < 200; i++) {
    const code = String(1000 + Math.floor(Math.random() * 9000));
    if (!rooms.has(code)) return code;
  }
  return String(Date.now()).slice(-4);
}

function send(ws: WebSocket, msg: S2C) {
  if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(msg));
}

function cleanName(raw: unknown): string {
  const name = Array.from(String(raw ?? '').replace(/\s+/g, ' ').trim()).slice(0, NAME_MAX).join('');
  return name || '玩家';
}

function makeRoom(lang: RoomSettings['lang']): Room {
  return {
    code: newCode(),
    hostId: '',
    phase: 'lobby',
    players: [],
    settings: { intensity: 2, noAlcohol: false, lang },
    gameId: null,
    game: null,
    round: 0,
    log: [],
    stats: {},
    createdAt: Date.now(),
    now: Date.now(),
    sockets: new Map(),
    timers: new Set(),
  };
}

function addPlayer(room: Room, name: string, bot = false): Player {
  const player: Player = {
    id: uid(bot ? 'b' : 'p'),
    name,
    avatar: bot ? '🤖' : name,
    color: colorOf(name),
    connected: true,
    joinedAt: Date.now(),
    bot,
  };
  room.players.push(player);
  room.stats[player.id] = { sips: 0, losses: 0 };
  return player;
}

function addBot(room: Room): Player | null {
  if (room.players.length >= MAX_PLAYERS) return null;
  const used = new Set(room.players.map((p) => p.name));
  const name = BOT_NAMES.find((n) => !used.has(n)) ?? `机器人${room.players.length + 1}`;
  const bot = addPlayer(room, name, true);
  pushLog(room, { key: 'log.botJoin', params: { name } });
  return bot;
}

function view(room: Room, viewerId: string): RoomBase {
  const def = room.gameId ? GAMES[room.gameId] : null;
  const game = def && room.game ? def.view(room.game, viewerId, { players: room.players }) : null;
  return {
    code: room.code,
    hostId: room.hostId,
    phase: room.phase,
    players: room.players,
    settings: room.settings,
    gameId: room.gameId,
    game,
    round: room.round,
    log: room.log.slice(-12),
    stats: room.stats,
    createdAt: room.createdAt,
    now: Date.now(),
  };
}

function broadcast(room: Room) {
  for (const [playerId, ws] of room.sockets) {
    send(ws, { t: 'room', room: view(room, playerId), you: playerId });
  }
  scheduleBots(room);
}

/** 机器人补位：每次状态变化后，看看有没有轮到机器人 */
function scheduleBots(room: Room) {
  if (room.botTimer) {
    clearTimeout(room.botTimer);
    room.botTimer = undefined;
  }
  if (room.phase !== 'playing' || !room.game) return;
  const step = botStep(room);
  if (!step) return;
  room.botTimer = setTimeout(() => {
    room.botTimer = undefined;
    applyAction(room, step.action, step.botId);
    broadcast(room);
  }, step.delay);
}

function pushLog(room: Room, entry: Omit<LogEntry, 'id' | 'at'>) {
  room.log.push({ ...entry, id: uid('l'), at: Date.now() });
  if (room.log.length > 60) room.log.splice(0, room.log.length - 60);
}

function clearTimers(room: Room) {
  for (const t of room.timers) clearTimeout(t);
  room.timers.clear();
  if (room.botTimer) {
    clearTimeout(room.botTimer);
    room.botTimer = undefined;
  }
}

function schedule(room: Room, effect: Extract<Effect, { type: 'schedule' }>) {
  const delay = Math.max(0, effect.at - Date.now());
  const timer = setTimeout(() => {
    room.timers.delete(timer);
    applyAction(room, effect.action, 'system');
    broadcast(room);
  }, delay);
  room.timers.add(timer);
}

function runEffects(room: Room, effects: Effect[] = []) {
  for (const e of effects) {
    if (e.type === 'schedule') schedule(room, e);
    else if (e.type === 'stats') {
      const s = room.stats[e.playerId];
      if (s) {
        s.sips += e.sips ?? 0;
        s.losses += e.losses ?? 0;
      }
    } else if (e.type === 'log') {
      pushLog(room, { key: e.key, params: e.params });
    }
  }
}

function applyAction(room: Room, action: GameAction, playerId: string) {
  if (!room.gameId || !room.game) return;
  const def = GAMES[room.gameId];
  const res = def.reduce(room.game, action, {
    now: Date.now(),
    rng: Math.random,
    players: room.players,
    playerId,
    settings: room.settings,
  });
  if (!res) return;
  room.game = res.state;
  runEffects(room, res.effects);
}

function startGame(room: Room, gameId: GameId) {
  const def = GAMES[gameId];
  if (!def) return;
  clearTimers(room);
  room.gameId = gameId;
  room.phase = 'playing';
  room.round += 1;
  room.game = def.init({
    now: Date.now(),
    rng: Math.random,
    players: room.players,
    settings: room.settings,
  });
  runEffects(room, def.startEffects?.(room.game, { now: Date.now() }) ?? []);
}

/* ------------------------------------------------------------------ socket */

function handleJoin(ws: WebSocket, msg: Extract<C2S, { t: 'join' | 'create' }>) {
  const isCreate = msg.t === 'create';
  let room: Room | undefined;

  if (isCreate) {
    room = makeRoom(msg.lang === 'en' ? 'en' : 'zh');
    rooms.set(room.code, room);
  } else {
    room = rooms.get(String(msg.code ?? '').trim());
    if (!room) {
      send(ws, { t: 'err', msg: 'room-not-found' });
      return;
    }
  }

  const token = 'token' in msg ? msg.token : undefined;
  let player = token ? room.players.find((p) => p.id === token) : undefined;

  if (!player) {
    if (room.players.filter((p) => p.connected).length >= MAX_PLAYERS) {
      send(ws, { t: 'err', msg: 'room-full' });
      return;
    }
    player = addPlayer(room, cleanName(msg.name));
    if (!room.hostId) room.hostId = player.id;
    pushLog(room, { key: 'log.join', params: { name: player.name } });
  } else {
    player.connected = true;
    player.name = cleanName(msg.name) || player.name;
    if (!room.hostId || !room.players.some((p) => p.id === room!.hostId && p.connected)) {
      room.hostId = player.id;
    }
  }

  // drop previous socket for the same player (reconnect)
  const prev = room.sockets.get(player.id);
  if (prev && prev !== ws) {
    try {
      prev.close();
    } catch {
      /* noop */
    }
  }

  room.sockets.set(player.id, ws);
  sessions.set(ws, { code: room.code, playerId: player.id });
  send(ws, { t: 'joined', you: player.id, code: room.code });
  broadcast(room);
}

function handleMessage(ws: WebSocket, raw: string) {
  let msg: C2S;
  try {
    msg = JSON.parse(raw) as C2S;
  } catch {
    return;
  }
  if (!msg || typeof msg !== 'object') return;

  const sess = sessions.get(ws) ?? {};
  const room = sess.code ? rooms.get(sess.code) : undefined;

  if (msg.t === 'create' || msg.t === 'join') {
    handleJoin(ws, msg);
    return;
  }

  if (!room || !sess.playerId) {
    send(ws, { t: 'err', msg: 'not-in-room' });
    return;
  }
  const player = room.players.find((p) => p.id === sess.playerId);
  if (!player) return;
  const isHost = room.hostId === sess.playerId;

  switch (msg.t) {
    case 'start': {
      if (!isHost) return;
      const id = msg.gameId as GameId;
      if (!GAMES[id]) return;
      // 人不够就自动补机器人，一个人也能试玩
      const missing = GAMES[id].minPlayers - room.players.length;
      for (let i = 0; i < missing; i++) if (!addBot(room)) break;
      const n = room.players.length;
      if (n < GAMES[id].minPlayers || n > GAMES[id].maxPlayers) {
        send(ws, { t: 'err', msg: 'player-count' });
        return;
      }
      startGame(room, id);
      break;
    }
    case 'action': {
      const a = msg.a;
      if (!a || typeof a.type !== 'string') return;
      if (a.type === 'KICK' || a.type === 'RESET_ALL') return;
      applyAction(room, a, sess.playerId);
      break;
    }
    case 'lobby': {
      if (!isHost) return;
      clearTimers(room);
      room.phase = 'lobby';
      room.gameId = null;
      room.game = null;
      break;
    }
    case 'settings': {
      if (!isHost) return;
      const p = msg.patch ?? {};
      if (p.intensity === 1 || p.intensity === 2 || p.intensity === 3) room.settings.intensity = p.intensity;
      if (typeof p.noAlcohol === 'boolean') room.settings.noAlcohol = p.noAlcohol;
      break;
    }
    case 'rename': {
      player.name = cleanName(msg.name) || player.name;
      player.avatar = player.name;
      player.color = colorOf(player.name);
      break;
    }
    case 'addBot': {
      if (!isHost) return;
      addBot(room);
      break;
    }
    case 'kick': {
      if (!isHost || msg.playerId === room.hostId) return;
      // 只在大厅里移除，避免游戏进行中把状态弄乱
      if (room.phase !== 'lobby') return;
      const target = room.sockets.get(msg.playerId);
      room.players = room.players.filter((p) => p.id !== msg.playerId);
      delete room.stats[msg.playerId];
      room.sockets.delete(msg.playerId);
      if (target) {
        send(target, { t: 'left' });
        sessions.delete(target);
        target.close();
      }
      break;
    }
    case 'leave': {
      room.players = room.players.filter((p) => p.id !== player.id);
      room.sockets.delete(player.id);
      delete room.stats[player.id];
      if (room.hostId === player.id) {
        room.hostId = room.players[0]?.id ?? '';
      }
      sessions.delete(ws);
      send(ws, { t: 'left' });
      if (!room.players.length) {
        clearTimers(room);
        rooms.delete(room.code);
        return;
      }
      break;
    }
    default:
      return;
  }
  broadcast(room);
}

function handleClose(ws: WebSocket) {
  const sess = sessions.get(ws);
  sessions.delete(ws);
  if (!sess?.code) return;
  const room = rooms.get(sess.code);
  if (!room) return;
  const player = room.players.find((p) => p.id === sess.playerId);
  if (!player) return;
  if (room.sockets.get(player.id) === ws) room.sockets.delete(player.id);
  player.connected = false;
  if (room.hostId === player.id) {
    room.hostId = room.players.find((p) => p.connected && !p.bot)?.id ?? room.hostId;
  }
  broadcast(room);

  setTimeout(() => {
    const r = rooms.get(room.code);
    if (!r) return;
    const p = r.players.find((x) => x.id === player.id);
    if (!p || p.connected) return;
    r.players = r.players.filter((x) => x.id !== player.id);
    delete r.stats[player.id];
    if (r.hostId === player.id) r.hostId = r.players.find((x) => x.connected && !x.bot)?.id ?? '';
    if (!r.players.length) {
      clearTimers(r);
      rooms.delete(r.code);
    } else {
      broadcast(r);
    }
  }, 3 * 60 * 1000);
}

/* ------------------------------------------------------------------ http */

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
};

const distDir = path.resolve(process.cwd(), 'dist');

const server = http.createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost');

  if (url.pathname === '/api/health') {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ ok: true, rooms: rooms.size }));
    return;
  }

  let filePath = path.join(distDir, decodeURIComponent(url.pathname));
  if (!filePath.startsWith(distDir)) {
    res.writeHead(403);
    res.end('forbidden');
    return;
  }
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(distDir, 'index.html');
  }
  if (!fs.existsSync(filePath)) {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('dev 模式请访问 Vite 服务（npm run dev），或先 npm run build。');
    return;
  }
  res.writeHead(200, { 'content-type': MIME[path.extname(filePath)] ?? 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

const wss = new WebSocketServer({ server, path: '/ws' });

wss.on('connection', (ws) => {
  sessions.set(ws, {});
  ws.on('message', (data) => handleMessage(ws, data.toString()));
  ws.on('close', () => handleClose(ws));
  ws.on('error', () => handleClose(ws));
});

// heartbeat
setInterval(() => {
  for (const ws of wss.clients) {
    if (ws.readyState === WebSocket.OPEN) ws.ping();
  }
}, 30_000).unref();

server.listen(PORT, () => {
  console.log(`[drinkgame] ws+http listening on http://127.0.0.1:${PORT}`);
});
