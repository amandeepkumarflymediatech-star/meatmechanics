import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getPageBySlugSegments } from '@/lib/site-data';
import { buildNextMetadata } from '@/lib/seo';
import { optimizeHtmlImages } from '@/lib/html-optimizer';
import { getInlinePageCss } from '@/lib/page-css';
import { JsonLd } from '@/components/JsonLd';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { RestaurantNoticePopup } from '@/components/RestaurantNoticePopup';

export const revalidate = 300;

export async function generateMetadata({
  params
}: {
  params: Promise<{ slug: string[] }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const page = await getPageBySlugSegments(slug);
  if (!page) {
    return { title: 'Page Not Found (404) | Meat Mechanics' };
  }
  return buildNextMetadata(page.seo, page.path);
}

export default async function DynamicSitePage({
  params
}: {
  params: Promise<{ slug: string[] }>;
}) {
  const { slug } = await params;
  const page = await getPageBySlugSegments(slug);

  if (!page) {
    notFound();
  }

  const experience = page.experience === 'catering' ? 'catering' : 'restaurant';
  const optimizedHtml = optimizeHtmlImages(page.mainHtml);
  const inlineCssList = getInlinePageCss(page.stylesheets);
  const hasMenuLightbox =
    optimizedHtml.includes('data-menu-lightbox-trigger') &&
    !optimizedHtml.includes('data-menu-lightbox=');
  const isFoodTruckHero = page.fileKey === 'food-truck';
  const isRestaurantPage = page.path === '/restaurant/';

  return (
    <>
      {isFoodTruckHero && (
        <link
          rel="preload"
          as="image"
          href="/assets/images/imgi_8_WhatsApp-Image-2023-04-13-at-9.06.32-AM.webp"
          imageSrcSet="/assets/images/imgi_8_WhatsApp-Image-2023-04-13-at-9.06.32-AM-480w.webp 480w, /assets/images/imgi_8_WhatsApp-Image-2023-04-13-at-9.06.32-AM-800w.webp 800w, /assets/images/imgi_8_WhatsApp-Image-2023-04-13-at-9.06.32-AM.webp 1280w"
          imageSizes="100vw"
          fetchPriority="high"
          type="image/webp"
        />
      )}
      {isRestaurantPage && (
        <link
          rel="preload"
          as="image"
          href="/assets/images/restaurant-hero-burger-grill-960w.webp"
          imageSrcSet="/assets/images/restaurant-hero-burger-grill-768w.webp 768w, /assets/images/restaurant-hero-burger-grill-960w.webp 960w, /assets/images/restaurant-hero-burger-grill-1280w.webp 1280w, /assets/images/restaurant-hero-burger-grill.webp 1922w"
          imageSizes="100vw"
          fetchPriority="high"
          type="image/webp"
        />
      )}
      {inlineCssList.map((entry) => (
        <style
          key={entry.href}
          data-page-css={entry.href}
          dangerouslySetInnerHTML={{ __html: entry.css }}
        />
      ))}
      <JsonLd data={page.seo.jsonLd} />
      <SiteHeader experience={experience} activePath={page.path} />
      <main
        className={page.mainClass || undefined}
        dangerouslySetInnerHTML={{ __html: optimizedHtml }}
      />
      {isRestaurantPage && <RestaurantNoticePopup />}
      {hasMenuLightbox && (
        <div className="menu-lightbox" data-menu-lightbox="" hidden>
          <div className="menu-lightbox__backdrop" data-menu-lightbox-close="" />
          <div
            className="menu-lightbox__dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="menu-page-lightbox-caption"
          >
            <button
              className="menu-lightbox__close"
              type="button"
              aria-label="Close full-size image"
              data-menu-lightbox-close=""
            >
              ×
            </button>
            <figure className="menu-lightbox__figure">
              <img
                data-menu-lightbox-image=""
                src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"
                alt=""
              />
              <figcaption id="menu-page-lightbox-caption" data-menu-lightbox-caption="" />
            </figure>
          </div>
        </div>
      )}
      <SiteFooter experience={experience} />
    </>
  );
}
