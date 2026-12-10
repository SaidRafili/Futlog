import { siteUrl } from '@/lib/siteurl';

// /robots.txt. The post pictures and avatars are served from /api/..., so those two folders are allowed explicitly:
// Google follows the most specific rule, which lets Google Images reach them while the rest of /api/ stays closed.
export default function robots() {
  const base = siteUrl().origin;
  return {
    rules: [{
      userAgent: '*',
      allow: ['/', '/api/post-images/', '/api/users/*/image/'],
      disallow: ['/api/', '/settings', '/search'],
    }],
    sitemap: `${base}/sitemap.xml`,
  };
}
