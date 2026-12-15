'use client';
import Link from 'next/link';
import { notFound, useParams, useSearchParams } from 'next/navigation';
import { Fragment, useEffect, useState } from 'react';
import { useData } from '../DataProvider';
import MatchCard from '../MatchCard';
import PostCard from '../PostCard';
import { Avatar, FollowButton, UserCard } from '../ui';
import { PTABS, SORTS } from '@/lib/consts';
import { fetchProfile, fromApi } from '@/lib/profile';
import { timeAgo } from '@/lib/util';
import { daysAgo, hue, tAgo, uniq } from '@/lib/util';
import Photo from '../Photo';

// cover = an optional banner image; without one the card keeps the striped gradient placeholder
function PCard({ href, t, meta, d, a, b, cover }) {
  return (
    <Link className="pcard" href={href}>
      <div className="pc-img" style={{ '--a': a, '--b': b }}><Photo src={cover} alt={t} width={480} height={105} sizes="(max-width: 700px) 100vw, 420px" /></div><h3>{t}</h3>
      <div className="pc-m"><span>{meta}</span><time>{daysAgo(Math.max(1, Math.round(d)))}</time></div>
    </Link>
  );
}

export default function ProfileView() {
  const d = useData();
  const raw = useParams().u;
  let h = raw; try { h = decodeURIComponent(raw); } catch {}
  const sp = useSearchParams();
  let tab = sp.get('tab'), sub = sp.get('type');
  if (tab === 'likedposts') { tab = 'liked'; sub = 'posts'; }          // old links: the liked posts / comments used to be tabs of their own
  else if (tab === 'likedcomments') { tab = 'liked'; sub = 'comments'; }
  if (!PTABS.some(t => t[0] === tab)) tab = 'activity';
  if (tab !== 'liked' || !LIKED_SEGS.some(x => x[0] === sub)) sub = 'games';
  if (d.status !== 'ready') return null;
  return <ProfileLoader key={h} h={h} tab={tab} sub={sub} />;
}

// Loads the profile from PostgreSQL (/api/users/:handle). A handle that is not in the users table gets a "no such user" page.
function ProfileLoader({ h, tab, sub }) {
  const { T, byId, me } = useData();
  const [st, setSt] = useState({ phase: 'loading' });

  useEffect(() => {
    let dead = false;
    fetchProfile(h)
      .then(api => { if (!dead) setSt(api ? { phase: 'ready', u: fromApi(api, { byId, T }) } : { phase: 'missing' }); })
      .catch(e => { if (!dead) setSt({ phase: 'error', error: e.message }); });
    return () => { dead = true; };
    // re-fetch after the settings page saved (me changes) so the own profile is never stale
  }, [h, byId, T, me]);

  if (st.phase === 'loading') return <main id="profilePage"><div className="pf-cover" style={{ '--h': hue(h) }} /></main>;
  if (st.phase === 'missing') notFound();
  if (st.phase === 'error') return <main id="profilePage"><div className="pf-cover" style={{ '--h': hue(h) }} /><div className="pf-wrap"><p className="pf-note" role="alert">Bu profili yükləmək mümkün olmadı: {st.error}</p></div></main>;
  return <ProfilePage key={h + '|' + tab + '|' + sub} h={h} tab={tab} sub={sub} u={st.u} />; // filters/sort reset when the profile or tab changes
}

// The Liked tab has one segment per kind of thing the user liked (shown as a switch above the list).
const LIKED_SEGS = [['games', 'Matçlar'], ['posts', 'Paylaşımlar'], ['comments', 'Şərhlər']];

const ACT = {
  watched: ['Baxdı', 'eye'], liked: ['Bəyəndi', 'heart'], review: ['Rəy yazdı', 'star'], comment: ['Şərh yazdı', 'chat'], follow: ['İzləməyə başladı', 'user'],
};
const ICON = {
  eye: <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zm10-3a3 3 0 1 0 0 6 3 3 0 0 0 0-6z" />,
  heart: <path d="M12 21s-8-5.3-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.7-8 11-8 11z" />,
  pin: <path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12zm0-9a3 3 0 1 1 0-6 3 3 0 0 1 0 6z" />,
  star: <path d="M12 2l3 6.5 7 .9-5.2 4.8 1.4 7L12 17.8 5.8 21.2l1.4-7L2 9.4l7-.9z" />,
  user: <path d="M12 12a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zm-9 9c0-5 4-7 9-7s9 2 9 7z" />,
  chat: <path d="M4 4h16v12H9l-5 4z" />,
};

