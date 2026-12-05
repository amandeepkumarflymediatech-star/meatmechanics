import type { MetadataRoute } from 'next';
import { getSiteRoutes } from '@/lib/site-data';

const SITE_URL = 'https://meatmechanics.com.au';
export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const routes = await getSiteRoutes();
  return routes.map((route) => ({
    url: `${SITE_URL}${route.path}`,
    lastModified: route.lastmod ? new Date(route.lastmod) : undefined
  }));
}
