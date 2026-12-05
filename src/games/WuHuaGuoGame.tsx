import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { useI18n } from '../i18n';
import { PlayerStrip } from '../components';
import { sfx } from '../sfx';
import { haptic } from '../celebrate';
import type { GP } from './types';
import {
  canBeat,
  cardId,
  cardRank,
  detectSpecial,
  parseCombo,
  suitChar,
  type Card,
  type Combo,
  type SpecialKind,
  type WuState,
} from '../shared/games/wuhuaguo';

const SPECIALS: SpecialKind[] = ['four3', 'four2', 'sixPairs', 'bigStraight', 'lowOnly'];

function WCard({
  card,
  selected,
  onClick,
  mini,
}: {
  card: Card;
  selected?: boolean;
  onClick?: () => void;
  mini?: boolean;
}) {
  const red = card.s === 1 || card.s === 3;
  const cls = `wg-card${red ? ' red' : ''}${selected ? ' sel' : ''}${mini ? ' mini' : ''}`;
  const body = (
    <>
      <span className="wg-rank">{cardRank(card.r)}</span>
      <span className="wg-suit">{suitChar(card.s)}</span>
    </>
  );
  return onClick ? (
    <button className={cls} onClick={onClick} type="button">
      {body}
    </button>
  ) : (
    <div className={cls}>{body}</div>
  );
}

function ComboLabel({ combo, t }: { combo: Combo; t: (k: string, p?: Record<string, string | number>) => string }) {
  return <>{t(`whg.combo.${combo.type}`)}</>;
}

