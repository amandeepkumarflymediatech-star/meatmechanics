import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getAdminSession } from '@/lib/admin-auth';
import { deleteBlogPostAdmin, getBlogPostDetailAdmin } from '@/lib/admin-repo';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ key: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  const { key } = await params;
  const post = await getBlogPostDetailAdmin(key.replace(/__/g, '/'));
  if (!post) {
    return NextResponse.json({ ok: false, error: 'Blog post not found.' }, { status: 404 });
  }
  return NextResponse.json({ ok: true, post });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ key: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  const { key } = await params;
  const { deletedHref } = await deleteBlogPostAdmin(key);
  revalidatePath('/blog/');
  revalidatePath('/sitemap.xml');
  revalidatePath(deletedHref);

  return NextResponse.json({ ok: true, deletedHref });
}
