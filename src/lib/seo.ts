import type { Metadata } from 'next';
import type { PageSeo } from './site-data';

const SITE_URL = 'https://meatmechanics.com.au';
const DEFAULT_OG_IMAGE = `${SITE_URL}/assets/images/imgi_12_Meat-Mechanics-Main-Logo-1980x935.png`;

export function buildNextMetadata(seo: PageSeo, fallbackPath = '/'): Metadata {
  const canonical = seo.canonical || `${SITE_URL}${fallbackPath}`;
  const ogTitle = seo.openGraph['og:title'] || seo.title;
  const ogDescription = seo.openGraph['og:description'] || seo.description;
  const ogImage = seo.openGraph['og:image'] || DEFAULT_OG_IMAGE;
  const ogType = seo.openGraph['og:type'] === 'article' ? 'article' : 'website';

  const twitterTitle = seo.twitter['twitter:title'] || seo.title;
  const twitterDescription = seo.twitter['twitter:description'] || seo.description;
  const twitterImage = seo.twitter['twitter:image'] || ogImage;

  const robotsLower = (seo.robots || 'index, follow').toLowerCase();
  const index = !robotsLower.includes('noindex');
  const follow = !robotsLower.includes('nofollow');

  return {
    metadataBase: new URL(SITE_URL),
    title: seo.title,
    description: seo.description,
    robots: {
      index,
      follow
    },
    alternates: {
      canonical
    },
    openGraph: {
      type: ogType,
      siteName: seo.openGraph['og:site_name'] || 'Meat Mechanics',
      title: ogTitle,
      description: ogDescription,
      url: canonical,
      images: [{ url: ogImage }]
    },
    twitter: {
      card: 'summary_large_image',
      title: twitterTitle,
      description: twitterDescription,
      images: [twitterImage]
    }
  };
}
