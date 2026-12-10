import MatchView from '@/components/views/MatchView';
import { matchMeta } from '@/lib/meta';
import { canonicalMatch } from '@/lib/canonical';
import { loadMatchPage } from '@/lib/pagedata';
import { parseId } from '@/lib/slug';

export async function generateMetadata({ params }) {
  return matchMeta((await params).id);
}

export default async function Page({ params }) {
  const raw = (await params).id;
  await canonicalMatch(raw);       // /match/12345 -> /match/12345-arsenal-vs-chelsea-2026
  // Teams, score, venue, goals and cards, posts and reviews are read here and sent as real HTML. If something fails the view loads it itself.
  const data = await loadMatchPage(parseId(raw));
  return <MatchView initial={data} />;
}
