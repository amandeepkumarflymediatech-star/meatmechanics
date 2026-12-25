import fs from 'node:fs';
import path from 'node:path';
import imageDimensions from '@/data/image-dimensions.json';

type DimensionMap = Record<string, [number, number]>;
const DIMENSIONS = imageDimensions as unknown as DimensionMap;
const PUBLIC_ROOT = path.resolve(process.cwd(), 'public');
const VARIANT_WIDTHS = [480, 640, 768, 800, 960, 1280] as const;
const variantCache = new Map<string, Array<{ width: number; url: string }>>();

const RESPONSIVE_HERO_IMAGES = new Set([
  '/assets/images/restaurant-hero-burger-grill.png',
  '/assets/images/restaurant-hero-dining.png',
  '/assets/images/restaurant-hero-ribs.png',
  '/assets/images/restaurant-hero-steak.png'
]);

const DEPRIORITIZED_HERO_SLIDES = new Set([
  '/assets/images/restaurant-hero-dining.png',
  '/assets/images/restaurant-hero-ribs.png',
  '/assets/images/restaurant-hero-steak.png'
]);

function normalizeLocalAssetPath(src: string): string {
  const clean = src.split(/[?#]/)[0];
  if (clean.startsWith('/assets/images/') || clean.startsWith('/assets/uploads/')) {
    return clean;
  }
  return '';
}

function getResponsiveWebpVariants(cleanOrigSrc: string, fullWidth?: number): Array<{ width: number; url: string }> {
  const key = `${cleanOrigSrc}|${fullWidth || ''}`;
  const cached = variantCache.get(key);
  if (cached) return cached;

  const stem = cleanOrigSrc.replace(/\.(png|jpe?g|webp)$/i, '');
  const variants: Array<{ width: number; url: string }> = [];

  for (const w of VARIANT_WIDTHS) {
    const relUrl = `${stem}-${w}w.webp`;
    const diskPath = path.join(PUBLIC_ROOT, relUrl.replace(/^\/+/, ''));
    if (fs.existsSync(diskPath)) {
      variants.push({ width: w, url: relUrl });
    }
  }

  if (variants.length > 0 && fullWidth && fullWidth > variants[variants.length - 1].width) {
    const fullWebpUrl = `${stem}.webp`;
    const fullWebpDisk = path.join(PUBLIC_ROOT, fullWebpUrl.replace(/^\/+/, ''));
    if (fs.existsSync(fullWebpDisk)) {
      variants.push({ width: fullWidth, url: fullWebpUrl });
    }
  }

  variantCache.set(key, variants);
  return variants;
}

export function getImageDimensions(src: string): [number, number] | undefined {
  const clean = normalizeLocalAssetPath(src);
  if (!clean) return undefined;
  if (DIMENSIONS[clean]) return DIMENSIONS[clean];
  if (clean.endsWith('.webp')) {
    const base = clean.slice(0, -5);
    return DIMENSIONS[`${base}.png`] ?? DIMENSIONS[`${base}.jpg`] ?? DIMENSIONS[`${base}.jpeg`];
  }
  return undefined;
}

export function toWebpPath(src: string): string {
  const clean = normalizeLocalAssetPath(src);
  if (!clean || clean.endsWith('.webp')) return src;
  if (DIMENSIONS[clean]) {
    return clean.replace(/\.(png|jpe?g)$/i, '.webp');
  }
  return src;
}

function getAttr(attrs: string, name: string): string | undefined {
  const re = new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i');
  const match = re.exec(attrs);
  if (!match) return undefined;
  return match[1] ?? match[2] ?? match[3] ?? '';
}

function setOrReplaceAttr(attrs: string, name: string, value: string): string {
  const re = new RegExp(`\\b${name}\\s*=\\s*(?:"[^"]*"|'[^']*'|[^\\s>]+)`, 'i');
  const replacement = `${name}="${value}"`;
  if (re.test(attrs)) {
    return attrs.replace(re, replacement);
  }
  return `${attrs} ${replacement}`;
}

function inferDefaultSizes(cleanSrc: string, attrs: string): string {
  if (RESPONSIVE_HERO_IMAGES.has(cleanSrc)) {
    return '100vw';
  }
  if (cleanSrc.includes('Meat-Mechanics-Main-Logo')) {
    return '(max-width: 832px) 48vw, 240px';
  }
  if (cleanSrc.includes('/restaurant-carousel/') || cleanSrc.includes('/food-truck-carousel/')) {
    return '(max-width: 608px) 90vw, (max-width: 1024px) 46vw, 380px';
  }
  if (cleanSrc.includes('offers-free-wings') || cleanSrc.includes('menu-small') || cleanSrc.includes('menu-big')) {
    return '(max-width: 640px) 92vw, 400px';
  }
  if (attrs.includes('restaurant-food-card') || cleanSrc.includes('Brisket-pizza') || cleanSrc.includes('Glazed-pork-ribs')) {
    return '(max-width: 640px) 92vw, 520px';
  }
  return '(max-width: 640px) 92vw, (max-width: 1024px) 75vw, 800px';
}

export function optimizeHtmlImages(html: string): string {
  if (!html) return html;

  let imgIndex = 0;

  let optimized = html.replace(/<img\b([^>]*?)>/gi, (fullTag, rawAttrs: string) => {
    const currentIndex = imgIndex++;
    let attrs = rawAttrs;
    const rawSrc = getAttr(attrs, 'src');

    // Use a 0-byte inline 1x1 transparent GIF on empty lightbox <img> so DOM validators never report naturalWidth === 0
    if ((rawSrc === '' || rawSrc === undefined) && /data-menu-lightbox-image/i.test(attrs)) {
      attrs = setOrReplaceAttr(
        attrs,
        'src',
        'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7'
      );
      return `<img${attrs}>`;
    }
    if (!rawSrc) return fullTag;

    const cleanSrc = normalizeLocalAssetPath(rawSrc);
    if (!cleanSrc) return fullTag;

    const webpSrc = toWebpPath(cleanSrc);
    if (webpSrc !== cleanSrc) {
      attrs = setOrReplaceAttr(attrs, 'src', webpSrc);
    }

    const dims = getImageDimensions(cleanSrc);
    if (dims) {
      if (getAttr(attrs, 'width') === undefined) {
        attrs = setOrReplaceAttr(attrs, 'width', String(dims[0]));
      }
      if (getAttr(attrs, 'height') === undefined) {
        attrs = setOrReplaceAttr(attrs, 'height', String(dims[1]));
      }
    }

    const variants = getResponsiveWebpVariants(cleanSrc, dims?.[0]);
    if (variants.length > 0 && getAttr(attrs, 'srcset') === undefined) {
      attrs = setOrReplaceAttr(
        attrs,
        'srcset',
        variants.map((v) => `${v.url} ${v.width}w`).join(', ')
      );
      if (getAttr(attrs, 'sizes') === undefined) {
        attrs = setOrReplaceAttr(attrs, 'sizes', inferDefaultSizes(cleanSrc, attrs));
      }
    }

    if (getAttr(attrs, 'decoding') === undefined) {
      attrs = setOrReplaceAttr(attrs, 'decoding', 'async');
    }

    const existingLoading = getAttr(attrs, 'loading');
    const existingPriority = getAttr(attrs, 'fetchpriority');

    if (DEPRIORITIZED_HERO_SLIDES.has(cleanSrc)) {
      attrs = setOrReplaceAttr(attrs, 'loading', 'lazy');
      attrs = setOrReplaceAttr(attrs, 'fetchpriority', 'low');
    } else if (currentIndex === 0 && existingLoading !== 'lazy') {
      if (!existingLoading) {
        attrs = setOrReplaceAttr(attrs, 'loading', 'eager');
      }
      if (!existingPriority) {
        attrs = setOrReplaceAttr(attrs, 'fetchpriority', 'high');
      }
    } else if (!existingLoading) {
      attrs = setOrReplaceAttr(attrs, 'loading', 'lazy');
    }

    return `<img${attrs}>`;
  });

  // Also upgrade lightbox full-size image triggers to WebP when available
  optimized = optimized.replace(
    /data-menu-lightbox-src="([^"]+)"/gi,
    (_m, src: string) => `data-menu-lightbox-src="${toWebpPath(src)}"`
  );

  return optimized;
}
