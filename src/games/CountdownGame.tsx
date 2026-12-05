import { useEffect, type CSSProperties } from 'react';
import { useI18n } from '../i18n';
import { PlayerStrip, useTick } from '../components';
import { sfx } from '../sfx';
import type { GP } from './types';
import type { CountdownState } from '../shared/games/countdown';

export default function CountdownGame({ api, room, state, you }: GP<CountdownState>) {
  const { t } = useI18n();
  useTick(80);
  const isHost = room.hostId === you;
  const holder = room.players.find((p) => p.id === state.holder);
  const isHolder = state.holder === you;
  const left = Math.max(0, state.deadline - api.serverNow());
  const total = Math.max(1, state.deadline - state.startedAt);
  const frac = Math.min(1, left / total);
  const seconds = (left / 1000).toFixed(1);

  useEffect(() => {
    if (state.exploded) sfx.boom();
  }, [state.exploded]);

  const urgent = left < 4000;

  return (
    <div className={`cd-wrap${urgent && !state.exploded ? ' urgent' : ''}`}>
      <PlayerStrip players={room.players} you={you} activeId={state.holder} />

      <div className="cd-core">
        <div className="cd-ring" style={{ '--frac': frac } as CSSProperties}>
          <div className={`cd-time${urgent ? ' red' : ''}`}>{state.exploded ? '💥' : seconds}</div>
          <div className="cd-unit">{state.exploded ? '' : 's'}</div>
        </div>
      </div>

      <div className={`cd-status${state.exploded ? ' boom' : ''}`}>
        {state.exploded
          ? t('countdown.boom', { name: holder?.name ?? '' })
          : t('countdown.holder', { name: holder?.name ?? '' })}
      </div>

      {state.exploded ? (
        isHost ? (
          <button className="btn btn-primary btn-xl" onClick={() => api.act({ type: 'RESET' })}>
            {t('countdown.restart')}
          </button>
        ) : null
      ) : isHolder ? (
        <button className="btn btn-primary btn-xl" onClick={() => api.act({ type: 'PASS' })}>
          {t('countdown.pass')} →
        </button>
      ) : (
        <div className="muted center small">{t('countdown.passes', { n: state.passes })}</div>
      )}
    </div>
  );
}
