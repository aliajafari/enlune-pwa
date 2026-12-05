import type { LocalDate } from '../api/types';

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const pad = (n: number) => String(n).padStart(2, '0');

/** Local calendar date as `YYYY-MM-DD` (what the bleeding-days endpoint expects). */
export function toLocalDate(date: Date): LocalDate {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function fromLocalDate(value: LocalDate): Date {
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1);
}

/** "Wednesday, Sep 23, 2026" as in the design. English and Gregorian only, by product rule. */
export function formatLongDate(value: LocalDate): string {
  const date = fromLocalDate(value);
  const month = MONTHS[date.getMonth()]?.slice(0, 3);
  return `${WEEKDAYS[date.getDay()]}, ${month} ${date.getDate()}, ${date.getFullYear()}`;
}

export function formatMonth(year: number, month: number): string {
  return `${MONTHS[month]} ${year}`;
}

export function daysInMonth(year: number, month: number): number {
  return new Date(year, month + 1, 0).getDate();
}

export function addDays(value: LocalDate, days: number): LocalDate {
  const date = fromLocalDate(value);
  date.setDate(date.getDate() + days);
  return toLocalDate(date);
}

/** Device IANA time zone for the profile; falls back to UTC. */
export function deviceTimeZone(getCalendarTimeZone?: () => string | null | undefined): string {
  try {
    const fromCalendar = getCalendarTimeZone?.();
    if (fromCalendar) return fromCalendar;
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}
