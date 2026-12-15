'use client';
import Link from 'next/link';
import { notFound, useRouter, useParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useData } from '../DataProvider';
import PostCard from '../PostCard';
import CommentSection from '../Comments';
import { sendJSON } from '@/lib/profile';
import { parseId } from '@/lib/slug';

// One post on its own page (/post/:id): where a post's share link, its timestamp and search results lead.
// Left column: the post, then its replies underneath. Right column: recommended posts.
//
// The server (app/post/[id]/page.js) reads the post, its replies and the tagged match and passes them in, so the text, author, date and
// replies are real HTML in the first response. The browser then only refetches when someone is signed in (to get the liked / mine flags).
// Without initialPost (database hiccup on the server) the view loads the post itself, as it always did.
export default function PostView({ initialPost, initialComments, initialMatch }) {
  const d = useData();
  const id = parseId(useParams().id) || 'x', router = useRouter();
  const [st, setSt] = useState(initialPost ? { phase: 'ready', post: initialPost } : { phase: 'loading' });
  const who = d.me?.handle || '';
  const seen = useRef(false);

  useEffect(() => {
    if (!d.meReady) return;
    if (initialPost && !who && !seen.current) { seen.current = true; return; }   // signed out: the server's copy is already right
    seen.current = true;
    let dead = false;
    fetch('/api/posts/' + encodeURIComponent(id), { cache: 'no-store' })
      .then(async r => { const j = await r.json().catch(() => ({})); if (r.status === 404) return { phase: 'missing' }; if (!r.ok) throw new Error(j.error || 'HTTP ' + r.status); return { phase: 'ready', post: j.post }; })
      .catch(e => ({ phase: 'error', message: e.message }))
      .then(s => { if (!dead) setSt(old => s.phase === 'error' && old.post ? old : s); });   // keep showing the server's copy if only the refresh fails
    return () => { dead = true; };
  }, [id, d.meReady, who]);                                                          // eslint-disable-line react-hooks/exhaustive-deps

  const back = <p className="pv-back"><Link href="/feed">← Lentə qayıt</Link></p>;
  if (st.phase === 'missing') notFound();
  if (!initialPost && (d.status !== 'ready' || !d.meReady)) return null;
  if (st.phase === 'loading') return <main className="fd-wrap pv"><p className="empty">Yüklənir…</p></main>;
  if (st.phase === 'error') return <main className="fd-wrap pv"><div>{back}<p className="pf-note" role="alert">Bu paylaşımı yükləmək mümkün olmadı: {st.message}</p></div></main>;
  const p = st.post;
  const m = initialMatch && initialMatch.id === p.matchId ? initialMatch : p.matchId && d.byId ? d.byId(p.matchId) : null;
  const text = String(p.body || '').replace(/\s+/g, ' ').trim();
  return (
    <main className="fd-wrap pv">
      <div className="pv-main">
        {/* the page's one <h1>: who wrote what (visually hidden, the post itself is the visible heading) */}
        <h1 className="sr-only">{p.user.name} Futlog-da: {text ? '“' + (text.length > 110 ? text.slice(0, 109).trimEnd() + '…' : text) + '”' : (p.images.length === 1 ? 'şəkilli paylaşım' : 'şəkillərlə paylaşım')}</h1>
        {back}
        <PostCard p={p} m={m} isOpen noReplies
          onToggle={() => document.getElementById('replies')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
          onEdit={async (x, body) => { const { post } = await sendJSON('/api/posts/' + x.id, 'PUT', { body }); setSt({ phase: 'ready', post }); }}
          onDelete={async x => { await sendJSON('/api/posts/' + x.id, 'DELETE', {}); router.push('/feed'); }} />
        <section className="pv-replies" id="replies" aria-labelledby="pv-replies-h">
          <h2 id="pv-replies-h">Cavablar <span>{p.replies}</span></h2>
          <CommentSection type="post" id={p.id} placeholder="Cavab yaz" max={280} initialComments={initialComments}
            onCount={n => setSt(s => s.post && s.post.replies !== n ? { ...s, post: { ...s.post, replies: n } } : s)} />
        </section>
      </div>
      <aside className="fd-side pv-side" aria-label="Tövsiyə olunan paylaşımlar"><Recommended id={p.id} who={who} /></aside>
    </main>
  );
}

// A few other posts to read next: a weighted random pick of recent, liked and discussed posts, never the one you are on.
function Recommended({ id, who }) {
  const d = useData();
  const [list, setList] = useState(null);
  useEffect(() => {
    let dead = false;
    setList(null);
    fetch(`/api/posts?tab=mix&limit=6&exclude=${encodeURIComponent(id)}`, { cache: 'no-store' })
      .then(r => r.ok ? r.json() : { posts: [] }).catch(() => ({ posts: [] }))
      .then(j => { if (!dead) setList(j.posts || []); });
    return () => { dead = true; };
  }, [id, who]);
  return (
    <div className="fd-box pv-rec">
      <h2>Tövsiyə olunan paylaşımlar</h2>
      {list === null ? <p className="empty">Yüklənir…</p>
        : !list.length ? <p className="empty">Başqa paylaşım hələ yoxdur.</p>
        : <div className="pv-rec-list">{list.map(x => <PostCard key={x.id} p={x} m={x.matchId && d.byId ? d.byId(x.matchId) : null} compact />)}</div>}
    </div>
  );
}
