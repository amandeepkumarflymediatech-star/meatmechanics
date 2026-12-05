import Link from 'next/link';
import type { Metadata } from 'next';
import { getPageByFileKey } from '@/lib/site-data';
import { buildNextMetadata } from '@/lib/seo';
import { JsonLd } from '@/components/JsonLd';

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPageByFileKey('index');
  if (!page) return { title: 'Meat Mechanics' };
  return buildNextMetadata(page.seo, '/');
}

export default async function HomePage() {
  const page = await getPageByFileKey('index');

  return (
    <>
      <link rel="stylesheet" href="/assets/css/pages/home.css" precedence="default" />
      {page && <JsonLd data={page.seo.jsonLd} />}
      <main className="landing">
        <header className="landing__header">
          <Link className="landing__logo-link" href="/" aria-label="Meat Mechanics home">
            <img
              className="landing__logo"
              src="/assets/images/imgi_12_Meat-Mechanics-Main-Logo-1980x935.png"
              alt="Meat Mechanics"
            />
          </Link>
          <h1 className="landing__intro">Choose your experience</h1>
        </header>

        <section className="experience-grid" aria-label="Choose your Meat Mechanics experience">
          <Link className="experience-panel experience-panel--restaurant" href="/restaurant/">
            <span className="experience-panel__content">
              <span className="experience-panel__eyebrow">Eat in, take away, enjoy</span>
              <span className="experience-panel__title">Our Restaurant</span>
              <span className="experience-panel__action">
                Checkout Restaurant
                <span className="experience-panel__arrow" aria-hidden="true">
                  ↗
                </span>
              </span>
            </span>
          </Link>

          <Link className="experience-panel experience-panel--catering" href="/food-truck/">
            <span className="experience-panel__content">
              <span className="experience-panel__eyebrow">Gather, celebrate, cater</span>
              <span className="experience-panel__title">Our Catering</span>
              <span className="experience-panel__action">
                Checkout Catering
                <span className="experience-panel__arrow" aria-hidden="true">
                  ↗
                </span>
              </span>
            </span>
          </Link>
        </section>

        <p className="landing__footer-note">Good tastes good.</p>
      </main>
    </>
  );
}
