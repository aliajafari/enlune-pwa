import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { addDays, ApiError, toLocalDate, type CyclePrediction, type Period } from '@enlune/core';
import { renderApp, type TestApi } from '@/test/renderApp';
import { basisNote, dateRange, periodCountdown } from '@/routes/today/TodayPage';
import { swipeMonth } from '@/routes/calendar/PhaseCalendar';

const today = toLocalDate(new Date());
const start = addDays(today, -1); // cycle day 2
const periods: Period[] = [
  { startDate: start, endDate: addDays(start, 4), bleedingDays: 5, cycleLengthFromPrevious: null },
];
const prediction = {
  nextPeriod: { startDate: addDays(start, 28), endDate: addDays(start, 32) },
  cycleLength: { days: 28, sampleSize: 3 },
  periodLength: { days: 5, sampleSize: 3 },
  confidence: 'medium',
} as unknown as CyclePrediction;

function withCycle(api: TestApi) {
  api.cycle.periods = vi.fn(async () => periods);
  api.cycle.prediction = vi.fn(async () => prediction);
}

describe('Today', () => {
  it('formats the forecast lines', () => {
    expect(periodCountdown(0)).toBe('Expected today');
    expect(periodCountdown(1)).toBe('Expected tomorrow');
    expect(periodCountdown(5)).toBe('In 5 days');
    expect(periodCountdown(-3)).toBe('3 days late');
    expect(dateRange('2026-12-30', '2027-01-02')).toBe('Dec 30 – Jan 2');
    expect(basisNote(0)).toMatch(/typical 28-day cycle/);
    expect(basisNote(1)).toBe('Based on 1 logged cycle.');
  });

  it('asks for the first period before there is a cycle', async () => {
    renderApp('/', { signedIn: true });
    expect(await screen.findByText('Log your last period')).toBeInTheDocument();
  });

  it('shows the cycle ring, the next period and tips for the phase', async () => {
    renderApp('/', { signedIn: true, setup: withCycle });
    expect(
      await screen.findByRole('img', { name: 'Cycle day 2 of 28, Period' }),
    ).toBeInTheDocument();
    const next = screen.getByRole('region', { name: 'Next period' });
    expect(within(next).getByText('In 27 days')).toBeInTheDocument();
    expect(within(next).getByText('Medium confidence')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'For today' })).toBeInTheDocument();
    expect(screen.getByText('Rest and warmth')).toBeInTheDocument();
  });

  it('logs today’s bleeding', async () => {
    const { api } = renderApp('/', {
      signedIn: true,
      setup: (api) => {
        withCycle(api);
        api.cycle.upsertBleedingDay = vi.fn(async () => ({}) as never);
      },
    });
    await userEvent.click(await screen.findByRole('button', { name: 'Log period' }));
    const sheet = await screen.findByRole('dialog', { name: 'Period today?' });
    await userEvent.click(within(sheet).getByRole('radio', { name: 'Heavy' }));
    await userEvent.click(within(sheet).getByRole('button', { name: 'Save' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(api.cycle.upsertBleedingDay).toHaveBeenCalledWith(today, { level: 'heavy' });
  });

  it('saves how I feel on the free plan and points paid parts to Enlune Plus', async () => {
    const { api } = renderApp('/', {
      signedIn: true,
      setup: (api) => {
        api.dailyLogs.get = vi.fn(async () => {
          throw new ApiError({ status: 404, code: 'not_found', message: 'none' });
        });
        api.dailyLogs.upsert = vi.fn(async () => ({}) as never);
      },
    });
    await userEvent.click(await screen.findByRole('button', { name: 'How I feel today' }));
    const sheet = await screen.findByRole('dialog', { name: 'How I feel today' });
    await userEvent.click(await within(sheet).findByRole('checkbox', { name: 'Cramps' }));
    await userEvent.click(within(sheet).getByRole('checkbox', { name: 'Calm' }));
    await userEvent.click(within(sheet).getByRole('checkbox', { name: 'Nausea, Enlune Plus' }));
    expect(await screen.findByRole('dialog', { name: 'Part of Enlune Plus' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'OK' }));
    await userEvent.click(within(sheet).getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(api.dailyLogs.upsert).toHaveBeenCalledWith(today, {
        symptoms: ['cramps'],
        moods: ['calm'],
        painLevel: null,
        energyLevel: null,
        note: null,
      }),
    );
  });
});

describe('Calendar', () => {
  it('turns months on a long enough swipe only', () => {
    expect(swipeMonth(-80)).toBe(1);
    expect(swipeMonth(80)).toBe(-1);
    expect(swipeMonth(30)).toBe(0);
    expect(swipeMonth(-80, -1)).toBe(-1);
  });

  it('colours days by phase and describes the selected day', async () => {
    renderApp('/calendar', { signedIn: true, setup: withCycle });
    const card = await screen.findByRole('region', { name: 'Selected day' });
    expect(await within(card).findByText('Cycle day 2 · Today')).toBeInTheDocument();
    expect(within(card).getByText(/Menstrual phase/)).toBeInTheDocument();
    expect(screen.getByTestId('cycle-strip')).toHaveAccessibleName(/Cycle day 2 of 28/);

    const ovulation = addDays(start, 28 - 14);
    const label = new RegExp(`${Number(ovulation.slice(8))}, \\d{4}, Ovulation`);
    if (ovulation.slice(0, 7) !== today.slice(0, 7)) {
      await userEvent.click(screen.getByRole('button', { name: 'Next month' }));
    }
    await userEvent.click(await screen.findByRole('button', { name: label }));
    expect(await within(card).findByText(/Likely ovulation day/)).toBeInTheDocument();
    expect(within(card).getByRole('button', { name: 'Log period' })).toBeDisabled();

    await userEvent.click(screen.getByRole('button', { name: 'Jump to today' }));
    expect(await within(card).findByText('Cycle day 2 · Today')).toBeInTheDocument();
  });
});
