import { NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/admin-auth';
import { listSubmissionsAdmin } from '@/lib/admin-repo';

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  const data = await listSubmissionsAdmin(500);
  return NextResponse.json({ ok: true, ...data });
}
