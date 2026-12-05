import type { ResultSetHeader } from 'mysql2/promise';
import { getDbPool } from './db';
import type { SubmissionPayload } from './mailer';

export async function insertSubmission(
  category: string,
  payload: SubmissionPayload
): Promise<number> {
  const pool = getDbPool();
  const [result] = await pool.execute<ResultSetHeader>(
    `INSERT INTO submissions (
      category, page_path, full_name, email, phone,
      booking_date, booking_time, event_date, event_time,
      guests, offer_code, order_total, message, raw_payload
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      category,
      payload.pagePath || '/',
      payload.full_name || '',
      payload.email || '',
      payload.phone || null,
      payload.booking_date || null,
      payload.booking_time || null,
      payload.event_date || null,
      payload.event_time || null,
      payload.guests || null,
      payload.offer_code || null,
      payload.order_total || null,
      payload.message || null,
      JSON.stringify(payload)
    ]
  );

  return result.insertId;
}

export async function markSubmissionEmailStatus(
  id: number,
  sent: boolean,
  errorMessage: string | null = null
): Promise<void> {
  const pool = getDbPool();
  await pool.execute(
    `UPDATE submissions SET email_sent = ?, email_error = ? WHERE id = ?`,
    [sent ? 1 : 0, errorMessage, id]
  );
}
