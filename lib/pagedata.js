// Server-only: loads everything a page needs to be rendered as real HTML on the server (so crawlers get the content in the first response).
// Each loader works for an anonymous visitor (meId = null). The browser then refetches only what depends on who is signed in
// (liked hearts, "mine" flags, your own rating). Every loader returns null when the database cannot be read, and the page then
// falls back to the old client-side loading instead of failing.
import { loadComments, loadMatchEvents, loadMatchPosts, loadPost, loadReviews, matchStats, plain } from './content';
import { matchBriefFor, matchFacts } from './servermatches';

const safe = async (what, fn) => { try { return await fn(); } catch (err) { console.error(`${what} failed:`, err.message); return null; } };

export async function loadPostPage(id) {
  const post = await safe('loadPost', () => loadPost(id, null));
  if (!post) return null;
  const [comments, match] = await Promise.all([
    safe('loadComments', () => loadComments('post', id, null)),
    safe('matchBriefFor', () => matchBriefFor(post.matchId)),
  ]);
  return plain({ post, comments, match });
}

export async function loadMatchPage(id) {
  const facts = await safe('matchFacts', () => matchFacts(id));
  if (!facts) return null;
  const [stats, events, posts, reviews] = await Promise.all([
    safe('matchStats', () => matchStats(id, null)),
    safe('loadMatchEvents', () => loadMatchEvents(id)),
    safe('loadMatchPosts', () => loadMatchPosts(id, null, 50)),
    safe('loadReviews', () => loadReviews(id, null, 50)),
  ]);
  return plain({ m: facts.m, h: facts.h, a: facts.a, d: facts.d, brief: facts.brief, stats, events, posts, reviews });
}
