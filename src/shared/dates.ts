// Dates are exchanged as `YYYY-MM-DD` strings in the browser's local time, like the backend expects.
// Comparing two such strings with < and > gives the same result as comparing the dates.

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** A date as `YYYY-MM-DD`, in the browser's local time. */
export function todayIso(now: Date = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

/** True for a real calendar date written as `YYYY-MM-DD` (so `2026-02-31` is false). */
export function isIsoDate(value: string): boolean {
  const match = ISO_DATE.exec(value);
  if (!match) return false;
  const [year, month, day] = match.slice(1).map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}
