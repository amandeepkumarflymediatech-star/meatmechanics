import Link from 'next/link';
import type { Metadata } from 'next';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';

export const metadata: Metadata = {
  title: 'Website Audit & Update Status | Meat Mechanics',
  description: 'Internal status tracker of completed technical fixes and pending content, SEO, and business items from the Meat Mechanics website audit.',
  robots: {
    index: false,
    follow: false
  }
};

interface AuditItem {
  id: string;
  category: string;
  title: string;
  scope: string;
  details: string;
}

const COMPLETED_ITEMS: AuditItem[] = [
  {
    id: 'DONE-01',
    category: 'Restaurant UX',
    title: 'Restaurant Closure Center Popup (24 Dec 2026 – 7 Feb 2027)',
    scope: '/restaurant/',
    details:
      'Centered modal popup displaying the holiday closure poster with ESC/backdrop/close controls, 2027 Catering Inquiries CTA (/catering/), compressed WebP variants (64.4 KB mobile / 167.3 KB desktop), and reserved 4:5 aspect-ratio dimensions for zero layout shift (CLS).'
  },
  {
    id: 'DONE-02',
    category: 'Bookings & API',
    title: 'Booking Form Date Blocking & Closure Notice',
    scope: '/book-a-table/ & /api/submit/',
    details:
      'Blocked reservations from 24 December 2026 to 7 February 2027 and on closed Mondays & Tuesdays both client-side (min="2027-02-10" + instant date validation) and server-side in /api/submit/. Added visible closure & Mon/Tue note on Book A Table.'
  },
  {
    id: 'DONE-03',
    category: 'Contact & Media',
    title: 'Menu Order Contact Number & Offers Image Fix',
    scope: '/our-menu/ & /offers/',
    details:
      'Added "For Orders, Call: 99946479" banner on /our-menu/ while keeping mobile 0477610101 site-wide. Fixed broken /offers/ promo image by moving it to /assets/images/offers-free-wings.png.'
  },
  {
    id: 'DONE-04',
    category: 'On-Page SEO',
    title: 'Meta Titles, Descriptions & Typos Fixed',
    scope: 'All 294 Pages',
    details:
      'Shortened all 185 titles > 60 chars and 99 descriptions > 160 chars to 0 overages; decoded 9 "&amp;" title entities and removed "#separator_sa #site_title" tokens; replaced 54 generic shared blog descriptions with unique article excerpts; fixed typos on /about/ ("delicious"), /catering/ ("services"), and /offers/ ("Visit").'
  },
  {
    id: 'DONE-05',
    category: 'SEO & Redirects',
    title: 'Homepage & Duplicate Page Metadata + Redirect',
    scope: '/, /deli-lunch/, /american-food-truck-catering-melbourne/, /blog/...',
    details:
      'Gave Homepage (/) its own unique title & description separate from /restaurant/. Differentiated /deli-lunch/, /food-truck-catering-in-sunshine-west/, and /american-food-truck-catering-melbourne/. Added 308 redirect from /blog/reasons-to-hire-a-food-truck-for-your-event/ to /reasons-to-hire-a-food-truck-for-your-event/.'
  },
  {
    id: 'DONE-06',
    category: 'Structure & Links',
    title: 'H1 Structure & Orphan Internal Linking',
    scope: '/catering/, 5 Multi-H1 Pages, /restaurant/, /food-truck/',
    details:
      'Added missing <h1> to /catering/ and demoted extra <h1> tags to <h2> on 5 pages so every page has exactly one <h1>. Added "Serving Altona & Nearby Suburbs" on /restaurant/ (11 links) and "Areas & Specialties We Serve" on /food-truck/ (28 links) to eliminate active orphan pages.'
  },
  {
    id: 'DONE-07',
    category: 'Schema Markup',
    title: 'Restaurant JSON-LD Structured Data Enrichment',
    scope: 'Site-Wide JSON-LD',
    details:
      'Added priceRange ("$$"), hasMenu (/our-menu/), openingHoursSpecification (Wed–Sun 17:00–21:00), and specialOpeningHoursSpecification (24 Dec 2026 – 7 Feb 2027) to Restaurant schema across all pages and blog index.'
  },
  {
    id: 'DONE-08',
    category: 'Crawl & Navigation',
    title: 'Dynamic Sitemap, Robots, llms.txt & Global Scroll-to-Top',
    scope: '/sitemap.xml, /robots.txt, /llms.txt, SiteLayout',
    details:
      'Implemented dynamic Next.js endpoints for /sitemap.xml, /robots.txt, and /llms.txt, plus global ScrollToTop on all route and query navigation.'
  },
  {
    id: 'DONE-09',
    category: 'Speed & Security',
    title: 'Performance, Security Headers, www Redirect & Accessibility',
    scope: 'next.config.ts & Global CSS',
    details:
      'Enabled WebP upgrades (286 files), responsive hero srcset, Cache-Control headers, compression, HSTS, X-Content-Type-Options, X-Frame-Options, Referrer-Policy, Content-Security-Policy, and www.meatmechanics.com.au -> apex 308 redirect. Improved header brand-note contrast and expanded carousel dot tap targets (>= 26px).'
  },
  {
    id: 'DONE-10',
    category: 'Platform & CMS',
    title: 'MySQL, Nodemailer, Cloudflare Turnstile & Admin CMS',
    scope: '/admin/, /api/submit/, /api/health/',
    details:
      'Completed Next.js migration with MySQL persistence, Nodemailer email delivery, Cloudflare Turnstile ("Verify you are human") protection, and full CRUD /admin/ panel with SweetAlert2 and pagination.'
  }
];

