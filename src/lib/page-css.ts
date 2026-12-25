import fs from 'node:fs';
import path from 'node:path';

const cssCache = new Map<string, string>();
const PUBLIC_ROOT = path.resolve(process.cwd(), 'public');

function minifyCss(css: string): string {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{}:;,>+~])\s*/g, '$1')
    .replace(/;}/g, '}')
    .trim();
}

export function getInlinePageCss(hrefs: string[]): Array<{ href: string; css: string }> {
  const result: Array<{ href: string; css: string }> = [];

  for (const href of hrefs) {
    const clean = href.split(/[?#]/)[0];
    if (!clean.startsWith('/assets/css/')) continue;

    let cached = cssCache.get(clean);
    if (cached === undefined) {
      const fullPath = path.resolve(PUBLIC_ROOT, clean.replace(/^\/+/, ''));
      if (!fullPath.startsWith(PUBLIC_ROOT) || !fs.existsSync(fullPath)) {
        continue;
      }
      cached = minifyCss(fs.readFileSync(fullPath, 'utf8'));
      cssCache.set(clean, cached);
    }

    if (cached) {
      result.push({ href: clean, css: cached });
    }
  }

  return result;
}
