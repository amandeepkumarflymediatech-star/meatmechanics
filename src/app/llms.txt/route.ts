import { NextResponse } from 'next/server';
import { getBlogIndexData, getSiteRoutes } from '@/lib/site-data';

export const dynamic = 'force-dynamic';

const PRIMARY_PAGES: Array<{ label: string; path: string }> = [
  { label: 'Home', path: '/' },
  { label: 'Restaurant', path: '/restaurant/' },
  { label: 'Our menu', path: '/our-menu/' },
  { label: 'Offers', path: '/offers/' },
  { label: 'Book a table', path: '/book-a-table/' },
  { label: 'Food truck and catering', path: '/food-truck/' },
  { label: 'Catering menus and events', path: '/catering/' },
  { label: 'Mexican menu', path: '/mexican-menu/' },
  { label: 'Greek menu', path: '/greek-menu/' },
  { label: 'American menu', path: '/american-menu/' },
  { label: 'Deli lunch', path: '/deli-lunch/' },
  { label: 'Cocktail canape', path: '/cocktail-canape/' },
  { label: 'About the restaurant', path: '/about/' },
  { label: 'About catering', path: '/about-catering/' },
  { label: 'Blog', path: '/blog/' },
  { label: 'Restaurant contact', path: '/contact-us/' },
  { label: 'Catering contact', path: '/contact/' },
  { label: "Father's Day table booking form", path: '/father-day-book-a-table/' },
  { label: 'Partner with us form', path: '/partner-with-us/' }
];

export async function GET() {
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://meatmechanics.com.au').replace(/\/+$/, '');
  const [routes, blogData] = await Promise.all([getSiteRoutes(), getBlogIndexData()]);

  const blogHrefSet = new Set(blogData.posts.map((p) => p.href));
  const primaryPathSet = new Set(PRIMARY_PAGES.map((p) => p.path));

  const lines: string[] = [
    '# Meat Mechanics',
    '',
    '> Meat Mechanics is a Melbourne restaurant and catering business serving BBQ, burgers, tacos, food truck catering and event experiences.',
    '',
    '## Primary pages',
    ''
  ];

  for (const item of PRIMARY_PAGES) {
    lines.push(`- [${item.label}](${baseUrl}${item.path})`);
  }

  // Include any other non-blog pages (location SEO pages & custom pages created in /admin/)
  const extraPages = routes.filter((r) => !primaryPathSet.has(r.path) && !blogHrefSet.has(r.path));
  if (extraPages.length > 0) {
    lines.push('', '## Service & location pages', '');
    for (const p of extraPages) {
      lines.push(`- [${p.title || p.path}](${baseUrl}${p.path})`);
    }
  }

  lines.push('', '## Articles', '');
  for (const post of blogData.posts) {
    const excerpt = post.excerpt ? `: ${post.excerpt}` : ': ';
    lines.push(`- [${post.title}](${baseUrl}${post.href})${excerpt}`);
  }

  return new NextResponse(lines.join('\n') + '\n', {
    status: 200,
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store, max-age=0'
    }
  });
}
