import type { CyclePrediction, LocalDate, Period } from '../api/types';
import { addDays } from '../onboarding/dates';

export type Phase = 'period' | 'predicted' | 'follicular' | 'fertile' | 'ovulation' | 'luteal';

export const PHASE_LABEL: Record<Phase, string> = {
  period: 'Period',
  predicted: 'Predicted period',
  follicular: 'Follicular',
  fertile: 'Fertile window',
  ovulation: 'Ovulation',
  luteal: 'Luteal',
};

/** How many predicted cycles after the next one the calendar projects forward. */
const PROJECTED_CYCLES = 12;

type CycleSpan = {
  start: LocalDate;
  /** First day of the next cycle (exclusive end of this one). */
  next: LocalDate;
  /** Last bleeding day of this cycle's period. */
  periodEnd: LocalDate;
  /** True when the period itself is a forecast, not logged days. */
  predicted: boolean;
};

export function daysBetween(from: LocalDate, to: LocalDate): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

/**
 * Cycles the app can colour: every logged period up to the next one, the cycle the prediction
 * opens, and further cycles projected with the predicted lengths. Dates are plain `YYYY-MM-DD`
 * strings, so comparing them as strings is chronological.
 */
export function buildCycles(periods: Period[], prediction: CyclePrediction | null): CycleSpan[] {
  const sorted = [...periods].sort((a, b) => a.startDate.localeCompare(b.startDate));
  const spans: CycleSpan[] = [];
  sorted.forEach((period, i) => {
    const next = sorted[i + 1]?.startDate ?? prediction?.nextPeriod.startDate;
    if (next && next > period.startDate) {
      spans.push({
        start: period.startDate,
        next,
        periodEnd: period.endDate,
        predicted: false,
      });
    }
  });
  if (!prediction) return spans;

  const cycleDays = Math.max(prediction.cycleLength.days, 1);
  const periodDays = Math.max(prediction.periodLength.days, 1);
  let start = prediction.nextPeriod.startDate;
  for (let i = 0; i <= PROJECTED_CYCLES; i += 1) {
    const next = addDays(start, cycleDays);
    spans.push({
      start,
      next,
      periodEnd: i === 0 ? prediction.nextPeriod.endDate : addDays(start, periodDays - 1),
      predicted: true,
    });
    start = next;
  }
  return spans;
}

/** Phase of one day, or null when it falls outside every known cycle. */
export function phaseOf(date: LocalDate, cycles: CycleSpan[]): Phase | null {
  const cycle = cycles.find((c) => date >= c.start && date < c.next);
  if (!cycle) return null;
  if (date <= cycle.periodEnd) return cycle.predicted ? 'predicted' : 'period';
  // Ovulation is 14 days before the next period; the fertile window runs from 5 days before it
  // to 1 day after (same rule as the backend prediction).
  const ovulation = addDays(cycle.next, -14);
  if (date === ovulation) return 'ovulation';
  if (date >= addDays(ovulation, -5) && date <= addDays(ovulation, 1)) return 'fertile';
  return date > ovulation ? 'luteal' : 'follicular';
}

/** 1-based cycle days (inclusive) that the Today ring colours. */
export type CycleSegments = {
  period: [number, number];
  fertile: [number, number];
  ovulation: number;
};

/**
 * Where the period and the fertile window sit in a cycle of `length` days: the period from day 1,
 * ovulation 14 days before the next period and the fertile window from 5 days before it to 1 day
 * after (the rule `phaseOf` and the backend use). Everything stays inside the cycle.
 */
export function cycleSegments(length: number, periodDays: number): CycleSegments {
  const clamp = (day: number) => Math.min(Math.max(day, 1), Math.max(length, 1));
  const ovulation = clamp(length - 14 + 1);
  return {
    period: [1, clamp(periodDays)],
    fertile: [clamp(ovulation - 5), clamp(ovulation + 1)],
    ovulation,
  };
}

export type TodayStatus = {
  /** 1-based day of the current cycle, or null before the first period is logged. */
  cycleDay: number | null;
  cycleLength: number | null;
  /** Bleeding days of the current cycle's period (logged, else the predicted length). */
  periodDays: number | null;
  phase: Phase | null;
  /** Days until the predicted period (negative when it is late). */
  daysUntilPeriod: number | null;
};

export function todayStatus(
  today: LocalDate,
  periods: Period[],
  prediction: CyclePrediction | null,
): TodayStatus {
  const latest = [...periods].sort((a, b) => b.startDate.localeCompare(a.startDate))[0];
  if (!latest || !prediction) {
    return {
      cycleDay: null,
      cycleLength: null,
      periodDays: null,
      phase: null,
      daysUntilPeriod: null,
    };
  }
  const cycles = buildCycles(periods, prediction);
  return {
    cycleDay: daysBetween(latest.startDate, today) + 1,
    cycleLength: prediction.cycleLength.days,
    periodDays: daysBetween(latest.startDate, latest.endDate) + 1,
    phase: phaseOf(today, cycles),
    daysUntilPeriod: daysBetween(today, prediction.nextPeriod.startDate),
  };
}
