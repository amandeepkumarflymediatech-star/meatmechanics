import { NextResponse } from 'next/server';
import { ADMIN_COOKIE_NAME, createSessionToken, getAdminCredentials } from '@/lib/admin-auth';

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { username?: string; password?: string };
    const { username, password } = getAdminCredentials();

    if ((body.username || '').trim() !== username || (body.password || '') !== password) {
      return NextResponse.json({ ok: false, error: 'Invalid username or password.' }, { status: 401 });
    }

    const token = createSessionToken(username);
    const isHttps =
      request.url.startsWith('https://') ||
      request.headers.get('x-forwarded-proto') === 'https';
    const res = NextResponse.json({ ok: true, username });
    res.cookies.set(ADMIN_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: isHttps,
      path: '/',
      maxAge: 60 * 60 * 24 * 7
    });
    return res;
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid login payload.' }, { status: 400 });
  }
}