function ActivityRow({ a, label, mhref }) {
  const [verb, icon] = ACT[a.type] || ['', 'eye'];
  let what = null;
  if (a.match) what = <Link href={mhref(a.match)}>{label(a.match)}</Link>;
  if (a.type === 'follow') what = <Link href={`/profile/${a.handle}`}>{a.name || a.handle}</Link>;
  return (
    <li>
      <span className={`act-ic t-${a.type}`}><svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true">{ICON[icon]}</svg></span>
      <div><span className="act-v">{verb}</span> {what}
        {a.type === 'review' && <div className="act-q">“{a.title}” <b>{a.rating}/10</b></div>}
        {a.type === 'comment' && <div className="act-q">“{a.title}”</div>}</div>
      <time>{a.min < 1 ? 'indicə' : tAgo(a.min) + ' əvvəl'}</time>
    </li>
  );
}

// Posts / comments of one user, fetched when that tab or segment is opened.
//   mode 'written': what the user wrote themselves (Posts and Comments tabs)   -> /api/users/:h/written
//   mode 'liked'  : what the user liked (segments of the Liked tab)             -> /api/users/:h/likes
function UserContent({ h, mode, type, name, q, s }) {
  const { byId } = useData();
  const [st, setSt] = useState({ phase: 'loading' }), [open, setOpen] = useState(() => new Set());
  useEffect(() => {
    let dead = false;
    fetch(`/api/users/${encodeURIComponent(h)}/${mode === 'written' ? 'written' : 'likes'}?type=${type}`, { cache: 'no-store' })
      .then(async r => { const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error || 'HTTP ' + r.status); return j; })
      .then(j => { if (!dead) setSt({ phase: 'ready', items: j.posts || j.comments || [] }); })
      .catch(e => { if (!dead) setSt({ phase: 'error', message: e.message }); });
    return () => { dead = true; };
  }, [h, mode, type]);
  if (st.phase === 'loading') return <p className="empty">Yüklənir…</p>;
  if (st.phase === 'error') return <p className="pf-note" role="alert">Bunu yükləmək mümkün olmadı: {st.message}</p>;
  const text = x => (x.body || x.title || '').toLowerCase();
  let items = st.items.filter(x => !q || text(x).includes(q.toLowerCase()));
  if (s === 'az') items = [...items].sort((a, b) => text(a).localeCompare(text(b)));
  else if (s === 'old') items = [...items].reverse();
  if (!items.length) return <p className="empty">{q ? 'Axtarışınıza uyğun heç nə tapılmadı.' : mode === 'written' ? `${name} hələ ${type === 'post' ? 'paylaşım etməyib' : 'şərh yazmayıb'}.` : `${name} hələ heç bir ${type === 'post' ? 'paylaşımı' : 'şərhi'} bəyənməyib.`}</p>;
  if (type === 'post') return items.map(p => (
    <PostCard key={p.id} p={p} m={p.matchId ? byId(p.matchId) : null} isOpen={open.has(p.id)}
      onToggle={() => setOpen(o => { const n = new Set(o); n.has(p.id) ? n.delete(p.id) : n.add(p.id); return n; })} />
  ));
  if (type === 'comment') return <div className="pf-lc">{items.map(c => {
    const href = c.type === 'post' ? `/post/${c.targetId}` : null;
    const on = c.type === 'post' ? 'paylaşım üzərində' : 'rəy üzərində';
    return (
      <article key={c.id} className="comment">
        <div className="c-head">
          <Avatar name={c.user.name} src={c.user.avatar} className="c-avatar" />
          <div><Link className="c-name" href={`/profile/${c.user.handle}`}>{c.user.name}</Link><div className="c-time">{timeAgo(c.at)}</div></div>
        </div>
        <p className="c-text">“{c.body}”</p>
        <div className="c-foot">{href ? <Link className="chip" href={href}><span className="t">{on}</span></Link> : <span className="t">{on}</span>}<span className="c-time">♥ {c.likes}</span></div>
      </article>
    );
  })}</div>;
  return null;
}

