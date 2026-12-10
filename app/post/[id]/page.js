import PostView from '@/components/views/PostView';
import { postMeta } from '@/lib/meta';
import { canonicalPost } from '@/lib/canonical';
import { loadPostPage } from '@/lib/pagedata';
import { parseId } from '@/lib/slug';

export async function generateMetadata({ params }) {
  return postMeta((await params).id);
}

export default async function Page({ params }) {
  const raw = (await params).id;
  await canonicalPost(raw);        // /post/55 -> /post/55-first-words-of-the-post
  // The post, its replies and the tagged match are read here and sent as real HTML. If the database fails the view loads them itself.
  const data = await loadPostPage(parseId(raw));
  return <PostView initialPost={data?.post} initialComments={data?.comments} initialMatch={data?.match} />;
}
