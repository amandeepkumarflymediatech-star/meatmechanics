export function isTurnstileConfigured(): boolean {
  return Boolean(process.env.TURNSTILE_SECRET_KEY && process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY);
}

export async function verifyTurnstileToken(
  token: string,
  remoteIp?: string | null
): Promise<{ ok: boolean; error?: string }> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) {
    return { ok: true };
  }

  if (!token || !token.trim()) {
    return {
      ok: false,
      error: 'Please complete the "Verify you are human" check before submitting.'
    };
  }

  try {
    const body = new URLSearchParams({
      secret,
      response: token.trim()
    });
    if (remoteIp) {
      body.set('remoteip', remoteIp);
    }

    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString()
    });

    if (!res.ok) {
      return {
        ok: false,
        error: 'Human verification service is temporarily unavailable. Please try again.'
      };
    }

    const data = (await res.json()) as { success?: boolean; 'error-codes'?: string[] };
    if (!data.success) {
      return {
        ok: false,
        error: 'Human verification failed or expired. Please check the box and try again.'
      };
    }

    return { ok: true };
  } catch {
    return {
      ok: false,
      error: 'Unable to verify human check right now. Please try again.'
    };
  }
}
