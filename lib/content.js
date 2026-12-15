// Server-only helpers for comments (replies), likes, feed posts and reviews. Every row belongs to a user in the `users` table.
import { pool, query } from './db';
import { checkOrigin, getSessionUser } from './auth';
import { fail, imageSrc } from './users';
import { MAX_POST } from './consts';
export { MAX_POST };

export const TARGETS = ['review', 'post'];                        // things that can be commented on (match pages have no comments)
export const LIKE_TARGETS = ['comment', 'review', 'post'];        // things that can be liked
export const MAX_COMMENT = 1000;
export const MAX_POST_IMAGES = 4, MAX_IMAGE_BYTES = 450_000;      // per picture, after the browser has resized it

/* ---------- guards ---------- */
// Same-site request + signed in. Returns { me } or { res }.
export async function requireUser(req, message = 'Bunu etmək üçün daxil olun') {
  const blocked = checkOrigin(req); if (blocked) return { res: blocked };
  const me = await getSessionUser();
  if (!me) return { res: fail(401, message) };
  return { me };
}

export const posInt = v => { const n = Number(v); return Number.isSafeInteger(n) && n > 0 && n <= 2147483647 ? n : null; };
const BIG = v => { const n = Number(v); return Number.isSafeInteger(n) && n > 0 ? n : null; };
export const bigId = BIG;

export async function withTx(fn) {
  const c = await pool.connect();
  try { await c.query('BEGIN'); const r = await fn(c); await c.query('COMMIT'); return r; }
  catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; }
  finally { c.release(); }
}

export const person = (r, p = '') => ({
  handle: r[p + 'handle'], name: r[p + 'display_name'], avatar: imageSrc(r[p + 'handle'], 'avatar', r[p + 'avatar_url'], r[p + 'u_updated']),
});

/* ---------- comments ---------- */
// $1 in every query that uses COMMENT_SELECT must be the signed-in user's id (or null).
export const COMMENT_SELECT = `
  SELECT c.comment_id, c.target_type, c.target_id, c.parent_id, c.body, c.edited_at, c.created_at, c.user_id,
         u.handle, u.display_name, u.avatar_url, u.updated_at AS u_updated,
         (SELECT count(*)::int FROM likes l WHERE l.target_type = 'comment' AND l.target_id = c.comment_id) AS likes,
         EXISTS (SELECT 1 FROM likes l WHERE l.target_type = 'comment' AND l.target_id = c.comment_id AND l.user_id = $1::bigint) AS liked
    FROM comments c JOIN users u ON u.user_id = c.user_id`;

export const commentOut = (r, meId) => ({
  id: Number(r.comment_id), type: r.target_type, targetId: Number(r.target_id), parentId: r.parent_id == null ? null : Number(r.parent_id),
  body: r.body, at: r.created_at, editedAt: r.edited_at, likes: r.likes, liked: r.liked, mine: meId != null && String(r.user_id) === String(meId),
  user: person(r),
});

export async function loadComment(id, meId) {
  const { rows } = await query(`${COMMENT_SELECT} WHERE c.comment_id = $2`, [meId, id]);
  return rows[0] ? commentOut(rows[0], meId) : null;
}

// Every comment (and reply) on one thing, with the signed-in user's liked / mine flags (meId = null for anonymous / server rendering).
// Used by GET /api/comments and by the server-rendered post page.
export async function loadComments(type, id, meId = null, sort = 'new') {
  const order = { top: 'likes DESC, c.created_at DESC', old: 'c.created_at ASC' }[sort] || 'c.created_at DESC';
  const { rows } = await query(`${COMMENT_SELECT} WHERE c.target_type = $2 AND c.target_id = $3 ORDER BY ${order} LIMIT 1000`, [meId, type, id]);
  return rows.map(r => commentOut(r, meId));
}

// Does the thing a comment is attached to exist (and may this user see it)?
export async function targetExists(type, id, meId) {
  const table = { review: ['reviews', 'review_id'], post: ['posts', 'post_id'], comment: ['comments', 'comment_id'] }[type];
  return table ? (await query(`SELECT 1 FROM ${table[0]} WHERE ${table[1]} = $1`, [id])).rowCount > 0 : false;
}

/* ---------- feed posts ---------- */
export const POST_SELECT = `
  SELECT p.post_id, p.user_id, p.body, p.match_id, p.edited_at, p.created_at,
         u.handle, u.display_name, u.avatar_url, u.updated_at AS u_updated,
         (SELECT count(*)::int FROM likes l WHERE l.target_type = 'post' AND l.target_id = p.post_id) AS likes,
         (SELECT count(*)::int FROM comments c WHERE c.target_type = 'post' AND c.target_id = p.post_id) AS replies,
         EXISTS (SELECT 1 FROM likes l WHERE l.target_type = 'post' AND l.target_id = p.post_id AND l.user_id = $1::bigint) AS liked,
         (SELECT COALESCE(json_agg(json_build_object('id', i.image_id::text, 'w', i.width, 'h', i.height, 'alt', i.alt) ORDER BY i.position), '[]'::json)
            FROM post_images i WHERE i.post_id = p.post_id) AS images
    FROM posts p JOIN users u ON u.user_id = p.user_id`;

export const postOut = (r, meId) => ({
  id: Number(r.post_id), body: r.body, matchId: r.match_id, at: r.created_at, editedAt: r.edited_at, likes: r.likes, replies: r.replies, liked: r.liked,
  images: (r.images || []).map(i => ({ id: i.id, url: `/api/post-images/${i.id}`, w: i.w, h: i.h, alt: i.alt || '' })),
  mine: meId != null && String(r.user_id) === String(meId), user: person(r),
});

