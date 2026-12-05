import { describe, expect, it } from 'vitest';
import type { CyclePrediction, Period } from '../../api/types';
import { buildCycles, cycleSegments, phaseOf, todayStatus } from '../phases';

const period = (startDate: string, endDate: string, previous: number | null = null): Period => ({
  startDate,
  endDate,
  bleedingDays: Number(endDate.slice(8)) - Number(startDate.slice(8)) + 1,
  cycleLengthFromPrevious: previous,
});

// Cycle of 28 days: periods on Sep 1 and Sep 29; prediction for Oct 27.
const periods = [period('2026-09-01', '2026-09-05'), period('2026-09-29', '2026-10-03', 28)];
const prediction: CyclePrediction = {
  nextPeriod: { startDate: '2026-10-27', endDate: '2026-10-31' },
  probableOvulationDate: '2026-10-13',
  fertileWindow: { startDate: '2026-10-08', endDate: '2026-10-14' },
  cycleLength: { days: 28, source: 'history', sampleSize: 1 },
  periodLength: { days: 5, source: 'history', sampleSize: 2 },
  confidence: 'low',
  disclaimer: 'estimate_not_medical_advice',
};

describe('phaseOf', () => {
  const cycles = buildCycles(periods, prediction);

  it('marks logged bleeding as period and the forecast as predicted', () => {
    expect(phaseOf('2026-09-03', cycles)).toBe('period');
    expect(phaseOf('2026-10-27', cycles)).toBe('predicted');
    expect(phaseOf('2026-10-31', cycles)).toBe('predicted');
  });

  it('follows the follicular, fertile, ovulation and luteal order inside a cycle', () => {
    expect(phaseOf('2026-10-06', cycles)).toBe('follicular');
    expect(phaseOf('2026-10-08', cycles)).toBe('fertile');
    expect(phaseOf('2026-10-13', cycles)).toBe('ovulation');
    expect(phaseOf('2026-10-14', cycles)).toBe('fertile');
    expect(phaseOf('2026-10-15', cycles)).toBe('luteal');
    expect(phaseOf('2026-10-26', cycles)).toBe('luteal');
  });

  it('colours past cycles from their own next period', () => {
    // Cycle Sep 1 - Sep 28: ovulation Sep 15.
    expect(phaseOf('2026-09-15', cycles)).toBe('ovulation');
  });

  it('projects later cycles with the predicted lengths', () => {
    expect(phaseOf('2026-11-24', cycles)).toBe('predicted');
    expect(phaseOf('2026-11-10', cycles)).toBe('ovulation');
  });

  it('knows nothing before the first logged period', () => {
    expect(phaseOf('2026-08-20', cycles)).toBeNull();
  });
});

describe('todayStatus', () => {
  it('counts the cycle day from the latest period start', () => {
    expect(todayStatus('2026-10-13', periods, prediction)).toEqual({
      cycleDay: 15,
      cycleLength: 28,
      periodDays: 5,
      phase: 'ovulation',
      daysUntilPeriod: 14,
    });
  });

  it('reports a late period with a negative countdown', () => {
    const status = todayStatus('2026-10-30', periods, prediction);
    expect(status.daysUntilPeriod).toBe(-3);
    expect(status.phase).toBe('predicted');
  });

  it('is empty until a period is logged', () => {
    expect(todayStatus('2026-10-13', [], null)).toEqual({
      cycleDay: null,
      cycleLength: null,
      periodDays: null,
      phase: null,
      daysUntilPeriod: null,
    });
  });
});

describe('cycleSegments', () => {
  it('places the period from day 1 and the fertile window around ovulation', () => {
    // 28 days: ovulation on day 15 (14 days before day 29), fertile days 10 to 16.
    expect(cycleSegments(28, 5)).toEqual({ period: [1, 5], fertile: [10, 16], ovulation: 15 });
  });

  it('keeps every segment inside a short cycle', () => {
    expect(cycleSegments(15, 20)).toEqual({ period: [1, 15], fertile: [1, 3], ovulation: 2 });
  });
});
