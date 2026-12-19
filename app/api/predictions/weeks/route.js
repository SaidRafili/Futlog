import { query } from '@/lib/db';
import { fixturesSql } from '@/lib/fixturesql';
import { person } from '@/lib/content';
import { dbError, json } from '@/lib/users';
import { pointsFor, weekEnd, weekStart } from '@/lib/predictions';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const FINISHED = [28, 45, 46, 47];      // same statuses as FINISHED in lib/data.js
const TOP = 10;

// GET /api/predictions/weeks
//   -> { weeks: [{ start, end, predictors, top: [{ rank, handle, name, avatar, points }] }] }   newest first
//   One entry for every COMPLETED week from the first week anybody predicted in up to last week (this week is on /predictions).
//   Weeks nobody scored in are still listed, with an empty `top`.
//   Each week is scored exactly like the "last week's winners" box: pointsFor() from lib/predictions.js on finished games only,
//   ordered by points, then number of finished predictions, then handle. Only people with at least 1 point are listed.
export async function GET() {
  try {
    const fx = await fixturesSql(), thisWeek = weekStart(Date.now());
    const { rows } = await query(
      `SELECT p.user_id, p.pick, p.note, f.ts, f.hs, f.aw, f.status,
              u.handle, u.display_name, u.avatar_url, u.updated_at AS u_updated
         FROM predictions p
         JOIN (${fx}) f ON f.id = p.match_id
         JOIN users u ON u.user_id = p.user_id
        WHERE f.ts IS NOT NULL`);

    const weeks = new Map();                       // week start -> { users: Map(user_id -> { r, points, n }), played: Set of finished match keys }
    let first = Infinity;
    for (const r of rows) {
      const wk = weekStart(new Date(r.ts).getTime());
      first = Math.min(first, wk);
      if (wk >= thisWeek || !FINISHED.includes(r.status)) continue;
      const w = weeks.get(wk) || { users: new Map() };
      const t = w.users.get(r.user_id) || { r, points: 0, n: 0 };
      t.points += pointsFor({ pick: r.pick, note: r.note }, { hs: r.hs, as: r.aw });
      t.n++;
      w.users.set(r.user_id, t); weeks.set(wk, w);
    }

    const out = [];
    for (let wk = thisWeek - 7 * 86400000; wk >= first && out.length < 520; wk -= 7 * 86400000) {   // newest first, 10 years at most
      const w = weeks.get(wk);
      const top = w ? [...w.users.values()]
        .filter(t => t.points > 0)
        .sort((a, b) => b.points - a.points || b.n - a.n || a.r.handle.localeCompare(b.r.handle))
        .slice(0, TOP)
        .map((t, i) => ({ rank: i + 1, ...person(t.r), points: t.points })) : [];
      out.push({ start: wk, end: weekEnd(wk), predictors: w ? w.users.size : 0, top });
    }
    return json({ weeks: out });
  } catch (err) { return dbError(err); }
}
