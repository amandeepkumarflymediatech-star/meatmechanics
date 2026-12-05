import { NextResponse } from 'next/server';
import { isDatabaseConfigured } from '@/lib/db';
import { classifySubmission, isMailerConfigured, sendSubmissionEmails, type SubmissionPayload } from '@/lib/mailer';
import { insertSubmission, markSubmissionEmailStatus } from '@/lib/submissions-repo';

const HONEYPOT_FIELDS = [
  'website',
  'booking_website',
  'offer_website',
  'contact_website',
  'contact_us_website',
  'catering_website',
  'menu_website',
  'landing_website'
];

export async function POST(request: Request) {
  try {
    const raw = (await request.json()) as Record<string, unknown>;

    // Silently accept if any honeypot field was filled by a bot
    for (const trap of HONEYPOT_FIELDS) {
      if (typeof raw[trap] === 'string' && raw[trap].trim().length > 0) {
        return NextResponse.json({
          ok: true,
          message: 'Thank you! Your request has been received.'
        });
      }
    }

    const payload: SubmissionPayload = {
      pagePath: typeof raw.pagePath === 'string' ? raw.pagePath : '/'
    };
    for (const [key, val] of Object.entries(raw)) {
      if (typeof val === 'string' && !HONEYPOT_FIELDS.includes(key)) {
        payload[key] = val.trim();
      }
    }

    const email = payload.email || '';
    const fullName = payload.full_name || '';

    if (!fullName || !email) {
      return NextResponse.json(
        { ok: false, error: 'Please enter both your name and email address.' },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { ok: false, error: 'Please enter a valid email address.' },
        { status: 400 }
      );
    }

    const { category, confirmationText } = classifySubmission(payload);
    let submissionId: number | null = null;

    // 1. Save submission to MySQL when configured
    if (isDatabaseConfigured()) {
      submissionId = await insertSubmission(category, payload);
    }

    // 2. Send email notification via Nodemailer when SMTP is configured
    if (!isMailerConfigured()) {
      if (submissionId !== null) {
        await markSubmissionEmailStatus(submissionId, false, 'SMTP environment variables not configured');
        return NextResponse.json({
          ok: true,
          submissionId,
          emailSent: false,
          message: `${confirmationText} (Saved to database #${submissionId}.)`
        });
      }

      return NextResponse.json(
        {
          ok: false,
          error:
            'Neither MySQL nor SMTP is configured yet. Please call 0477610101 or email info@meatmechanics.com.au.'
        },
        { status: 503 }
      );
    }

    try {
      await sendSubmissionEmails(payload);
      if (submissionId !== null) {
        await markSubmissionEmailStatus(submissionId, true, null);
      }
    } catch (mailErr) {
      const errMsg = mailErr instanceof Error ? mailErr.message : 'Unknown mail error';
      if (submissionId !== null) {
        await markSubmissionEmailStatus(submissionId, false, errMsg);
      }
      throw mailErr;
    }

    return NextResponse.json({
      ok: true,
      submissionId,
      emailSent: true,
      message: confirmationText
    });
  } catch (err) {
    console.error('[MeatMechanics Form Submit Error]', err);
    return NextResponse.json(
      {
        ok: false,
        error: 'Could not send your submission right now. Please call 0477610101 or email info@meatmechanics.com.au.'
      },
      { status: 500 }
    );
  }
}
