import { fromLocalDate, type LocalDate } from '@enlune/core';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function short(value: LocalDate, withYear: boolean): string {
  const date = fromLocalDate(value);
  const base = `${MONTHS[date.getMonth()]} ${date.getDate()}`;
  return withYear ? `${base}, ${date.getFullYear()}` : base;
}

/** "Sep 22 – Sep 26", or "Dec 30, 2025 – Jan 3, 2026" across a new year; one day stays one date. */
export function formatRange(start: LocalDate, end: LocalDate): string {
  if (start === end) return short(start, false);
  const crossesYear = start.slice(0, 4) !== end.slice(0, 4);
  return `${short(start, crossesYear)} – ${short(end, crossesYear)}`;
}

/** "28.3" -> "28.3", "28" -> "28". */
export function formatDays(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

/** Longest cycle the bars are drawn against (anything longer is drawn full width). */
export const BAR_SCALE_DAYS = 40;

/** Share of the bar for the whole cycle and for the period inside it, both 0..1. */
export function barShares(periodDays: number, cycleDays: number | null) {
  const cycle = Math.min(cycleDays ?? periodDays, BAR_SCALE_DAYS);
  return { cycle: cycle / BAR_SCALE_DAYS, period: Math.min(periodDays, cycle) / BAR_SCALE_DAYS };
}
