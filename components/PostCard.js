'use client';
import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useData } from './DataProvider';
import CommentSection from './Comments';
import { PostImages } from './PostMedia';
import { Avatar, LikeButton, MiniBadge, ShareButton } from './ui';
import { richParts } from '@/lib/richtext';
import { highlightParts } from '@/lib/fold';
import { profileHref, timeAgo } from '@/lib/util';
import { postPath } from '@/lib/slug';
import { MAX_POST } from '@/lib/consts';

const ico = d => <svg width="15" height="15" viewBox="0 0 24 24"><path d={d} /></svg>;
export const ICO = {
  heart: ico('M12 21s-8-5.3-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.7-8 11-8 11z'),
  chat: ico('M4 4h16v12H9l-5 4z'),
  link: ico('M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1'),
};

// Post text with clickable #hashtags (-> search), @mentions (-> profile) and https links. `mark` = search words to highlight.
export function PostText({ text, mark }) {
  const hl = (t, k) => mark?.length ? highlightParts(t, mark).map((x, j) => x.hit ? <mark key={k + j}>{x.t}</mark> : x.t) : t;
  return richParts(text).map((p, i) =>
    p.tag ? <Link key={i} className="p-tag" href={`/search?${new URLSearchParams({ q: '#' + p.tag, type: 'posts' })}`}>{hl(p.t, i)}</Link>
    : p.handle ? <Link key={i} className="p-tag" href={profileHref(p.handle)}>{hl(p.t, i)}</Link>
    : p.link ? <a key={i} className="p-tag" href={p.link} target="_blank" rel="noopener noreferrer nofollow ugc">{p.t}</a>
    : <span key={i}>{hl(p.t, i)}</span>);
}

// `m` is either a match from the global data, or a "brief" made on the server (lib/data.js matchBrief) that carries its own teams, link and label,
// so it can be drawn before the global data has loaded.
export function FeedMatch({ m }) {
  const { T, label, mhref } = useData();
  const h = m.th || T[m.h], a = m.ta || T[m.a];
  return (
    <Link className="p-match" href={m.href || mhref(m)} style={{ '--a': h.c, '--b': a.c }} aria-label={m.label || label(m)}>
      <span className="mini"><MiniBadge t={h} />{m.hs}–{m.as}<MiniBadge t={a} /></span>
      <span>{[m.comp, m.stage, m.season].filter(Boolean).join(' · ')}</span>
    </Link>
  );
}

