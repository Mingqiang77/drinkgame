import { useI18n } from '../i18n';
import { Avatar } from '../components';
import { cardText, findCard, NEVERS } from '../shared/content';
import { sfx } from '../sfx';
import type { GP } from './types';
import type { NeverState } from '../shared/games/neverHave';

export default function NeverGame({ api, room, state, you }: GP<NeverState>) {
  const { t, lang } = useI18n();
  const isHost = room.hostId === you;
  const card = findCard(NEVERS, state.cardId);
  const text = card ? cardText(card, lang, room.settings.noAlcohol) : '';
  const myVote = state.votes[you];
  const voted = Object.keys(state.votes).length;
  const guilty = room.players.filter((p) => state.votes[p.id] === true);

  const vote = (did: boolean) => {
    sfx.tap();
    api.act({ type: 'VOTE', did });
  };

  return (
    <div className="never-wrap">
      <div className="never-card" key={state.cardId}>
        <div className="never-quote">“</div>
        <div className="never-text">{text}</div>
        <div className="never-count">{t('never.voted', { n: voted, total: room.players.length })}</div>
      </div>

      {state.stage === 'vote' ? (
        myVote === undefined ? (
          <div className="never-vote">
            <button className="never-btn did" onClick={() => vote(true)}>
              {t('never.did')}
            </button>
            <button className="never-btn didnt" onClick={() => vote(false)}>
              {t('never.didnt')}
            </button>
          </div>
        ) : (
          <>
            <div className="never-mine">
              {t('never.yourVote', { v: myVote ? t('never.did') : t('never.didnt') })}
            </div>
            {isHost ? (
              <button className="btn btn-ghost btn-block" onClick={() => api.act({ type: 'REVEAL' })}>
                {t('never.reveal')}
              </button>
            ) : (
              <div className="muted center small">{t('game.waiting')}</div>
            )}
          </>
        )
      ) : (
        <>
          <div className="never-result pop">
            <div className="label">{t('never.those')}</div>
            {guilty.length ? (
              <div className="never-guilty">
                {guilty.map((p) => (
                  <div key={p.id} className="never-guilty-item">
                    <Avatar player={p} you={you} size={52} />
                    <span>{p.name}</span>
                    <span className="never-sip">🍺</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="muted center">{t('never.nobody')}</div>
            )}
          </div>
          {isHost ? (
            <button className="btn btn-primary btn-block" onClick={() => api.act({ type: 'NEXT' })}>
              {t('never.next')}
            </button>
          ) : (
            <div className="muted center small">{t('game.waiting')}</div>
          )}
        </>
      )}
    </div>
  );
}
