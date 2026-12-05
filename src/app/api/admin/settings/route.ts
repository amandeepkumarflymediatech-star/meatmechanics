import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { getAdminSession } from '@/lib/admin-auth';
import { getGlobalScripts, saveGlobalScripts } from '@/lib/settings-repo';

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  const settings = await getGlobalScripts();
  return NextResponse.json({ ok: true, settings });
}

export async function PUT(request: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      globalHeadScripts?: string;
      globalFooterScripts?: string;
    };

    const settings = {
      globalHeadScripts: typeof body.globalHeadScripts === 'string' ? body.globalHeadScripts : '',
      globalFooterScripts: typeof body.globalFooterScripts === 'string' ? body.globalFooterScripts : ''
    };

    await saveGlobalScripts(settings);
    revalidatePath('/', 'layout');

    return NextResponse.json({ ok: true, settings });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Failed to save global scripts.' },
      { status: 400 }
    );
  }
}
