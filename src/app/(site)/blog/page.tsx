import Link from 'next/link';
import type { Metadata } from 'next';
import { getBlogIndexData } from '@/lib/site-data';
import { buildNextMetadata } from '@/lib/seo';
import { getImageDimensions, toWebpPath } from '@/lib/html-optimizer';
import { JsonLd } from '@/components/JsonLd';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import '../../../../public/assets/css/blog.css';

const POSTS_PER_PAGE = 9;
export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const data = await getBlogIndexData();
  return buildNextMetadata(data.meta.seo, '/blog/');
}

export default async function BlogIndexPage({
  searchParams
}: {
  searchParams: Promise<{ page?: string; cat?: string }>;
}) {
  const sp = await searchParams;
  const data = await getBlogIndexData();
  const activeCat = sp.cat ? sp.cat.trim() : '';

  const filteredPosts = activeCat
    ? data.posts.filter((p) => p.category.toLowerCase() === activeCat.toLowerCase())
    : data.posts;

  const totalPages = Math.max(1, Math.ceil(filteredPosts.length / POSTS_PER_PAGE));
  const rawPage = Number(sp.page || '1');
  const currentPage = Number.isFinite(rawPage) ? Math.min(Math.max(1, Math.floor(rawPage)), totalPages) : 1;

  const start = (currentPage - 1) * POSTS_PER_PAGE;
  const pagePosts = filteredPosts.slice(start, start + POSTS_PER_PAGE);

  const filterCategories = data.categories.filter((c) => c !== 'Journal');

  return (
    <>
      <JsonLd data={data.meta.seo.jsonLd} />
      <SiteHeader experience="restaurant" activePath="/blog/" />
      <main className="blog-index">
        <section className="blog-hero">
          <div className="blog-container blog-hero__inner">
            <div className="blog-hero__copy">
              <p className="blog-kicker">Meat Mechanics Journal</p>
              <h1>
                Good food.
                <br />
                <em>Worth sharing.</em>
              </h1>
              <p>
                Tips, guides, and stories from the Meat Mechanics team—made for curious cooks, hungry locals, and good times.
              </p>
            </div>
            <div className="blog-hero__stamp" aria-hidden="true">
              <span>Since</span>
              <strong>2010</strong>
              <span>Melbourne</span>
            </div>
          </div>
        </section>

        <div className="blog-container">
          <nav className="blog-filter" aria-label="Filter articles">
            <Link className={!activeCat ? 'is-active' : ''} href="/blog/">
              All articles
            </Link>
            {filterCategories.map((cat) => (
              <Link
                key={cat}
                className={activeCat.toLowerCase() === cat.toLowerCase() ? 'is-active' : ''}
                href={`/blog/?cat=${encodeURIComponent(cat)}`}
              >
                {cat}
              </Link>
            ))}
          </nav>

          <div className="blog-grid">
            {pagePosts.map((post, idx) => {
              const imageSrc = post.image ? toWebpPath(post.image) : '';
              const dims = post.image ? getImageDimensions(post.image) : undefined;
              return (
              <article key={post.href} className="blog-card">
                <Link className="blog-card__image-link" href={post.href}>
                  {imageSrc ? (
                    <img
                      src={imageSrc}
                      alt={post.imageAlt || post.title}
                      width={dims?.[0]}
                      height={dims?.[1]}
                      loading={idx < 3 ? 'eager' : 'lazy'}
                      decoding="async"
                    />
                  ) : (
                    <span className="blog-card__image-fallback" aria-hidden="true">
                      MM
                    </span>
                  )}
                  <span className="blog-card__image-overlay">
                    Read article <span aria-hidden="true">↗</span>
                  </span>
                </Link>
                <div className="blog-card__body">
                  <div className="blog-card__meta">
                    <p className="blog-card__category">{post.category || 'Journal'}</p>
                    {post.date && <small>{post.date}</small>}
                  </div>
                  <h2>
                    <Link href={post.href}>{post.title}</Link>
                  </h2>
                  <p>{post.excerpt}</p>
                  <div className="blog-card__footer">
                    <small>{post.readTime}</small>
                    <span aria-hidden="true">↗</span>
                  </div>
                </div>
              </article>
              );
            })}
          </div>

          {totalPages > 1 && (
            <nav className="blog-pagination" aria-label="Blog pagination">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => {
                const href = activeCat
                  ? `/blog/?cat=${encodeURIComponent(activeCat)}&page=${pageNum}`
                  : `/blog/?page=${pageNum}`;
                return (
                  <Link
                    key={pageNum}
                    className={pageNum === currentPage ? 'is-active' : undefined}
                    href={href}
                    aria-current={pageNum === currentPage ? 'page' : undefined}
                  >
                    {pageNum}
                  </Link>
                );
              })}
            </nav>
          )}
        </div>
      </main>
      <SiteFooter experience="restaurant" />
    </>
  );
}
