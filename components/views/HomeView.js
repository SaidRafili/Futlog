'use client';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useData } from '../DataProvider';
import MatchCard from '../MatchCard';
import PostCard from '../PostCard';
import { leagueRank } from '@/lib/leagues';
import { newSeed } from '@/lib/shuffle';
import { postPath } from '@/lib/slug';
import { timeAgo } from '@/lib/util';

// Home page posts: at least 9, 12 fills the 2, 3 and 4 column Pinterest layouts without a ragged last row
const POSTS_SHOWN = 12, POSTS_PHONE = 6;

// GET json from our API; resolves to null if it fails (the section then just shows its empty text)
const getJSON = url => fetch(url, { cache: 'no-store' }).then(r => r.ok ? r.json() : null).catch(() => null);

// How many columns the match grid currently has, so we can render complete rows that fill the whole width
function useGridCols(ref, deps) {
  const [cols, setCols] = useState(8);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const read = () => {
      const n = getComputedStyle(el).gridTemplateColumns.split(' ').filter(Boolean).length;
      if (n > 0) setCols(n);
    };
    read();
    const ro = new ResizeObserver(read); ro.observe(el);
    return () => ro.disconnect();
  }, deps);   // eslint-disable-line react-hooks/exhaustive-deps
  return cols;
}

// true on phones (<= 760px wide); false on the server and on the first paint, then it follows the screen
function usePhone() {
  const [phone, setPhone] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 760px)');
    const read = () => setPhone(mq.matches);
    read(); mq.addEventListener('change', read);
    return () => mq.removeEventListener('change', read);
  }, []);
  return phone;
}

