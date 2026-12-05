import { useEffect, useState } from 'react';
import { useI18n } from '../i18n';
import { Avatar } from '../components';
import { cardText, PUNISH } from '../shared/content';
import { sfx } from '../sfx';
import { haptic } from '../celebrate';
import type { GP } from './types';
import type { KingState } from '../shared/games/king';

export default function KingGame({ api, room, state, you }: GP<KingState>) {
  const { t, lang } = useI18n();
  const isHost = room.hostId === you;
  const isKing = state.kingId === you;
  const king = room.players.find((p) => p.id === state.kingId);
  const maxNumber = room.players.length - 1;
  const [target, setTarget] = useState<number | null>(null);
  const [cardId, setCardId] = useState<string | null>(null);

  useEffect(() => {
    if (state.stage === 'reveal') haptic([20, 40, 20]);
  }, [state.stage]);

  const pool = PUNISH.filter((c) => c.level <= room.settings.intensity);
  const chosenCard = pool.find((c) => c.id === cardId) ?? null;

  const numbers = Array.from({ length: maxNumber }, (_, i) => i + 1);

  if (state.stage === 'draw') {
    return (
      <div className="king-wrap">
        <div className="king-hero">👑</div>
        <p className="center muted">{t('king.desc')}</p>
        {isHost ? (
          <button
            className="btn btn-primary btn-xl"
            onClick={() => {
              sfx.win();
              api.act({ type: 'DRAW' });
            }}
          >
            {t('king.draw')}
          </button>
        ) : (
          <p className="center muted small">{t('game.waiting')}</p>
        )}
      </div>
    );
  }

  if (state.stage === 'order') {
    return (
      <div className="king-wrap">
        <div className="king-banner">
          <Avatar player={king ?? room.players[0]} you={you} size={56} active />
          <div className="king-banner-text">{t('king.is', { name: king?.name ?? '' })}</div>
        </div>

        <div className="king-number">
          {isKing ? (
            <span className="king-you">{t('king.youAreKing')}</span>
          ) : state.numbers[you] !== undefined ? (
            <span className="king-you">{t('king.yourNumber', { n: state.numbers[you] })}</span>
          ) : null}
        </div>

        {isKing ? (
          <div className="panel king-order">
            <div className="label">{t('king.orderHint')}</div>
            <div className="king-chips">
              {numbers.map((n) => (
                <button key={n} className={`num-chip${target === n ? ' on' : ''}`} onClick={() => setTarget(n)}>
                  {n}
                </button>
              ))}
            </div>
            <div className="king-punish-list">
              {pool.map((c) => (
                <button
                  key={c.id}
                  className={`punish-chip lv${c.level}${cardId === c.id ? ' on' : ''}`}
                  onClick={() => setCardId(c.id)}
                >
                  {cardText(c, lang, room.settings.noAlcohol)}
                </button>
              ))}
            </div>
            <button
              className="btn btn-primary btn-block"
              disabled={target === null || cardId === null}
              onClick={() => {
                sfx.click();
                api.act({ type: 'ORDER', target, cardId });
              }}
            >
              {t('king.orderBtn')}
            </button>
          </div>
        ) : (
          <p className="center muted">{t('king.waitingOrder')}</p>
        )}
      </div>
    );
  }

  const orderCard = PUNISH.find((c) => c.id === state.order?.cardId);
  const victim = state.order ? Object.entries(state.numbers).find(([, n]) => n === state.order!.target)?.[0] : null;
  const victimPlayer = room.players.find((p) => p.id === victim);

  return (
    <div className="king-wrap">
      <div className="king-reveal pop">
        <div className="king-reveal-num">{state.order?.target}</div>
        <div className="king-reveal-text">{orderCard ? cardText(orderCard, lang, room.settings.noAlcohol) : ''}</div>
        <div className="divider">
          <span>{t('king.reveal')}</span>
        </div>
        {victimPlayer ? (
          <div className="king-victim">
            <Avatar player={victimPlayer} you={you} size={64} active />
            <div className="king-victim-name">{victimPlayer.name}</div>
            <div className="muted small">{t('king.execute')}</div>
          </div>
        ) : (
          <div className="muted center">?</div>
        )}
      </div>

      {isHost ? (
        <button className="btn btn-primary btn-block" onClick={() => api.act({ type: 'NEXT' })}>
          {t('king.next')}
        </button>
      ) : null}
    </div>
  );
}
