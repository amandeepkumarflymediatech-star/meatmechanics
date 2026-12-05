import { NextResponse } from 'next/server';
import type { RowDataPacket } from 'mysql2/promise';
import { getDbPool, isDatabaseConfigured } from '@/lib/db';
import { isMailerConfigured } from '@/lib/mailer';

export async function GET() {
  const mailerConfigured = isMailerConfigured();
  const dbConfigured = isDatabaseConfigured();

  if (!dbConfigured) {
    return NextResponse.json({
      ok: true,
      database: { configured: false, connected: false },
      mailer: { configured: mailerConfigured }
    });
  }

  try {
    const pool = getDbPool();
    await pool.query('SELECT 1');
    const [pagesRows] = await pool.query<RowDataPacket[]>('SELECT COUNT(*) AS count FROM pages');
    const [postsRows] = await pool.query<RowDataPacket[]>('SELECT COUNT(*) AS count FROM blog_posts');
    const [subRows] = await pool.query<RowDataPacket[]>('SELECT COUNT(*) AS count FROM submissions');

    return NextResponse.json({
      ok: true,
      database: {
        configured: true,
        connected: true,
        counts: {
          pages: Number(pagesRows[0]?.count || 0),
          blogPosts: Number(postsRows[0]?.count || 0),
          submissions: Number(subRows[0]?.count || 0)
        }
      },
      mailer: { configured: mailerConfigured }
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        database: {
          configured: true,
          connected: false,
          error: err instanceof Error ? err.message : 'Database connection failed'
        },
        mailer: { configured: mailerConfigured }
      },
      { status: 503 }
    );
  }
}
