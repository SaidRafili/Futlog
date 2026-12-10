/** @type {import('next').NextConfig} */
module.exports = {
  // /sitemap.xml is the index of all sitemap files; Next.js makes the files but not the index, so it is a route handler (app/sitemap-index/route.js)
  async rewrites() {
    return [{ source: '/sitemap.xml', destination: '/sitemap-index' }];
  },
  async headers() {
    // Optimised stadium photos (scripts/optimize-venue-photos.mjs) have a content hash in their name, so they never change: cache them for a year.
    return [{ source: '/venues/:file*', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] }];
  }
};