export default function WuHuaGuoGame({ api, room, state, you }: GP<WuState>) {
  const { t } = useI18n();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [dealing, setDealing] = useState(true);
  const [nope, setNope] = useState(false);

  useEffect(() => {
    setDealing(true);
    const id = window.setTimeout(() => setDealing(false), 1650);
    return () => window.clearTimeout(id);
  }, [state.round]);

  const dealCards = useMemo(
    () =>
      Array.from({ length: 16 }, (_, i) => {
        const seat = i % 4;
        const pos = [
          [-108, -126],
          [108, -126],
          [-108, 126],
          [108, 126],
        ][seat];
        return { x: pos[0], y: pos[1], r: (seat < 2 ? -7 : 7) + (i % 3) * 3, d: i * 45 };
      }),
    [],
  );

  const hand = state.hands[you] ?? [];
  const currentId = state.stage === 'declare' ? state.order[state.declareTurn] : state.order[state.turn];
  const current = room.players.find((p) => p.id === currentId);
  const isMyDeclare = state.stage === 'declare' && currentId === you;
  const isMyTurn = state.stage === 'play' && currentId === you;
  const isHost = room.hostId === you;
  const special = detectSpecial(hand);
  const total = state.order.length;

  const selCards = hand.filter((c) => selected.has(cardId(c)));
  const combo = parseCombo(selCards);
  const lastCombo = state.lastPlay && state.lastPlay.playerId !== currentId ? state.lastPlay.combo : null;
  const valid = !!combo && (lastCombo ? canBeat(combo, lastCombo) : true) && isMyTurn;

  useEffect(() => {
    setSelected(new Set());
  }, [state.lastPlay, state.turn, state.stage, hand.length]);

  useEffect(() => {
    if (state.stage === 'finished') haptic([30, 50, 30]);
  }, [state.stage]);

  const toggle = (id: string) => {
    if (!isMyTurn) return;
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    sfx.tap();
    setSelected(next);
  };

  const opponents = state.order.filter((id) => id !== you);
  const leader = room.players.find((p) => p.id === state.leaderId);
  const leaderIsMe = state.leaderId === you;
  const showLeadBanner = state.stage !== 'finished' && !state.firstPlayed;
  const leadText = leaderIsMe
    ? state.round === 1
      ? t('whg.firstLeadYou')
      : t('whg.nextLeadYou')
    : state.round === 1
      ? t('whg.firstLeadOther', { name: leader?.name ?? '' })
      : t('whg.nextLeadOther', { name: leader?.name ?? '' });

  const declare = () => {
    if (!special) {
      setNope(true);
      window.setTimeout(() => setNope(false), 1800);
      return;
    }
    sfx.win();
    api.act({ type: 'DECLARE' });
  };

  return (
    <div className="wg-wrap">
      {dealing ? (
        <div className="wg-deal">
          <div className="wg-deal-title">{t('whg.dealing')}</div>
          <div className="wg-deal-stack">
            {dealCards.map((c, i) => (
              <span
                key={i}
                className="wg-deal-card"
                style={
                  {
                    '--x': `${c.x}px`,
                    '--y': `${c.y}px`,
                    '--r': `${c.r}deg`,
                    animationDelay: `${c.d}ms`,
                  } as CSSProperties
                }
              />
            ))}
            <span className="wg-deal-deck" />
          </div>
        </div>
      ) : null}

      <PlayerStrip players={room.players} you={you} activeId={state.stage === 'finished' ? null : currentId} />

      {showLeadBanner ? (
        <div className="wg-first">
          <span className="wg-first-icon">{state.round === 1 ? '♥3' : '👑'}</span>
          <span>{leadText}</span>
        </div>
      ) : null}

      {state.stage === 'declare' && !dealing ? (
        <div className="wg-declare panel">
          <div className="label">{t('whg.declareTitle')}</div>
          <p className="wg-declare-intro">{t('whg.declareIntro')}</p>
          <div className="wg-specials">
            {SPECIALS.map((k) => (
              <span key={k}>{t(`whg.special.${k}`)}</span>
            ))}
          </div>
          <div className="wg-declare-text">
            {t('whg.declareHint', { name: current?.name ?? '' })}
            <span className="wg-progress">{t('whg.declareProgress', { n: state.declaresDone, total })}</span>
          </div>
          {special ? <div className="wg-special">🍇 {t('whg.hasSpecial', { kind: t(`whg.special.${special}`) })}</div> : null}
        </div>
      ) : null}

      {state.stage !== 'finished' ? (
        <div className="wg-hand">
          {hand.map((c) => (
            <WCard
              key={cardId(c)}
              card={c}
              selected={selected.has(cardId(c))}
              onClick={state.stage === 'play' ? () => toggle(cardId(c)) : undefined}
            />
          ))}
        </div>
      ) : null}

      {state.stage === 'declare' && !dealing ? (
        isMyDeclare ? (
          <>
            <div className="wg-actions">
              <button className="btn btn-primary" onClick={declare}>
                {t('whg.yes')}
              </button>
              <button
                className="btn btn-ghost"
                onClick={() => {
                  sfx.click();
                  api.act({ type: 'SKIP_DECLARE' });
                }}
              >
                {t('whg.noSpecial')}
              </button>
            </div>
            {nope ? <div className="wg-hint wg-nope">{t('whg.notHave')}</div> : null}
          </>
        ) : (
          <div className="wg-hint">{t('whg.declareWaiting', { name: current?.name ?? '' })}</div>
        )
      ) : null}

      {state.stage === 'play' ? (
        <>
          <div className="wg-opps">
            {opponents.map((id) => {
              const p = room.players.find((x) => x.id === id);
              if (!p) return null;
              return (
                <span key={id} className={`wg-opp${currentId === id ? ' active' : ''}`}>
                  {p.name}
                  <i>{t('whg.cardsLeft', { n: state.counts?.[id] ?? state.hands[id]?.length ?? 0 })}</i>
                </span>
              );
            })}
          </div>

          <div className="wg-table">
            {state.lastPlay ? (
              <>
                <div className="label">
                  {room.players.find((p) => p.id === state.lastPlay!.playerId)?.name}
                  <span className="wg-combo">
                    <ComboLabel combo={state.lastPlay.combo} t={t} />
                  </span>
                </div>
                <div className="wg-last">
                  {state.lastPlay.cards.map((c, i) => (
                    <WCard key={`${cardId(c)}-${i}`} card={c} mini />
                  ))}
                </div>
              </>
            ) : (
              <div className="label">{t('whg.newTrick', { name: current?.name ?? '' })}</div>
            )}
          </div>

          <div className="wg-hint">
            {isMyTurn
              ? selected.size
                ? combo
                  ? lastCombo && !canBeat(combo, lastCombo)
                    ? t('whg.cannotBeat')
                    : `${t(`whg.combo.${combo.type}`)} · ${t('whg.selected', { n: selected.size })}`
                  : t('whg.invalid')
                : t('whg.yourTurn')
              : t('whg.turn', { name: current?.name ?? '' })}
          </div>

          {isMyTurn ? (
            <div className="wg-actions">
              <button
                className="btn btn-primary"
                disabled={!valid}
                onClick={() => {
                  sfx.click();
                  api.act({ type: 'PLAY', cards: [...selected] });
                  setSelected(new Set());
                }}
              >
                {t('whg.play')}
              </button>
              <button
                className="btn btn-ghost"
                disabled={!lastCombo}
                onClick={() => {
                  sfx.tap();
                  api.act({ type: 'PASS' });
                }}
              >
                {t('whg.pass')}
              </button>
            </div>
          ) : null}
        </>
      ) : null}

      {state.stage === 'finished' ? (
        <div className="wg-done pop">
          <div className="wg-winner">
            {state.special
              ? t('whg.specialWin', {
                  name: room.players.find((p) => p.id === state.winner)?.name ?? '',
                })
              : t('whg.finished', { name: room.players.find((p) => p.id === state.winner)?.name ?? '' })}
          </div>
          {state.special ? (
            <>
              <div className="wg-special">{t(`whg.special.${state.special}`)}</div>
              <div className="muted center small">{t('whg.specialOthers')}</div>
            </>
          ) : null}
          <div className="wg-losers">
            {state.losers.map((l) => (
              <div key={l.playerId} className="wg-loser">
                <span>{room.players.find((p) => p.id === l.playerId)?.name}</span>
                <span className="muted tiny">{t('whg.cardsLeft', { n: l.cardsLeft })}</span>
              </div>
            ))}
          </div>
          {isHost ? (
            <button className="btn btn-primary btn-block" onClick={() => api.act({ type: 'NEXT' })}>
              {t('whg.next')}
            </button>
          ) : (
            <div className="muted center small">{t('game.waiting')}</div>
          )}
        </div>
      ) : null}
    </div>
  );
}
