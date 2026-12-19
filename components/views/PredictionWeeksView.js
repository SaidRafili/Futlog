'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Avatar } from '../ui';
import PredictionTabs from '../PredictionTabs';
import { WEEK_OFFSET_HOURS } from '@/lib/predictions';
import { profileHref, weekRange } from '@/lib/util';

const PAGE = 12;       // weeks shown before "show more"; the latest one starts open

// Top 10 of every finished week, newest first, from the first week anybody predicted in.
export default function PredictionWeeksView() {
  const [weeks, setWeeks] = useState(null), [error, setError] = useState(''), [limit, setLimit] = useState(PAGE);

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/predictions/weeks', { cache: 'no-store' });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || 'HTTP ' + res.status);
      setWeeks(j.weeks || []); setError('');
    } catch (e) { setError(e.message); setWeeks(w => w || []); }
  }, []);
  useEffect(() => { load(); }, [load]);

  return (
    <main id="predictionWeeksPage">
      <div className="ps-wrap">
        <PredictionTabs />
        <div className="pr-head">
          <div><h1>Həftənin qalibləri</h1><p>Proqnozlarda ilk iştirak olunan həftədən bəri hər tamamlanmış həftənin ən yaxşı 10 proqnozçusu</p></div>
        </div>
        {error && <p className="pf-note" role="alert">Həftələri yükləmək mümkün olmadı: {error}</p>}

        {!weeks ? <p className="empty">Yüklənir…</p> : !weeks.length ? (
          <p className="empty">Hələ tamamlanmış həftə yoxdur. İlk həftə bitdikdən sonra qaliblər burada görünəcək. <Link href="/predictions">Bu həftənin oyunlarına baxın</Link>.</p>
        ) : (
          <>
            <div className="pw-grid">
              {weeks.slice(0, limit).map((w, i) => (
                <details key={w.start} className="pr-box pr-board pw-week" open={i === 0}>
                  <summary>
                    <span className="pr-sum">
                      <h2>{weekRange(w.start, w.end, { year: true, offsetHours: WEEK_OFFSET_HOURS })}</h2>
                      <small>{w.predictors ? `${w.predictors} proqnozçu` : 'Proqnoz verilməyib'}</small>
                    </span>
                    <svg className="pr-caret" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 9l7 7 7-7" /></svg>
                  </summary>
                  {w.top.length ? (
                    <ol className="pr-leaders">
                      {w.top.map(l => (
                        <li key={l.handle}>
                          <span className="pr-rank">{l.rank}</span>
                          <Link href={profileHref(l.handle)} title={l.name}><Avatar name={l.name} src={l.avatar} size={24} className="pr-av" /><span>{l.handle}</span></Link>
                          <b>{l.points}</b>
                        </li>
                      ))}
                    </ol>
                  ) : <p className="pr-none">Bu həftə xal toplayan olmayıb.</p>}
                </details>
              ))}
            </div>
            {weeks.length > limit && <button className="pr-more-btn" onClick={() => setLimit(n => n + PAGE)}>Daha {Math.min(PAGE, weeks.length - limit)} həftə göstər</button>}
          </>
        )}
      </div>
    </main>
  );
}
