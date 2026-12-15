import { after } from 'next/server';
import { query } from '@/lib/db';
import { notifyComment } from '@/lib/notify';
import { getSessionUser } from '@/lib/auth';
import { COMMENT_SELECT, MAX_COMMENT, TARGETS, bigId, commentOut, loadComment, loadComments, requireUser, targetExists } from '@/lib/content';
import { dbError, fail, json, readBody } from '@/lib/users';
import { parseSeed, pickRandom } from '@/lib/shuffle';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

// GET /api/comments?type=review|post&id=123&sort=new|top|old
//     -> every comment (and reply) on that thing, with its author, like count and whether you liked / wrote it
// GET /api/comments?type=post&top=1&limit=3
//     -> the most-liked comments of that type across the whole site
// GET /api/comments?type=post&top=1&random=1&limit=3
//     -> a weighted random sample of recent comments of that type (home page); different on every request, &seed=123 repeats it
export async function GET(req) {
  const sp = new URL(req.url).searchParams;
  const type = sp.get('type');
  if (!TARGETS.includes(type)) return fail(400, 'type review və ya post olmalıdır');
  try {
    const me = await getSessionUser(), meId = me?.user_id ?? null;
    if (sp.get('top') === '1') {
      const limit = Math.min(Math.max(parseInt(sp.get('limit')) || 3, 1), 20);
      if (sp.get('random') === '1') {
        const { rows } = await query(`${COMMENT_SELECT} WHERE c.target_type = $2 AND c.parent_id IS NULL ORDER BY c.created_at DESC LIMIT 300`, [meId, type]);
        const seed = parseSeed(sp.get('seed'));
        const comments = pickRandom(rows.map(r => commentOut(r, meId)), { seed, k: limit, comments: () => 0, halfLifeHours: 24 * 7, floor: 0.2 });
        return json({ comments, seed });
      }
      const { rows } = await query(`${COMMENT_SELECT} WHERE c.target_type = $2 AND c.parent_id IS NULL ORDER BY likes DESC, c.created_at DESC LIMIT ${limit}`, [meId, type]);
      return json({ comments: rows.map(r => commentOut(r, meId)) });
    }
    const id = bigId(sp.get('id')); if (!id) return fail(400, 'Obyektin identifikatoru tələb olunur');
    return json({ comments: await loadComments(type, id, meId, sp.get('sort')) });
  } catch (err) { return dbError(err); }
}

// POST /api/comments   body { type, id, body, parentId? }   -> saves a new comment (or a reply when parentId is given)
export async function POST(req) {
  const g = await requireUser(req, 'Şərh yazmaq üçün daxil olun'); if (g.res) return g.res;
  const b = await readBody(req); if (!b) return fail(400, 'JSON məzmunu göndərin');
  const type = b.type, id = bigId(b.id), text = String(b.body ?? '').trim();
  if (!TARGETS.includes(type) || !id) return fail(400, 'type (review, post) və id tələb olunur');
  if (!text) return fail(400, 'Əvvəlcə nəsə yazın');
  if (text.length > MAX_COMMENT) return fail(400, `Şərhlər ${MAX_COMMENT} simvolla məhdudlaşır`);
  try {
    if (!(await targetExists(type, id, g.me.user_id))) return fail(404, 'Bu ' + (type === 'post' ? 'paylaşım' : 'rəy') + ' mövcud deyil');
    let parent = null, repliedTo = null;
    if (b.parentId != null) {
      const pid = bigId(b.parentId); if (!pid) return fail(400, 'Yanlış parentId');
      const p = (await query('SELECT comment_id, parent_id, target_type, target_id FROM comments WHERE comment_id = $1', [pid])).rows[0];
      if (!p || p.target_type !== type || String(p.target_id) !== String(id)) return fail(400, 'Yalnız eyni səhifədəki şərhə cavab verə bilərsiniz');
      repliedTo = pid;                                // the person who is told: the comment you actually answered
      parent = p.parent_id ?? p.comment_id;          // replies are one level deep: replying to a reply attaches to the top comment
    }
    const { rows } = await query(
      `INSERT INTO comments (user_id, target_type, target_id, parent_id, body) VALUES ($1, $2, $3, $4, $5) RETURNING comment_id`,
      [g.me.user_id, type, id, parent, text]);
    const newId = rows[0].comment_id;
    after(() => notifyComment(newId, repliedTo));     // Gmail notification, sent after the response so posting stays fast
    return json({ comment: await loadComment(newId, g.me.user_id) }, 201);
  } catch (err) { return dbError(err); }
}
