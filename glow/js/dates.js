// Date helpers.
//
// Every date the app stores is a plain text string like "2026-12-12"
// (year-month-day, in your phone's local time). Text dates sort correctly,
// read clearly in a backup file, and never shift because of time zones.

/** Today's date as "YYYY-MM-DD", in local time. */
export function todayStr(d = new Date()) {
  return ymd(d);
}

/** Turn a JavaScript Date into "YYYY-MM-DD" (local time). */
export function ymd(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/** Turn "YYYY-MM-DD" back into a Date at local midnight. */
export function parse(s) {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** A whole-number day count, used to measure gaps between dates. */
function dayNumber(s) {
  const [y, m, d] = s.split('-').map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86400000);
}

/** Number of days from date a to date b (b later = positive). */
export function daysBetween(a, b) {
  return dayNumber(b) - dayNumber(a);
}

/** Add (or subtract, with a negative n) whole days to a date string. */
export function addDays(s, n) {
  const d = parse(s);
  d.setDate(d.getDate() + n);
  return ymd(d);
}

/** The Monday of the week containing this date. Weeks run Monday–Sunday. */
export function weekStart(s) {
  const d = parse(s);
  const daysSinceMonday = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - daysSinceMonday);
  return ymd(d);
}

/** Day of the year: 1 on 1 January, up to 365 (366 in a leap year). */
export function dayOfYear(d = new Date()) {
  const start = Date.UTC(d.getFullYear(), 0, 0);
  const now = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  return Math.round((now - start) / 86400000);
}

/** Friendly display, e.g. "Sat 12 Dec". */
export function fmt(s, options = { weekday: 'short', day: 'numeric', month: 'short' }) {
  return parse(s).toLocaleDateString('en-GB', options);
}

/** "today", "yesterday", "3 days ago", or a date for anything older. */
export function relative(s) {
  const n = daysBetween(s, todayStr());
  if (n === 0) return 'today';
  if (n === 1) return 'yesterday';
  if (n > 1 && n < 7) return `${n} days ago`;
  return fmt(s, { day: 'numeric', month: 'short', year: 'numeric' });
}
