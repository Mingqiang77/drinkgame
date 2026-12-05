import { useEffect } from 'react';
import { useI18n } from '../i18n';
import { Avatar, Die } from '../components';
import { sfx } from '../sfx';
import { confetti, haptic } from '../celebrate';
import type { GP } from './types';
import type { DiceState } from '../shared/games/dice';

export default function DiceGame({ api, room, state, you }: GP<DiceState>) {
  const { t } = useI18n();
  const isHost = room.hostId === you;
  const rolled = state.stage === 'rolled';

  useEffect(() => {
    if (!rolled) return;
    haptic([20, 40, 20]);
    confetti(70);
  }, [rolled]);

  const roll = () => {
    sfx.spin();
    api.act({ type: 'ROLL' });
  };

  return (
    <div className="dice-wrap">
      <div className={`dice-grid${rolled ? ' rolled' : ''}`} key={state.round + (rolled ? 'r' : 'i')}>
        {room.players.map((p) => {
          const rolls = state.rolls[p.id] ?? [1, 1];
          const total = rolled ? rolls[0] + rolls[1] : null;
          const loser = rolled && state.losers.includes(p.id);
          return (
            <div key={p.id} className={`dice-cell${loser ? ' loser' : ''}${p.id === you ? ' me' : ''}`}>
              <Avatar player={p} you={you} size={38} />
              <span className="dice-name">{p.name}</span>
              <div className={`dice-pair${rolled ? ' tumble' : ''}`}>
                <Die value={rolls[0]} size={32} />
                <Die value={rolls[1]} size={32} />
              </div>
              <span className="dice-total">{total ?? '—'}</span>
              {loser ? <span className="dice-loser-tag">🍺</span> : null}
            </div>
          );
        })}
      </div>

      {rolled ? (
        <div className="result-panel pop">
          <div className="result-label">🍺</div>
          <div className="result-value">
            {state.losers.map((id) => room.players.find((p) => p.id === id)?.name).filter(Boolean).join(' & ')}
          </div>
          <div className="muted small">{t('dice.loser', { name: '' }).trim()}</div>
        </div>
      ) : null}

      <div className="dice-actions">
        {!rolled ? (
          <button className="btn btn-primary btn-xl" onClick={roll}>
            {t('dice.roll')}
          </button>
        ) : isHost ? (
          <button className="btn btn-primary btn-xl" onClick={() => api.act({ type: 'NEW_ROUND' })}>
            {t('dice.reroll')}
          </button>
        ) : (
          <div className="muted center small">{t('game.waiting')}</div>
        )}
      </div>
    </div>
  );
}
