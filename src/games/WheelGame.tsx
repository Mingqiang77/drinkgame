import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../i18n';
import { PlayerStrip } from '../components';
import { sfx } from '../sfx';
import { confetti, haptic } from '../celebrate';
import type { GP } from './types';
import type { WheelState } from '../shared/games/wheel';

const COLORS = [
  '#FF2E88',
  '#7C4DFF',
  '#38E8FF',
  '#FFB020',
  '#31D0AA',
  '#FF5E5B',
  '#B06BFF',
  '#FFD166',
  '#FF8FD2',
  '#5BFF9E',
  '#FF9F45',
  '#6FA8FF',
];

const SEG_EMOJI: Record<string, string> = {
  sip: '🍺',
  half: '🍷',
  shot: '🥃',
  double: '🍹',
  triple: '🍻',
  all: '🥂',
  all2: '🎉',
  opposite: '🤝',
  prev: '⏮️',
  next: '⏭️',
  fast: '⏱️',
  lastHand: '✋',
  eyesClosed: '😌',
  stand: '🧍',
  freeze: '🧊',
  clap: '👏',
  water: '💧',
  squat: '🏋️',
  refill: '🍾',
  pick: '👉',
  immune: '🛡️',
};

function gradient(n: number): string {
  const step = 360 / n;
  const stops = Array.from({ length: n }, (_, i) => `${COLORS[i % COLORS.length]} ${i * step}deg ${(i + 1) * step}deg`);
  return `conic-gradient(from 0deg, ${stops.join(', ')})`;
}

export default function WheelGame({ api, room, state, you }: GP<WheelState>) {
  const { t } = useI18n();
  const [spinning, setSpinning] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const lastNonce = useRef(state.nonce);

  const players = room.players;
  const current = players[state.turn % players.length];
  const isCurrent = current?.id === you;
  const seg = state.result !== null ? state.segments[state.result] : null;
  const picked = state.picked ? players.find((p) => p.id === state.picked) : null;
  const awaitingPick = seg === 'pick' && !state.picked;
  const reveal = showResult && seg !== null;
  const dense = state.segments.length > 14;

  useEffect(() => {
    if (state.nonce === lastNonce.current) return;
    lastNonce.current = state.nonce;
    setSpinning(true);
    setShowResult(false);
    sfx.spin();
    const id = window.setTimeout(() => {
      setSpinning(false);
      setShowResult(true);
      sfx.win();
      haptic(25);
      confetti(55);
    }, 4400);
    return () => window.clearTimeout(id);
  }, [state.nonce]);

  useEffect(() => {
    if (state.result === null) {
      setShowResult(false);
      setSpinning(false);
    }
  }, [state.result]);

  const spin = () => {
    if (!isCurrent || state.result !== null) return;
    api.act({ type: 'SPIN' });
  };

  const whoText = () => {
    if (!seg) return '';
    if (seg === 'all') return t('wheel.all');
    if (seg === 'next') {
      const nextP = players[(state.turn + 1) % players.length];
      return t('wheel.nextIs', { target: nextP?.name ?? '' });
    }
    if (seg === 'pick') return picked ? t('wheel.pickResult', { from: current?.name ?? '', to: picked.name }) : '';
    return t('wheel.whoDo', { name: current?.name ?? '', action: t(`seg.${seg}`) });
  };

  return (
    <div className="wheel-wrap">
      <PlayerStrip players={players} you={you} activeId={current?.id} />

      <div className={`wheel-turn${reveal ? ' reveal' : ''}`}>
        {reveal
          ? whoText()
          : spinning
            ? t('wheel.spinning')
            : t('wheel.turn', { name: current?.name ?? '' })}
      </div>

      <div className="wheel-stage">
        <div className="wheel-pointer" />
        <div
          className={`wheel${spinning ? ' spinning' : ''}${dense ? ' dense' : ''}`}
          style={{
            background: gradient(state.segments.length),
            transform: `rotate(${state.rotation}deg)`,
          }}
        >
          {state.segments.map((s, i) => (
            <div
              className="wheel-seg"
              key={i}
              style={{ transform: `rotate(${(i * 360) / state.segments.length + 180 / state.segments.length}deg)` }}
            >
              <span className="wheel-emoji">{SEG_EMOJI[s]}</span>
            </div>
          ))}
          <div className="wheel-hub">🍻</div>
        </div>
      </div>

      <div className={`wheel-legend${dense ? ' dense' : ''}`}>
        {state.segments.map((s, i) => (
          <span key={i}>
            <i style={{ background: COLORS[i % COLORS.length] }} />
            {t(`seg.${s}`)}
          </span>
        ))}
      </div>

      {reveal && seg ? (
        <div className="result-panel pop">
          <div className="result-label">{t('wheel.result')}</div>
          <div className={`result-value seg-${seg}`}>{t(`seg.${seg}`)}</div>
        </div>
      ) : null}

      {reveal && awaitingPick && isCurrent ? (
        <div className="wheel-pick">
          <div className="label">{t('wheel.pickHint')}</div>
          <div className="wheel-pick-list">
            {players
              .filter((p) => p.id !== current?.id)
              .map((p) => (
                <button key={p.id} className="wheel-pick-item" onClick={() => api.act({ type: 'PICK', playerId: p.id })}>
                  <span className="wheel-pick-dot" style={{ background: p.color }} />
                  {p.name}
                </button>
              ))}
          </div>
        </div>
      ) : null}

      <div className="wheel-actions">
        {state.result === null ? (
          isCurrent ? (
            <button className="btn btn-primary btn-xl" onClick={spin} disabled={spinning}>
              {spinning ? t('wheel.spinning') : t('wheel.spin')}
            </button>
          ) : !current?.connected ? (
            <button className="btn btn-block" onClick={() => api.act({ type: 'NEXT' })}>
              {t('wheel.skip')}
            </button>
          ) : (
            <Waiting text={t('wheel.waitingFor', { name: current?.name ?? '' })} />
          )
        ) : awaitingPick ? (
          isCurrent ? null : <Waiting text={t('wheel.waitingPick', { name: current?.name ?? '' })} />
        ) : isCurrent || !current?.connected ? (
          <button className="btn btn-primary btn-xl" onClick={() => api.act({ type: 'NEXT' })}>
            {t('wheel.next')}
          </button>
        ) : (
          <Waiting text={t('wheel.waitingNext', { name: current?.name ?? '' })} />
        )}
      </div>
    </div>
  );
}

function Waiting({ text }: { text: string }) {
  return (
    <div className="waiting-box">
      <span className="waiting-pulse" />
      <span>{text}</span>
    </div>
  );
}
