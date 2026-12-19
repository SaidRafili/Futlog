'use client';
import Link from 'next/link';
import { useData } from './DataProvider';
import { Crest } from './ui';
import { MON } from '../lib/consts';

// "19 DEK 2026" (UTC, so server and browser render the same text)
const dateOf = ts => {
  if (!ts) return '';
  const d = new Date(ts);
  return `${d.getUTCDate()} ${MON[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
};

// Compact scoreboard card: league + season on top, crests and score in the team colours, date underneath.
export default function MatchCard({ m }) {
  const { T, label, mhref } = useData();
  const h = T[m.h], a = T[m.a];
  const date = dateOf(m.ts);
  return (
    <Link className="match" href={mhref(m)} aria-label={label(m)}>
      <div className="m-top">
        <span>{m.leagueLogo ? <img className="m-lg" src={m.leagueLogo} alt="" width="11" height="11" loading="lazy" decoding="async" /> : null}{m.comp}{m.stage ? ' / ' + m.stage : ''}</span>
        <span>{m.season}</span>
      </div>
      <div className="m-score">
        <span style={{ background: h.c, color: h.t }}><Crest t={h} />{m.hs}</span>
        <span style={{ background: a.c, color: a.t }}>{m.as}<Crest t={a} /></span>
      </div>
      {date ? <time className="m-date" dateTime={new Date(m.ts).toISOString().slice(0, 10)}>{date}</time> : null}
    </Link>
  );
}
