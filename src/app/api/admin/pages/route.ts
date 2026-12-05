import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getAdminSession } from '@/lib/admin-auth';
import { listAllPagesSeoAdmin, upsertPageAdmin, type AdminPageInput } from '@/lib/admin-repo';

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }
  const pages = await listAllPagesSeoAdmin();
  return NextResponse.json({ ok: true, pages });
}

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await request.json()) as Partial<AdminPageInput>;
    if (!body.slug?.trim() && body.fileKey !== 'index') {
      return NextResponse.json({ ok: false, error: 'Page slug is required.' }, { status: 400 });
    }
    if (!body.seoTitle?.trim()) {
      return NextResponse.json({ ok: false, error: 'SEO title is required.' }, { status: 400 });
    }
    if (!body.mainHtml?.trim()) {
      return NextResponse.json({ ok: false, error: 'Page HTML content is required.' }, { status: 400 });
    }

    const result = await upsertPageAdmin({
      fileKey: body.fileKey,
      slug: body.slug || '/',
      experience: body.experience || 'restaurant',
      mainClass: body.mainClass,
      stylesheets: body.stylesheets,
      mainHtml: body.mainHtml,
      seoTitle: body.seoTitle,
      seoDescription: body.seoDescription || '',
      seoRobots: body.seoRobots,
      seoCanonical: body.seoCanonical,
      ogTitle: body.ogTitle,
      ogDescription: body.ogDescription,
      ogImage: body.ogImage,
      twitterTitle: body.twitterTitle,
      twitterDescription: body.twitterDescription,
      twitterImage: body.twitterImage,
      jsonLdRaw: body.jsonLdRaw
    });

    revalidatePath(result.path);
    revalidatePath('/sitemap.xml');

    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Failed to save page.' },
      { status: 400 }
    );
  }
}
