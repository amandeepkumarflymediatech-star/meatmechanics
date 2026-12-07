import type { MetadataRoute } from 'next';
import { getBlogIndexData, getSiteRoutes } from '@/lib/site-data';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://meatmechanics.com.au').replace(/\/+$/, '');
  const [routes, blogData] = await Promise.all([getSiteRoutes(), getBlogIndexData()]);

  const blogHrefs = new Set(blogData.posts.map((p) => p.href));
  const seen = new Set<string>();
  const entries: MetadataRoute.Sitemap = [];

  for (const route of routes) {
    if (seen.has(route.path)) continue;
    seen.add(route.path);

    const isHome = route.path === '/';
    const isBlogIndex = route.path === '/blog/';
    const isBlogPost = blogHrefs.has(route.path);

    entries.push({
      url: `${baseUrl}${route.path}`,
      lastModified: route.lastmod ? new Date(route.lastmod) : new Date(),
      changeFrequency: isHome || isBlogIndex ? 'daily' : isBlogPost ? 'monthly' : 'weekly',
      priority: isHome ? 1.0 : isBlogPost ? 0.7 : 0.9
    });
  }

  for (const post of blogData.posts) {
    if (seen.has(post.href)) continue;
    seen.add(post.href);
    entries.push({
      url: `${baseUrl}${post.href}`,
      lastModified: new Date(),
      changeFrequency: 'monthly',
      priority: 0.7
    });
  }

  return entries;
}
