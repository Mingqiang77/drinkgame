import { useState } from 'react';
import { useI18n } from '../i18n';
import type { RoomApi } from '../net';
import { GAMES } from '../shared/games';
import { Avatar, QRBox, Segmented, Sheet } from '../components';
import { GAME_EMOJI, GAME_KEY, GAME_ORDER } from '../games/meta';
import { setSound, sfx } from '../sfx';
import type { GameId, Intensity } from '../shared/types';
import { RulesBody } from '../games/RulesBody';
import { RecapSheet } from '../Recap';

export default function Lobby({ api }: { api: RoomApi }) {
  const { t } = useI18n();
  const room = api.room!;
  const isHost = room.hostId === api.you;
  const [share, setShare] = useState(false);
  const [recap, setRecap] = useState(false);
  const [detail, setDetail] = useState<GameId | null>(null);
  const [copied, setCopied] = useState(false);
  const [sound, setSound] = useState(() => localStorage.getItem('drinkgame.sound') !== '0');

  const url = `${location.origin}${location.pathname}?code=${room.code}`;

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(room.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      setShare(true);
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      /* ignore */
    }
  };

  const toggleSound = () => {
    const next = !sound;
    setSound(next);
    if (next) sfx.click();
  };

  return (
    <div className="screen lobby">
      <header className="lobby-top">
        <div>
          <div className="label">{t('lobby.code')}</div>
          <button className="code-big" onClick={copyCode}>
            {room.code}
            <span className="code-copy">{copied ? '✓' : t('lobby.copy')}</span>
          </button>
        </div>
        <div className="lobby-actions">
          <button className="btn btn-sm" onClick={() => setShare(true)}>
            {t('lobby.share')}
          </button>
          <button className="icon-btn" onClick={api.leave} aria-label={t('lobby.leave')}>
            ✕
          </button>
        </div>
      </header>

      <div className="players-head">
        <span>
          {t('lobby.players')} · {room.players.length}
        </span>
        <div className="players-head-actions">
          <button
            className="chip-btn"
            onClick={() => {
              sfx.click();
              setRecap(true);
            }}
          >
            🏆 {t('lobby.recap')}
          </button>
          {isHost ? (
            <button
              className="chip-btn"
              onClick={() => {
                sfx.click();
                api.addBot();
              }}
            >
              {t('lobby.addBot')}
            </button>
          ) : (
            <span className="muted">{t('lobby.waiting')}</span>
          )}
        </div>
      </div>

      <div className="players-grid">
        {room.players.map((p) => (
          <div key={p.id} className={`pcard${p.id === api.you ? ' me' : ''}`}>
            <Avatar player={p} you={api.you} size={44} />
            <div className="pcard-text">
              <span className="pcard-name">{p.name}</span>
              {p.id === room.hostId ? <span className="pcard-role">{t('lobby.host')}</span> : null}
            </div>
            {isHost && p.bot ? (
              <button
                className="pcard-remove"
                aria-label={t('lobby.removeBot')}
                onClick={() => {
                  sfx.tap();
                  api.kick(p.id);
                }}
              >
                ✕
              </button>
            ) : null}
          </div>
        ))}
      </div>

      <div className="section-head">
        <h2>{t('lobby.choose')}</h2>
        <span className="muted small">{isHost ? t('lobby.botHint') : t('lobby.waiting')}</span>
      </div>

      {isHost ? (
        <button
          className="btn random-btn"
          onClick={() => {
            sfx.click();
            const pool = GAME_ORDER.filter((id) => canPlayCount(id, room.players.length));
            const pickId = pool[Math.floor(Math.random() * pool.length)];
            if (pickId) api.start(pickId);
          }}
        >
          🎲 {t('lobby.random')}
        </button>
      ) : null}

      <div className="game-grid">
        {GAME_ORDER.map((id) => {
          const def = GAMES[id];
          const key = GAME_KEY[id];
          const ok = canPlayCount(id, room.players.length);
          return (
            <div key={id} className={`game-tile-wrap${isHost ? '' : ' off'}`}>
              <button
                className="game-tile"
                disabled={!isHost}
                onClick={() => {
                  sfx.click();
                  api.start(id);
                }}
              >
                <span className="gt-emoji">{GAME_EMOJI[id]}</span>
                <span className="gt-title">{t(`${key}.title`)}</span>
                <span className="gt-desc">{t(`${key}.desc`)}</span>
                <span className="gt-meta">
                  {t('lobby.needPlayers', { min: def.minPlayers, max: def.maxPlayers })}
                  {!ok ? ` · ${t('lobby.botShort')}` : ''}
                </span>
              </button>
              <button className="gt-info" aria-label={t('rules.open')} onClick={() => setDetail(id)}>
                i
              </button>
            </div>
          );
        })}
      </div>

      <div className="settings panel">
        <div className="set-row">
          <span>{t('lobby.intensity')}</span>
          <Segmented<Intensity>
            value={room.settings.intensity}
            disabled={!isHost}
            onChange={(v) => api.settings({ intensity: v })}
            options={[
              { value: 1, label: t('lobby.intensity.1') },
              { value: 2, label: t('lobby.intensity.2') },
              { value: 3, label: t('lobby.intensity.3') },
            ]}
          />
        </div>
        <div className="set-row">
          <div>
            <span>{t('lobby.noAlcohol')}</span>
            <div className="muted tiny">{t('lobby.noAlcoholHint')}</div>
          </div>
          <button
            className={`switch${room.settings.noAlcohol ? ' on' : ''}`}
            disabled={!isHost}
            onClick={() => api.settings({ noAlcohol: !room.settings.noAlcohol })}
            aria-label={t('lobby.noAlcohol')}
          />
        </div>
        <div className="set-row">
          <span>{t('lobby.sound')}</span>
          <button className={`switch${sound ? ' on' : ''}`} onClick={toggleSound} aria-label={t('lobby.sound')} />
        </div>
      </div>

      <Sheet open={share} onClose={() => setShare(false)} title={t('lobby.scan')}>
        <QRBox url={url} />
        <p className="hint center">{t('lobby.code')} · {room.code}</p>
        <button className="btn btn-primary btn-block" onClick={copyLink}>
          {copied ? t('lobby.copied') : t('lobby.link')}
        </button>
      </Sheet>

      <RecapSheet open={recap} onClose={() => setRecap(false)} room={room} />

      <Sheet open={detail !== null} onClose={() => setDetail(null)} title={t('rules.open')}>
        {detail ? (
          <RulesBody
            gameId={detail}
            onStart={
              isHost
                ? () => {
                    const id = detail;
                    setDetail(null);
                    sfx.click();
                    api.start(id);
                  }
                : undefined
            }
          />
        ) : null}
      </Sheet>
    </div>
  );
}

function canPlayCount(id: (typeof GAME_ORDER)[number], n: number): boolean {
  const def = GAMES[id];
  return n >= def.minPlayers && n <= def.maxPlayers;
}
