import { useMemo, useState } from 'react';
import { useI18n } from './i18n';
import { Avatar, Sheet } from './components';
import type { RoomBase } from './shared/types';

interface Row {
  id: string;
  name: string;
  color: string;
  avatar: string;
  bot?: boolean;
  sips: number;
  losses: number;
  tag: 'king' | 'scapegoat' | 'clean' | 'vibe' | null;
}

export function RecapSheet({ open, onClose, room }: { open: boolean; onClose: () => void; room: RoomBase }) {
  const { t, lang } = useI18n();
  const [copied, setCopied] = useState(false);

  const rows = useMemo<Row[]>(() => {
    const base = room.players.map((p) => ({
      id: p.id,
      name: p.name,
      color: p.color,
      avatar: p.avatar,
      bot: p.bot,
      sips: room.stats[p.id]?.sips ?? 0,
      losses: room.stats[p.id]?.losses ?? 0,
    }));
    const sorted = base.slice().sort((a, b) => b.sips - a.sips || b.losses - a.losses);
    const maxSips = Math.max(0, ...sorted.map((r) => r.sips));
    const maxLoss = Math.max(0, ...sorted.map((r) => r.losses));
    const minSips = Math.min(...sorted.map((r) => r.sips));
    const active = maxSips > 0 || maxLoss > 0;

    return sorted.map((r, i) => {
      let tag: Row['tag'] = null;
      if (active) {
        if (i === 0 && r.sips === maxSips && maxSips > 0) tag = 'king';
        else if (r.losses === maxLoss && maxLoss > 0) tag = 'scapegoat';
        else if (r.sips === minSips) tag = 'clean';
        else tag = 'vibe';
      }
      return { ...r, tag };
    });
  }, [room]);

  const humans = rows.filter((r) => !r.bot);
  const shown = humans.length ? humans : rows;
  const totalSips = shown.reduce((n, r) => n + r.sips, 0);

  const shareText = () => {
    const header = lang === 'zh' ? `酒局战报 · ${shown.length} 人` : `Last Round recap · ${shown.length} players`;
    const lines = shown.map((r, i) => `${i + 1}. ${r.name} — ${r.sips} ${lang === 'zh' ? '口' : 'sips'} / ${r.losses} ${lang === 'zh' ? '次' : 'losses'}`);
    const today = new Date().toLocaleDateString(lang === 'zh' ? 'zh-CN' : 'en-US');
    return [
      header,
      ...lines,
      lang === 'zh' ? `共喝了 ${totalSips} 口 · ${today}` : `${totalSips} sips total · ${today}`,
    ].join('\n');
  };

  const copyText = async () => {
    try {
      await navigator.clipboard.writeText(shareText());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      /* ignore */
    }
  };

  const saveImage = () => {
    const canvas = drawRecap(shown, totalSips, lang);
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `jiuju-recap-${room.code}.png`;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
    }, 'image/png');
  };

  return (
    <Sheet open={open} onClose={onClose} title={t('recap.title')}>
      <div className="recap-sub">
        {t('recap.sub', { n: shown.length, rounds: room.round })}
        {totalSips > 0 ? ` · ${t('recap.total', { n: totalSips })}` : ''}
      </div>

      {shown.length === 0 ? <p className="hint">{t('recap.empty')}</p> : null}

      <div className="recap-list">
        {shown.map((r, i) => (
          <div key={r.id} className="recap-row">
            <span className={`recap-rank r${i + 1}`}>{i + 1}</span>
            <Avatar
              player={{ id: r.id, name: r.name, avatar: r.avatar, color: r.color, connected: true, joinedAt: 0, bot: r.bot }}
              size={40}
            />
            <div className="recap-main">
              <div className="recap-name">
                {r.name}
                {r.tag ? <span className={`recap-tag ${r.tag}`}>{t(`recap.${r.tag}`)}</span> : null}
              </div>
              <div className="recap-bar">
                <i style={{ width: `${Math.round((r.sips / Math.max(1, rows[0]?.sips ?? 1)) * 100)}%`, background: r.color }} />
              </div>
            </div>
            <div className="recap-nums">
              <span>{t('recap.sips', { n: r.sips })}</span>
              <span>{t('recap.losses', { n: r.losses })}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="recap-actions">
        <button className="btn btn-primary" onClick={saveImage}>
          {t('recap.share')}
        </button>
        <button className="btn btn-ghost" onClick={copyText}>
          {copied ? t('recap.copied') : t('recap.copy')}
        </button>
      </div>
      <p className="hint center">{t('recap.hint')}</p>
    </Sheet>
  );
}

function drawRecap(rows: Row[], totalSips: number, lang: string): HTMLCanvasElement {
  const W = 1080;
  const H = Math.max(1200, 520 + rows.length * 120);
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#1a0b26');
  bg.addColorStop(0.55, '#0a0611');
  bg.addColorStop(1, '#1d0b15');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const glow = ctx.createRadialGradient(W * 0.2, 0, 0, W * 0.2, 0, 700);
  glow.addColorStop(0, 'rgba(255,46,136,0.35)');
  glow.addColorStop(1, 'rgba(255,46,136,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  const font = '"PingFang SC","Microsoft YaHei","Noto Sans SC",sans-serif';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = '#FFC14D';
  ctx.font = `900 92px ${font}`;
  ctx.fillText(lang === 'zh' ? '酒局战报' : 'LAST ROUND', 80, 150);

  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = `500 34px ${font}`;
  const date = new Date().toLocaleDateString(lang === 'zh' ? 'zh-CN' : 'en-US');
  ctx.fillText(lang === 'zh' ? `${date} · 共 ${totalSips} 口` : `${date} · ${totalSips} sips total`, 80, 224);

  const top = 340;
  const rowH = 118;
  rows.forEach((r, i) => {
    const y = top + i * rowH;
    if (i % 2 === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.045)';
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') ctx.roundRect(70, y - 44, W - 140, 96, 26);
      else ctx.rect(70, y - 44, W - 140, 96);
      ctx.fill();
    }
    ctx.fillStyle = '#FFC14D';
    ctx.font = `800 40px ${font}`;
    ctx.fillText(String(i + 1), 100, y);

    ctx.fillStyle = '#F6F1E9';
    ctx.font = `700 42px ${font}`;
    ctx.fillText(r.name.slice(0, 10), 170, y - 8);

    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.font = `500 26px ${font}`;
    ctx.fillText(`${r.sips} ${lang === 'zh' ? '口' : 'sips'} · ${r.losses} ${lang === 'zh' ? '次' : 'losses'}`, 172, y + 30);

    const tag = r.tag ? (lang === 'zh' ? TAG_ZH[r.tag] : TAG_EN[r.tag]) : '';
    if (tag) {
      ctx.fillStyle = r.tag === 'king' ? '#FF2E88' : 'rgba(255,255,255,0.45)';
      ctx.font = `800 30px ${font}`;
      ctx.textAlign = 'right';
      ctx.fillText(tag, W - 110, y);
      ctx.textAlign = 'left';
    }
  });

  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.font = `500 26px ${font}`;
  ctx.fillText(lang === 'zh' ? '酒局 · 适量饮酒，开心最重要' : 'Last Round · Drink responsibly', 80, H - 90);

  return c;
}

const TAG_ZH: Record<string, string> = { king: '酒王', scapegoat: '背锅侠', clean: '清流', vibe: '气氛组' };
const TAG_EN: Record<string, string> = { king: 'TOP DRINKER', scapegoat: 'SCAPEGOAT', clean: 'SAINT', vibe: 'VIBES' };
