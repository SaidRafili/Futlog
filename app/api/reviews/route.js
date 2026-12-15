import { query } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { REVIEW_SELECT, bigId, loadReviews, posInt, requireUser, reviewOut } from '@/lib/content';
import { dbError, fail, json, readBody } from '@/lib/users';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const SELECT = REVIEW_SELECT, out = reviewOut;

// GET /api/reviews?matchId=123   -> the reviews written for that match, newest first
export async function GET(req) {
  const matchId = posInt(new URL(req.url).searchParams.get('matchId')); if (!matchId) return fail(400, 'matchId tələb olunur');
  try {
    const me = await getSessionUser(), meId = me?.user_id ?? null;
    return json({ reviews: await loadReviews(matchId, meId) });
  } catch (err) { return dbError(err); }
}

// POST /api/reviews   body { matchId, title, body?, rating 1-10 }   (one review per person per match)
export async function POST(req) {
  const g = await requireUser(req, 'Rəy yazmaq üçün daxil olun'); if (g.res) return g.res;
  const b = await readBody(req); if (!b) return fail(400, 'JSON məzmunu göndərin');
  const matchId = posInt(b.matchId), title = String(b.title ?? '').trim(), text = String(b.body ?? '').trim(), rating = Number(b.rating);
  const fields = {};
  if (!matchId) fields.matchId = 'Naməlum matç';
  if (!title || title.length > 200) fields.title = 'Başlıq əlavə edin (ən çox 200 simvol)';
  if (text.length > 5000) fields.body = 'Rəylər 5000 simvolla məhdudlaşır';
  if (!Number.isInteger(rating) || rating < 1 || rating > 10) fields.rating = '1-dən 10-a qədər qiymət verin';
  if (Object.keys(fields).length) return fail(400, 'Qeyd olunan sahələri düzəldin', { fields });
  try {
    if ((await query('SELECT 1 FROM reviews WHERE user_id = $1 AND match_id = $2', [g.me.user_id, matchId])).rowCount)
      return fail(409, 'Bu matça artıq rəy yazmısınız. Yenisini yazmaq üçün rəyinizi silin.');
    const { rows } = await query('INSERT INTO reviews (user_id, match_id, title, body, rating) VALUES ($1, $2, $3, $4, $5) RETURNING review_id', [g.me.user_id, matchId, title, text || null, rating]);
    const r = (await query(`${SELECT} WHERE r.review_id = $2`, [g.me.user_id, rows[0].review_id])).rows[0];
    return json({ review: out(r, g.me.user_id) }, 201);
  } catch (err) { return dbError(err); }
}

// DELETE /api/reviews   body { id }   -> delete your own review
export async function DELETE(req) {
  const g = await requireUser(req); if (g.res) return g.res;
  const id = bigId((await readBody(req))?.id); if (!id) return fail(400, 'Rəyin identifikatoru tələb olunur');
  try {
    const r = await query('DELETE FROM reviews WHERE review_id = $1 AND user_id = $2', [id, g.me.user_id]);
    return r.rowCount ? json({ ok: true }) : fail(403, 'Yalnız öz rəylərinizi silə bilərsiniz');
  } catch (err) { return dbError(err); }
}
