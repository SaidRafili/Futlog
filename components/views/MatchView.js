'use client';
import Link from 'next/link';
import { notFound, useParams } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useData } from '../DataProvider';
import Photo from '../Photo';
import PostCard from '../PostCard';
import PostComposer from '../PostComposer';
import { Crest, MiniBadge } from '../ui';
import { COMPC, COMPN } from '@/lib/consts';
import { sendJSON } from '@/lib/profile';
import { fmt, ord, profileHref, shortDate } from '@/lib/util';
import { parseId } from '@/lib/slug';

const IC = {
  eye: <svg viewBox="0 0 64 44"><path d="M2 22C10 8 22 2 32 2s22 6 30 20c-8 14-20 20-30 20S10 36 2 22z" fill="currentColor" /><circle cx="32" cy="22" r="11" fill="#030305" /><circle cx="32" cy="22" r="5" fill="currentColor" /></svg>,
  heart: <svg viewBox="0 0 64 60"><path d="M32 58S4 40 4 20A14 14 0 0 1 32 14a14 14 0 0 1 28 6c0 20-28 38-28 38z" fill="currentColor" /></svg>
};

// `initial` comes from the server (app/match/[id]/page.js): the match with its teams, date, venue and attendance, the stats, the goals and cards,
// the posts and the reviews. Everything is then real HTML in the first response. Without it (database trouble on the server) the page falls back
// to the global data that DataProvider loads in the browser.
export default function MatchView({ initial }) {
  const d = useData();
  const id = +parseId(useParams().id);
  if (initial) return <MatchPage key={initial.m.id} m={initial.m} h={initial.h} a={initial.a} det={initial.d} brief={initial.brief} init={initial} />;
  const m = d.status === 'ready' ? d.byId(id) : null;
  if (d.status === 'ready' && !m) notFound();       // the server already answers 404 for unknown matches; this covers client-side navigation
  if (!m) return null;
  return <ClientMatch key={m.id} m={m} />;
}

function ClientMatch({ m }) {
  const { T, detail, mhref, label } = useData();
  const det = detail(m);
  return <MatchPage m={m} h={T[m.h]} a={T[m.a]} det={{ date: det.date, venue: det.venue, att: det.att, ko: det.ko, n: det.n, meetings: det.pair.length }}
    brief={{ ...m, th: T[m.h], ta: T[m.a], href: mhref(m), label: label(m) }} />;
}

