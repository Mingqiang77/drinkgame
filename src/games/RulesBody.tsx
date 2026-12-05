import { useI18n } from '../i18n';
import { GAMES } from '../shared/games';
import { RULES } from '../rules';
import { GAME_EMOJI, GAME_KEY } from './meta';
import type { GameId } from '../shared/types';

export function RulesBody({ gameId, onStart }: { gameId: GameId; onStart?: () => void }) {
  const { t, lang } = useI18n();
  const r = RULES[lang][gameId];
  const def = GAMES[gameId];

  return (
    <div className="rules">
      <div className="rules-head">
        <span className="rules-emoji">{GAME_EMOJI[gameId]}</span>
        <div className="rules-head-text">
          <div className="rules-name">{t(`${GAME_KEY[gameId]}.title`)}</div>
          <div className="rules-tagline">{r.tagline}</div>
        </div>
      </div>

      <div className="rules-meta">
        <span>{t('rules.players', { min: def.minPlayers, max: def.maxPlayers })}</span>
        <span className="rules-dot">·</span>
        <span>{r.duration}</span>
        {def.minPlayers > 2 ? <span className="rules-auto">{t('lobby.botShort')}</span> : null}
      </div>

      <h4 className="rules-h">{t('rules.flow')}</h4>
      <ol className="rules-steps">
        {r.steps.map((s, i) => (
          <li key={i}>{s}</li>
        ))}
      </ol>

      <h4 className="rules-h">{t('rules.result')}</h4>
      <p className="rules-text">{r.result}</p>

      {r.tips.length ? (
        <>
          <h4 className="rules-h">{t('rules.tips')}</h4>
          <ul className="rules-tips">
            {r.tips.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </>
      ) : null}

      {onStart ? (
        <button className="btn btn-primary btn-block rules-start" onClick={onStart}>
          {t('rules.start')}
        </button>
      ) : null}
    </div>
  );
}
