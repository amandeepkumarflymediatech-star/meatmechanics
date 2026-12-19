import Script from 'next/script';
import { parseHtmlSnippet } from '@/lib/script-parser';

export function GlobalHeaderTags({ html }: { html: string }) {
  const parsed = parseHtmlSnippet(html, 'head');

  return (
    <>
      {parsed.metas.map((m, idx) => (
        <meta key={`g-meta-${idx}`} {...m.attributes} />
      ))}
      {parsed.links.map((l, idx) => (
        <link key={`g-link-${idx}`} {...l.attributes} />
      ))}
      {parsed.styles.map((s, idx) => (
        <style key={`g-style-${idx}`} dangerouslySetInnerHTML={{ __html: s.cssText }} />
      ))}
    </>
  );
}

export function GlobalScriptTags({
  headHtml,
  footerHtml
}: {
  headHtml: string;
  footerHtml: string;
}) {
  const headParsed = parseHtmlSnippet(headHtml, 'head');
  const footerParsed = parseHtmlSnippet(footerHtml, 'footer');

  return (
    <>
      {headParsed.noscripts.map((code, idx) => (
        <noscript key={`h-ns-${idx}`} dangerouslySetInnerHTML={{ __html: code }} />
      ))}

      {headParsed.scripts.map((s, idx) =>
        s.src ? (
          <Script
            key={`g-hs-${idx}`}
            id={s.id}
            src={s.src}
            strategy="lazyOnload"
            type={s.type}
          />
        ) : s.inlineCode ? (
          <Script
            key={`g-hs-${idx}`}
            id={s.id}
            strategy="lazyOnload"
            type={s.type}
            dangerouslySetInnerHTML={{ __html: s.inlineCode }}
          />
        ) : null
      )}

      {footerParsed.styles.map((s, idx) => (
        <style key={`f-style-${idx}`} dangerouslySetInnerHTML={{ __html: s.cssText }} />
      ))}
      {footerParsed.noscripts.map((code, idx) => (
        <noscript key={`f-ns-${idx}`} dangerouslySetInnerHTML={{ __html: code }} />
      ))}
      {footerParsed.scripts.map((s, idx) =>
        s.src ? (
          <Script
            key={`g-fs-${idx}`}
            id={s.id}
            src={s.src}
            strategy="lazyOnload"
            type={s.type}
          />
        ) : s.inlineCode ? (
          <Script
            key={`g-fs-${idx}`}
            id={s.id}
            strategy="lazyOnload"
            type={s.type}
            dangerouslySetInnerHTML={{ __html: s.inlineCode }}
          />
        ) : null
      )}
    </>
  );
}
