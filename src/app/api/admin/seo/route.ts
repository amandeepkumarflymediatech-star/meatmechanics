import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getAdminSession } from '@/lib/admin-auth';
import {
  getPageSeoDetailAdmin,
  listAllPagesSeoAdmin,
  updatePageSeoAdmin,
  type AdminSeoInput
} from '@/lib/admin-repo';

export async function GET(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const fileKey = searchParams.get('fileKey');

  if (fileKey) {
    const detail = await getPageSeoDetailAdmin(fileKey);
    if (!detail) {
      return NextResponse.json({ ok: false, error: 'Page not found.' }, { status: 404 });
    }
    return NextResponse.json({ ok: true, page: detail });
  }

  const pages = await listAllPagesSeoAdmin();
  return NextResponse.json({ ok: true, pages });
}

export async function PUT(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await request.json()) as Partial<AdminSeoInput>;
    if (!body.fileKey || !body.title?.trim()) {
      return NextResponse.json({ ok: false, error: 'fileKey and title are required.' }, { status: 400 });
    }

    const updated = await updatePageSeoAdmin({
      fileKey: body.fileKey,
      title: body.title.trim(),
      description: body.description || '',
      robots: body.robots || 'index, follow',
      canonical: body.canonical || '',
      ogTitle: body.ogTitle || '',
      ogDescription: body.ogDescription || '',
      ogImage: body.ogImage || '',
      twitterTitle: body.twitterTitle || '',
      twitterDescription: body.twitterDescription || '',
      twitterImage: body.twitterImage || '',
      jsonLdRaw: body.jsonLdRaw || '',
      lastmod: body.lastmod
    });

    revalidatePath(updated.path);
    revalidatePath('/sitemap.xml');

    return NextResponse.json({ ok: true, ...updated });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Failed to update SEO.' },
      { status: 400 }
    );
  }
}
