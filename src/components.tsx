import { useEffect, useReducer, useRef, useState, type ReactNode } from 'react';
import QRCode from 'qrcode';
import type { Player, RoomBase } from './shared/types';
import type { RoomApi } from './net';
import { avatarFontSize } from './shared/rng';

/* ------------------------------------------------------------------ basics */

export function useTick(ms = 100) {
  const [, bump] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    const id = window.setInterval(bump, ms);
    return () => window.clearInterval(id);
  }, [ms]);
}

export function Avatar({
  player,
  you,
  size = 46,
  active = false,
  dim = false,
  badge,
}: {
  player: Player;
  you?: string;
  size?: number;
  active?: boolean;
  dim?: boolean;
  badge?: ReactNode;
}) {
  return (
    <div
      className={`pavatar${active ? ' active' : ''}`}
      style={{
        width: size,
        height: size,
        background: `radial-gradient(circle at 35% 25%, ${player.color}55, ${player.color}18)`,
        borderColor: active ? player.color : 'rgba(255,255,255,.12)',
        opacity: dim ? 0.4 : 1,
        fontSize: avatarFontSize(player.avatar, size),
      }}
      title={player.name}
    >
      <span className="pavatar-emoji">{player.avatar}</span>
      {badge ? <span className="pavatar-badge">{badge}</span> : null}
      {!player.connected ? <span className="pavatar-off" /> : null}
    </div>
  );
}

export function PlayerStrip({
  players,
  you,
  activeId,
  badgeFor,
  stat,
}: {
  players: Player[];
  you: string;
  activeId?: string | null;
  badgeFor?: (p: Player) => ReactNode;
  stat?: Record<string, { sips: number; losses: number }>;
}) {
  return (
    <div className="pstrip">
      {players.map((p) => (
        <div key={p.id} className={`pstrip-item${activeId === p.id ? ' active' : ''}`}>
          <Avatar player={p} you={you} size={46} active={activeId === p.id} badge={badgeFor?.(p)} />
          <span className="pstrip-name">
            {p.name}
            {p.id === you ? <i className="me-dot" /> : null}
          </span>
          {stat ? <span className="pstrip-stat">{stat[p.id]?.sips ?? 0}</span> : null}
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ overlays */

export function Sheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="backdrop" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-grip" />
        <button className="sheet-close" onClick={onClose} aria-label="close">
          ✕
        </button>
        {title ? <h3 className="sheet-title">{title}</h3> : null}
        <div className="sheet-body">{children}</div>
      </div>
    </div>
  );
}

export function Toast({ text, onDone }: { text: string | null; onDone: () => void }) {
  useEffect(() => {
    if (!text) return;
    const id = window.setTimeout(onDone, 2600);
    return () => window.clearTimeout(id);
  }, [text, onDone]);
  if (!text) return null;
  return <div className="toast">{text}</div>;
}

export function QRBox({ url }: { url: string }) {
  const [src, setSrc] = useState('');
  useEffect(() => {
    QRCode.toDataURL(url, { margin: 1, width: 260, color: { dark: '#0a0710', light: '#ffffff' } })
      .then(setSrc)
      .catch(() => setSrc(''));
  }, [url]);
  return (
    <div className="qrbox">
      {src ? <img src={src} alt="QR" /> : <div className="qr-skeleton" />}
      <div className="qr-url">{url}</div>
    </div>
  );
}

/* ------------------------------------------------------------------ game chrome */

export function GameHead({
  room,
  api,
  title,
  emoji,
  round,
  isHost,
  onRules,
  labels,
}: {
  room: RoomBase;
  api: RoomApi;
  title: string;
  emoji: string;
  round?: number;
  isHost: boolean;
  onRules: () => void;
  labels: { back: string; rules: string; round: string };
}) {
  return (
    <div className="gamehead">
      {isHost ? (
        <button className="icon-btn" onClick={() => api.lobby()} aria-label={labels.back}>
          ←
        </button>
      ) : (
        <span className="gamehead-spacer" />
      )}
      <div className="gamehead-title">
        <span className="gamehead-emoji">{emoji}</span>
        <span>{title}</span>
        {round ? <span className="gamehead-round">{labels.round.replace('{{n}}', String(round))}</span> : null}
      </div>
      <button className="icon-btn" onClick={onRules} aria-label={labels.rules}>
        ?
      </button>
    </div>
  );
}

export function Die({ value, size = 56 }: { value: number; size?: number }) {
  const faces: Record<number, number[]> = {
    1: [4],
    2: [0, 8],
    3: [0, 4, 8],
    4: [0, 2, 6, 8],
    5: [0, 2, 4, 6, 8],
    6: [0, 2, 3, 5, 6, 8],
  };
  const on = faces[value] ?? [];
  return (
    <div className="die" style={{ width: size, height: size }}>
      {Array.from({ length: 9 }, (_, i) => (
        <span key={i} className={`pip${on.includes(i) ? ' on' : ''}`} />
      ))}
    </div>
  );
}

export function Segmented<T extends string | number>({
  value,
  options,
  onChange,
  disabled,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  disabled?: boolean;
}) {
  return (
    <div className={`segmented${disabled ? ' disabled' : ''}`}>
      {options.map((o) => (
        <button
          key={String(o.value)}
          className={o.value === value ? 'on' : ''}
          onClick={() => !disabled && onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