// One pill per league, in the order of lib/leagues.js. Clicking it opens the matches page with only that league's games (newest first).
function LeaguePills({ matches }) {
  const leagues = useMemo(() => {
    const m = new Map();
    for (const x of matches) {
      const l = m.get(x.leagueId) || { id: x.leagueId, name: x.comp, logo: x.leagueLogo, n: 0 };
      l.n++; if (!l.logo && x.leagueLogo) l.logo = x.leagueLogo; m.set(x.leagueId, l);
    }
    return [...m.values()].sort((x, y) => leagueRank(x.id) - leagueRank(y.id));
  }, [matches]);
  const ref = useRef(null);
  const [edge, setEdge] = useState({ left: false, right: false });   // is there more content hidden on that side?

  const update = () => {
    const el = ref.current; if (!el) return;
    const left = el.scrollLeft > 1, right = el.scrollLeft + el.clientWidth < el.scrollWidth - 1;
    setEdge(e => e.left === left && e.right === right ? e : { left, right });
  };

  useEffect(() => {
    const el = ref.current; if (!el) return;
    update();
    // mouse wheel up/down scrolls the row sideways (only while it can still move that way, so the page scroll isn't trapped)
    const onWheel = e => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;         // trackpad sideways swipe already works natively
      const max = el.scrollWidth - el.clientWidth;
      if ((e.deltaY > 0 && el.scrollLeft < max - 1) || (e.deltaY < 0 && el.scrollLeft > 0)) {
        e.preventDefault();
        el.scrollLeft += e.deltaY;
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('scroll', update, { passive: true });
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null;
    ro?.observe(el);
    window.addEventListener('resize', update);
    return () => { el.removeEventListener('wheel', onWheel); el.removeEventListener('scroll', update); ro?.disconnect(); window.removeEventListener('resize', update); };
  }, [leagues.length]);

  const go = dir => { const el = ref.current; if (el) el.scrollBy({ left: dir * Math.max(160, el.clientWidth * 0.7), behavior: 'smooth' }); };

  if (!leagues.length) return null;
  return (
    <div className="lg-wrap">
      {edge.left && <button type="button" className="lg-arrow lg-prev" aria-label="Liqaları sola sürüşdür" onClick={() => go(-1)}>‹</button>}
      <nav className="lg-pills" aria-label="Liqalar" ref={ref}>
        {leagues.map(l => (
          <Link key={l.id} className="lg-pill" href={`/matches?league=${l.id}`}>
            <span className="lg-badge">{l.logo ? <img src={l.logo} alt="" width="20" height="20" loading="lazy" decoding="async" /> : l.name.slice(0, 1)}</span>
            {l.name}
          </Link>
        ))}
      </nav>
      {edge.right && <button type="button" className="lg-arrow lg-next" aria-label="Liqaları sağa sürüşdür" onClick={() => go(1)}>›</button>}
    </div>
  );
}

export default function HomeView() {
  const d = useData();
  const ready = d.status === 'ready';
  const [newest, setNewest] = useState([]), [posts, setPosts] = useState(null);
  const who = d.me?.handle || '';
  const gridRef = useRef(null);
  const cols = useGridCols(gridRef, [ready]);
  const phone = usePhone();
  const MATCH_ROWS = phone ? 2 : 1;                       // desktop / tablet: one row; phone: 2 columns x 2 rows = 4 matches (always whole rows)
  const want = Math.min(ready ? d.matches.length : 0, cols * MATCH_ROWS);
  // the last 7 days of results come first, ordered by league (Azerbaijan first), then everything older
  const weekAgo = ready && d.matches.length ? d.matches[0].ts - 7 * 86400000 : 0;
  const featured = ready ? [
    ...d.matches.filter(m => m.ts >= weekAgo).sort((a, b) => leagueRank(a.leagueId) - leagueRank(b.leagueId) || b.ts - a.ts),
    ...d.matches.filter(m => m.ts < weekAgo),
  ] : [];
  const shownMatches = featured.slice(0, want >= cols ? want - (want % cols) : want);

  // everything below comes from PostgreSQL; re-read after sign-in so the "liked" hearts are right
  useEffect(() => {
    if (!d.meReady) return;
    // random picks: a weighted random sample (liked / discussed / fresh items come up more often), different on every reload
    const seed = newSeed();   // a fresh seed on every page load / refresh -> a different random mix each time
    getJSON(`/api/posts?tab=mix&limit=${POSTS_SHOWN}&seed=${seed}`).then(j => setPosts(j?.posts || []));
    getJSON('/api/posts?tab=latest&limit=3').then(j => setNewest(j?.posts || []));   // "Recently added" stays newest-first
  }, [d.meReady, who]);

  // "Recently added": newest posts + newest finished matches, newest first
  const snip = t => { const x = String(t || '').replace(/\s+/g, ' ').trim(); return x.length > 70 ? x.slice(0, 69).trimEnd() + '…' : x || 'şəkil'; };
  const updates = ready ? [
    ...[...newest].sort((a, b) => new Date(b.at) - new Date(a.at)).slice(0, 3)
      .map(p => ({ key: 'p' + p.id, t: `${p.user.name} tərəfindən yeni paylaşım: ${snip(p.body)}`, href: postPath(p.id, p.body), at: new Date(p.at).getTime() })),
    ...d.matches.slice(0, 2).map(m => ({ key: 'm' + m.id, t: `Yeni matç əlavə olundu: ${d.label(m)}`, href: d.mhref(m), at: m.ts })),
  ].sort((x, y) => y.at - x.at) : [];

  return (
    <div className="page" id="home">
      <div className="ad-space" aria-hidden="true" />
      <main className="content">
        {/* the page's one <h1>: the site tagline (visually hidden, the logo above is the visible brand) */}
        <h1 className="sr-only">Futlog: izlədiyiniz futbol matçlarını qeyd edin, qiymətləndirin və yenidən xatırlayın</h1>
        {ready && <LeaguePills matches={d.matches} />}

        <section id="matches">
          <div className="sec-head"><h2>Bu həftənin ən yaxşı matçları</h2><Link href="/matches">Bütün matçlara bax</Link></div>
          <div className="match-grid match-grid-home" ref={gridRef}>{shownMatches.map(m => <MatchCard key={m.id} m={m} />)}</div>
        </section>

        <section id="posts">
          <div className="sec-head"><h2>Kəşf etmək üçün paylaşımlar</h2><Link href="/feed">Lentə keç</Link></div>
          {posts && !posts.length
            ? <p className="empty">Hələ paylaşım yoxdur. <Link href="/feed" style={{ color: 'var(--accent)' }}>İlk paylaşımı siz edin.</Link></p>
            : <div className="pin-grid">{ready && posts?.slice(0, phone ? POSTS_PHONE : POSTS_SHOWN).map(p => (
                <PostCard pin key={p.id} p={p} m={p.matchId ? d.byId(p.matchId) : null}
                  onReplies={n => setPosts(l => l.map(x => x.id === p.id ? { ...x, replies: n } : x))} />
              ))}</div>}
        </section>

        <section>
          <div className="sec-head"><h2>Son əlavə olunanlar</h2></div>
          <ul className="updates">
            {updates.map(u => <li key={u.key}><Link href={u.href}>{u.t}</Link><time>{timeAgo(u.at)}</time></li>)}
          </ul>
        </section>
      </main>
      <div className="ad-space" aria-hidden="true" />
    </div>
  );
}
