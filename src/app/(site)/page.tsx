import Link from 'next/link';
import type { Metadata } from 'next';
import { getPageByFileKey } from '@/lib/site-data';
import { buildNextMetadata } from '@/lib/seo';
import { JsonLd } from '@/components/JsonLd';
import '../../../public/assets/css/pages/home.css';

export async function generateMetadata(): Promise<Metadata> {
  const page = await getPageByFileKey('index');
  if (!page) return { title: 'Meat Mechanics' };
  return buildNextMetadata(page.seo, '/');
}

export default async function HomePage() {
  const page = await getPageByFileKey('index');

  return (
    <div className="landing-page">
      {page && <JsonLd data={page.seo.jsonLd} />}
      <main className="landing">
        <header className="landing__header">
          <Link className="landing__logo-link" href="/" aria-label="Meat Mechanics home">
            <picture className="landing__logo-picture">
              <source
                type="image/webp"
                srcSet="/assets/images/imgi_12_Meat-Mechanics-Main-Logo-1980x935-480w.webp 480w, /assets/images/imgi_12_Meat-Mechanics-Main-Logo-1980x935-800w.webp 800w"
                sizes="(max-width: 608px) 90vw, 400px"
              />
              <img
                className="landing__logo"
                src="/assets/images/imgi_12_Meat-Mechanics-Main-Logo-1980x935.png"
                alt="Meat Mechanics"
                width={1980}
                height={935}
                decoding="async"
              />
            </picture>
          </Link>
          <h1 className="landing__intro">Choose your experience</h1>
        </header>

        <section className="experience-grid" aria-label="Choose your Meat Mechanics experience">
          <Link className="experience-panel experience-panel--restaurant" href="/restaurant/">
            <picture className="experience-panel__bg" aria-hidden="true">
              <source
                type="image/webp"
                srcSet="/assets/images/imgi_119_Chicken-Schnitzel-Caprice-2-480w.webp 480w, /assets/images/imgi_119_Chicken-Schnitzel-Caprice-2-800w.webp 800w, /assets/images/imgi_119_Chicken-Schnitzel-Caprice-2.webp 1698w"
                sizes="(max-width: 608px) 100vw, 50vw"
              />
              <img
                className="experience-panel__img"
                src="/assets/images/imgi_119_Chicken-Schnitzel-Caprice-2.jpg"
                alt=""
                width={1698}
                height={1132}
                fetchPriority="high"
                loading="eager"
                decoding="async"
              />
            </picture>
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
            <picture className="experience-panel__bg" aria-hidden="true">
              <source
                type="image/webp"
                srcSet="/assets/images/imgi_18_cater-1-480w.webp 480w, /assets/images/imgi_18_cater-1-800w.webp 800w, /assets/images/imgi_18_cater-1.webp 1024w"
                sizes="(max-width: 608px) 100vw, 50vw"
              />
              <img
                className="experience-panel__img"
                src="/assets/images/imgi_18_cater-1.jpg"
                alt=""
                width={1024}
                height={800}
                loading="eager"
                decoding="async"
              />
            </picture>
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
    </div>
  );
}