export async function loadPost(id, meId) {
  const { rows } = await query(`${POST_SELECT} WHERE p.post_id = $2`, [meId, id]);
  return rows[0] ? postOut(rows[0], meId) : null;
}

const IMG_RE = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/;
const hasMagic = (mime, buf) =>
  mime === 'image/jpeg' ? buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff
  : mime === 'image/png' ? buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  : buf.subarray(0, 4).toString('latin1') === 'RIFF' && buf.subarray(8, 12).toString('latin1') === 'WEBP';

// Validates the pictures sent with a new post: [{ data: 'data:image/jpeg;base64,...', w, h, alt }].
// Returns { images: [{ mime, bytes, w, h, alt }] } or { error }.
export function checkPostImages(list) {
  if (list === undefined || list === null) return { images: [] };
  if (!Array.isArray(list)) return { error: 'şəkillər siyahı olmalıdır' };
  if (list.length > MAX_POST_IMAGES) return { error: `Ən çox ${MAX_POST_IMAGES} şəkil əlavə edə bilərsiniz` };
  const images = [];
  for (const x of list) {
    const m = IMG_RE.exec(String(x?.data ?? ''));
    if (!m) return { error: 'Şəkillər JPEG, PNG və ya WebP faylları olmalıdır' };
    const bytes = Buffer.from(m[2], 'base64');
    if (bytes.length > MAX_IMAGE_BYTES) return { error: 'Şəkil çox böyükdür. Daha kiçik şəkil sınayın' };
    if (!hasMagic(m[1], bytes)) return { error: 'Bu fayl düzgün şəkil deyil' };
    const dim = v => Number.isInteger(v) && v >= 1 && v <= 8192 ? v : null;
    images.push({ mime: m[1], bytes, w: dim(x.w), h: dim(x.h), alt: String(x.alt ?? '').trim().slice(0, 200) || null });
  }
  return { images };
}

/* ---------- match pages (shared by the API routes and the server-rendered /match/:id page) ---------- */
export async function matchStats(matchId, meId = null) {
  const { rows } = await query(
    `SELECT (SELECT count(*)::int FROM user_matches WHERE match_id = $1 AND kind = 'watched') AS watched,
            (SELECT count(*)::int FROM user_matches WHERE match_id = $1 AND kind = 'liked')   AS liked,
            (SELECT count(*)::int FROM posts WHERE match_id = $1) AS posts,
            (SELECT count(*)::int FROM reviews WHERE match_id = $1) AS reviews,
            (SELECT count(*)::int FROM match_ratings WHERE match_id = $1) AS ratings,
            (SELECT round(avg(rating)::numeric, 2)::float FROM match_ratings WHERE match_id = $1) AS avg,
            (SELECT rating FROM match_ratings WHERE match_id = $1 AND user_id = $2::bigint) AS mine`, [matchId, meId]);
  return rows[0];
}

// "45+2" -> 45.02, "7" -> 7, "" -> 999 (unknown minutes go last)
const sortKey = m => { const [a, b] = String(m ?? '').split('+'); const n = parseInt(a, 10); return Number.isNaN(n) ? 999 : n + (parseInt(b, 10) || 0) / 100; };

// Goals and cards of one match from `fixture_events`. [] when the match has none or the table does not exist yet.
export async function loadMatchEvents(matchId) {
  try {
    const { rows } = await query(`SELECT team_side, minute, event_type, player, assist FROM fixture_events WHERE event_id = $1::text`, [String(matchId)]);
    return rows
      .map(r => ({ side: r.team_side === 'away' ? 'away' : 'home', minute: r.minute || '', type: r.event_type || '', player: r.player || '', assist: r.assist || '' }))
      .sort((a, b) => sortKey(a.minute) - sortKey(b.minute));
  } catch (err) {
    if (err.code === '42P01') return [];
    throw err;
  }
}

export async function loadMatchPosts(matchId, meId = null, limit = 50) {
  const { rows } = await query(`${POST_SELECT} WHERE p.match_id = $2 ORDER BY p.created_at DESC LIMIT ${Math.min(Math.max(limit | 0, 1), 100)}`, [meId, matchId]);
  return rows.map(r => postOut(r, meId));
}

export const REVIEW_SELECT = `
  SELECT r.review_id, r.user_id, r.match_id, r.title, r.body, r.rating, r.created_at,
         u.handle, u.display_name, u.avatar_url, u.updated_at AS u_updated,
         (SELECT count(*)::int FROM likes l WHERE l.target_type = 'review' AND l.target_id = r.review_id) AS likes,
         (SELECT count(*)::int FROM comments c WHERE c.target_type = 'review' AND c.target_id = r.review_id) AS comments,
         EXISTS (SELECT 1 FROM likes l WHERE l.target_type = 'review' AND l.target_id = r.review_id AND l.user_id = $1::bigint) AS liked
    FROM reviews r JOIN users u ON u.user_id = r.user_id`;
export const reviewOut = (r, meId) => ({
  id: Number(r.review_id), matchId: r.match_id, title: r.title, body: r.body || '', rating: r.rating, at: r.created_at,
  likes: r.likes, comments: r.comments, liked: r.liked, mine: meId != null && String(r.user_id) === String(meId), user: person(r),
});
export async function loadReviews(matchId, meId = null, limit = 200) {
  const { rows } = await query(`${REVIEW_SELECT} WHERE r.match_id = $2 ORDER BY r.created_at DESC LIMIT ${limit}`, [meId, matchId]);
  return rows.map(r => reviewOut(r, meId));
}

// Rows from pg contain Date objects; the API sends them as ISO strings. Server pages pass props through this so the
// client components see exactly the same shape whether the data came from the page or from /api/...
export const plain = x => JSON.parse(JSON.stringify(x));
