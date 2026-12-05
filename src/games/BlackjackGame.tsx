import { useEffect } from 'react';
import { useI18n } from '../i18n';
import { PlayerStrip } from '../components';
import { sfx } from '../sfx';
import { haptic } from '../celebrate';
import type { GP } from './types';
import { handTotal, type BJCard, type BlackjackState } from '../shared/games/blackjack';

const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const SUITS = ['♠', '♥', '♣', '♦'];

function PlayingCard({ card, hidden }: { card?: BJCard; hidden?: boolean }) {
  if (hidden || !card) return <div className="playing-card back" />;
  const red = card.s === 1 || card.s === 3;
  return (
    <div className={`playing-card${red ? ' red' : ''}`}>
      <span className="pc-rank">{RANKS[card.r - 1]}</span>
      <span className="pc-suit">{SUITS[card.s]}</span>
    </div>
  );
}

export default function BlackjackGame({ api, room, state, you }: GP<BlackjackState>) {
  const { t } = useI18n();
  const reveal = state.stage === 'reveal';
  const myHand = state.hands[you] ?? [];
  const myTotal = handTotal(myHand);
  const currentId = state.order[state.turn];
  const current = room.players.find((p) => p.id === currentId);
  const isCurrent = !reveal && currentId === you && state.status[you] === 'playing';
  const isHost = room.hostId === you;

  useEffect(() => {
    if (reveal) haptic([25, 45, 25]);
  }, [reveal]);

  return (
    <div className="bj-wrap">
      <PlayerStrip players={room.players} you={you} activeId={reveal ? null : currentId} />

      <div className="bj-dealer panel">
        <div className="bj-label">
          <span>{t('bj.dealer')}</span>
          <span className="bj-total">{reveal ? t('bj.total', { n: state.dealerTotal }) : '?'}</span>
        </div>
        <div className="bj-cards">
          {reveal ? (
            state.dealer.map((c, i) => <PlayingCard key={i} card={c} />)
          ) : (
            <>
              <PlayingCard card={state.dealer[0]} />
              <PlayingCard hidden />
            </>
          )}
        </div>
      </div>

      <div className="bj-mine">
        <div className="bj-label">
          <span>{t('bj.yourHand')}</span>
          <span className={`bj-total${myTotal > 21 ? ' bust' : ''}`}>{t('bj.total', { n: myTotal })}</span>
        </div>
        <div className="bj-cards">
          {myHand.map((c, i) => (
            <PlayingCard key={i} card={c} />
          ))}
          {myTotal > 21 ? <div className="bj-bust-tag">{t('bj.bust')}</div> : null}
        </div>
      </div>

      {reveal ? (
        <div className="bj-results pop">
          <div className="bj-label">
            <span>{t('bj.reveal')}</span>
            {state.dealerBust ? <span className="bj-dealer-bust">{t('bj.dealerBust')}</span> : null}
          </div>
          {state.order.map((id) => {
            const p = room.players.find((x) => x.id === id);
            if (!p) return null;
            const res = state.results[id];
            if (!res) return null;
            return (
              <div key={id} className={`bj-result-row ${res}`}>
                <span className="bj-result-name">{p.name}</span>
                <span className="bj-result-total">{handTotal(state.hands[id] ?? [])}</span>
                <span className={`bj-tag ${res}`}>{t(`bj.${res}`)}</span>
              </div>
            );
          })}
          {isHost ? (
            <button className="btn btn-primary btn-block" onClick={() => api.act({ type: 'NEXT' })}>
              {t('bj.next')}
            </button>
          ) : (
            <div className="muted center small">{t('game.waiting')}</div>
          )}
        </div>
      ) : isCurrent ? (
        <div className="bj-actions">
          <button
            className="btn btn-primary"
            onClick={() => {
              sfx.tap();
              api.act({ type: 'HIT' });
            }}
          >
            {t('bj.hit')}
          </button>
          <button
            className="btn btn-ghost"
            onClick={() => {
              sfx.click();
              api.act({ type: 'STAND' });
            }}
          >
            {t('bj.stand')}
          </button>
        </div>
      ) : (
        <div className="waiting-box">
          <span className="waiting-pulse" />
          <span>{t('bj.waiting', { name: current?.name ?? '' })}</span>
        </div>
      )}
    </div>
  );
}
