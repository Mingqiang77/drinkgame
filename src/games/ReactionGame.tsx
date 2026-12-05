import { useEffect, useRef } from 'react';
import { useI18n } from '../i18n';
import { PlayerStrip } from '../components';
import { sfx } from '../sfx';
import { haptic } from '../celebrate';
import type { GP } from './types';
import type { ReactionState } from '../shared/games/reaction';

export default function ReactionGame({ api, room, state, you }: GP<ReactionState>) {
  const { t } = useI18n();
  const isHost = room.hostId === you;
  const goRef = useRef<number | null>(null);

  useEffect(() => {
    if (state.stage === 'go') {
      goRef.current = performance.now();
      sfx.go();
    } else {
      goRef.current = null;
    }
  }, [state.stage]);

  const tap = () => {
    if (state.stage === 'wait') {
      sfx.lose();
      api.act({ type: 'TAP', ms: 0 });
      return;
    }
    if (state.stage === 'go' && goRef.current !== null) {
      sfx.tap();
      api.act({ type: 'TAP', ms: Math.round(performance.now() - goRef.current) });
    }
  };

  useEffect(() => {
    if (state.stage === 'result') haptic([30, 50, 30]);
  }, [state.stage]);

  const stage = state.stage;

  return (
    <div className={`react-wrap stage-${stage}`}>
      <PlayerStrip
        players={room.players}
        you={you}
        activeId={state.loser}
        badgeFor={(p) => (state.falseStarts.includes(p.id) ? '🚫' : state.times[p.id] !== undefined ? '✅' : null)}
      />

      {stage === 'idle' ? (
        <div className="react-idle">
          <div className="react-icon">⚡</div>
          <p className="center muted">{t('reaction.desc')}</p>
          {isHost ? (
            <button className="btn btn-primary btn-xl" onClick={() => api.act({ type: 'START' })}>
              {t('reaction.start')}
            </button>
          ) : (
            <p className="center muted small">{t('game.waiting')}</p>
          )}
        </div>
      ) : null}

      {stage === 'wait' || stage === 'go' ? (
        <button className={`react-btn ${stage}`} onClick={tap}>
          <span>{stage === 'wait' ? t('reaction.wait') : t('reaction.go')}</span>
        </button>
      ) : null}

      {stage === 'wait' && state.falseStarts.length ? (
        <div className="react-false center small">
          {t('reaction.false', { name: room.players.find((p) => p.id === state.falseStarts[0])?.name ?? '' })}
        </div>
      ) : null}

      {stage === 'result' ? (
        <div className="react-result pop">
          <div className="react-loser">{t('reaction.slowest', { name: room.players.find((p) => p.id === state.loser)?.name ?? '—' })}</div>
          <ol className="react-times">
            {room.players
              .map((p) => ({ p, ms: state.times[p.id] }))
              .filter((x) => x.ms !== undefined)
              .sort((a, b) => (a.ms ?? 0) - (b.ms ?? 0))
              .map((x) => (
                <li key={x.p.id} className={x.p.id === state.loser ? 'loser' : ''}>
                  <span>{x.p.name}</span>
                  <span>{x.ms} ms</span>
                </li>
              ))}
          </ol>
          {isHost ? (
            <button className="btn btn-primary btn-block" onClick={() => api.act({ type: 'NEXT' })}>
              {t('reaction.again')}
            </button>
          ) : (
            <p className="center muted small">{t('game.waiting')}</p>
          )}
        </div>
      ) : null}

      {stage === 'go' && isHost ? (
        <button className="btn btn-ghost btn-sm" onClick={() => api.act({ type: 'END' })}>
          {t('game.next')}
        </button>
      ) : null}
    </div>
  );
}
