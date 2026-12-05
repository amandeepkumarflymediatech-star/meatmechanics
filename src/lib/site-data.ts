import fs from 'node:fs/promises';
import path from 'node:path';
import type { RowDataPacket } from 'mysql2/promise';
import { getDbPool, isDatabaseConfigured } from './db';

export type Experience = 'landing' | 'restaurant' | 'catering';

export interface PageSeo {
  title: string;
  description: string;
  robots: string | null;
  canonical: string | null;
  openGraph: Record<string, string>;
  twitter: Record<string, string>;
  jsonLd: unknown[];
  lastmod: string | null;
}

export interface PageData {
  path: string;
  slugSegments: string[];
  fileKey: string;
  experience: Experience;
  mainClass: string;
  mainStyle: string | null;
  stylesheets: string[];
  scripts: string[];
  seo: PageSeo;
  mainHtml: string;
}

export interface SiteRouteEntry {
  path: string;
  slugSegments: string[];
  fileKey: string;
  experience: Experience;
  lastmod: string | null;
  title: string;
}

export interface BlogCard {
  pageNum: number;
  order: number;
  href: string;
  title: string;
  category: string;
  date: string;
  excerpt: string;
  readTime: string;
  image: string;
  imageAlt: string;
}

export interface BlogIndexData {
  meta: {
    path: string;
    experience: Experience;
    mainClass: string;
    stylesheets: string[];
    seo: PageSeo;
  };
  totalPosts: number;
  categories: string[];
  posts: BlogCard[];
}

const DATA_DIR = path.join(process.cwd(), 'src', 'data');
const PAGES_DIR = path.join(DATA_DIR, 'pages');

function shouldUseMysqlContent(): boolean {
  return process.env.USE_MYSQL_CONTENT === 'true' && isDatabaseConfigured();
}

function parseJsonField<T>(value: unknown, fallback: T): T {
  if (value === null || value === undefined) return fallback;
  if (typeof value === 'string') {
    try {
      return JSON.parse(value) as T;
    } catch {
      return fallback;
    }
  }
  return value as T;
}

function formatDateIso(value: unknown): string | null {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).slice(0, 10);
}

export async function getSiteRoutes(): Promise<SiteRouteEntry[]> {
  if (shouldUseMysqlContent()) {
    try {
      const pool = getDbPool();
      const [rows] = await pool.query<RowDataPacket[]>(
        'SELECT path, slug_segments, file_key, experience, lastmod, seo_title FROM pages ORDER BY path ASC'
      );
      if (rows.length > 0) {
        const mapped: SiteRouteEntry[] = rows.map((r) => ({
          path: r.path,
          slugSegments: parseJsonField<string[]>(r.slug_segments, []),
          fileKey: r.file_key,
          experience: r.experience,
          lastmod: formatDateIso(r.lastmod),
          title: r.seo_title
        }));
        if (!mapped.some((m) => m.path === '/blog/')) {
          mapped.push({
            path: '/blog/',
            slugSegments: ['blog'],
            fileKey: 'blog',
            experience: 'restaurant',
            lastmod: null,
            title: 'Blog: Meat Mechanics Food Truck'
          });
        }
        return mapped;
      }
    } catch (err) {
      console.warn('[site-data] Falling back to JSON for getSiteRoutes:', err);
    }
  }

  const raw = await fs.readFile(path.join(DATA_DIR, 'site-routes.json'), 'utf8');
  return JSON.parse(raw) as SiteRouteEntry[];
}

export async function getPageByFileKey(fileKey: string): Promise<PageData | null> {
  if (shouldUseMysqlContent()) {
    try {
      const pool = getDbPool();
      const [rows] = await pool.query<RowDataPacket[]>(
        `SELECT path, slug_segments, file_key, experience, main_class, main_style,
                stylesheets, scripts, seo_title, seo_description, seo_robots, seo_canonical,
                seo_open_graph, seo_twitter, seo_json_ld, lastmod, main_html
         FROM pages WHERE file_key = ? LIMIT 1`,
        [fileKey]
      );
      if (rows.length > 0) {
        const r = rows[0];
        return {
          path: r.path,
          slugSegments: parseJsonField<string[]>(r.slug_segments, []),
          fileKey: r.file_key,
          experience: r.experience,
          mainClass: r.main_class || '',
          mainStyle: r.main_style || null,
          stylesheets: parseJsonField<string[]>(r.stylesheets, []),
          scripts: parseJsonField<string[]>(r.scripts, []),
          seo: {
            title: r.seo_title,
            description: r.seo_description,
            robots: r.seo_robots || null,
            canonical: r.seo_canonical || null,
            openGraph: parseJsonField<Record<string, string>>(r.seo_open_graph, {}),
            twitter: parseJsonField<Record<string, string>>(r.seo_twitter, {}),
            jsonLd: parseJsonField<unknown[]>(r.seo_json_ld, []),
            lastmod: formatDateIso(r.lastmod)
          },
          mainHtml: r.main_html
        };
      }
    } catch (err) {
      console.warn(`[site-data] Falling back to JSON for ${fileKey}:`, err);
    }
  }

  try {
    const raw = await fs.readFile(path.join(PAGES_DIR, `${fileKey}.json`), 'utf8');
    return JSON.parse(raw) as PageData;
  } catch {
    return null;
  }
}

export async function getPageBySlugSegments(slugSegments: string[]): Promise<PageData | null> {
  const fileKey = slugSegments.length ? slugSegments.join('__') : 'index';
  return getPageByFileKey(fileKey);
}

export async function getBlogIndexData(): Promise<BlogIndexData> {
  const raw = await fs.readFile(path.join(DATA_DIR, 'blog-index.json'), 'utf8');
  const jsonFallback = JSON.parse(raw) as BlogIndexData;

  if (shouldUseMysqlContent()) {
    try {
      const pool = getDbPool();
      const [rows] = await pool.query<RowDataPacket[]>(
        `SELECT page_num, sort_order, href, title, category, published_label,
                excerpt, read_time, image, image_alt
         FROM blog_posts ORDER BY sort_order ASC`
      );
      if (rows.length > 0) {
        const posts: BlogCard[] = rows.map((r) => ({
          pageNum: Number(r.page_num),
          order: Number(r.sort_order),
          href: r.href,
          title: r.title,
          category: r.category,
          date: r.published_label,
          excerpt: r.excerpt,
          readTime: r.read_time,
          image: r.image,
          imageAlt: r.image_alt
        }));
        const categories = [...new Set(posts.map((p) => p.category).filter(Boolean))];
        let meta = jsonFallback.meta;
        const [seoSettingRows] = await pool.query<RowDataPacket[]>(
          `SELECT setting_value FROM site_settings WHERE setting_key = 'blog_index_seo' LIMIT 1`
        );
        if (seoSettingRows.length > 0) {
          meta = {
            ...meta,
            seo: parseJsonField<PageSeo>(seoSettingRows[0].setting_value, meta.seo)
          };
        }
        return {
          meta,
          totalPosts: posts.length,
          categories,
          posts
        };
      }
    } catch (err) {
      console.warn('[site-data] Falling back to JSON for getBlogIndexData:', err);
    }
  }

  return jsonFallback;
}
