import { useEffect, useState } from 'react';
import { useI18n } from '../i18n';
import type { RoomApi } from '../net';
import { sfx } from '../sfx';

function storedName(): string {
  try {
    const raw = JSON.parse(localStorage.getItem('drinkgame.session.v1') ?? '{}');
    return typeof raw.name === 'string' ? raw.name : '';
  } catch {
    return '';
  }
}

export default function Home({ api }: { api: RoomApi }) {
  const { t, lang, setLang } = useI18n();
  const [name, setName] = useState(storedName);
  const [code, setCode] = useState(() => new URLSearchParams(location.search).get('code')?.slice(0, 4) ?? '');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (api.room) setBusy(false);
  }, [api.room]);

  const create = () => {
    sfx.click();
    setBusy(true);
    api.create(name.trim(), lang);
  };

  const join = () => {
    if (code.length !== 4) return;
    sfx.click();
    setBusy(true);
    api.join(code, name.trim(), lang);
  };

  return (
    <div className="screen home">
      <button className="lang-toggle" onClick={() => setLang(lang === 'zh' ? 'en' : 'zh')}>
        {lang === 'zh' ? 'EN' : '中文'}
      </button>

      <header className="brand">
        <div className="brand-glow" />
        <div className="brand-badge">🍻</div>
        <h1 className="brand-title">{t('app.name')}</h1>
        <p className="brand-sub">{t('app.tagline')}</p>
      </header>

      <section className="panel home-card">
        <label className="field-label">{t('home.name')}</label>
        <input
          className="input"
          value={name}
          onChange={(e) => setName(e.target.value.slice(0, 12))}
          placeholder={t('home.namePh')}
          maxLength={12}
          autoComplete="nickname"
        />

        <button className="btn btn-primary btn-xl" onClick={create} disabled={busy}>
          {busy ? '…' : t('home.create')}
        </button>

        <div className="divider">
          <span>{t('home.or')}</span>
        </div>

        <div className="join-row">
          <input
            className="input code-input"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 4))}
            placeholder={t('home.codePh')}
            inputMode="numeric"
            maxLength={4}
            onKeyDown={(e) => e.key === 'Enter' && join()}
          />
          <button className="btn" onClick={join} disabled={code.length !== 4 || busy}>
            {t('home.join')}
          </button>
        </div>

        <p className="hint">{t('home.tip')}</p>
      </section>

      <footer className="home-foot">{t('app.age')}</footer>
    </div>
  );
}
