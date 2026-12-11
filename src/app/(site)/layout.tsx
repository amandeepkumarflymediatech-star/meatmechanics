import { Suspense } from 'react';
import { SiteScripts } from '@/components/SiteScripts';
import { ScrollToTop } from '@/components/ScrollToTop';
import { GlobalHeaderTags, GlobalScriptTags } from '@/components/GlobalScripts';
import { getGlobalScripts } from '@/lib/settings-repo';

export const dynamic = 'force-dynamic';

export default async function SiteLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  const scripts = await getGlobalScripts();

  return (
    <>
      <link rel="stylesheet" href="/assets/css/style.css" precedence="default" />
      <link rel="stylesheet" href="/assets/css/responsive.css" precedence="default" />
      <GlobalHeaderTags html={scripts.globalHeadScripts} />
      {children}
      <Suspense fallback={null}>
        <ScrollToTop />
      </Suspense>
      <SiteScripts turnstileSiteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || ''} />
      <GlobalScriptTags
        headHtml={scripts.globalHeadScripts}
        footerHtml={scripts.globalFooterScripts}
      />
    </>
  );
}
