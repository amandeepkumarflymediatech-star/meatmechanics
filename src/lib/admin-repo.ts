import fs from 'node:fs/promises';
import path from 'node:path';
import type { RowDataPacket } from 'mysql2/promise';
import { getDbPool, isDatabaseConfigured } from './db';
import {
  getBlogIndexData,
  getPageByFileKey,
  getSiteRoutes,
  type BlogCard,
  type BlogIndexData,
  type PageData,
  type PageSeo
} from './site-data';

const DATA_DIR = path.join(process.cwd(), 'src', 'data');
const PAGES_DIR = path.join(DATA_DIR, 'pages');

export interface AdminBlogInput {
  slug: string;
  title: string;
  category: string;
  dateLabel: string;
  readTime: string;
  excerpt: string;
  image: string;
  imageAlt: string;
  contentHtml: string;
  seoTitle: string;
  seoDescription: string;
  seoRobots: string;
  seoCanonical: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  twitterTitle: string;
  twitterDescription: string;
  twitterImage: string;
  jsonLdRaw?: string;
}

export interface AdminSeoInput {
  fileKey: string;
  title: string;
  description: string;
  robots: string;
  canonical: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  twitterTitle: string;
  twitterDescription: string;
  twitterImage: string;
  jsonLdRaw: string;
  lastmod?: string;
}