const PENDING_ITEMS: AuditItem[] = [
  {
    id: 'PEND-01',
    category: 'Local SEO / Trust',
    title: 'Confirm & Publish Street Address + Map Link',
    scope: 'Footer, Contact Pages, Homepage, JSON-LD',
    details:
      'Audit #2 noted "28A Upton Street, Altona" on Uber Eats & Mamma Knows West. Confirm the exact street address before publishing on /contact-us/, /contact/, footer, homepage, and Restaurant PostalAddress JSON-LD.'
  },
  {
    id: 'PEND-02',
    category: 'Holiday Notice',
    title: 'Show Holiday Closure Text Across Remaining Pages & Footer',
    scope: '/, /contact-us/, /offers/, /our-menu/, Footer',
    details:
      'Closure dates (24 Dec 2026 – 7 Feb 2027) are active in the /restaurant/ popup and /book-a-table/. Add matching closure text banner/note to Homepage, Contact Us, Offers, Our Menu, and Footer opening hours if desired.'
  },
  {
    id: 'PEND-03',
    category: 'Contact Clarity',
    title: 'Clarify Phone Numbers by Purpose Across Site',
    scope: 'Whole Site',
    details:
      'Confirm how (03) 9994 6479 (restaurant / takeaway orders) and 0477 610 101 (catering / mobile) should be labelled and displayed consistently across header, footer, homepage, and contact pages.'
  },
  {
    id: 'PEND-04',
    category: 'Editorial & Currency',
    title: 'Remove Rupee Catering Price & Rewrite Unfinished Restaurant FAQs',
    scope: '/restaurant/ FAQ Section',
    details:
      'Audit #3 & #4: Replace "Rs. 2,00,000 to Rs. 6,00,00 lakh" with AUD pricing (or custom quote wording), rewrite two answers starting with "The answer mentions...", and change third-person "they"/"It mentions" to first-person "we".'
  },
  {
    id: 'PEND-05',
    category: 'Copywriting',
    title: 'Fix Restaurant Copy & Outdated COVID Claim',
    scope: '/restaurant/',
    details:
      'Fix the broken sentence "Our arm and inviting will take care of all your cravings" and update/remove the outdated "COVID Safe environment" bullet in "Why choose us?".'
  },
  {
    id: 'PEND-06',
    category: 'Menu Media',
    title: 'Match Dish Photos to Dish Cards on Restaurant Page',
    scope: '/restaurant/ Menu Cards',
    details:
      'Audit #5: Upload/assign accurate photos for Chicken Schnitzel Caprice (currently Beef Cheek photo), Slow Cooked Beef Short Rib & Free Range Chicken Strips (currently Jacket Potato photo), Bolognaise Toastie (currently Burger photo), and Pound of Wings (currently Pork Ribs photo).'
  },
  {
    id: 'PEND-07',
    category: 'Content & Proof',
    title: 'Expand Catering & Menu Copy + Reviews & Stats Consistency',
    scope: '/catering/, /food-truck/, Menu Pages, /',
    details:
      'Add descriptive text to /catering/ (currently ~19 words) and crawlable text menus alongside menu images (/american-menu/, /greek-menu/, /deli-lunch/, /cocktail-canape/). Review "100 Happy Customers", "10 food quality", "10 Years of Experience" vs "Since 2010", add customer reviews (4.7★ from 170+ Uber Eats ratings), and refine Homepage "Checkout Restaurant/Catering" wording.'
  },
  {
    id: 'PEND-08',
    category: 'Local SEO & Blog',
    title: 'Suburb Copy ("in" vs "near"), Near-Duplicate Consolidation & Blog Audit',
    scope: 'Suburb Pages & Blog Posts',
    details:
      'Change suburb titles calling the Altona restaurant a burger restaurant "in" other suburbs (Laverton, Newport, Point Cook, Sunshine West, Altona Meadows) to "near". Decide on merging/redirecting near-duplicates (/best-food-truck-in-victoria/ vs /food-trucks-for-parties-victoria/, /mexican-menu/ vs /catering/) and review "start a food truck" blog posts against Search Console traffic.'
  },
  {
    id: 'PEND-09',
    category: 'Production Ops',
    title: 'Live Production Verification (DB Seed, Forms, GBP, Tracking, www DNS)',
    scope: 'Live Server & External Accounts',
    details:
      'Run `npm run db:seed` on production if USE_MYSQL_CONTENT=true; submit one live test through each form to verify SMTP + Turnstile; update Google Business Profile special closure hours; verify GA4/GTM/Google Ads conversion tracking and live www DNS routing.'
  }
];

