import { describe, expect, it } from 'vitest';
import { isIsoDate, todayIso } from './dates';

describe('todayIso', () => {
  it('formats a date as YYYY-MM-DD in local time, with zero padding', () => {
    expect(todayIso(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(todayIso(new Date(2026, 11, 31, 23, 59))).toBe('2026-12-31');
  });
});

describe('isIsoDate', () => {
  it.each(['2026-12-13', '2024-02-29', '2000-01-01'])('accepts %s', (value) => {
    expect(isIsoDate(value)).toBe(true);
  });

  it.each([
    ['a day that does not exist', '2026-02-31'],
    ['29 February outside a leap year', '2026-02-29'],
    ['month 13', '2026-13-01'],
    ['missing zero padding', '2026-1-5'],
    ['another format', '13/12/2026'],
    ['a timestamp', '2026-12-13T10:00:00Z'],
    ['an empty string', ''],
  ])('rejects %s', (_case, value) => {
    expect(isIsoDate(value)).toBe(false);
  });
});
