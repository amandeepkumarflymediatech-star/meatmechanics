import { NextResponse } from 'next/server';
import { getAdminSession } from '@/lib/admin-auth';
import { deleteSubmissionAdmin } from '@/lib/admin-repo';

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { id } = await params;
    const numId = Number(id);
    if (!Number.isInteger(numId) || numId <= 0) {
      return NextResponse.json({ ok: false, error: 'Invalid submission ID.' }, { status: 400 });
    }
    await deleteSubmissionAdmin(numId);
    return NextResponse.json({ ok: true, id: numId });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Failed to delete submission.' },
      { status: 400 }
    );
  }
}
