import { render } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { vi } from 'vitest';
import {
  ApiError,
  createApiClient,
  createEndpoints,
  createMemoryStorage,
  type MeContext,
  type Subscription,
} from '@enlune/core';
import { Providers, routes } from '@/App';

export const tokens = {
  session: { id: 's1', expiresAt: '2030-01-01T00:00:00Z' },
  accessToken: 'access',
  accessTokenExpiresAt: '2030-01-01T00:00:00Z',
  refreshTokenExpiresAt: '2030-01-01T00:00:00Z',
};

export function meContext(overrides: { onboardingCompleted?: boolean; doctor?: boolean } = {}) {
  return {
    account: {
      id: 'a1',
      authenticated: true,
      active: true,
      status: 'active',
      email: 'mina@example.com',
    },
    profile: { displayName: 'Mina', onboardingCompleted: overrides.onboardingCompleted ?? true },
    doctor: { canEnterDoctorExperience: overrides.doctor ?? false },
  } as unknown as MeContext;
}

export const freePlan: Subscription = {
  active: false,
  plan: null,
  source: null,
  startedAt: null,
  expiresAt: null,
  autoRenew: false,
  features: [],
  doctorVisitDiscountPercent: 0,
  simulationAvailable: false,
};

export const consentGiven = {
  currentVersion: 'v1',
  acceptedVersion: 'v1',
  acceptedAt: '2026-01-01T00:00:00Z',
  withdrawnAt: null,
  required: false,
};

/**
 * Real routes and gate over a fake API. `signedIn` restores a session on start (as the refresh
 * cookie would). Endpoints not passed in `setup` throw, so a test only sees calls it expects.
 */
export type TestApi = ReturnType<typeof createEndpoints>;

export function renderApp(
  url: string,
  {
    signedIn = false,
    setup,
  }: { signedIn?: boolean; setup?: (api: ReturnType<typeof createEndpoints>) => void } = {},
) {
  const client = createApiClient({
    baseUrl: '/api',
    storage: createMemoryStorage(),
    fetch: vi.fn(async () => {
      throw new Error('Unexpected network call in a test');
    }) as unknown as typeof fetch,
  });
  if (signedIn) {
    client.restoreSession = vi.fn(async () => {
      await client.setSession(tokens);
      return true;
    });
  }
  const api = createEndpoints(client);
  // The cycle screens' data: nothing logged yet, free plan.
  api.cycle.periods = vi.fn(async () => []);
  api.cycle.prediction = vi.fn(async () => {
    throw new ApiError({ status: 404, code: 'not_found', message: 'none' });
  });
  api.dailyLogs.calendar = vi.fn(async (from: string, to: string) => ({ from, to, days: [] }));
  api.subscription.get = vi.fn(async () => ({ ...freePlan }));
  if (signedIn) {
    api.me.context = vi.fn(async () => meContext());
    api.me.healthDataConsent = vi.fn(async () => consentGiven);
    api.notifications.unreadCount = vi.fn(async () => ({ unreadCount: 0 }));
  }
  setup?.(api);
  const router = createMemoryRouter(routes, { initialEntries: [url] });
  render(
    <Providers services={{ client, api }}>
      <RouterProvider router={router} />
    </Providers>,
  );
  return { api, client, router };
}
