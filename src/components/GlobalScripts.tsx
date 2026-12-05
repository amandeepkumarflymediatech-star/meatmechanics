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
      {parsed.scripts.map((s, idx) =>
        s.src ? (
          <script
            key={`g-hs-${idx}`}
            src={s.src}
            async={s.async}
            defer={s.defer}
            type={s.type}
          />
        ) : s.inlineCode ? (
          <script
            key={`g-hs-${idx}`}
            type={s.type}
            dangerouslySetInnerHTML={{ __html: s.inlineCode }}
          />
        ) : null
      )}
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

      {footerParsed.styles.map((s, idx) => (
        <style key={`f-style-${idx}`} dangerouslySetInnerHTML={{ __html: s.cssText }} />
      ))}
      {footerParsed.noscripts.map((code, idx) => (
        <noscript key={`f-ns-${idx}`} dangerouslySetInnerHTML={{ __html: code }} />
      ))}
      {footerParsed.scripts.map((s, idx) =>
        s.src ? (
          <script
            key={`g-fs-${idx}`}
            src={s.src}
            async={s.async}
            defer={s.defer}
            type={s.type}
          />
        ) : s.inlineCode ? (
          <script
            key={`g-fs-${idx}`}
            type={s.type}
            dangerouslySetInnerHTML={{ __html: s.inlineCode }}
          />
        ) : null
      )}
    </>
  );
}
