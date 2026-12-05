import { useCallback, useMemo, useState } from 'react';
import { I18nContext, translate } from './i18n';
import { useRoom } from './net';
import Home from './screens/Home';
import Lobby from './screens/Lobby';
import GameView from './screens/GameView';
import { Toast } from './components';
import type { Lang } from './shared/types';

export default function App() {
  const [lang, setLangRaw] = useState<Lang>(() => {
    try {
      const saved = localStorage.getItem('drinkgame.lang') as Lang | null;
      if (saved === 'zh' || saved === 'en') return saved;
    } catch {
      /* ignore */
    }
    return navigator.language?.toLowerCase().startsWith('zh') ? 'zh' : 'en';
  });

  const api = useRoom();

  const setLang = useCallback((l: Lang) => {
    setLangRaw(l);
    try {
      localStorage.setItem('drinkgame.lang', l);
    } catch {
      /* ignore */
    }
  }, []);

  const t = useCallback(
    (k: string, p?: Record<string, string | number>) => translate(lang, k, p),
    [lang],
  );

  const value = useMemo(() => ({ lang, t, setLang }), [lang, t, setLang]);

  const errorText = api.error ? translate(lang, `err.${api.error}`) : null;

  return (
    <I18nContext.Provider value={value}>
      {api.room ? (
        api.room.phase === 'lobby' ? (
          <Lobby api={api} />
        ) : (
          <GameView api={api} />
        )
      ) : (
        <Home api={api} />
      )}
      <Toast text={errorText} onDone={api.clearError} />
      {api.room && api.status !== 'open' ? <div className="conn-banner">{translate(lang, 'app.offline')}</div> : null}
    </I18nContext.Provider>
  );
}
