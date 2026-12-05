import { z } from 'zod';

/** Policy minimum age is 16 (privacy policy, terms; the backend enforces it too). The app offers up to 100. */
export const AGE_MIN = 16;
export const AGE_MAX = 100;
export const DEFAULT_AGE = 27;
export const CYCLE = { min: 21, max: 45, default: 28 } as const;
export const PERIOD = { min: 1, max: 10, default: 5 } as const;
/** How far back the last-period date picker goes. */
export const LAST_PERIOD_MAX_DAYS_AGO = 365;

const localDate = /^\d{4}-\d{2}-\d{2}$/;

/** Whole years between a `YYYY-MM-DD` birth date and `today` (both local calendar dates). */
export function ageOn(birthDate: string, today: string): number {
  const [by = 0, bm = 0, bd = 0] = birthDate.split('-').map(Number);
  const [ty = 0, tm = 0, td = 0] = today.split('-').map(Number);
  return ty - by - (tm < bm || (tm === bm && td < bd) ? 1 : 0);
}

/** Where the birth date picker starts: January 1st, `DEFAULT_AGE` years ago. */
export function defaultBirthDate(today: string): string {
  return `${Number(today.slice(0, 4)) - DEFAULT_AGE}-01-01`;
}

export function createSetupSchema(today: string) {
  return z
    .object({
      birthDate: z
        .string({ error: 'Choose your birth date.' })
        .regex(localDate, 'Choose your birth date.')
        .refine((d) => ageOn(d, today) >= AGE_MIN, `You need to be at least ${AGE_MIN}.`)
        .refine((d) => ageOn(d, today) <= AGE_MAX, `Choose an age up to ${AGE_MAX}.`),
      lastPeriodStart: z
        .string()
        .regex(localDate)
        .refine((d) => d <= today, 'That date is in the future.')
        .nullable(),
      dontRemember: z.boolean(),
      cycleLength: z.number().int().min(CYCLE.min).max(CYCLE.max),
      periodLength: z.number().int().min(PERIOD.min).max(PERIOD.max),
    })
    .refine((v) => v.dontRemember || v.lastPeriodStart !== null, {
      path: ['lastPeriodStart'],
      message: 'Pick a date, or tap "I don\'t remember".',
    });
}

export type SetupValues = z.input<ReturnType<typeof createSetupSchema>>;
