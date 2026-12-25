import fs from 'node:fs/promises';
import path from 'node:path';
import mysql from 'mysql2/promise';

async function loadEnvFile(filePath) {
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eq = trimmed.indexOf('=');
      if (eq === -1) continue;
      const key = trimmed.slice(0, eq).trim();
      let val = trimmed.slice(eq + 1).trim();
      if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
        val = val.slice(1, -1);
      }
      if (!(key in process.env)) process.env[key] = val;
    }
  } catch {
    // Optional env file
  }
}

async function main() {
  const root = process.cwd();
  await loadEnvFile(path.join(root, '.env.local'));
  await loadEnvFile(path.join(root, '.env'));

  const host = process.env.MYSQL_HOST || '127.0.0.1';
  const port = Number(process.env.MYSQL_PORT || '3306');
  const user = process.env.MYSQL_USER || 'root';
  const password = process.env.MYSQL_PASSWORD || '';
  const database = process.env.MYSQL_DATABASE || 'meatmechanics';

  console.log(`Connecting to MySQL ${user}@${host}:${port} (db: ${database})...`);

  const useSsl = process.env.MYSQL_SSL === 'true';
  const conn = await mysql.createConnection({
    host,
    port,
    user,
    password,
    multipleStatements: true,
    charset: 'utf8mb4',
    ...(useSsl
      ? { ssl: { rejectUnauthorized: process.env.MYSQL_SSL_REJECT_UNAUTHORIZED !== 'false' } }
      : { allowPublicKeyRetrieval: process.env.MYSQL_ALLOW_PUBLIC_KEY_RETRIEVAL !== 'false' })
  });

  await conn.query(
    `CREATE DATABASE IF NOT EXISTS \`${database.replace(/`/g, '')}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`
  );
  await conn.query(`USE \`${database.replace(/`/g, '')}\`;`);

  const schemaSql = await fs.readFile(path.join(root, 'database', 'schema.sql'), 'utf8');
  await conn.query(schemaSql);
  console.log('Schema applied.');

  // Seed pages from src/data/pages/*.json
  const pagesDir = path.join(root, 'src', 'data', 'pages');
  const files = (await fs.readdir(pagesDir)).filter((f) => f.endsWith('.json'));
  let seededPages = 0;

  for (const file of files) {
    const p = JSON.parse(await fs.readFile(path.join(pagesDir, file), 'utf8'));
    await conn.execute(
      `INSERT INTO pages (
        path, file_key, slug_segments, experience, main_class, main_style,
        stylesheets, scripts, seo_title, seo_description, seo_robots, seo_canonical,
        seo_open_graph, seo_twitter, seo_json_ld, lastmod, main_html
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        path = VALUES(path),
        slug_segments = VALUES(slug_segments),
        experience = VALUES(experience),
        main_class = VALUES(main_class),
        main_style = VALUES(main_style),
        stylesheets = VALUES(stylesheets),
        scripts = VALUES(scripts),
        seo_title = VALUES(seo_title),
        seo_description = VALUES(seo_description),
        seo_robots = VALUES(seo_robots),
        seo_canonical = VALUES(seo_canonical),
        seo_open_graph = VALUES(seo_open_graph),
        seo_twitter = VALUES(seo_twitter),
        seo_json_ld = VALUES(seo_json_ld),
        lastmod = VALUES(lastmod),
        main_html = VALUES(main_html)`,
      [
        p.path,
        p.fileKey,
        JSON.stringify(p.slugSegments || []),
        p.experience || 'restaurant',
        p.mainClass || '',
        p.mainStyle || null,
        JSON.stringify(p.stylesheets || []),
        JSON.stringify(p.scripts || []),
        p.seo?.title || '',
        p.seo?.description || '',
        p.seo?.robots || null,
        p.seo?.canonical || null,
        JSON.stringify(p.seo?.openGraph || {}),
        JSON.stringify(p.seo?.twitter || {}),
        JSON.stringify(p.seo?.jsonLd || []),
        p.seo?.lastmod || null,
        p.mainHtml || ''
      ]
    );
    seededPages++;
  }
  console.log(`Seeded ${seededPages} pages.`);

  // Seed blog_posts from src/data/blog-index.json
  const blogIndex = JSON.parse(await fs.readFile(path.join(root, 'src', 'data', 'blog-index.json'), 'utf8'));
  let seededPosts = 0;
  for (const post of blogIndex.posts || []) {
    await conn.execute(
      `INSERT INTO blog_posts (
        href, title, category, published_label, excerpt, read_time,
        image, image_alt, sort_order, page_num
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON DUPLICATE KEY UPDATE
        title = VALUES(title),
        category = VALUES(category),
        published_label = VALUES(published_label),
        excerpt = VALUES(excerpt),
        read_time = VALUES(read_time),
        image = VALUES(image),
        image_alt = VALUES(image_alt),
        sort_order = VALUES(sort_order),
        page_num = VALUES(page_num)`,
      [
        post.href,
        post.title || '',
        post.category || 'Journal',
        post.date || '',
        post.excerpt || '',
        post.readTime || '',
        post.image || '',
        post.imageAlt || '',
        post.order || 0,
        post.pageNum || 1
      ]
    );
    seededPosts++;
  }
  console.log(`Seeded ${seededPosts} blog_posts.`);

  // Seed default site_settings (only if not yet set)
  try {
    const settingsRaw = await fs.readFile(path.join(root, 'src', 'data', 'site-settings.json'), 'utf8');
    const settings = JSON.parse(settingsRaw);
    await conn.execute(
      `INSERT IGNORE INTO site_settings (setting_key, setting_value) VALUES ('global_head_scripts', ?), ('global_footer_scripts', ?)`,
      [settings.globalHeadScripts || '', settings.globalFooterScripts || '']
    );
    console.log('Seeded default site_settings.');
  } catch (err) {
    console.warn('Skipped site_settings seed:', err.message);
  }

  await conn.end();
  console.log('Database seed complete.');
}

main().catch((err) => {
  console.error('DB seed failed:', err);
  process.exit(1);
});