function MatchPage({ m, h, a, det: d, brief, init }) {
  const { marks, setMark, me, meReady, openAuth } = useData();
  const watched = marks.watched.has(m.id), liked = marks.liked.has(m.id); // saved to the profile in PostgreSQL
  const who = me?.handle || '';

  // counts, average rating and your own rating: GET /api/matches/:id (nothing here is made up)
  const [stats, setStats] = useState(init?.stats ?? null);
  const [pcount, setPcount] = useState(null);   // live post count once the posts have loaded
  const base = useRef({ watched: false, liked: false });
  useEffect(() => {
    if (!meReady) return;
    if (init?.stats) {
      // the server's numbers are the anonymous ones: the counts already include everybody's marks, only "your rating" depends on who you are
      base.current = { watched: marks.watched.has(m.id), liked: marks.liked.has(m.id) };
      if (!who) { setStats(s => s && s.mine ? { ...s, mine: null } : s); return; }
    }
    let dead = false;
    fetch('/api/matches/' + m.id, { cache: 'no-store' }).then(r => r.ok ? r.json() : null).then(j => {
      if (dead || !j) return;
      base.current = { watched: marks.watched.has(m.id), liked: marks.liked.has(m.id) };   // what the counts already include
      setStats(j);
    }).catch(() => {});
    return () => { dead = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m.id, meReady, who]);

  const full = COMPN[m.comp] || m.comp;
  const mine = stats?.mine || 0, avg = stats?.avg || 0;
  const shown = mine || Math.round(avg);
  const rate = async v => {
    if (!me) { openAuth('signin'); return; }
    try { setStats(await sendJSON('/api/matches/' + m.id, mine === v ? 'DELETE' : 'PUT', { rating: v })); } catch (e) { if (e.status === 401) openAuth('signin'); }
  };
  const views = (stats?.watched || 0) - (base.current.watched ? 1 : 0) + (watched ? 1 : 0);
  const likes = (stats?.liked || 0) - (base.current.liked ? 1 : 0) + (liked ? 1 : 0);

  const goals = [[m.h, m.hs], [m.a, m.as]].filter(x => x[1]);

  return (
    <main id="matchPage">
      {/* the page's one <h1>: the score line (visually hidden, the scoreboard below shows the same thing) */}
      <h1 className="sr-only">{h.n} {m.hs}–{m.as} {a.n}{m.stage ? ` (${m.stage})` : ''}, {full} {m.season}, {d.date}</h1>
      <section className="mp-hero">
        <div className="mp-left">
          <div className="board">
            <div className="tblock" style={{ background: h.c, color: h.t }}><Crest t={h} big />{h.n}</div>
            <div className="score"><time dateTime={new Date(m.ts).toISOString()}>{d.date}</time><b>{m.hs} - {m.as}</b></div>
            <div className="tblock" style={{ background: a.c, color: a.t }}><Crest t={a} big />{a.n}</div>
          </div>
          <div className="cred">
            <div className="ticket" style={{ '--tc': COMPC[m.comp] || '#5b4fd6' }}>
              <div className="tk-main">
                <div className="tk-head"><span>Matç bileti</span><span>№ {String(m.id).padStart(7, '0')}</span></div>
                <dl className="tk-grid">
                  <div><dt>Tarix</dt><dd>{d.date}</dd></div>
                  <div><dt>Başlanğıc</dt><dd>{d.ko}</dd></div>
                  <div className="wide"><dt>Mərhələ</dt><dd>{[m.stage, m.season].filter(Boolean).join(' · ')}</dd></div>
                  <div className="wide"><dt>Stadion</dt><dd>{d.venue}</dd></div>
                </dl>
                <div className="tk-meet">{d.meetings > 1
                  ? <><span className="red">{ord(d.n)}</span> görüş · cəmi {d.meetings} qeydə alınmış görüş</>
                  : <><span className="red">Yeganə</span> qeydə alınmış görüş</>}</div>
              </div>
              <div className="tk-stub">
                {m.leagueLogo ? <img src={m.leagueLogo} alt="" width="34" height="34" /> : <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><circle cx="12" cy="12" r="10" /><path d="M12 7l4 3-1.5 5h-5L8 10z" /></svg>}
                <span>{full}</span>
                <i aria-hidden="true" />
              </div>
            </div>
          </div>
        </div>
        <div className={m.img ? 'mp-photo has-img' : 'mp-photo'} style={{ '--a': h.c, '--b': a.c }}>
          {/* the big picture at the top of the page: the likely Largest Contentful Paint element */}
          {m.img ? <Photo src={m.img} alt={`${h.n} – ${a.n} matçının keçirildiyi stadion: ${d.venue}`} width={1280} height={720} sizes="(max-width: 900px) 100vw, 60vw" priority /> : null}
          {m.img && m.imgCredit ? <small className="mp-credit">Foto: {m.imgCredit}</small> : null}
        </div>
      </section>

      <section className="mp-body">
        <aside className="mp-side">
          <div className="stats">
            <div className="actions">
              <button className={watched ? 'on' : ''} aria-pressed={watched} aria-label="Baxılıb" title="Baxılıb kimi işarələ" style={{ color: 'var(--accent)' }} onClick={() => setMark(m.id, 'watched', !watched)}>{IC.eye}<span>{fmt(Math.max(0, views))}</span></button><i className="div" />
              <button className={liked ? 'on' : ''} aria-pressed={liked} aria-label="Bəyən" title="Bu matçı bəyən" style={{ color: '#ef2b3a' }} onClick={() => setMark(m.id, 'liked', !liked)}>{IC.heart}<span>{fmt(Math.max(0, likes))}</span></button><i className="div" />
            </div>
            <div className="rate">
              <div className="rate-bars" role="group" aria-label="Matçı qiymətləndirin">
                {Array.from({ length: 10 }, (_, k) => 10 - k).map(i => (
                  <button key={i} className={`seg ${i <= shown ? 'on' : ''} ${mine ? 'mine' : ''}`} style={{ height: 8 + i * 2.6 }} aria-label={`10 üzərindən ${i} qiymət ver`} onClick={() => rate(i)} />
                ))}
              </div>
              <div className="rate-text"><b>{stats?.ratings ? avg.toFixed(1) : '–'}</b>orta · {fmt(stats?.ratings || 0)} qiymət<br />{mine ? `Siz ${mine}/10 qiymət verdiniz · silmək üçün yenidən toxunun` : me ? 'Matçı qiymətləndirmək üçün çubuğa toxunun' : 'Matçı qiymətləndirmək üçün daxil olun və çubuğa toxunun'}</div>
            </div>
          </div>
          <div className="notch" />
          <div className="more">
            <div className="mp-title"><h2>Əlavə məlumat</h2></div>
            <dl><dt>Başlanğıc</dt><dd>{d.ko}</dd><dt>Tamaşaçı sayı</dt><dd>{d.att}</dd><dt>Turnir</dt><dd>{full}</dd></dl>
            {/* goals and cards come from the fixture_events table; without events show goals per team instead */}
            <MatchEvents m={m} initialEvents={init?.events} fallback={
              <ol className="goals">
                {m.hs + m.as
                  ? goals.map(([t, n]) => <li key={t}><b>{n}</b><MiniBadge t={t === m.h ? h : a} />qol</li>)
                  : <li>Qol yoxdur</li>}
                {m.ph + m.pa ? <li><b>Pen.</b>{m.ph}–{m.pa}</li> : null}
              </ol>} />
          </div>
        </aside>

        <div className="mp-main">
          <div className="tabs" role="tablist">
            <button role="tab" aria-selected="true">paylaşımlar{(pcount ?? stats?.posts) == null ? null : <span className="tab-count">{fmt(pcount ?? stats?.posts)}</span>}</button>
          </div>
          <MatchPosts m={m} brief={brief} initialPosts={init?.posts} active onCount={setPcount} />
          <MatchReviews reviews={init?.reviews} />
        </div>
      </section>
    </main>
  );
}

// Goals and cards: GET /api/matches/:id/events (table fixture_events). Home events on the left, away on the right.
const EV = {
  goal: { icon: '⚽', label: '' }, penalty_goal: { icon: '⚽', label: 'pen.' }, own_goal: { icon: '⚽', label: 'ö.q.', own: true },
  yellow_card: { icon: '🟨', label: '' }, second_yellow: { icon: '🟨🟥', label: '' }, red_card: { icon: '🟥', label: '' }
};
function MatchEvents({ m, fallback, initialEvents }) {
  const [events, setEvents] = useState(initialEvents ?? null);
  useEffect(() => {
    if (initialEvents) return;      // the server already sent them (they do not depend on who is looking)
    let dead = false;
    fetch('/api/matches/' + m.id + '/events', { cache: 'no-store' }).then(r => r.ok ? r.json() : null)
      .then(j => { if (!dead) setEvents(j?.events || []); }).catch(() => { if (!dead) setEvents([]); });
    return () => { dead = true; };
  }, [m.id]);                                      // eslint-disable-line react-hooks/exhaustive-deps
  if (!events?.length) return fallback;
  return (
    <ol className="ev" aria-label="Qollar və kartlar">
      {events.map((e, i) => {
        const t = EV[e.type] || { icon: '•', label: '' };
        const body = (
          <span className="ev-who">
            <span className="ev-ic" aria-hidden="true">{t.icon}</span>
            <b>{e.player || 'Naməlum'}</b>{t.label ? <em> ({t.label})</em> : null}
            {e.assist ? <small>ötürmə: {e.assist}</small> : null}
          </span>
        );
        return (
          <li key={i} className={'ev-row ' + e.side}>
            {e.side === 'home' ? body : <span />}
            <time className="ev-min">{e.minute ? e.minute + "'" : ''}</time>
            {e.side === 'away' ? body : <span />}
          </li>
        );
      })}
    </ol>
  );
}

// Feed posts that tag this match: GET /api/posts?matchId=
// `initialPosts` = what the server read for an anonymous visitor (real HTML for search engines); a signed-in visitor gets a fresh copy with their liked / mine flags.
function MatchPosts({ m, brief, initialPosts, active, onCount }) {
  const { meReady, me } = useData();
  const [posts, setPosts] = useState(initialPosts ?? null), [error, setError] = useState(''), [open, setOpen] = useState(() => new Set());
  const who = me?.handle || '';
  const seen = useRef(false);
  const load = useCallback(() => fetch('/api/posts?tab=latest&limit=50&matchId=' + m.id, { cache: 'no-store' })
    .then(async r => { const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'HTTP ' + r.status); setPosts(j.posts); setError(''); })
    .catch(e => { setError(e.message); setPosts(p => p || []); }), [m.id]);
  useEffect(() => {
    if (!active || !meReady) return;
    if (initialPosts && !who && !seen.current) { seen.current = true; return; }
    seen.current = true; load();
  }, [active, meReady, who, load]);                // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (posts) onCount?.(posts.length); }, [posts, onCount]);
  const toggle = id => setOpen(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const edit = async (p, body) => { const { post } = await sendJSON('/api/posts/' + p.id, 'PUT', { body }); setPosts(l => l.map(x => x.id === p.id ? post : x)); };
  const remove = async p => { await sendJSON('/api/posts/' + p.id, 'DELETE', {}); setPosts(l => l.filter(x => x.id !== p.id)); };
  return (
    <>
      <PostComposer defaultTag={m.id} defaultMatch={brief} onPosted={post => setPosts(p => post.matchId === m.id ? [post, ...(p || [])] : p)} />
      {error && <p className="st-err c-err" role="alert">Paylaşımları yükləmək mümkün olmadı: {error}</p>}
      {posts === null ? <p className="empty">Yüklənir…</p> : posts.length ? posts.map(p => (
        <PostCard key={p.id} p={p} m={brief} isOpen={open.has(p.id)} onToggle={() => toggle(p.id)} onEdit={edit} onDelete={remove}
          onReplies={n => setPosts(l => l.map(x => x.id === p.id ? { ...x, replies: n } : x))} />
      )) : <p className="empty">Bu matç haqqında hələ paylaşım yoxdur.</p>}
    </>
  );
}

// Fan reviews of this match (title, rating, text), written into the page by the server. Nothing is shown until someone has reviewed the match.
function MatchReviews({ reviews }) {
  if (!reviews?.length) return null;
  return (
    <section className="mp-reviews" aria-labelledby="mp-reviews-h">
      <h2 id="mp-reviews-h">Rəylər <span className="tab-count">{reviews.length}</span></h2>
      <ul>
        {reviews.map(r => (
          <li key={r.id} id={'review-' + r.id}>
            <h3>{r.title}</h3>
            <p className="rv-meta"><b>{r.rating}/10</b> · <Link href={profileHref(r.user.handle)}>{r.user.name}</Link> · <time dateTime={new Date(r.at).toISOString()} suppressHydrationWarning>{shortDate(r.at)}</time>{r.likes ? ` · ${r.likes} bəyənmə` : ''}</p>
            {r.body ? <p className="rv-body">{r.body}</p> : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
