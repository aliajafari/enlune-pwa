import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  buildCycles,
  isApiError,
  type BleedingLevel,
  type LocalDate,
  type UpsertDailyLogRequest,
} from '@enlune/core';
import { useSession } from './session';

export const periodsKey = ['cycle', 'periods'] as const;
export const predictionKey = ['cycle', 'prediction'] as const;
export const calendarKey = (from: LocalDate, to: LocalDate) =>
  ['daily-logs', 'calendar', from, to] as const;
export const dailyLogKey = (date: LocalDate) => ['daily-logs', 'day', date] as const;
export const subscriptionKey = ['me', 'subscription'] as const;

/** Resolves to `null` instead of throwing when the backend answers 404 ("nothing there yet"). */
async function orNull<T>(request: Promise<T>): Promise<T | null> {
  try {
    return await request;
  } catch (error) {
    if (isApiError(error) && error.status === 404) return null;
    throw error;
  }
}

export function usePeriods() {
  const { api, signedIn } = useSession();
  return useQuery({ queryKey: periodsKey, queryFn: () => api.cycle.periods(), enabled: signedIn });
}

/** `null` data means no period is logged yet. */
export function usePrediction() {
  const { api, signedIn } = useSession();
  return useQuery({
    queryKey: predictionKey,
    queryFn: () => orNull(api.cycle.prediction()),
    enabled: signedIn,
  });
}

export function useCalendarSummary(from: LocalDate, to: LocalDate) {
  const { api, signedIn } = useSession();
  return useQuery({
    queryKey: calendarKey(from, to),
    queryFn: () => api.dailyLogs.calendar(from, to),
    enabled: signedIn,
  });
}

/** `null` data means the day has no log. */
export function useDailyLog(date: LocalDate, enabled = true) {
  const { api, signedIn } = useSession();
  return useQuery({
    queryKey: dailyLogKey(date),
    queryFn: () => orNull(api.dailyLogs.get(date)),
    enabled: signedIn && enabled,
  });
}

/** GET /v1/me/subscription: paid features the account has. */
export function useHasFeature(feature: string) {
  const { api, signedIn } = useSession();
  const sub = useQuery({
    queryKey: subscriptionKey,
    queryFn: () => api.subscription.get(),
    enabled: signedIn,
    staleTime: 30_000,
  });
  return { loading: sub.isLoading, has: sub.data?.features.includes(feature) ?? false };
}

/** Periods + prediction + the cycle spans Today and the calendar colour from. */
export function usePhaseData() {
  const periods = usePeriods();
  const prediction = usePrediction();
  const cycles = useMemo(
    () => buildCycles(periods.data ?? [], prediction.data ?? null),
    [periods.data, prediction.data],
  );
  return {
    periods: periods.data ?? [],
    prediction: prediction.data ?? null,
    cycles,
    isLoading: periods.isLoading || prediction.isLoading,
    isError: periods.isError || prediction.isError,
    refetch: () => Promise.all([periods.refetch(), prediction.refetch()]),
  };
}

/** Logging or removing bleeding changes periods, the prediction and the calendar. */
export function useBleedingMutations() {
  const { api } = useSession();
  const client = useQueryClient();
  const refresh = () =>
    Promise.all([
      client.invalidateQueries({ queryKey: ['cycle'] }),
      client.invalidateQueries({ queryKey: ['daily-logs', 'calendar'] }),
    ]);
  const save = useMutation({
    mutationFn: (input: { date: LocalDate; level: BleedingLevel }) =>
      api.cycle.upsertBleedingDay(input.date, { level: input.level }),
    onSuccess: refresh,
  });
  const remove = useMutation({
    mutationFn: (date: LocalDate) => api.cycle.deleteBleedingDay(date),
    onSuccess: refresh,
  });
  return { save, remove };
}

export function useDailyLogMutations() {
  const { api } = useSession();
  const client = useQueryClient();
  const refresh = (date: LocalDate) =>
    Promise.all([
      client.invalidateQueries({ queryKey: dailyLogKey(date) }),
      client.invalidateQueries({ queryKey: ['daily-logs', 'calendar'] }),
    ]);
  const save = useMutation({
    mutationFn: (input: { date: LocalDate; body: UpsertDailyLogRequest }) =>
      api.dailyLogs.upsert(input.date, input.body),
    onSuccess: (_, input) => refresh(input.date),
  });
  const remove = useMutation({
    mutationFn: (date: LocalDate) => api.dailyLogs.remove(date),
    onSuccess: (_, date) => refresh(date),
  });
  return { save, remove };
}
