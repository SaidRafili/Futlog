import { search } from '@/lib/search';
import { dbError, json } from '@/lib/users';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

// GET /api/search/suggest?q=bel   -> a few people and posts for the header's drop-down (nothing for an empty query)
export async function GET(req) {
  const q = (new URL(req.url).searchParams.get('q') || '').trim();
  if (!q) return json({ people: [], posts: [] });
  try {
    const r = await search(q, { types: ['people', 'posts'], limit: 4 });
    return json({
      people: r.people.items.map(p => ({ handle: p.handle, name: p.name, avatar: p.avatar, bio: p.bio })),
      posts: r.posts.items.map(p => ({ id: p.id, body: p.body, author: p.user.name })),
    });
  } catch (err) { return dbError(err); }
}
