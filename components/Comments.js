'use client';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useData } from './DataProvider';
import { Avatar, Composer, LikeButton } from './ui';
import { sendJSON } from '@/lib/profile';
import { newSeed, pickRandom } from '@/lib/shuffle';
import { profileHref, timeAgo } from '@/lib/util';

// Comments for ANY thing: type = 'review' | 'post', id = that thing's id.
// Saved in the `comments` table. Write, reply, edit and delete your own, like anyone's.
// `initialComments` = the comments the server already read (anonymous view). The section then starts with them (so they are in the HTML
// that search engines download) and only reloads when someone is signed in, to get the right "liked" / "mine" flags.
// With server comments the first order is "Newest": a random order would differ between server and browser. "Mix" is still one click away.
export default function CommentSection({ type, id, placeholder = 'Şərh əlavə et', onCount, max = 1000, initialComments }) {
  const { me, meReady } = useData();
  const [list, setList] = useState(initialComments ?? null), [error, setError] = useState(''), [sort, setSort] = useState(initialComments ? 'new' : 'mix');   // 'mix' = random order, new on every reload
  const [seed, setSeed] = useState(() => newSeed());

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/comments?type=${type}&id=${id}&sort=new`, { cache: 'no-store' });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || 'HTTP ' + res.status);
      setList(j.comments); setError('');
    } catch (e) { setError(e.message); setList(l => l || []); }
  }, [type, id]);
  const seen = useRef(false);
  useEffect(() => {                                                          // reload when signing in/out so "liked" and "mine" are right
    if (!meReady) return;
    if (initialComments && !me && !seen.current) { seen.current = true; return; }   // anonymous visitor: what the server sent is already right
    seen.current = true; load();
  }, [load, meReady, me?.handle]);                                           // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {          // arriving from an e-mail link (#comment-123): scroll to that comment once the list is on screen
    if (!list || typeof location === 'undefined' || !/^#comment-\d+$/.test(location.hash)) return;
    const el = document.getElementById(location.hash.slice(1));
    if (el) { el.scrollIntoView({ block: 'center' }); el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 2500); }
  }, [!!list]);                                                              // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (list) onCount?.(list.length); }, [list]);            // eslint-disable-line react-hooks/exhaustive-deps

  const add = async (text, parentId) => {
    const { comment } = await sendJSON('/api/comments', 'POST', { type, id, body: text, parentId });
    setList(l => [...(l || []), comment]);
  };
  const edit = async (c, text) => {
    const { comment } = await sendJSON('/api/comments/' + c.id, 'PUT', { body: text });
    setList(l => l.map(x => x.id === c.id ? comment : x));
  };
  const remove = async c => {
    await sendJSON('/api/comments/' + c.id, 'DELETE', {});
    setList(l => l.filter(x => x.id !== c.id && x.parentId !== c.id));
  };

  const mixed = useMemo(() => pickRandom((list || []).filter(c => c.parentId == null), { seed, comments: () => 0, author: c => c.user.handle, halfLifeHours: 24 * 7, floor: 0.3 }), [list, seed]);
  if (!list) return <p className="empty">Şərhlər yüklənir…</p>;
  const top = list.filter(c => c.parentId == null);
  const kids = pid => list.filter(c => c.parentId === pid).sort((a, b) => new Date(a.at) - new Date(b.at));
  // "new" shows newest first; the list from the server is already sorted, replies/new posts are appended locally
  const ordered = sort === 'mix' ? mixed : sort === 'top' ? [...top].sort((a, b) => b.likes - a.likes || new Date(b.at) - new Date(a.at)) : [...top].sort((a, b) => new Date(b.at) - new Date(a.at));

  return (
    <div className="cs">
      <Composer placeholder={placeholder} onPost={t => add(t)} max={max} />
      {error && <p className="st-err c-err" role="alert">Şərhləri yükləmək mümkün olmadı: {error}</p>}
      {list.length > 1 && (
        <div className="cs-sort" role="group" aria-label="Şərhləri sırala">
          {[['mix', 'Qarışıq'], ['new', 'Ən yeni'], ['top', 'Ən çox bəyənilən']].map(([k, l]) => <button key={k} className={sort === k ? 'on' : ''} aria-pressed={sort === k} onClick={() => { if (k === 'mix' && sort === 'mix') setSeed(newSeed()); setSort(k); }}>{l}</button>)}
        </div>
      )}
      <div className="cs-list">
        {ordered.map(c => <CommentItem key={c.id} c={c} replies={kids(c.id)} onReply={add} onEdit={edit} onDelete={remove} max={max} />)}
      </div>
      {!list.length && !error && <p className="empty">Hələ şərh yoxdur. İlk siz olun.</p>}
    </div>
  );
}

function CommentItem({ c, replies, onReply, onEdit, onDelete, max }) {
  const [mode, setMode] = useState(null);   // null | 'edit' | 'reply'
  return (
    <div className="cs-thread">
      <CommentCard c={c} mode={mode} setMode={setMode} onEdit={onEdit} onDelete={onDelete} onReply={onReply} max={max} canReply />
      {mode === 'reply' && (
        <div className="cs-reply-box"><Composer placeholder={`${c.user.name} adlı istifadəçiyə cavab`} button="Cavab ver" max={max} onPost={async t => { await onReply(t, c.id); setMode(null); }} /></div>
      )}
      {replies.length > 0 && (
        <div className="cs-replies">
          {replies.map(r => <ReplyItem key={r.id} c={r} parent={c} onReply={onReply} onEdit={onEdit} onDelete={onDelete} max={max} />)}
        </div>
      )}
    </div>
  );
}

function ReplyItem({ c, parent, onReply, onEdit, onDelete, max }) {
  const [mode, setMode] = useState(null);
  return (
    <>
      <CommentCard c={c} mode={mode} setMode={setMode} onEdit={onEdit} onDelete={onDelete} onReply={onReply} max={max} canReply small />
      {mode === 'reply' && <div className="cs-reply-box"><Composer placeholder={`${c.user.name} adlı istifadəçiyə cavab`} button="Cavab ver" max={max} onPost={async t => { await onReply(t, parent.id); setMode(null); }} /></div>}
    </>
  );
}

function CommentCard({ c, mode, setMode, onEdit, onDelete, canReply, small, max }) {
  const [text, setText] = useState(c.body), [busy, setBusy] = useState(false), [err, setErr] = useState(''), [confirm, setConfirm] = useState(false);
  useEffect(() => setText(c.body), [c.body]);

  const save = async e => {
    e.preventDefault();
    const t = text.trim(); if (!t) { setErr('Şərh boş ola bilməz'); return; }
    if (t === c.body) { setMode(null); return; }
    setBusy(true); setErr('');
    try { await onEdit(c, t); setMode(null); } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  const del = async () => {
    setBusy(true); setErr('');
    try { await onDelete(c); } catch (x) { setErr(x.message); setBusy(false); setConfirm(false); }
  };

  return (
    <article className={`comment${small ? ' small' : ''}`} id={'comment-' + c.id}>
      <div className="c-head">
        <Avatar name={c.user.name} src={c.user.avatar} className="c-avatar" />
        <div><Link className="c-name" href={profileHref(c.user.handle)}>{c.user.name}</Link>
          <div className="c-time" suppressHydrationWarning>@{c.user.handle} · {timeAgo(c.at)}{c.editedAt ? ' · redaktə edilib' : ''}</div></div>
      </div>
      {mode === 'edit' ? (
        <form className="c-editform" onSubmit={save}>
          <textarea value={text} onChange={e => { setText(e.target.value); setErr(''); }} maxLength={max} rows={3} aria-label="Şərhinizi redaktə edin" autoFocus />
          <div className="c-acts"><button type="submit" className="btn primary sm" disabled={busy}>Saxla</button><button type="button" className="btn ghost sm" onClick={() => { setText(c.body); setMode(null); setErr(''); }}>Ləğv et</button></div>
        </form>
      ) : <p className="c-text">{c.body}</p>}
      {err && <p className="st-err c-err" role="alert">{err}</p>}
      <div className="c-foot">
        <LikeButton type="comment" id={c.id} count={c.likes} liked={c.liked} />
        <div className="c-acts">
          {canReply && <button className="c-act" onClick={() => setMode(mode === 'reply' ? null : 'reply')}>Cavab ver</button>}
          {c.mine && mode !== 'edit' && <button className="c-act" onClick={() => { setMode('edit'); setConfirm(false); }}>Redaktə et</button>}
          {c.mine && (confirm
            ? <><button className="c-act danger" onClick={del} disabled={busy}>Silinsin?</button><button className="c-act" onClick={() => setConfirm(false)}>Xeyr</button></>
            : <button className="c-act" onClick={() => setConfirm(true)}>Sil</button>)}
        </div>
      </div>
    </article>
  );
}