export function normalizeSlug(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\/[^/]+/i, '')
    .replace(/^\/+|\/+$/g, '')
    .replace(/[^a-z0-9/-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return cleaned;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function extractBalancedDivInnerHtml(html: string, openTagPattern: RegExp): { innerHtml: string; trailingHtml: string } | null {
  const match = openTagPattern.exec(html);
  if (!match || match.index === undefined) return null;

  const contentStart = match.index + match[0].length;
  const tagRegex = /<\/?div\b[^>]*>/gi;
  tagRegex.lastIndex = contentStart;
  let depth = 1;
  let tagMatch: RegExpExecArray | null;

  while ((tagMatch = tagRegex.exec(html)) !== null) {
    if (tagMatch[0].startsWith('</')) {
      depth -= 1;
      if (depth === 0) {
        return {
          innerHtml: html.slice(contentStart, tagMatch.index).trim(),
          trailingHtml: html.slice(tagMatch.index + tagMatch[0].length)
        };
      }
    } else if (!tagMatch[0].endsWith('/>')) {
      depth += 1;
    }
  }

  return null;
}

function buildBlogMainHtml(input: AdminBlogInput, trailingSectionsHtml = ''): string {
  const safeTitle = escapeHtml(input.title);
  const safeDate = escapeHtml(input.dateLabel);
  const safeReadTime = escapeHtml(input.readTime || '4 min read');
  const safeAlt = escapeHtml(input.imageAlt || input.title);
  const figureHtml = input.image
    ? `<figure class="blog-post__featured"><img src="${escapeHtml(input.image)}" alt="${safeAlt}"></figure>`
    : '';
  const extraSections = trailingSectionsHtml.trim() ? `\n            ${trailingSectionsHtml.trim()}` : '';

  return `
        <header class="blog-post__title-section">
            <div class="blog-container blog-post__title-inner">
                <div class="blog-post__title-copy">
                    <p class="blog-kicker">Meat Mechanics Journal</p>
                    <h1>${safeTitle}</h1>
                    <p class="blog-meta">${safeDate} <span aria-hidden="true">·</span> ${safeReadTime}</p>
                </div>
            </div>
        </header>
        <div class="blog-container blog-post__body">
            ${figureHtml}
            <div class="blog-post__content">${input.contentHtml}</div>${extraSections}
        </div>
    `.trim();
}

export function extractBlogBodyParts(mainHtml: string): { contentHtml: string; dateLabel: string; readTime: string; trailingSectionsHtml: string } {
  const extracted = extractBalancedDivInnerHtml(mainHtml, /<div class="blog-post__content">/i);
  const metaMatch = mainHtml.match(/<p class="blog-meta">([\s\S]*?)<\/p>/i);
  let dateLabel = '';
  let readTime = '';
  if (metaMatch) {
    const parts = metaMatch[1].replace(/<[^>]+>/g, '').split('·').map((s) => s.trim());
    dateLabel = parts[0] || '';
    readTime = parts[1] || '';
  }

  let trailingSectionsHtml = '';
  if (extracted) {
    const sections = extracted.trailingHtml.match(/<section class="blog-(?:faq|related)"[\s\S]*?<\/section>/gi);
    if (sections && sections.length > 0) {
      trailingSectionsHtml = sections.join('\n');
    }
  }

  return {
    contentHtml: extracted ? extracted.innerHtml : mainHtml,
    dateLabel,
    readTime,
    trailingSectionsHtml
  };
}

export async function listBlogPostsAdmin() {
  const blogData = await getBlogIndexData();
  return blogData.posts;
}

export async function getBlogPostDetailAdmin(hrefOrKey: string) {
  const blogData = await getBlogIndexData();
  const normalizedHref = '/' + hrefOrKey.replace(/^\/+|\/+$/g, '') + '/';
  const card = blogData.posts.find((p) => p.href === normalizedHref);
  const fileKey = normalizedHref.replace(/^\/+|\/+$/g, '').split('/').join('__');
  const page = await getPageByFileKey(fileKey);

  if (!card && !page) return null;

  const extracted = page ? extractBlogBodyParts(page.mainHtml) : { contentHtml: '', dateLabel: '', readTime: '' };
  return {
    slug: normalizedHref.replace(/^\/+|\/+$/g, ''),
    href: normalizedHref,
    fileKey,
    title: card?.title || page?.seo.title || '',
    category: card?.category || 'Journal',
    dateLabel: card?.date || extracted.dateLabel || '',
    readTime: card?.readTime || extracted.readTime || '4 min read',
    excerpt: card?.excerpt || page?.seo.description || '',
    image: card?.image || page?.seo.openGraph?.['og:image'] || '',
    imageAlt: card?.imageAlt || card?.title || '',
    contentHtml: extracted.contentHtml,
    seo: page?.seo || null
  };
}

export async function upsertBlogPostAdmin(input: AdminBlogInput): Promise<{ href: string; fileKey: string }> {
  const cleanSlug = normalizeSlug(input.slug || input.title);
  if (!cleanSlug || cleanSlug === 'admin' || cleanSlug.startsWith('admin/') || cleanSlug.startsWith('api/')) {
    throw new Error('Invalid blog post slug.');
  }

  const slugSegments = cleanSlug.split('/');
  const fileKey = slugSegments.join('__');
  const routePath = `/${cleanSlug}/`;
  const todayIso = new Date().toISOString().slice(0, 10);
  const canonical = input.seoCanonical.trim() || `https://meatmechanics.com.au${routePath}`;
  const ogImage = input.ogImage.trim() || input.image.trim() || 'https://meatmechanics.com.au/assets/images/imgi_12_Meat-Mechanics-Main-Logo-1980x935.png';

  let jsonLd: unknown[];
  if (input.jsonLdRaw && input.jsonLdRaw.trim()) {
    const parsed = JSON.parse(input.jsonLdRaw);
    jsonLd = Array.isArray(parsed) ? parsed : [parsed];
  } else {
    jsonLd = [
      {
        '@context': 'https://schema.org',
        '@type': 'BlogPosting',
        headline: input.title,
        author: { '@type': 'Organization', name: 'Meat Mechanics' },
        publisher: { '@type': 'Organization', name: 'Meat Mechanics' },
        datePublished: todayIso,
        description: input.seoDescription || input.excerpt,
        image: ogImage
      }
    ];
  }

  const pageSeo: PageSeo = {
    title: input.seoTitle.trim() || `${input.title} - Meat Mechanics`,
    description: input.seoDescription.trim() || input.excerpt.trim(),
    robots: input.seoRobots.trim() || 'index, follow',
    canonical,
    openGraph: {
      'og:type': 'article',
      'og:site_name': 'Meat Mechanics',
      'og:title': input.ogTitle.trim() || input.seoTitle.trim() || input.title,
      'og:description': input.ogDescription.trim() || input.seoDescription.trim() || input.excerpt.trim(),
      'og:image': ogImage
    },
    twitter: {
      'twitter:card': 'summary_large_image',
      'twitter:title': input.twitterTitle.trim() || input.seoTitle.trim() || input.title,
      'twitter:description': input.twitterDescription.trim() || input.seoDescription.trim() || input.excerpt.trim(),
      'twitter:image': input.twitterImage.trim() || ogImage
    },
    jsonLd,
    lastmod: todayIso
  };

  const existingPage = await getPageByFileKey(fileKey);
  const preservedSections = existingPage
    ? extractBlogBodyParts(existingPage.mainHtml).trailingSectionsHtml
    : '';
  const mainHtml = buildBlogMainHtml(input, preservedSections);

  const pageData: PageData = {
    path: routePath,
    slugSegments,
    fileKey,
    experience: 'restaurant',
    mainClass: 'blog-post',
    mainStyle: null,
    stylesheets: ['/assets/css/blog.css'],
    scripts: [],
    seo: pageSeo,
    mainHtml
  };

  // Determine sort order (keep existing order or place at top: order 1)
  const blogData = await getBlogIndexData();
  const existingIdx = blogData.posts.findIndex((p) => p.href === routePath);
  const minOrder = blogData.posts.reduce((min, p) => Math.min(min, p.order), 100);
  const sortOrder = existingIdx >= 0 ? blogData.posts[existingIdx].order : minOrder - 1;

  const newCard: BlogCard = {
    pageNum: 1,
    order: sortOrder,
    href: routePath,
    title: input.title.trim(),
    category: input.category.trim() || 'Journal',
    date: input.dateLabel.trim() || new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    excerpt: input.excerpt.trim(),
    readTime: input.readTime.trim() || '4 min read',
    image: input.image.trim(),
    imageAlt: input.imageAlt.trim() || input.title.trim()
  };

  // 1. Persist to MySQL if configured
  if (isDatabaseConfigured()) {
    const pool = getDbPool();
    await pool.execute(
      `INSERT INTO pages (
        path, file_key, slug_segments, experience, main_class, main_style,
        stylesheets, scripts, seo_title, seo_description, seo_robots, seo_canonical,
        seo_open_graph, seo_twitter, seo_json_ld, lastmod, main_html
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        path = VALUES(path),
        slug_segments = VALUES(slug_segments),
        experience = VALUES(experience),
        main_class = VALUES(main_class),
        stylesheets = VALUES(stylesheets),
        seo_title = VALUES(seo_title),
        seo_description = VALUES(seo_description),
        seo_robots = VALUES(seo_robots),
        seo_canonical = VALUES(seo_canonical),
        seo_open_graph = VALUES(seo_open_graph),
        seo_twitter = VALUES(seo_twitter),
        seo_json_ld = VALUES(seo_json_ld),
        lastmod = VALUES(lastmod),
        main_html = VALUES(main_html)`,
      [
        pageData.path,
        pageData.fileKey,
        JSON.stringify(pageData.slugSegments),
        pageData.experience,
        pageData.mainClass,
        null,
        JSON.stringify(pageData.stylesheets),
        JSON.stringify(pageData.scripts),
        pageSeo.title,
        pageSeo.description,
        pageSeo.robots,
        pageSeo.canonical,
        JSON.stringify(pageSeo.openGraph),
        JSON.stringify(pageSeo.twitter),
        JSON.stringify(pageSeo.jsonLd),
        todayIso,
        pageData.mainHtml
      ]
    );

    await pool.execute(
      `INSERT INTO blog_posts (
        href, title, category, published_label, excerpt, read_time,
        image, image_alt, sort_order, page_num
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        title = VALUES(title),
        category = VALUES(category),
        published_label = VALUES(published_label),
        excerpt = VALUES(excerpt),
        read_time = VALUES(read_time),
        image = VALUES(image),
        image_alt = VALUES(image_alt),
        sort_order = VALUES(sort_order)`,
      [
        newCard.href,
        newCard.title,
        newCard.category,
        newCard.date,
        newCard.excerpt,
        newCard.readTime,
        newCard.image,
        newCard.imageAlt,
        newCard.order,
        newCard.pageNum
      ]
    );
  }

  // 2. Keep JSON files synchronized
  await fs.writeFile(path.join(PAGES_DIR, `${fileKey}.json`), JSON.stringify(pageData), 'utf8');

  if (existingIdx >= 0) {
    blogData.posts[existingIdx] = newCard;
  } else {
    blogData.posts.unshift(newCard);
  }
  blogData.posts.sort((a, b) => a.order - b.order);
  blogData.totalPosts = blogData.posts.length;
  blogData.categories = [...new Set(blogData.posts.map((p) => p.category).filter(Boolean))];
  await fs.writeFile(path.join(DATA_DIR, 'blog-index.json'), JSON.stringify(blogData, null, 2), 'utf8');

  const routes = await getSiteRoutes();
  if (!routes.some((r) => r.fileKey === fileKey)) {
    routes.push({
      path: routePath,
      slugSegments,
      fileKey,
      experience: 'restaurant',
      lastmod: todayIso,
      title: pageSeo.title
    });
    routes.sort((a, b) => a.path.localeCompare(b.path));
    await fs.writeFile(path.join(DATA_DIR, 'site-routes.json'), JSON.stringify(routes, null, 2), 'utf8');
  }

  return { href: routePath, fileKey };
}

export async function deleteBlogPostAdmin(fileKey: string): Promise<{ deletedHref: string }> {
  const slugSegments = fileKey.split('__');
  const routePath = `/${slugSegments.join('/')}/`;

  if (isDatabaseConfigured()) {
    const pool = getDbPool();
    await pool.execute('DELETE FROM blog_posts WHERE href = ?', [routePath]);
    await pool.execute('DELETE FROM pages WHERE file_key = ?', [fileKey]);
  }

  try {
    await fs.unlink(path.join(PAGES_DIR, `${fileKey}.json`));
  } catch {
    // Ignore if already absent
  }

  const blogRaw = await fs.readFile(path.join(DATA_DIR, 'blog-index.json'), 'utf8');
  const blogData = JSON.parse(blogRaw) as BlogIndexData;
  blogData.posts = blogData.posts.filter((p) => p.href !== routePath);
  blogData.totalPosts = blogData.posts.length;
  blogData.categories = [...new Set(blogData.posts.map((p) => p.category).filter(Boolean))];
  await fs.writeFile(path.join(DATA_DIR, 'blog-index.json'), JSON.stringify(blogData, null, 2), 'utf8');

  const routesRaw = await fs.readFile(path.join(DATA_DIR, 'site-routes.json'), 'utf8');
  const routes = JSON.parse(routesRaw) as Array<{ fileKey: string }>;
  const filteredRoutes = routes.filter((r) => r.fileKey !== fileKey);
  await fs.writeFile(path.join(DATA_DIR, 'site-routes.json'), JSON.stringify(filteredRoutes, null, 2), 'utf8');

  return { deletedHref: routePath };
}

export async function listAllPagesSeoAdmin() {
  const routes = await getSiteRoutes();
  const blogData = await getBlogIndexData();
  const blogHrefs = new Set(blogData.posts.map((p) => p.href));

  if (isDatabaseConfigured()) {
    try {
      const pool = getDbPool();
      const [rows] = await pool.query<RowDataPacket[]>(
        'SELECT path, file_key, experience, seo_title, seo_description, seo_robots, seo_canonical, lastmod FROM pages ORDER BY path ASC'
      );
      if (rows.length > 0) {
        const mapped = rows.map((r) => ({
          path: String(r.path),
          fileKey: String(r.file_key),
          experience: String(r.experience),
          title: String(r.seo_title || ''),
          description: String(r.seo_description || ''),
          robots: r.seo_robots ? String(r.seo_robots) : 'index, follow',
          canonical: r.seo_canonical ? String(r.seo_canonical) : '',
          lastmod: r.lastmod ? String(r.lastmod).slice(0, 10) : '',
          isBlogPost: blogHrefs.has(String(r.path))
        }));
        if (!mapped.some((m) => m.fileKey === 'blog')) {
          mapped.push({
            path: '/blog/',
            fileKey: 'blog',
            experience: 'restaurant',
            title: blogData.meta.seo.title,
            description: blogData.meta.seo.description,
            robots: blogData.meta.seo.robots || 'index, follow',
            canonical: blogData.meta.seo.canonical || '',
            lastmod: blogData.meta.seo.lastmod || '',
            isBlogPost: false
          });
        }
        return mapped.sort((a, b) => a.path.localeCompare(b.path));
      }
    } catch (err) {
      console.warn('[admin-repo] Falling back to JSON for listAllPagesSeoAdmin:', err);
    }
  }

  return routes.map((r) => ({
    path: r.path,
    fileKey: r.fileKey,
    experience: r.experience,
    title: r.title,
    description: '',
    robots: 'index, follow',
    canonical: `https://meatmechanics.com.au${r.path}`,
    lastmod: r.lastmod || '',
    isBlogPost: blogHrefs.has(r.path)
  }));
}

export async function getPageSeoDetailAdmin(fileKey: string): Promise<{ path: string; fileKey: string; seo: PageSeo } | null> {
  if (fileKey === 'blog') {
    const blogData = await getBlogIndexData();
    return { path: '/blog/', fileKey: 'blog', seo: blogData.meta.seo };
  }
  const page = await getPageByFileKey(fileKey);
  if (!page) return null;
  return { path: page.path, fileKey: page.fileKey, seo: page.seo };
}

export async function updatePageSeoAdmin(input: AdminSeoInput): Promise<{ path: string; fileKey: string }> {
  let jsonLd: unknown[] = [];
  if (input.jsonLdRaw.trim()) {
    const parsed = JSON.parse(input.jsonLdRaw);
    jsonLd = Array.isArray(parsed) ? parsed : [parsed];
  }

  const todayIso = input.lastmod?.trim() || new Date().toISOString().slice(0, 10);

  if (input.fileKey === 'blog') {
    const blogRaw = await fs.readFile(path.join(DATA_DIR, 'blog-index.json'), 'utf8');
    const blogData = JSON.parse(blogRaw) as BlogIndexData;
    blogData.meta.seo = {
      ...blogData.meta.seo,
      title: input.title,
      description: input.description,
      robots: input.robots || 'index, follow',
      canonical: input.canonical || 'https://meatmechanics.com.au/blog/',
      openGraph: {
        ...blogData.meta.seo.openGraph,
        'og:title': input.ogTitle || input.title,
        'og:description': input.ogDescription || input.description,
        'og:image': input.ogImage || blogData.meta.seo.openGraph?.['og:image'] || ''
      },
      twitter: {
        ...blogData.meta.seo.twitter,
        'twitter:title': input.twitterTitle || input.title,
        'twitter:description': input.twitterDescription || input.description,
        'twitter:image': input.twitterImage || input.ogImage || blogData.meta.seo.twitter?.['twitter:image'] || ''
      },
      jsonLd,
      lastmod: todayIso
    };
    await fs.writeFile(path.join(DATA_DIR, 'blog-index.json'), JSON.stringify(blogData, null, 2), 'utf8');

    if (isDatabaseConfigured()) {
      const pool = getDbPool();
      await pool.execute(
        `INSERT INTO site_settings (setting_key, setting_value)
         VALUES ('blog_index_seo', ?)
         ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)`,
        [JSON.stringify(blogData.meta.seo)]
      );
    }

    return { path: '/blog/', fileKey: 'blog' };
  }

  const existing = await getPageByFileKey(input.fileKey);
  if (!existing) {
    throw new Error(`Page not found: ${input.fileKey}`);
  }

  const updatedSeo: PageSeo = {
    ...existing.seo,
    title: input.title,
    description: input.description,
    robots: input.robots || 'index, follow',
    canonical: input.canonical || `https://meatmechanics.com.au${existing.path}`,
    openGraph: {
      ...existing.seo.openGraph,
      'og:title': input.ogTitle || input.title,
      'og:description': input.ogDescription || input.description,
      'og:image': input.ogImage || existing.seo.openGraph?.['og:image'] || ''
    },
    twitter: {
      ...existing.seo.twitter,
      'twitter:title': input.twitterTitle || input.title,
      'twitter:description': input.twitterDescription || input.description,
      'twitter:image': input.twitterImage || input.ogImage || existing.seo.twitter?.['twitter:image'] || ''
    },
    jsonLd,
    lastmod: todayIso
  };

  if (isDatabaseConfigured()) {
    const pool = getDbPool();
    await pool.execute(
      `UPDATE pages
       SET seo_title = ?, seo_description = ?, seo_robots = ?, seo_canonical = ?,
           seo_open_graph = ?, seo_twitter = ?, seo_json_ld = ?, lastmod = ?
       WHERE file_key = ?`,
      [
        updatedSeo.title,
        updatedSeo.description,
        updatedSeo.robots,
        updatedSeo.canonical,
        JSON.stringify(updatedSeo.openGraph),
        JSON.stringify(updatedSeo.twitter),
        JSON.stringify(updatedSeo.jsonLd),
        todayIso,
        input.fileKey
      ]
    );
  }

  existing.seo = updatedSeo;
  await fs.writeFile(path.join(PAGES_DIR, `${input.fileKey}.json`), JSON.stringify(existing), 'utf8');

  const routes = await getSiteRoutes();
  const routeIdx = routes.findIndex((r) => r.fileKey === input.fileKey);
  if (routeIdx >= 0) {
    routes[routeIdx].title = updatedSeo.title;
    routes[routeIdx].lastmod = todayIso;
    await fs.writeFile(path.join(DATA_DIR, 'site-routes.json'), JSON.stringify(routes, null, 2), 'utf8');
  }

  return { path: existing.path, fileKey: existing.fileKey };
}

export async function listSubmissionsAdmin(limit = 500) {
  if (!isDatabaseConfigured()) {
    return { configured: false, rows: [] };
  }
  const pool = getDbPool();
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT id, category, page_path, full_name, email, phone, booking_date, booking_time,
            event_date, event_time, guests, offer_code, order_total, message,
            email_sent, email_error, created_at
     FROM submissions
     ORDER BY created_at DESC
     LIMIT ?`,
    [limit]
  );
  return { configured: true, rows };
}

export async function deleteSubmissionAdmin(id: number): Promise<void> {
  if (!isDatabaseConfigured()) {
    throw new Error('MySQL is not configured.');
  }
  const pool = getDbPool();
  await pool.execute('DELETE FROM submissions WHERE id = ?', [id]);
}

export interface AdminPageInput {
  fileKey?: string;
  slug: string;
  experience: 'restaurant' | 'catering' | 'landing';
  mainClass?: string;
  stylesheets?: string[];
  mainHtml: string;
  seoTitle: string;
  seoDescription: string;
  seoRobots?: string;
  seoCanonical?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  twitterTitle?: string;
  twitterDescription?: string;
  twitterImage?: string;
  jsonLdRaw?: string;
}

const PROTECTED_KEYS = new Set(['index', 'blog', 'restaurant', 'food-truck']);

export async function getPageDetailAdmin(fileKey: string): Promise<PageData | null> {
  return getPageByFileKey(fileKey);
}

export async function upsertPageAdmin(input: AdminPageInput): Promise<{ path: string; fileKey: string }> {
  const isRoot = input.fileKey === 'index' || input.slug.trim() === '/';
  const cleanSlug = isRoot ? '' : normalizeSlug(input.slug);
  if (!isRoot && (!cleanSlug || cleanSlug === 'admin' || cleanSlug.startsWith('admin/') || cleanSlug.startsWith('api/') || cleanSlug === 'blog')) {
    throw new Error('Invalid or reserved page slug.');
  }

  const slugSegments = isRoot ? [] : cleanSlug.split('/');
  const fileKey = isRoot ? 'index' : slugSegments.join('__');
  const routePath = isRoot ? '/' : `/${cleanSlug}/`;
  const existing = await getPageByFileKey(fileKey);
  const todayIso = new Date().toISOString().slice(0, 10);

  let jsonLd: unknown[] = existing?.seo.jsonLd || [];
  if (input.jsonLdRaw !== undefined) {
    if (input.jsonLdRaw.trim()) {
      const parsed = JSON.parse(input.jsonLdRaw);
      jsonLd = Array.isArray(parsed) ? parsed : [parsed];
    } else {
      jsonLd = [];
    }
  }

  const canonical = (input.seoCanonical || '').trim() || `https://meatmechanics.com.au${routePath}`;
  const ogImage =
    (input.ogImage || '').trim() ||
    existing?.seo.openGraph?.['og:image'] ||
    'https://meatmechanics.com.au/assets/images/imgi_12_Meat-Mechanics-Main-Logo-1980x935.png';

  const pageSeo: PageSeo = {
    title: input.seoTitle.trim(),
    description: input.seoDescription.trim(),
    robots: (input.seoRobots || '').trim() || 'index, follow',
    canonical,
    openGraph: {
      'og:type': existing?.seo.openGraph?.['og:type'] || 'website',
      'og:site_name': 'Meat Mechanics',
      'og:title': (input.ogTitle || '').trim() || input.seoTitle.trim(),
      'og:description': (input.ogDescription || '').trim() || input.seoDescription.trim(),
      'og:image': ogImage
    },
    twitter: {
      'twitter:card': 'summary_large_image',
      'twitter:title': (input.twitterTitle || '').trim() || input.seoTitle.trim(),
      'twitter:description': (input.twitterDescription || '').trim() || input.seoDescription.trim(),
      'twitter:image': (input.twitterImage || '').trim() || ogImage
    },
    jsonLd,
    lastmod: todayIso
  };

  const stylesheets =
    input.stylesheets && input.stylesheets.length > 0
      ? input.stylesheets
      : existing?.stylesheets || ['/assets/css/pages/landing-page.css'];

  const pageData: PageData = {
    path: routePath,
    slugSegments,
    fileKey,
    experience: input.experience || existing?.experience || 'restaurant',
    mainClass: input.mainClass ?? existing?.mainClass ?? 'landing-page',
    mainStyle: existing?.mainStyle ?? null,
    stylesheets,
    scripts: existing?.scripts ?? [],
    seo: pageSeo,
    mainHtml: input.mainHtml
  };

  if (isDatabaseConfigured()) {
    const pool = getDbPool();
    await pool.execute(
      `INSERT INTO pages (
        path, file_key, slug_segments, experience, main_class, main_style,
        stylesheets, scripts, seo_title, seo_description, seo_robots, seo_canonical,
        seo_open_graph, seo_twitter, seo_json_ld, lastmod, main_html
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        path = VALUES(path),
        slug_segments = VALUES(slug_segments),
        experience = VALUES(experience),
        main_class = VALUES(main_class),
        stylesheets = VALUES(stylesheets),
        seo_title = VALUES(seo_title),
        seo_description = VALUES(seo_description),
        seo_robots = VALUES(seo_robots),
        seo_canonical = VALUES(seo_canonical),
        seo_open_graph = VALUES(seo_open_graph),
        seo_twitter = VALUES(seo_twitter),
        seo_json_ld = VALUES(seo_json_ld),
        lastmod = VALUES(lastmod),
        main_html = VALUES(main_html)`,
      [
        pageData.path,
        pageData.fileKey,
        JSON.stringify(pageData.slugSegments),
        pageData.experience,
        pageData.mainClass,
        pageData.mainStyle,
        JSON.stringify(pageData.stylesheets),
        JSON.stringify(pageData.scripts),
        pageSeo.title,
        pageSeo.description,
        pageSeo.robots,
        pageSeo.canonical,
        JSON.stringify(pageSeo.openGraph),
        JSON.stringify(pageSeo.twitter),
        JSON.stringify(pageSeo.jsonLd),
        todayIso,
        pageData.mainHtml
      ]
    );
  }

  await fs.writeFile(path.join(PAGES_DIR, `${fileKey}.json`), JSON.stringify(pageData), 'utf8');

  const routes = await getSiteRoutes();
  const idx = routes.findIndex((r) => r.fileKey === fileKey);
  if (idx >= 0) {
    routes[idx].title = pageSeo.title;
    routes[idx].lastmod = todayIso;
    routes[idx].experience = pageData.experience;
  } else {
    routes.push({
      path: routePath,
      slugSegments,
      fileKey,
      experience: pageData.experience,
      lastmod: todayIso,
      title: pageSeo.title
    });
    routes.sort((a, b) => a.path.localeCompare(b.path));
  }
  await fs.writeFile(path.join(DATA_DIR, 'site-routes.json'), JSON.stringify(routes, null, 2), 'utf8');

  return { path: routePath, fileKey };
}

export async function deletePageAdmin(fileKey: string): Promise<{ deletedPath: string }> {
  if (PROTECTED_KEYS.has(fileKey)) {
    throw new Error('Core system pages (/, /blog/, /restaurant/, /food-truck/) cannot be deleted.');
  }

  const existing = await getPageByFileKey(fileKey);
  const deletedPath = existing?.path || `/${fileKey.replace(/__/g, '/')}/`;

  if (isDatabaseConfigured()) {
    const pool = getDbPool();
    await pool.execute('DELETE FROM pages WHERE file_key = ?', [fileKey]);
    await pool.execute('DELETE FROM blog_posts WHERE href = ?', [deletedPath]);
  }

  try {
    await fs.unlink(path.join(PAGES_DIR, `${fileKey}.json`));
  } catch {
    // Ignore if absent
  }

  const routesRaw = await fs.readFile(path.join(DATA_DIR, 'site-routes.json'), 'utf8');
  const routes = JSON.parse(routesRaw) as Array<{ fileKey: string }>;
  await fs.writeFile(
    path.join(DATA_DIR, 'site-routes.json'),
    JSON.stringify(routes.filter((r) => r.fileKey !== fileKey), null, 2),
    'utf8'
  );

  return { deletedPath };
}
