import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getAdminSession } from '@/lib/admin-auth';
import { listBlogPostsAdmin, upsertBlogPostAdmin, type AdminBlogInput } from '@/lib/admin-repo';

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  const posts = await listBlogPostsAdmin();
  return NextResponse.json({ ok: true, posts });
}

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await request.json()) as Partial<AdminBlogInput>;
    if (!body.title?.trim()) {
      return NextResponse.json({ ok: false, error: 'Blog title is required.' }, { status: 400 });
    }
    if (!body.contentHtml?.trim()) {
      return NextResponse.json({ ok: false, error: 'Blog content is required.' }, { status: 400 });
    }

    const result = await upsertBlogPostAdmin({
      slug: body.slug || body.title,
      title: body.title,
      category: body.category || 'Journal',
      dateLabel:
        body.dateLabel ||
        new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      readTime: body.readTime || '4 min read',
      excerpt: body.excerpt || '',
      image: body.image || '',
      imageAlt: body.imageAlt || body.title,
      contentHtml: body.contentHtml,
      seoTitle: body.seoTitle || '',
      seoDescription: body.seoDescription || '',
      seoRobots: body.seoRobots || 'index, follow',
      seoCanonical: body.seoCanonical || '',
      ogTitle: body.ogTitle || '',
      ogDescription: body.ogDescription || '',
      ogImage: body.ogImage || '',
      twitterTitle: body.twitterTitle || '',
      twitterDescription: body.twitterDescription || '',
      twitterImage: body.twitterImage || '',
      jsonLdRaw: body.jsonLdRaw
    });

    revalidatePath('/blog/');
    revalidatePath('/sitemap.xml');
    revalidatePath(result.href);

    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Failed to save blog post.' },
      { status: 400 }
    );
  }
}
