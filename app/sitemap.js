// /sitemap/pages.xml, /sitemap/matches-0.xml, /sitemap/posts-0.xml, /sitemap/profiles-0.xml ... (at most 50,000 URLs each).
// The list of all of them is the index at /sitemap.xml (app/sitemap-index/route.js), which robots.txt points to.
import { sitemapEntries, sitemapIds } from '@/lib/sitemapdata';

export const dynamic = 'force-dynamic';      // read the database on every request (cached by the CDN below), never frozen at build time

export async function generateSitemaps() {
  return sitemapIds();
}

export default async function sitemap(props) {
  return sitemapEntries(await props.id);
}
