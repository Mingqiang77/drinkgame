import { useCallback, useEffect, useRef, useState } from 'react';
import type { C2S, GameAction, GameId, RoomBase, RoomSettings, S2C } from './shared/types';

const LS_KEY = 'drinkgame.session.v1';
const SS_KEY = 'drinkgame.tab.v1';

interface Stored {
  name?: string;
  token?: string;
  code?: string;
  lang?: string;
}

function read(storage: Storage, key: string): Stored {
  try {
    return JSON.parse(storage.getItem(key) ?? '{}');
  } catch {
    return {};
  }
}

/** 昵称/语言长期保存；房间身份按标签页保存，这样同一浏览器开两个标签页 = 两个玩家 */
function load(): Stored {
  return { ...read(localStorage, LS_KEY), ...read(sessionStorage, SS_KEY) };
}

function save(patch: Partial<Stored>) {
  try {
    const ls = read(localStorage, LS_KEY);
    const ss = read(sessionStorage, SS_KEY);
    for (const [k, v] of Object.entries(patch) as [keyof Stored, string | undefined][]) {
      if (k === 'token' || k === 'code') {
        if (v === undefined) delete ss[k];
        else ss[k] = v;
      } else {
        if (v === undefined) delete ls[k];
        else ls[k] = v;
      }
    }
    localStorage.setItem(LS_KEY, JSON.stringify(ls));
    sessionStorage.setItem(SS_KEY, JSON.stringify(ss));
  } catch {
    /* ignore */
  }
}

export type ConnStatus = 'connecting' | 'open' | 'closed';

export function useRoom() {
  const [room, setRoom] = useState<RoomBase | null>(null);
  const [you, setYou] = useState('');
  const [status, setStatus] = useState<ConnStatus>('connecting');
  const [error, setError] = useState<string | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const queueRef = useRef<C2S[]>([]);
  const wantRef = useRef<{ code: string; token: string } | null>(null);
  const offsetRef = useRef(0);

  const send = useCallback((msg: C2S) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(msg));
    else queueRef.current.push(msg);
  }, []);

  const connect = useCallback(() => {
    const proto = location.protocol === 'https:' ? 'wss' : 'ws';
    const ws = new WebSocket(`${proto}://${location.host}/ws`);
    wsRef.current = ws;
    setStatus('connecting');

    ws.onopen = () => {
      setStatus('open');
      const stored = load();
      if (stored.code && stored.token) {
        wantRef.current = { code: stored.code, token: stored.token };
        ws.send(
          JSON.stringify({ t: 'join', code: stored.code, name: stored.name ?? '', token: stored.token, lang: stored.lang ?? 'zh' }),
        );
      }
      for (const msg of queueRef.current) ws.send(JSON.stringify(msg));
      queueRef.current = [];
    };

    ws.onmessage = (ev) => {
      let msg: S2C;
      try {
        msg = JSON.parse(String(ev.data));
      } catch {
        return;
      }
      if (msg.t === 'joined') {
        setYou(msg.you);
        save({ token: msg.you, code: msg.code });
      } else if (msg.t === 'room') {
        offsetRef.current = msg.room.now - Date.now();
        setRoom(msg.room);
        setYou(msg.you);
        save({ code: msg.room.code, token: msg.you });
      } else if (msg.t === 'err') {
        setError(msg.msg);
        if (msg.msg === 'room-not-found' || msg.msg === 'room-full') {
          save({ code: undefined, token: undefined });
          wantRef.current = null;
        }
      } else if (msg.t === 'left') {
        setRoom(null);
        save({ code: undefined, token: undefined });
      }
    };

    ws.onclose = () => {
      setStatus('closed');
      wsRef.current = null;
      window.setTimeout(() => {
        if (!wsRef.current) connect();
      }, 1200);
    };

    ws.onerror = () => {
      try {
        ws.close();
      } catch {
        /* ignore */
      }
    };
  }, []);

  useEffect(() => {
    connect();
    return () => {
      wsRef.current?.close();
      wsRef.current = null;
    };
  }, [connect]);

  const create = useCallback(
    (name: string, lang: string) => {
      save({ name, lang });
      send({ t: 'create', name, lang: lang === 'en' ? 'en' : 'zh' });
    },
    [send],
  );

  const join = useCallback(
    (code: string, name: string, lang: string) => {
      save({ name, lang });
      send({ t: 'join', code, name, lang: lang === 'en' ? 'en' : 'zh' });
    },
    [send],
  );

  const start = useCallback((gameId: GameId) => send({ t: 'start', gameId }), [send]);
  const addBot = useCallback(() => send({ t: 'addBot' }), [send]);
  const kick = useCallback((playerId: string) => send({ t: 'kick', playerId }), [send]);
  const act = useCallback((a: GameAction) => send({ t: 'action', a }), [send]);
  const lobby = useCallback(() => send({ t: 'lobby' }), [send]);
  const settings = useCallback((patch: Partial<RoomSettings>) => send({ t: 'settings', patch }), [send]);
  const rename = useCallback((name: string) => send({ t: 'rename', name }), [send]);
  const leave = useCallback(() => {
    save({ code: undefined, token: undefined });
    send({ t: 'leave' });
    setRoom(null);
  }, [send]);

  const clearError = useCallback(() => setError(null), []);

  const serverNow = useCallback(() => Date.now() + offsetRef.current, []);

  return {
    room,
    you,
    status,
    error,
    serverNow,
    create,
    join,
    start,
    addBot,
    kick,
    act,
    lobby,
    settings,
    rename,
    leave,
    clearError,
  };
}

export type RoomApi = ReturnType<typeof useRoom>;