function AuditTable({
  items,
  variant
}: {
  items: AuditItem[];
  variant: 'done' | 'pending';
}) {
  const statusLabel = variant === 'done' ? 'Done' : 'Pending';

  return (
    <div className="mm-update-table-wrap">
      <table className={`mm-update-table mm-update-table--${variant}`}>
        <thead>
          <tr>
            <th scope="col" className="mm-update-col-id">ID</th>
            <th scope="col" className="mm-update-col-cat">Category</th>
            <th scope="col" className="mm-update-col-item">Audit Item</th>
            <th scope="col" className="mm-update-col-scope">Pages / Scope</th>
            <th scope="col" className="mm-update-col-details">Details &amp; Action Notes</th>
            <th scope="col" className="mm-update-col-status">Status</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id} className={`mm-update-row mm-update-row--${variant}`}>
              <td data-label="ID" className="mm-update-cell-id">
                <span className="mm-update-code">{item.id}</span>
              </td>
              <td data-label="Category" className="mm-update-cell-cat">
                <span className="mm-update-cat">{item.category}</span>
              </td>
              <td data-label="Audit Item" className="mm-update-cell-item">
                <strong>{item.title}</strong>
              </td>
              <td data-label="Pages / Scope" className="mm-update-cell-scope">
                <span className="mm-update-scope">{item.scope}</span>
              </td>
              <td data-label="Details" className="mm-update-cell-details">
                {item.details}
              </td>
              <td data-label="Status" className="mm-update-cell-status">
                <span className={`mm-update-pill mm-update-pill--${variant}`}>
                  {statusLabel}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function UpdateStatusPage() {
  return (
    <>
      <SiteHeader experience="restaurant" activePath="/update/" />
      <main className="mm-update-page">
        <section className="mm-update-hero">
          <div className="mm-update-shell">
            <p className="mm-update-eyebrow">Meat Mechanics · Audit Tracker</p>
            <h1>Website Updates &amp; Audit Status</h1>
            <p className="mm-update-lead">
              Structured overview of all completed technical, SEO, performance, and booking updates alongside pending
              editorial, business-confirmation, and external verification items from the 24 Dec 2026 website audit.
            </p>

            <div className="mm-update-stats">
              <a href="#completed-section" className="mm-update-stat mm-update-stat--done">
                <strong>{COMPLETED_ITEMS.length}</strong>
                <span>Completed Sections ↓</span>
              </a>
              <a href="#pending-section" className="mm-update-stat mm-update-stat--pending">
                <strong>{PENDING_ITEMS.length}</strong>
                <span>Pending Sections ↓</span>
              </a>
              <div className="mm-update-stat">
                <strong>0 / 294</strong>
                <span>Long Titles &amp; Descriptions Remaining</span>
              </div>
              <div className="mm-update-stat">
                <strong>0</strong>
                <span>Missing H1 / Multi-H1 / Orphan Pages</span>
              </div>
            </div>
          </div>
        </section>

        <section id="completed-section" className="mm-update-section">
          <div className="mm-update-shell">
            <div className="mm-update-section__header">
              <span className="mm-update-badge mm-update-badge--done">Completed</span>
              <h2>Done ({COMPLETED_ITEMS.length} Items)</h2>
            </div>

            <AuditTable items={COMPLETED_ITEMS} variant="done" />
          </div>
        </section>

        <section id="pending-section" className="mm-update-section mm-update-section--alt">
          <div className="mm-update-shell">
            <div className="mm-update-section__header">
              <span className="mm-update-badge mm-update-badge--pending">Pending</span>
              <h2>Pending Action ({PENDING_ITEMS.length} Items)</h2>
            </div>

            <AuditTable items={PENDING_ITEMS} variant="pending" />

            <div className="mm-update-footer-links">
              <Link href="/restaurant/" className="mm-update-btn mm-update-btn--primary">
                View Restaurant Page ↗
              </Link>
              <Link href="/book-a-table/" className="mm-update-btn mm-update-btn--secondary">
                Check Book A Table ↗
              </Link>
              <Link href="/our-menu/" className="mm-update-btn mm-update-btn--secondary">
                Check Our Menu ↗
              </Link>
              <Link href="/admin/" className="mm-update-btn mm-update-btn--secondary">
                Open Admin CMS ↗
              </Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter experience="restaurant" />
    </>
  );
}