// One feed post: text, pictures, tagged match, like / reply / share, and edit + delete for the author.
// Replies are comments of type 'post'. `noReplies` = do not render the reply thread inside the card (the post page shows it as its own column section). `mark` highlights search words (search results). `onEdit` / `onDelete` are async and may throw.
export default function PostCard({ p, m, isOpen, onToggle, onEdit, onDelete, onReplies, mark, compact, pin, noReplies }) {
  const [editing, setEditing] = useState(false), [v, setV] = useState(p.body), [err, setErr] = useState(''), [confirm, setConfirm] = useState(false);
  const save = async e => {
    e.preventDefault();
    const t = v.trim();
    if (!t && !p.images.length) { setErr('Paylaşım boş ola bilməz'); return; }
    if (t.length > MAX_POST) { setErr(`Paylaşımlar ${MAX_POST} simvolla məhdudlaşır`); return; }
    if (t === p.body) { setEditing(false); return; }
    try { await onEdit(p, t); setEditing(false); setErr(''); } catch (x) { setErr(x.message); }
  };
  const del = async () => { try { await onDelete(p); } catch (x) { setErr(x.message); setConfirm(false); } };
  const href = postPath(p.id, p.body);
  const router = useRouter();
  const go2 = e => { if (!e.defaultPrevented && !e.target.closest('a,button,input,textarea,form')) router.push(href); };
  const goAll = e => { if (noReplies || editing || e.defaultPrevented || e.target.closest('a,button,input,textarea,form,.replies,[role=dialog]') || window.getSelection?.().toString()) return; router.push(href); };
  const go = e => { if (compact && !e.defaultPrevented && !e.target.closest('a,button,input,textarea,form')) router.push(href); };
  const pic = compact && p.images?.[0];
  if (pin) {
    // Pinterest-style tile: picture on top at its own proportions, then text, tagged match and a small author / like / reply footer
    const im = p.images?.[0], ratio = im?.w && im?.h ? Math.min(Math.max(im.w / im.h, 0.66), 1.6) : null;
    return (
      <article className={im ? 'pin has-img' : 'pin'} onClick={go2}>
        {im ? (
          <Link className="pin-img" href={href} style={ratio ? { aspectRatio: ratio } : undefined} aria-label="Paylaşımı aç">
            <img src={im.url} alt={im.alt || ''} loading="lazy" decoding="async" />
            {p.images.length > 1 ? <span>+{p.images.length - 1}</span> : null}
          </Link>
        ) : null}
        <div className="pin-body">
          {p.body ? <p className="pin-text"><PostText text={p.body} /></p> : null}
          {m ? <FeedMatch m={m} /> : null}
          <div className="pin-foot">
            <Link className="pin-by" href={profileHref(p.user.handle)}><Avatar name={p.user.name} src={p.user.avatar} className="pin-av" /><span>{p.user.name}</span></Link>
            <div className="p-acts">
              <LikeButton type="post" id={p.id} count={p.likes} liked={p.liked}>
                {({ on, n, toggle }) => <button className={on ? 'on' : ''} aria-pressed={on} onClick={toggle} aria-label={on ? 'Bəyənməni ləğv et' : 'Bəyən'}>{ICO.heart}{n}</button>}
              </LikeButton>
              <Link className="p-replies" href={href} aria-label="Cavablar">{ICO.chat}{p.replies}</Link>
            </div>
          </div>
        </div>
      </article>
    );
  }
  return (
    <article className={compact ? (pic ? 'post compact has-img' : 'post compact') : 'post'} style={noReplies ? { '--hc': 'var(--accent-deep)', cursor: 'default' } : { '--hc': 'var(--accent-deep)' }} onClick={compact ? go : goAll}>
      <Link href={profileHref(p.user.handle)} style={{ display: 'contents' }}><Avatar name={p.user.name} src={p.user.avatar} className="p-av" /></Link>
      <div className="p-main">
        <div className="p-top"><Link href={profileHref(p.user.handle)}>{p.user.name}</Link><small>@{p.user.handle}</small><Link className="p-time" href={href}><time dateTime={new Date(p.at).toISOString()} suppressHydrationWarning>{timeAgo(p.at)}{p.editedAt ? ' · redaktə edilib' : ''}</time></Link></div>
        {editing ? (
          <form className="c-editform" onSubmit={save}>
            <textarea value={v} onChange={e => { setV(e.target.value); setErr(''); }} rows={3} aria-label="Paylaşımınızı redaktə edin" autoFocus />
            <div className="c-acts"><button type="submit" className="btn primary sm">Saxla</button><button type="button" className="btn ghost sm" onClick={() => { setV(p.body); setEditing(false); setErr(''); }}>Ləğv et</button><small className={v.length > 280 ? 'over' : ''}>{280 - v.length}</small></div>
          </form>
        ) : p.body ? <p className="p-text"><PostText text={p.body} mark={mark} /></p> : null}
        {err && <p className="st-err" role="alert">{err}</p>}
        {compact ? (pic ? <div className="p-crop"><img src={pic.url} alt={pic.alt || ''} width={pic.w || 300} height={pic.h || 62} loading="lazy" decoding="async" />{p.images.length > 1 ? <span>+{p.images.length - 1}</span> : null}</div> : null) : <PostImages images={p.images} />}
        {m ? <FeedMatch m={m} /> : null}
        <div className="p-acts">
          <LikeButton type="post" id={p.id} count={p.likes} liked={p.liked}>
            {({ on, n, toggle }) => <button className={on ? 'on' : ''} aria-pressed={on} onClick={toggle} aria-label={on ? 'Bəyənməni ləğv et' : 'Bəyən'}>{ICO.heart}{n}</button>}
          </LikeButton>
          {compact
            ? <Link className="p-replies" href={href} aria-label="Cavablar">{ICO.chat}{p.replies}</Link>
            : <button className={isOpen ? 'on' : ''} onClick={onToggle} aria-expanded={isOpen} aria-label="Cavablar">{ICO.chat}{p.replies}</button>}
          <ShareButton icon={ICO.link} href={href} />
          {p.mine && !editing && onEdit && <button onClick={() => setEditing(true)}>Redaktə et</button>}
          {p.mine && onDelete && (confirm ? <><button onClick={del} style={{ color: '#ff8b94' }}>Silinsin?</button><button onClick={() => setConfirm(false)}>Xeyr</button></> : <button onClick={() => setConfirm(true)}>Sil</button>)}
        </div>
        {isOpen && !noReplies && <div className="replies"><CommentSection type="post" id={p.id} placeholder="Cavab yaz" max={280} onCount={onReplies} /></div>}
      </div>
    </article>
  );
}
