import { Suspense } from 'react';
import { SiteScripts } from '@/components/SiteScripts';
import { ScrollToTop } from '@/components/ScrollToTop';
import { GlobalHeaderTags, GlobalScriptTags } from '@/components/GlobalScripts';
import { getGlobalScripts } from '@/lib/settings-repo';
import '../../../public/assets/css/style.css';
import '../../../public/assets/css/responsive.css';

export const revalidate = 300;

export default async function SiteLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  const scripts = await getGlobalScripts();

  return (
    <>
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