function ProfilePage({ h, tab, sub, u }) {
  const { T, matches, label, mhref } = useData();
  const { me: session } = useData();
  const me = !!session && h === session.handle;
  const [q, setQ] = useState(''), [f, setF] = useState(''), [s, setS] = useState('new');

  const stats = [['matches', u.watched.length, 'Baxılanlar'], ['liked', u.liked.length, 'Bəyənilənlər'], ['posts', u.counts.posts, 'Paylaşımlar']];
  const likedGames = tab === 'liked' && sub === 'games';
  const likedOther = tab === 'liked' && !likedGames;          // liked posts / comments come from the API
  const written = tab === 'posts' || tab === 'comments';      // what this user wrote themselves
  const filterOpts = tab === 'matches' || likedGames
    ? ['Liqa', ...uniq(matches, 'comp')].map((c, i) => [i ? c : '', c])
    : tab === 'reviews' ? [['', 'Bütün qiymətlər'], ['8', '8+ qiymət'], ['9', '9+ qiymət']] : null;

  // ---- list ----
  let list = null;
  if (written) {
    list = <UserContent key={tab} h={h} mode="written" type={tab === 'posts' ? 'post' : 'comment'} name={u.name} q={q} s={s} />;
  } else if (likedOther) {
    list = <UserContent key={sub} h={h} mode="liked" type={{ posts: 'post', comments: 'comment' }[sub]} name={u.name} q={q} s={s} />;
  } else {
    let items = [], mode = 'cards';
    const daysOf = (key, m) => u.days[key][m.id] ?? 1;
    if (tab === 'activity') {
      mode = 'activity';
      items = u.activity.filter(a => a.type !== 'onsite').map((a, i) => ({ key: i, d: a.min / 1440, x: `${ACT[a.type]?.[0] || ''} ${a.match ? label(a.match) : a.name || a.title || ''}`, node: <ActivityRow a={a} label={label} mhref={mhref} /> }));
    } else if (tab === 'matches' || likedGames) {
      mode = 'grid';
      items = ({ matches: u.watched, liked: u.liked })[tab].map(m => ({ key: m.id, d: daysOf(tab, m), x: label(m), f: m.comp, node: <MatchCard m={m} /> }));
    } else if (tab === 'reviews') {
      items = u.reviews.map((v, i) => ({ key: i, d: v.d, x: v.t + ' ' + label(v.m), f: v.r,
        node: <PCard href={mhref(v.m)} t={v.t} meta={`${T[v.m.h].n} ${v.m.hs}–${v.m.as} ${T[v.m.a].n} · ${v.r}/10`} d={v.d} a={T[v.m.h].c} b={T[v.m.a].c} /> }));
    } else { // followers | following
      mode = 'users';
      items = u[tab].map(x => ({ key: x.h, d: 0, x: x.name + ' ' + x.h, node: <UserCard u={x} /> }));
    }
    if (f) items = items.filter(i => tab === 'reviews' ? i.f >= +f : i.f === f);
    if (q) items = items.filter(i => i.x.toLowerCase().includes(q.toLowerCase()));
    items.sort(s === 'az' ? (a, b) => a.x.localeCompare(b.x) : s === 'old' ? (a, b) => b.d - a.d : (a, b) => a.d - b.d);
    list = items.length
      ? <div className={mode === 'grid' ? 'match-grid' : mode === 'users' ? 'pf-users' : mode === 'activity' ? '' : 'pf-cards'}>
          {mode === 'activity' ? <ul className="pf-act">{items.map(i => <Fragment key={i.key}>{i.node}</Fragment>)}</ul> : items.map(i => <Fragment key={i.key}>{i.node}</Fragment>)}
        </div>
      : <p className="empty">{q || f ? 'Axtarışınıza və ya filtrinizə uyğun heç nə tapılmadı.' : tab === 'activity' ? `${u.name} hələ heç bir fəaliyyət göstərməyib.` : `${u.name} üçün burada hələ heç nə yoxdur.`}</p>;
  }

  const cover = u.banner ? undefined : { '--h': u.hue ?? hue(h) };

  useEffect(() => {      // phones: the section tabs scroll sideways, keep the active one in view (does not scroll the page)
    const n = document.querySelector('.pf-side'), a = n?.querySelector('a.on');
    if (n && a && n.scrollWidth > n.clientWidth) n.scrollLeft = a.offsetLeft - (n.clientWidth - a.offsetWidth) / 2;
  }, [tab]);

  return (
    <main id="profilePage">
      <div className={`pf-cover${u.banner ? ' img' : ''}`} style={cover}>
        {/* the banner is decoration (the name is right below it), but it is the big picture at the top of the page */}
        {u.banner ? <Photo src={u.banner} width={1280} height={230} sizes="100vw" priority /> : null}
      </div>
      <div className="pf-wrap">
        <header className="pf-head">
          <Avatar name={u.name} src={u.avatar} className="pf-av" />
          <div className="pf-id"><div className="pf-name"><h1>{u.name}</h1>{me && <Link className="follow pf-edit" href="/settings">Profili redaktə et</Link>}</div><div className="handle">@{u.h}</div>
            <div className="pf-follow">
              <Link href={`/profile/${u.h}?tab=followers`}><b>{u.followers.length}</b> İzləyici</Link>
              <Link href={`/profile/${u.h}?tab=following`}><b>{u.following.length}</b> İzlənilən</Link>
            </div>
            {u.bio ? <p className="pf-bio">{u.bio}</p> : null}
            <ul className="pf-meta">
              {u.loc && u.loc !== '—' ? <li><svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">{ICON.pin}</svg>{u.loc}</li> : null}
              <li>Qoşulub: {u.joined}</li>
              {u.fav ? <li>Azarkeşi: <Link href={`/search?q=${encodeURIComponent(u.fav.n)}`}>{u.fav.n}</Link></li> : null}
            </ul>
            {!me && <div className="pf-btns"><FollowButton h={u.h} /></div>}</div>
          <div className="pf-stats">{stats.map(([k, n, l]) => <Link key={k} href={`/profile/${u.h}?tab=${k}`}><b>{n}</b>{l}</Link>)}</div>
        </header>
        <div className="pf-body">
          <nav className="pf-side" aria-label="Profil bölmələri">
            <Link href={`/profile/${h}?tab=activity`} className={tab === 'activity' ? 'on' : ''}>Fəaliyyət</Link>
            <Link href={`/profile/${h}?tab=matches`} className={tab === 'matches' ? 'on' : ''}>Baxılanlar</Link>
            <Link href={`/profile/${h}?tab=liked`} className={tab === 'liked' ? 'on' : ''}>Bəyənilənlər</Link>
            <div className="pf-sep" role="separator" />
            <Link href={`/profile/${h}?tab=posts`} className={tab === 'posts' ? 'on' : ''}>Paylaşımlar</Link>
            <Link href={`/profile/${h}?tab=comments`} className={tab === 'comments' ? 'on' : ''}>Şərhlər</Link>
          </nav>
          <section>
            {tab === 'liked' && (
              <div className="pf-seg" role="tablist" aria-label="İstifadəçinin bəyəndikləri">
                {LIKED_SEGS.map(([k, l]) => (
                  <Link key={k} role="tab" aria-selected={sub === k} className={sub === k ? 'on' : ''} replace scroll={false}
                    href={`/profile/${h}?tab=liked${k === 'games' ? '' : '&type=' + k}`}>{l}</Link>
                ))}
              </div>
            )}
            <div className="pf-tools">
              <input type="search" placeholder="Axtar" aria-label="Bu səhifədə axtar" value={q} onChange={e => setQ(e.target.value)} /><span className="sp" />
              {tab !== 'about' && filterOpts && (
                <select aria-label="Filtr" value={f} onChange={e => setF(e.target.value)}>{filterOpts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
              )}
              <button onClick={() => setS(SORTS[(SORTS.findIndex(x => x[0] === s) + 1) % 3][0])}>Sırala: {SORTS.find(x => x[0] === s)[1]} ⇅</button>
            </div>
            <div>{list}</div>
          </section>
        </div>
      </div>
    </main>
  );
}
