# Meat Mechanics — Next.js App Router Project

Migrated from `https://meatmechanics.com.au/` into a Next.js 15 App Router + TypeScript project.

## Running Locally

```bash
npm install
cp .env.example .env.local
# Fill in MYSQL_* and SMTP_* credentials in .env.local
npm run db:seed
npm run dev
```

Open `http://localhost:3000`.

### Production Build & Start

```bash
npm run build
npm run start
```

## Project Structure

- `src/app/(site)/layout.tsx`, `page.tsx`, `blog/page.tsx`, `[...slug]/page.tsx` — Public website routes isolated in the `(site)` route group, receiving dynamic Global Header & Footer scripts via `src/components/GlobalScripts.tsx`.
- `src/app/admin/` & `src/components/AdminDashboard.tsx` — Authenticated Admin Console (`/admin/`, `/admin/login/`) to create/edit/delete blog posts (with image uploads via `/api/admin/upload/`), edit dynamic SEO metadata & JSON-LD for any page, paste Global Header (`<head>`) & Global Footer (`</body>`) scripts, and view MySQL form submissions.
- `src/app/not-found.tsx` — Branded 404 page.
- `src/app/sitemap.ts` & `src/app/robots.ts` — Dynamic `/sitemap.xml` (295 URLs with `lastmod`) and `/robots.txt`.
- `database/schema.sql` & `scripts/db-seed.mjs` — MySQL 8 schema (`pages`, `blog_posts`, `submissions` tables) and idempotent seed script (`npm run db:seed`) that creates the database and loads all 294 pages and 238 blog index entries.
- `src/lib/db.ts` & `src/lib/submissions-repo.ts` — `mysql2/promise` connection pool and repository helpers.
- `src/app/api/health/route.ts` — Database & mailer health check endpoint (`GET /api/health/`).
- `src/app/api/submit/route.ts`, `src/lib/mailer.ts`, & `src/lib/turnstile.ts` — Saves every booking/contact/catering/offer submission to MySQL `submissions` table, verifies Cloudflare Turnstile ("Verify you are human") tokens, and sends HTML/plain-text email notifications via Nodemailer.
- `src/components/SiteHeader.tsx` — Responsive Restaurant & Catering navigation headers with active route state and mobile drawer.
- `src/components/SiteFooter.tsx` — Restaurant & Catering footers + floating WhatsApp button.
- `src/components/SiteScripts.tsx` — Client-side interactive behaviors preserved across Next.js SPA navigation (sliders, carousels, menu lightbox, FAQ accordions, scroll reveal, count-up numbers, SPA link handling, and `/api/submit/` form handling).
- `src/components/JsonLd.tsx` — Renders per-page `application/ld+json` structured data.
- `src/lib/seo.ts` & `src/lib/site-data.ts` — Metadata builder (`generateMetadata`) and typed data loaders.
- `src/data/` — Compiled route registry (`site-routes.json`), blog index (`blog-index.json`), and per-page content + SEO JSON files (`src/data/pages/`).
- `public/assets/` & `public/attached_assets/` — All 292 local images, CSS stylesheets, and JS assets from the original site.
- `next.config.ts` — `trailingSlash: true`, `images: { unoptimized: true }`, and 301 redirects for the 5 broken legacy URLs found on the source site (`/menu/`, `/category/catering/`, `/category/food-truck/`, `/category/food-truck-catering/`, `/best-food-truck-wyndham/`).
- `_migration_export/` — Original raw HTML, sitemap, robots.txt, and export audit files archived for reference.
