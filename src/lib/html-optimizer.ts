import imageDimensions from '@/data/image-dimensions.json';

type DimensionMap = Record<string, [number, number]>;
const DIMENSIONS = imageDimensions as unknown as DimensionMap;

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

export function optimizeHtmlImages(html: string): string {
  if (!html) return html;

  let imgIndex = 0;

  let optimized = html.replace(/<img\b([^>]*?)>/gi, (fullTag, rawAttrs: string) => {
    const currentIndex = imgIndex++;
    let attrs = rawAttrs;
    const rawSrc = getAttr(attrs, 'src');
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

    if (RESPONSIVE_HERO_IMAGES.has(cleanSrc) && getAttr(attrs, 'srcset') === undefined) {
      const stem = cleanSrc.replace(/\.(png|jpe?g)$/i, '');
      const width = dims ? dims[0] : 1922;
      attrs = setOrReplaceAttr(
        attrs,
        'srcset',
        `${stem}-768w.webp 768w, ${stem}-1280w.webp 1280w, ${stem}.webp ${width}w`
      );
      if (getAttr(attrs, 'sizes') === undefined) {
        attrs = setOrReplaceAttr(attrs, 'sizes', '100vw');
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
