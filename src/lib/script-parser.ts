export interface ParsedScriptTag {
  id: string;
  src?: string;
  async?: boolean;
  defer?: boolean;
  type?: string;
  inlineCode?: string;
  attributes: Record<string, string>;
}

export interface ParsedMetaTag {
  attributes: Record<string, string>;
}

export interface ParsedLinkTag {
  attributes: Record<string, string>;
}

export interface ParsedStyleTag {
  cssText: string;
}

export interface ParsedSnippet {
  metas: ParsedMetaTag[];
  links: ParsedLinkTag[];
  styles: ParsedStyleTag[];
  scripts: ParsedScriptTag[];
  noscripts: string[];
}

function parseAttributes(attrString: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const regex = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(attrString)) !== null) {
    const name = match[1].toLowerCase();
    const val = match[2] ?? match[3] ?? match[4] ?? '';
    attrs[name] = val;
  }
  return attrs;
}

export function parseHtmlSnippet(html: string, prefix = 'global'): ParsedSnippet {
  const result: ParsedSnippet = {
    metas: [],
    links: [],
    styles: [],
    scripts: [],
    noscripts: []
  };

  if (!html || !html.trim()) return result;

  // Strip HTML comments first
  const cleaned = html.replace(/<!--[\s\S]*?-->/g, '');

  // Extract <script ...>...</script>
  const scriptRegex = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  let m: RegExpExecArray | null;
  let scriptIndex = 0;
  while ((m = scriptRegex.exec(cleaned)) !== null) {
    const attrs = parseAttributes(m[1] || '');
    const inlineCode = (m[2] || '').trim();
    result.scripts.push({
      id: attrs.id || `${prefix}-script-${scriptIndex++}`,
      src: attrs.src,
      async: 'async' in attrs,
      defer: 'defer' in attrs,
      type: attrs.type,
      inlineCode: inlineCode || undefined,
      attributes: attrs
    });
  }

  // Extract <style ...>...</style>
  const styleRegex = /<style\b[^>]*>([\s\S]*?)<\/style>/gi;
  while ((m = styleRegex.exec(cleaned)) !== null) {
    const cssText = (m[1] || '').trim();
    if (cssText) result.styles.push({ cssText });
  }

  // Extract <noscript>...</noscript>
  const noscriptRegex = /<noscript\b[^>]*>([\s\S]*?)<\/noscript>/gi;
  while ((m = noscriptRegex.exec(cleaned)) !== null) {
    const inner = (m[1] || '').trim();
    if (inner) result.noscripts.push(inner);
  }

  // Extract <meta ...>
  const metaRegex = /<meta\b([^>]*?)\/?>/gi;
  while ((m = metaRegex.exec(cleaned)) !== null) {
    const attrs = parseAttributes(m[1] || '');
    if (Object.keys(attrs).length > 0) result.metas.push({ attributes: attrs });
  }

  // Extract <link ...>
  const linkRegex = /<link\b([^>]*?)\/?>/gi;
  while ((m = linkRegex.exec(cleaned)) !== null) {
    const attrs = parseAttributes(m[1] || '');
    if (Object.keys(attrs).length > 0) result.links.push({ attributes: attrs });
  }

  return result;
}
