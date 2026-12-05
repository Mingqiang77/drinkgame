import { useEffect, useState } from 'react';
import { useI18n } from '../i18n';
import { Die, PlayerStrip } from '../components';
import { sfx } from '../sfx';
import { confetti, haptic } from '../celebrate';
import type { GP } from './types';
import { DICE_PER_PLAYER, type LiarState } from '../shared/games/liarsDice';

export default function LiarDiceGame({ api, room, state, you }: GP<LiarState>) {
  const { t } = useI18n();
  const players = room.players;
  const n = players.length;
  const current = players[state.turn % n];
  const isMyTurn = current?.id === you && state.stage === 'bidding';
  const total = n * DICE_PER_PLAYER;
  const myDice = state.dice[you] ?? [];
  const bid = state.bid;
  const isHost = room.hostId === you;

  const [count, setCount] = useState(2);
  const [face, setFace] = useState(3);

  // 轮到自己时给一个合法的起叫/加叫默认值
  useEffect(() => {
    if (state.stage !== 'bidding') return;
    if (!bid) {
      setCount(1);
      setFace(1 + Math.floor(Math.random() * 6));
      return;
    }
    if (bid.count < total) {
      setCount(bid.count + 1);
      setFace(bid.face);
    } else if (bid.face < 6) {
      setCount(bid.count);
      setFace(bid.face + 1);
    }
  }, [bid, state.round, state.stage, total]);

  const valid = bid
    ? count > bid.count || (count === bid.count && face > bid.face)
    : true;

  useEffect(() => {
    if (state.stage !== 'reveal') return;
    haptic([25, 45, 25]);
    confetti(80);
  }, [state.stage]);

  const call = () => {
    if (!valid) return;
    sfx.click();
    api.act({ type: 'BID', count, face });
  };

  const open = () => {
    sfx.tap();
    api.act({ type: 'CHALLENGE' });
  };

  const bidder = bid ? players.find((p) => p.id === bid.playerId) : null;
  const loser = state.reveal ? players.find((p) => p.id === state.reveal!.loser) : null;

  return (
    <div className="liar-wrap">
      <PlayerStrip players={players} you={you} activeId={state.stage === 'bidding' ? current?.id : null} />

      <div className="liar-bid panel">
        {bid && bidder ? (
          <>
            <div className="liar-bid-text">
              {t('liar.bidBy', { name: bidder.name, count: bid.count, face: bid.face })}
            </div>
            <div className="liar-bid-sub">{t('liar.total', { n: total })}</div>
          </>
        ) : (
          <>
            <div className="liar-bid-text muted">{t('liar.noBid')}</div>
            <div className="liar-bid-sub">{t('liar.total', { n: total })}</div>
          </>
        )}
      </div>

      {state.stage === 'bidding' ? (
        <>
          <div className="liar-mine">
            <div className="label">{t('liar.yourDice')}</div>
            <div className="liar-dice">
              {myDice.map((d, i) => (
                <Die key={`${state.round}-${i}`} value={d} size={46} />
              ))}
            </div>
          </div>

          {isMyTurn ? (
            <div className="panel liar-panel">
              <div className="liar-row">
                <span className="liar-row-label">{t('liar.count')}</span>
                <div className="stepper">
                  <button onClick={() => setCount((c) => Math.max(1, c - 1))}>−</button>
                  <span>{count}</span>
                  <button onClick={() => setCount((c) => Math.min(total, c + 1))}>＋</button>
                </div>
              </div>
              <div className="liar-row">
                <span className="liar-row-label">{t('liar.face')}</span>
                <div className="face-picker">
                  {[1, 2, 3, 4, 5, 6].map((f) => (
                    <button key={f} className={face === f ? 'on' : ''} onClick={() => setFace(f)}>
                      {f}
                    </button>
                  ))}
                </div>
              </div>
              <div className="liar-actions">
                <button className="btn btn-primary" onClick={call} disabled={!valid}>
                  {t('liar.call')}
                </button>
                {bid ? (
                  <button className="btn btn-open" onClick={open}>
                    {t('liar.open')}
                  </button>
                ) : null}
              </div>
              {bid ? <div className="liar-hint muted tiny">{t('liar.openHint')}</div> : null}
            </div>
          ) : (
            <div className="liar-wait">
              <div className="muted">{t('liar.turn', { name: current?.name ?? '' })}</div>
              <div className="liar-other-dice">
                {players
                  .filter((p) => p.id !== you)
                  .map((p) => (
                    <span key={p.id} className="liar-other">
                      🎲 × {DICE_PER_PLAYER}
                    </span>
                  ))}
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="liar-reveal pop">
          <div className={`liar-result ${state.reveal?.success ? 'win' : 'lose'}`}>
            {state.reveal?.success
              ? t('liar.openLose', { name: loser?.name ?? '' })
              : t('liar.openWin', { name: loser?.name ?? '' })}
          </div>
          <div className="muted small">
            {t('liar.actual', { n: state.reveal?.actual ?? 0, face: state.bid?.face ?? 0 })}
          </div>

          <div className="liar-showdown">
            {players.map((p) => (
              <div key={p.id} className={`liar-show-item${state.reveal?.loser === p.id ? ' loser' : ''}`}>
                <span className="liar-show-name">{p.name}</span>
                <div className="liar-show-dice">
                  {(state.dice[p.id] ?? []).map((d, i) => (
                    <Die key={i} value={d} size={26} />
                  ))}
                </div>
              </div>
            ))}
          </div>

          {isHost ? (
            <button className="btn btn-primary btn-block" onClick={() => api.act({ type: 'NEXT' })}>
              {t('liar.next')}
            </button>
          ) : (
            <div className="muted center small">{t('game.waiting')}</div>
          )}
        </div>
      )}
    </div>
  );
}
