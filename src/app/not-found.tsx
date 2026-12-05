import Link from 'next/link';
import type { Metadata } from 'next';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';

export const metadata: Metadata = {
  title: 'Page Not Found (404) | Meat Mechanics',
  description: 'Meat Mechanics restaurant, smoky BBQ, gourmet burgers and fresh food in Melbourne.',
  robots: { index: false, follow: true }
};

export default function NotFoundPage() {
  return (
    <>
      <link rel="stylesheet" href="/assets/css/style.css" precedence="default" />
      <link rel="stylesheet" href="/assets/css/responsive.css" precedence="default" />
      <link rel="stylesheet" href="/assets/css/pages/restaurant.css" precedence="default" />
      <SiteHeader experience="restaurant" activePath="/404/" />
      <main
        className="restaurant-page"
        style={{
          minHeight: '60vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          padding: '6rem 1.5rem'
        }}
      >
        <div>
          <p className="restaurant-eyebrow">404</p>
          <h1>Page Not Found</h1>
          <p style={{ marginTop: '0.75rem', marginBottom: '1.5rem' }}>
            Sorry, the page you are looking for could not be found.
          </p>
          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link className="restaurant-button" href="/restaurant/">
              Back to Restaurant
            </Link>
            <Link className="restaurant-button restaurant-button--outline" href="/food-truck/">
              Explore Catering
            </Link>
          </div>
        </div>
      </main>
      <SiteFooter experience="restaurant" />
    </>
  );
}
