import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getAdminSession } from '@/lib/admin-auth';
import { deletePageAdmin, getPageDetailAdmin } from '@/lib/admin-repo';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ key: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  const { key } = await params;
  const page = await getPageDetailAdmin(key);
  if (!page) {
    return NextResponse.json({ ok: false, error: 'Page not found.' }, { status: 404 });
  }
  return NextResponse.json({ ok: true, page });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ key: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { key } = await params;
    const { deletedPath } = await deletePageAdmin(key);
    revalidatePath(deletedPath);
    revalidatePath('/sitemap.xml');
    return NextResponse.json({ ok: true, deletedPath });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Failed to delete page.' },
      { status: 400 }
    );
  }
}
