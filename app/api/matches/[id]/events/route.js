import { loadMatchEvents, posInt } from '@/lib/content';
import { fail, json } from '@/lib/users';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

// GET /api/matches/:id/events  -> goals and cards of one match, from the `fixture_events` table (filled by sync_espn.py)
// { events: [{ side: 'home'|'away', minute, type, player, assist }] }   Empty list when the match has none or the table does not exist yet.
export async function GET(_req, { params }) {
  const id = posInt((await params).id); if (!id) return fail(404, 'Belə matç yoxdur');
  try {
    return json({ events: await loadMatchEvents(id) });
  } catch (err) {
    console.error('GET /api/matches/:id/events failed:', err);
    return fail(500, 'Matç hadisələrini yükləmək mümkün olmadı');
  }
}
