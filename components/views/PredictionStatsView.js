'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Avatar } from '../ui';
import PredictionTabs from '../PredictionTabs';
import { profileHref } from '@/lib/util';

const MIN_FOR_ACCURACY = 5;       // accuracy only ranks people with at least this many finished predictions
const SORTS = {
  points:      { label: 'Xal',     cmp: (a, b) => b.points - a.points },
  accuracy:    { label: 'Dəqiqlik',   cmp: (a, b) => (b.settled >= MIN_FOR_ACCURACY) - (a.settled >= MIN_FOR_ACCURACY) || (b.accuracy ?? -1) - (a.accuracy ?? -1) },
  predictions: { label: 'Proqnoz',  cmp: (a, b) => b.predictions - a.predictions },
  streak:      { label: 'Ən yaxşı seriya', cmp: (a, b) => b.bestStreak - a.bestStreak },
};
const PAGE = 25;
const num = n => n == null ? '–' : n.toLocaleString('az-AZ');
const share = (n, t) => t ? Math.round(n / t * 100) : 0;

export default function PredictionStatsView() {
  const [data, setData] = useState(null), [error, setError] = useState('');
  const [sort, setSort] = useState('points'), [limit, setLimit] = useState(PAGE), [openId, setOpenId] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/predictions/stats', { cache: 'no-store' });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || 'HTTP ' + res.status);
      setData(j); setError('');
    } catch (e) { setError(e.message); setData(d => d || { summary: null, entries: [], total: 0 }); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const rows = useMemo(() => {
    const base = data?.entries || [];                               // already in leaderboard order, which also breaks ties
    if (sort === 'points') return base;
    return [...base].sort((a, b) => SORTS[sort].cmp(a, b) || a.rank - b.rank);
  }, [data, sort]);
  const visible = rows.slice(0, limit);
  const mine = rows.findIndex(r => r.me);
  const s = data?.summary;

  return (
    <main id="predictionStatsPage">
      <div className="ps-wrap">
        <PredictionTabs />
        <div className="pr-head">
          <div><h1>Proqnoz statistikası</h1><p>Bütün dövrlər üzrə reytinq · proqnoz verilmiş hər bitmiş oyun</p></div>
        </div>
        {error && <p className="pf-note" role="alert">Statistikanı yükləmək mümkün olmadı: {error}</p>}

        {!data ? <p className="empty">Yüklənir…</p> : (
          <>
            <Summary s={s} />

            {!rows.length ? (
              <p className="empty">Hələ proqnoz yoxdur. <Link href="/predictions">İlk proqnozu siz verin</Link>, reytinq buradan başlayacaq.</p>
            ) : (
              <section className="ps-board" aria-label="Proqnozçuların reytinqi">
                <div className="ps-toolbar">
                  <h2>Reytinq <small>{num(data.total)} proqnozçu</small></h2>
                  {mine >= 0 && <span className="ps-you">Sizin yeriniz: #{mine + 1}{sort === 'points' ? '' : ` (${SORTS[sort].label.toLowerCase()} üzrə)`}</span>}
                </div>

                <div className="ps-cols" role="group" aria-label="Reytinqi sıralama meyarı">
                  <span className="ps-c-rank">#</span>
                  <span className="ps-c-who">Proqnozçu</span>
                  {Object.entries(SORTS).map(([k, v]) => (
                    <button key={k} className={`ps-c-${k}${sort === k ? ' on' : ''}`} aria-pressed={sort === k} onClick={() => { setSort(k); setLimit(PAGE); }}>{v.label}{sort === k && <i aria-hidden="true"> ↓</i>}</button>
                  ))}
                  <span className="ps-c-form">Forma</span>
                  <span className="ps-c-chev" />
                </div>
                {sort === 'accuracy' && <p className="ps-note">Dəqiqlik üzrə sıralamada əvvəlcə ən azı {MIN_FOR_ACCURACY} bitmiş proqnozu olanlar gəlir, belə ki, bir şanslı seçim cədvəlin başında ola bilməz.</p>}

                <ol className="ps-list">
                  {visible.map((r, i) => <Row key={r.handle} r={r} pos={i + 1} open={openId === r.handle} onToggle={() => setOpenId(o => o === r.handle ? '' : r.handle)} />)}
                </ol>
                {rows.length > limit && <button className="pr-more-btn" onClick={() => setLimit(n => n + PAGE)}>Daha {Math.min(PAGE, rows.length - limit)} proqnozçu göstər</button>}
                <p className="pr-fine ps-fine">Xallar Proqnozlar səhifəsindəki qaydaya uyğun hesablanır və hər dəfə yenidən hesablanır. Yalnız bitmiş oyunlar nəzərə alınır. Bərabərlik halında əvvəlcə dəqiqlik, sonra bitmiş proqnozların sayı nəzərə alınır.</p>
              </section>
            )}
          </>
        )}
      </div>
    </main>
  );
}

function Summary({ s }) {
  if (!s) return null;
  const tiles = [
    [num(s.predictors), 'Proqnozçu'],
    [num(s.predictions), 'Verilmiş proqnoz'],
    [s.accuracy == null ? '–' : s.accuracy + '%', 'Ümumi dəqiqlik'],
    [num(s.matches), 'Proqnoz verilmiş oyun'],
    [num(s.open), 'Hələ oynanılmayıb'],
    [s.longestStreak?.length ? s.longestStreak.length : '–', s.longestStreak?.length ? `Ən uzun seriya · @${s.longestStreak.handle}` : 'Ən uzun seriya'],
  ];
  const tp = s.picked.home + s.picked.draw + s.picked.away, tr = s.results.home + s.results.draw + s.results.away;
  const bars = [['Ev sahibi', 'home'], ['Heç-heçə', 'draw'], ['Qonaq', 'away']];
  return (
    <section className="ps-summary" aria-label="Yekunlar">
      <ul className="ps-tiles">{tiles.map(([v, l]) => <li key={l}><b>{v}</b><span>{l}</span></li>)}</ul>
      <div className="ps-dist">
        <Dist title="Proqnozçular nəyi seçir" total={tp} items={bars.map(([l, k]) => [l, s.picked[k], k])} />
        <Dist title="Proqnoz verilmiş oyunlar necə bitdi" total={tr} items={bars.map(([l, k]) => [l, s.results[k], k])} />
      </div>
    </section>
  );
}

function Dist({ title, total, items }) {
  return (
    <div className="ps-dist-box">
      <h3>{title}</h3>
      <div className="ps-bar" role="img" aria-label={items.map(([l, n]) => `${l} ${share(n, total)}%`).join(', ')}>
        {items.map(([l, n, k]) => <i key={k} className={'k-' + k} style={{ flexGrow: n }} />)}
      </div>
      <p>{items.map(([l, n, k]) => <span key={k}><i className={'k-' + k} />{l} {share(n, total)}%</span>)}</p>
    </div>
  );
}

function Form({ form }) {
  return (
    <span className="ps-form" aria-label={form.length ? 'Son nəticələr: ' + form.map(x => x === 'W' ? 'düzgün' : 'yanlış').join(', ') : 'Hələ bitmiş proqnoz yoxdur'}>
      {form.length ? form.map((x, i) => <i key={i} className={x === 'W' ? 'w' : 'l'} title={x === 'W' ? 'Düzgün' : 'Yanlış'} />) : <em>–</em>}
    </span>
  );
}

function Row({ r, pos, open, onToggle }) {
  const medal = pos <= 3 ? ` m${pos}` : '';
  const facts = [
    ['Düzgün', r.correct], ['Yanlış', r.wrong], ['Nəticə gözlənilir', r.pending],
    ['Cari seriya', r.streak], ['Ən yaxşı seriya', r.bestStreak], ['Ən yaxşı həftə (xal)', r.bestWeek],
    ['Həftə qələbələri', r.weekTitles], ['Mükəmməl həftələr', r.perfectWeeks], ['Oynanılan həftələr', r.weeksPlayed],
    ['Yazılı proqnozlar', r.notes],
  ];
  return (
    <li className={`ps-row${medal}${r.me ? ' me' : ''}${open ? ' open' : ''}`}>
      <div className="ps-line">
        <span className="ps-c-rank ps-rank">{pos}</span>
        <Link className="ps-c-who ps-who" href={profileHref(r.handle)} title={r.name}>
          <Avatar name={r.name} src={r.avatar} size={32} className="pr-av ps-av" />
          <span><b>{r.name}</b><small>@{r.handle}{r.me && <em> · siz</em>}</small></span>
        </Link>
        <span className="ps-c-points ps-pts">{num(r.points)}</span>
        <span className="ps-c-accuracy ps-acc">
          <b>{r.accuracy == null ? '–' : r.accuracy + '%'}</b>
          <i aria-hidden="true"><u style={{ width: (r.accuracy || 0) + '%' }} /></i>
        </span>
        <span className="ps-c-predictions ps-num">{num(r.predictions)}<small>{r.correct}/{r.settled} düzgün</small></span>
        <span className="ps-c-streak ps-num">{r.bestStreak}<small>{r.streak ? `indi ${r.streak}` : 'indi yoxdur'}</small></span>
        <span className="ps-c-form"><Form form={r.form} /></span>
        <button className="pr-chev ps-c-chev" aria-expanded={open} aria-label={open ? `${r.name} üçün təfərrüatları gizlət` : `${r.name} üçün təfərrüatları göstər`} onClick={onToggle}>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 9l7 7 7-7" /></svg>
        </button>
      </div>

      {open && (
        <div className="ps-more">
          <dl className="ps-facts">{facts.map(([l, v]) => <div key={l}><dt>{l}</dt><dd>{num(v)}</dd></div>)}</dl>
          <div className="ps-picks">
            <h4>Seçimlərin bölgüsü</h4>
            {[['Ev sahibi qələbələri', 'home'], ['Heç-heçələr', 'draw'], ['Qonaq qələbələri', 'away']].map(([l, k]) => {
              const p = r.picks[k], rate = p.done ? Math.round(p.ok / p.done * 100) : null;
              return (
                <div key={k} className="ps-pk">
                  <span>{l}</span>
                  <i aria-hidden="true"><u className={'k-' + k} style={{ width: share(p.n, r.predictions) + '%' }} /></i>
                  <small>{p.n} seçim · {rate == null ? 'hələ nəticə yoxdur' : rate + '% düzgün'}</small>
                </div>
              );
            })}
            <div className="ps-form-line"><span>Son {r.form.length || 5}</span><Form form={r.form} /></div>
          </div>
        </div>
      )}
    </li>
  );
}
