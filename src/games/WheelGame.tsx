import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../i18n';
import { sfx } from '../sfx';
import type { GP } from './types';
import type { WheelState } from '../shared/games/wheel';

const COLORS = ['#FF2E88', '#7C4DFF', '#38E8FF', '#FFB020', '#31D0AA', '#FF5E5B', '#B06BFF', '#FFD166'];

const SEG_EMOJI: Record<string, string> = {
  sip: '🍺',
  truth: '💬',
  half: '🍷',
  pick: '👉',
  dare: '🎭',
  all: '🥂',
  shot: '🥃',
  immune: '🛡️',
};

function gradient(n: number): string {
  const step = 360 / n;
  const stops = Array.from({ length: n }, (_, i) => `${COLORS[i % COLORS.length]} ${i * step}deg ${(i + 1) * step}deg`);
  return `conic-gradient(from 0deg, ${stops.join(', ')})`;
}

export default function WheelGame({ api, state }: GP<WheelState>) {
  const { t } = useI18n();
  const [spinning, setSpinning] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const lastNonce = useRef(state.nonce);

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
    }, 4400);
    return () => window.clearTimeout(id);
  }, [state.nonce]);

  const spin = () => {
    if (spinning) return;
    api.act({ type: 'SPIN' });
  };

  const seg = state.result !== null ? state.segments[state.result] : null;

  return (
    <div className="wheel-wrap">
      <div className="wheel-stage">
        <div className="wheel-pointer" />
        <div
          className={`wheel${spinning ? ' spinning' : ''}`}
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

      <div className="wheel-legend">
        {state.segments.map((s, i) => (
          <span key={i}>
            <i style={{ background: COLORS[i % COLORS.length] }} />
            {t(`seg.${s}`)}
          </span>
        ))}
      </div>

      {showResult && seg ? (
        <div className="result-panel pop">
          <div className="result-label">{t('wheel.result')}</div>
          <div className={`result-value seg-${seg}`}>{t(`seg.${seg}`)}</div>
        </div>
      ) : null}

      <div className="wheel-actions">
        <button className="btn btn-primary btn-xl" onClick={spin} disabled={spinning}>
          {spinning ? t('wheel.spinning') : state.nonce === 0 ? t('wheel.spin') : t('wheel.again')}
        </button>
      </div>
    </div>
  );
}
