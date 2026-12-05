import { useEffect, useState } from 'react';
import { useI18n } from '../i18n';
import { PlayerStrip } from '../components';
import { sfx } from '../sfx';
import { haptic } from '../celebrate';
import type { GP } from './types';
import type { NumberBombState } from '../shared/games/numberBomb';

export default function NumberBombGame({ api, room, state, you }: GP<NumberBombState>) {
  const { t } = useI18n();
  const [value, setValue] = useState('');
  const current = room.players[state.turn % room.players.length];
  const myTurn = current?.id === you && !state.loser;
  const isHost = room.hostId === you;

  const submit = () => {
    const n = Number(value);
    if (!Number.isInteger(n) || n <= state.min || n >= state.max) return;
    sfx.tap();
    api.act({ type: 'GUESS', n });
    setValue('');
  };

  useEffect(() => {
    if (state.loser) haptic([40, 60, 40]);
  }, [state.loser]);

  const range = state.max - state.min;

  return (
    <div className="bomb-wrap">
      <PlayerStrip players={room.players} you={you} activeId={current?.id} />

      <div className="bomb-panel panel">
        <div className="bomb-range-label">{t('bomb.left')}</div>
        <div className="bomb-range">
          <span className="bomb-min">{state.min}</span>
          <div className="bomb-bar">
            <div className="bomb-bar-fill" style={{ width: `${Math.max(6, (range / 99) * 100)}%` }} />
          </div>
          <span className="bomb-max">{state.max}</span>
        </div>

        {state.loser ? (
          <div className="bomb-hit pop">
            <div className="bomb-boom">💥</div>
            <div className="bomb-hit-text">{t('bomb.hit', { name: nameOf(room, state.loser), n: state.secret })}</div>
          </div>
        ) : (
          <div className="bomb-turn">
            <div className="label">{t('game.who')}</div>
            <div className="bomb-turn-name" style={{ color: current?.color }}>
              {current?.name}
              {current?.id === you ? ` (${t('game.you')})` : ''}
            </div>
          </div>
        )}

        {myTurn ? (
          <div className="bomb-input">
            <input
              className="input num-input"
              inputMode="numeric"
              value={value}
              onChange={(e) => setValue(e.target.value.replace(/\D/g, '').slice(0, 3))}
              onKeyDown={(e) => e.key === 'Enter' && submit()}
              placeholder={t('bomb.guess', { min: state.min, max: state.max })}
            />
            <button className="btn btn-primary" onClick={submit} disabled={!value}>
              {t('bomb.submit')}
            </button>
          </div>
        ) : (
          <div className="muted center small">
            {state.loser ? '' : t('game.waiting')}
          </div>
        )}
      </div>

      {state.history.length ? (
        <div className="history">
          {state.history.slice(-8).map((h, i) => (
            <span key={i} className="hist-chip">
              {nameOf(room, h.playerId)} · {h.n}
            </span>
          ))}
        </div>
      ) : null}

      {state.loser && isHost ? (
        <button className="btn btn-block" onClick={() => api.act({ type: 'RESET' })}>
          {t('bomb.reset')}
        </button>
      ) : null}
    </div>
  );
}

function nameOf(room: { players: { id: string; name: string }[] }, id: string) {
  return room.players.find((p) => p.id === id)?.name ?? '';
}
