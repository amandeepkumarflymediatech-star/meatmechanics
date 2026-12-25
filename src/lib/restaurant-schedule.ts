export const CLOSURE_START = '2026-12-24';
export const CLOSURE_END = '2027-02-07';

// Opening hours: Wednesday (3) - Sunday (0, 4, 5, 6); Closed Monday (1) & Tuesday (2)
const CLOSED_WEEKDAYS = new Set([1, 2]);

export function getMelbourneTodayIso(now: Date = new Date()): string {
  // Format YYYY-MM-DD in Australia/Melbourne timezone
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Australia/Melbourne',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(now);
  const year = parts.find((p) => p.type === 'year')?.value || '2026';
  const month = parts.find((p) => p.type === 'month')?.value || '12';
  const day = parts.find((p) => p.type === 'day')?.value || '25';
  return `${year}-${month}-${day}`;
}

export function validateBookingDate(dateStr: string, todayIso: string = getMelbourneTodayIso()): {
  ok: boolean;
  error?: string;
} {
  const clean = (dateStr || '').trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
    return { ok: false, error: 'Please select a valid booking date.' };
  }

  if (clean < todayIso) {
    return { ok: false, error: 'Please select today or a future date for your reservation.' };
  }

  if (clean >= CLOSURE_START && clean <= CLOSURE_END) {
    return {
      ok: false,
      error:
        'Our restaurant is temporarily closed from 24 December 2026 to 7 February 2027. Please choose a date from 10 February 2027 onward (or submit a 2027 catering enquiry).'
    };
  }

  const [y, m, d] = clean.split('-').map(Number);
  const utcDay = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  if (CLOSED_WEEKDAYS.has(utcDay)) {
    return {
      ok: false,
      error: 'The restaurant is closed on Mondays and Tuesdays. Please select a Wednesday to Sunday date.'
    };
  }

  return { ok: true };
}

export function getNextOpenBookingDate(todayIso: string = getMelbourneTodayIso()): string {
  let cursor = todayIso;
  if (cursor >= CLOSURE_START && cursor <= CLOSURE_END) {
    cursor = '2027-02-08';
  }
  const [y, m, d] = cursor.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  for (let i = 0; i < 60; i++) {
    const iso = dt.toISOString().slice(0, 10);
    if (iso >= todayIso && !(iso >= CLOSURE_START && iso <= CLOSURE_END) && !CLOSED_WEEKDAYS.has(dt.getUTCDay())) {
      return iso;
    }
    dt.setUTCDate(dt.getUTCDate() + 1);
  }
  return '2027-02-10';
}
