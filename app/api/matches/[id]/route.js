import { query } from '@/lib/db';
import { getSessionUser } from '@/lib/auth';
import { matchStats, posInt, requireUser } from '@/lib/content';
import { dbError, fail, json, readBody } from '@/lib/users';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const stats = matchStats;

// GET /api/matches/:id   -> how many people watched / liked / rated this match, the average rating and your own rating
export async function GET(_req, { params }) {
  const id = posInt((await params).id); if (!id) return fail(404, 'Belə matç yoxdur');
  try { const me = await getSessionUser(); return json(await stats(id, me?.user_id ?? null)); } catch (err) { return dbError(err); }
}

// PUT /api/matches/:id   body { rating: 1-10 }   -> save (or change) your rating      DELETE -> remove it
export async function PUT(req, { params }) {
  const id = posInt((await params).id); if (!id) return fail(404, 'Belə matç yoxdur');
  const g = await requireUser(req, 'Matçları qiymətləndirmək üçün daxil olun'); if (g.res) return g.res;
  const rating = Number((await readBody(req))?.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 10) return fail(400, '1-dən 10-a qədər qiymət verin');
  try {
    await query(`INSERT INTO match_ratings (user_id, match_id, rating) VALUES ($1, $2, $3) ON CONFLICT (user_id, match_id) DO UPDATE SET rating = EXCLUDED.rating`, [g.me.user_id, id, rating]);
    return json(await stats(id, g.me.user_id));
  } catch (err) { return dbError(err); }
}

export async function DELETE(req, { params }) {
  const id = posInt((await params).id); if (!id) return fail(404, 'Belə matç yoxdur');
  const g = await requireUser(req); if (g.res) return g.res;
  try {
    await query('DELETE FROM match_ratings WHERE user_id = $1 AND match_id = $2', [g.me.user_id, id]);
    return json(await stats(id, g.me.user_id));
  } catch (err) { return dbError(err); }
}
