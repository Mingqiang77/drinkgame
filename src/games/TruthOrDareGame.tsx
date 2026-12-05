import { useI18n } from '../i18n';
import { Avatar } from '../components';
import { cardText, DARES, findCard, TRUTHS } from '../shared/content';
import { sfx } from '../sfx';
import type { GP } from './types';
import type { TruthOrDareState } from '../shared/games/truthOrDare';

export default function TruthOrDareGame({ api, room, state, you }: GP<TruthOrDareState>) {
  const { t, lang } = useI18n();
  const target = room.players.find((p) => p.id === state.target);
  const isTarget = state.target === you;
  const isHost = room.hostId === you;
  const card = findCard(state.kind === 'dare' ? DARES : TRUTHS, state.cardId);
  const text = card ? cardText(card, lang, room.settings.noAlcohol) : '';

  return (
    <div className="tod-wrap">
      <div className="tod-target">
        <Avatar player={target ?? room.players[0]} you={you} size={64} active />
        <div>
          <div className="label">{t('game.who')}</div>
          <div className="tod-name">{t('tod.pickBy', { name: target?.name ?? '' })}</div>
        </div>
      </div>

      {state.stage === 'pick' ? (
        isTarget ? (
          <div className="tod-pick">
            <button
              className="tod-btn truth"
              onClick={() => {
                sfx.click();
                api.act({ type: 'CHOOSE', kind: 'truth' });
              }}
            >
              <span className="tod-btn-emoji">💬</span>
              {t('tod.truth')}
            </button>
            <button
              className="tod-btn dare"
              onClick={() => {
                sfx.click();
                api.act({ type: 'CHOOSE', kind: 'dare' });
              }}
            >
              <span className="tod-btn-emoji">🎭</span>
              {t('tod.dare')}
            </button>
          </div>
        ) : (
          <div className="tod-wait">{t('tod.otherTurn', { name: target?.name ?? '' })}</div>
        )
      ) : (
        <>
          <div className={`tod-card ${state.kind}`} key={state.cardId ?? ''}>
            <div className="tod-card-kind">{state.kind === 'dare' ? t('tod.dare') : t('tod.truth')}</div>
            <div className="tod-card-text">{text}</div>
          </div>

          {(isTarget || isHost) ? (
            <div className="tod-actions">
              <button
                className="btn btn-primary"
                onClick={() => {
                  sfx.click();
                  api.act({ type: 'NEXT' });
                }}
              >
                {t('tod.done')}
              </button>
              <button
                className="btn btn-ghost"
                onClick={() => {
                  sfx.lose();
                  api.act({ type: 'SKIP' });
                }}
              >
                {t('tod.skip')}
              </button>
            </div>
          ) : (
            <div className="muted center small">{t('game.waiting')}</div>
          )}
        </>
      )}
    </div>
  );
}
