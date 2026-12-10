// /sitemap.xml (rewritten to this route in next.config.js): the sitemap INDEX. Next.js makes the individual files (app/sitemap.js, /sitemap/posts-0.xml ...) but not the index that lists them.
import { base, sitemapIds } from '@/lib/sitemapdata';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET() {
  const root = base();
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n`
    + (await sitemapIds()).map(({ id }) => `  <sitemap><loc>${root}/sitemap/${id}.xml</loc></sitemap>\n`).join('')
    + `</sitemapindex>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8', 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' } });
}
