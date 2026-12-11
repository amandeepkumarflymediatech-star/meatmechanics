import nodemailer from 'nodemailer';

export interface SubmissionPayload {
  pagePath: string;
  full_name?: string;
  email?: string;
  phone?: string;
  booking_date?: string;
  booking_time?: string;
  event_date?: string;
  event_time?: string;
  guests?: string;
  order_total?: string;
  offer_code?: string;
  message?: string;
  [key: string]: string | undefined;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function isMailerConfigured(): boolean {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

function createTransporter() {
  const port = Number(process.env.SMTP_PORT || '587');
  const secure = process.env.SMTP_SECURE === 'true' || port === 465;

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });
}

export function classifySubmission(payload: SubmissionPayload): {
  category: string;
  subject: string;
  confirmationText: string;
} {
  const path = payload.pagePath || '/';
  const name = payload.full_name || 'Guest';
  const date = payload.booking_date || payload.event_date || '';
  const guests = payload.guests || '';

  if (path.includes('book-a-table')) {
    const parts = [name, date, guests ? `${guests} guests` : ''].filter(Boolean).join(' · ');
    return {
      category: 'Table Booking',
      subject: `[Table Booking] ${parts}`,
      confirmationText: 'Thank you! Your table booking request has been sent to our team.'
    };
  }

  if (path.includes('contact')) {
    return {
      category: 'Contact Enquiry',
      subject: `[Contact Enquiry] ${name}`,
      confirmationText: 'Thank you! Your message has been sent and we will reply shortly.'
    };
  }

  if (path.includes('offers')) {
    const code = payload.offer_code || 'OFFER';
    return {
      category: 'Offer Redemption',
      subject: `[Offer Claim: ${code}] ${name}`,
      confirmationText: `Thank you! Your ${code} claim has been sent to our team.`
    };
  }

  const parts = [name, date, guests ? `${guests} guests` : ''].filter(Boolean).join(' · ');
  return {
    category: 'Catering & Event Enquiry',
    subject: `[Catering / Event Enquiry] ${parts || name}`,
    confirmationText: 'Thank you! Your catering & event enquiry has been sent to our team.'
  };
}

const FIELD_LABELS: Array<[keyof SubmissionPayload, string]> = [
  ['full_name', 'Full Name'],
  ['email', 'Email'],
  ['phone', 'Phone'],
  ['booking_date', 'Booking Date'],
  ['booking_time', 'Booking Time'],
  ['event_date', 'Event Date'],
  ['event_time', 'Event Time'],
  ['guests', 'Guests'],
  ['offer_code', 'Offer Code'],
  ['order_total', 'Order Total'],
  ['message', 'Message'],
  ['pagePath', 'Source Page']
];

export async function sendSubmissionEmails(payload: SubmissionPayload): Promise<{ confirmationText: string }> {
  const { category, subject, confirmationText } = classifySubmission(payload);

  if (!isMailerConfigured()) {
    throw new Error(
      'SMTP is not configured. Set SMTP_HOST, SMTP_PORT, SMTP_USER, and SMTP_PASS in .env.local.'
    );
  }

  const transporter = createTransporter();
  const mailFrom = process.env.MAIL_FROM || `Meat Mechanics <${process.env.SMTP_USER}>`;
  const mailTo = process.env.MAIL_TO || 'info@meatmechanics.com.au';

  const rows = FIELD_LABELS.map(([key, label]) => {
    const raw = payload[key];
    return raw && raw.trim() ? { label, value: raw.trim() } : null;
  }).filter((item): item is { label: string; value: string } => item !== null);

  const textBody = [
    `New ${category} from Meat Mechanics website`,
    `Submitted: ${new Date().toISOString()}`,
    '',
    ...rows.map((r) => `${r.label}: ${r.value}`)
  ].join('\n');

  const htmlRows = rows
    .map(
      (r) =>
        `<tr><th align="left" style="padding:8px 12px;border:1px solid #e5e7eb;background:#f9fafb;width:160px;font-family:Arial,sans-serif;font-size:14px;">${escapeHtml(
          r.label
        )}</th><td style="padding:8px 12px;border:1px solid #e5e7eb;font-family:Arial,sans-serif;font-size:14px;white-space:pre-wrap;">${escapeHtml(
          r.value
        )}</td></tr>`
    )
    .join('');

  const htmlBody = `
    <div style="font-family:Arial,sans-serif;color:#111827;max-width:640px;">
      <h2 style="margin:0 0 12px;color:#013737;">New ${escapeHtml(category)}</h2>
      <table cellpadding="0" cellspacing="0" style="border-collapse:collapse;width:100%;margin-bottom:16px;">
        ${htmlRows}
      </table>
      <p style="font-size:12px;color:#6b7280;margin:0;">Submitted at ${escapeHtml(new Date().toISOString())}</p>
    </div>
  `;

  await transporter.sendMail({
    from: mailFrom,
    to: mailTo,
    replyTo: payload.email || undefined,
    subject,
    text: textBody,
    html: htmlBody
  });

  // Optional auto-reply confirmation to customer
  if (process.env.SEND_CUSTOMER_CONFIRMATION === 'true' && payload.email) {
    await transporter.sendMail({
      from: mailFrom,
      to: payload.email,
      subject: `Meat Mechanics — We received your ${category.toLowerCase()}`,
      text: [
        `Hi ${payload.full_name || 'there'},`,
        '',
        confirmationText,
        '',
        'If you need immediate assistance, please call us on 0477 610 101 / 99946479 or email info@meatmechanics.com.au.',
        '',
        'Cheers,',
        'Meat Mechanics Team'
      ].join('\n'),
      html: `
        <div style="font-family:Arial,sans-serif;color:#111827;max-width:600px;">
          <h2 style="color:#013737;">Hi ${escapeHtml(payload.full_name || 'there')},</h2>
          <p>${escapeHtml(confirmationText)}</p>
          <p>If you need immediate assistance, call us on <a href="tel:0477610101">0477 610 101</a> / <a href="tel:99946479">99946479</a> or reply to <a href="mailto:info@meatmechanics.com.au">info@meatmechanics.com.au</a>.</p>
          <p>Cheers,<br><strong>Meat Mechanics</strong></p>
        </div>
      `
    });
  }

  return { confirmationText };
}
