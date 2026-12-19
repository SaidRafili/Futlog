// Server-only: what goes into the sitemaps (app/sitemap.js, the index at app/sitemap.xml/route.js) and how it is split into files.
//
// Every sitemap file may hold at most 50,000 URLs (Google's limit), so each kind of page gets as many files as it needs:
//   pages        the fixed pages (home, matches, feed, predictions, about)
//   matches-N    /match/:id-slug      one per finished match
//   posts-N      /post/:id-slug       only posts worth indexing (see POST_OK)
//   profiles-N   /profile/:handle     only people who have posted or logged a match
// An id looks like "posts-0", "posts-1", ... and the file is served at /sitemap/posts-0.xml.
import { query } from './db';
import { serverMatches } from './servermatches';
import { siteUrl } from './siteurl';
import { matchPath, postPath } from './slug';

export const PER_SITEMAP = 50000;
export const base = () => siteUrl().origin;

// Thin pages are left out so the sitemap is not full of near-empty URLs. A post is listed when it
//   * has a picture, or
//   * has at least one reply, or
//   * is a real piece of writing (at least LONG_POST characters).
// Short text-only posts nobody has answered are skipped (they stay reachable and are not blocked, just not advertised).
const LONG_POST = 200;
const POST_OK = `(
  EXISTS (SELECT 1 FROM post_images i WHERE i.post_id = p.post_id)
  OR EXISTS (SELECT 1 FROM comments c WHERE c.target_type = 'post' AND c.target_id = p.post_id)
  OR char_length(btrim(p.body)) >= ${LONG_POST})`;
// A profile is listed when the person has posted or marked a match as watched (an empty profile is a thin page).
const USER_OK = `(
  EXISTS (SELECT 1 FROM posts p WHERE p.user_id = u.user_id)
  OR EXISTS (SELECT 1 FROM user_matches um WHERE um.user_id = u.user_id AND um.kind = 'watched'))`;

const chunks = n => Math.ceil(n / PER_SITEMAP);
const count = async sql => (await query(sql)).rows[0].n;

// The list of sitemap files: [{ id }]. Never throws: if the database is down only the fixed pages are listed.
export async function sitemapIds() {
  const ids = [{ id: 'pages' }];
  try {
    const [m, p, u] = await Promise.all([
      serverMatches().then(x => x.matches.length),
      count(`SELECT count(*)::int AS n FROM posts p WHERE ${POST_OK}`),
      count(`SELECT count(*)::int AS n FROM users u WHERE ${USER_OK}`),
    ]);
    for (const [kind, n] of [['matches', m], ['posts', p], ['profiles', u]])
      for (let i = 0; i < chunks(n); i++) ids.push({ id: `${kind}-${i}` });
  } catch (err) { console.error('sitemapIds failed:', err.message); }
  return ids;
}

const PAGES = ['/', '/matches', '/feed', '/predictions', '/predictions/weeks', '/predictions/stats', '/info'];

// The URLs of one sitemap file. A database error is thrown on purpose (the file answers 500 and Google tries again later,
// instead of being told that the file is empty).
export async function sitemapEntries(id) {
  const root = base();
  const [kind, n] = String(id).split('-'), offset = (parseInt(n, 10) || 0) * PER_SITEMAP;

  if (kind === 'pages') return PAGES.map(p => ({ url: root + p, changeFrequency: p === '/' || p === '/feed' ? 'daily' : 'weekly', priority: p === '/' ? 1 : 0.7 }));

  if (kind === 'matches') {
    const { T, matches } = await serverMatches();
    return matches.slice(offset, offset + PER_SITEMAP).map(m => ({ url: root + matchPath(m, T), lastModified: new Date(m.ts) }));
  }

  if (kind === 'posts') {
    const { rows } = await query(
      `SELECT p.post_id, p.body,
              GREATEST(p.created_at, p.edited_at, (SELECT max(c.created_at) FROM comments c WHERE c.target_type = 'post' AND c.target_id = p.post_id)) AS lastmod
         FROM posts p WHERE ${POST_OK} ORDER BY p.post_id LIMIT $1 OFFSET $2`, [PER_SITEMAP, offset]);
    return rows.map(r => ({ url: root + postPath(r.post_id, r.body), lastModified: r.lastmod }));
  }

  if (kind === 'profiles') {
    const { rows } = await query(
      `SELECT u.handle,
              GREATEST(u.updated_at, (SELECT max(p.created_at) FROM posts p WHERE p.user_id = u.user_id)) AS lastmod
         FROM users u WHERE ${USER_OK} ORDER BY u.user_id LIMIT $1 OFFSET $2`, [PER_SITEMAP, offset]);
    return rows.map(r => ({ url: `${root}/profile/${r.handle}`, lastModified: r.lastmod }));
  }

  return [];
}
