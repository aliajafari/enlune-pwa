import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { NotificationPreferences, Profile, Subscription } from '@enlune/core';
import { freePlan, renderApp, type TestApi } from '@/test/renderApp';
import { BillingCancelledError } from '@/lib/billing';

const rc = vi.hoisted(() => ({
  webPrices: vi.fn(),
  webPurchase: vi.fn(),
  webManagementUrl: vi.fn(),
}));
vi.mock('@/lib/revenueCatWeb', () => rc);

const profile = {
  accountId: 'a1',
  displayName: 'Mina',
  locale: 'en',
  timezone: 'Europe/Berlin',
  birthYear: 1996,
  birthDate: '1996-04-12',
  age: 30,
  usualCycleLengthDays: 28,
  usualPeriodLengthDays: 5,
  completedAt: '2026-01-01T00:00:00Z',
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
  avatarUrl: null,
} as Profile;

const prefs = {
  accountId: 'a1',
  enabled: true,
  emotionMessagesEnabled: true,
  periodRemindersEnabled: true,
  quietHoursStart: null,
  quietHoursEnd: null,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
} as NotificationPreferences;

const in30Days = new Date(Date.now() + 30 * 86_400_000).toISOString();

const plus = (overrides: Partial<Subscription>): Subscription => ({
  ...freePlan,
  active: true,
  plan: 'monthly',
  startedAt: new Date().toISOString(),
  expiresAt: in30Days,
  autoRenew: true,
  features: ['daily_log_details'],
  storeManaged: true,
  ...overrides,
});

function me(subscription: Subscription, more?: (api: TestApi) => void) {
  return renderApp('/me', {
    signedIn: true,
    setup: (api) => {
      api.me.profile = vi.fn(async () => profile);
      api.sessions.list = vi.fn(async () => ({ sessions: [] }));
      api.notifications.preferences = vi.fn(async () => prefs);
      api.subscription.get = vi.fn(async () => subscription);
      more?.(api);
    },
  });
}

async function openPlus() {
  await userEvent.click(await screen.findByRole('button', { name: 'Get Enlune Plus' }));
  return screen.findByRole('dialog', { name: 'Enlune Plus' });
}

beforeEach(() => {
  rc.webPrices.mockResolvedValue({ monthly: '$4.99', yearly: '$39.99' });
  rc.webPurchase.mockResolvedValue(undefined);
});
afterEach(() => vi.clearAllMocks());

describe('Enlune Plus on the web', () => {
  it('points to the mobile app while the web cannot sell', async () => {
    me({ ...freePlan, webBillingApiKey: null });
    const sheet = await openPlus();
    expect(within(sheet).getByText(/Start Enlune Plus in the Enlune app/)).toBeInTheDocument();
    expect(within(sheet).queryByRole('radiogroup', { name: 'Plan' })).not.toBeInTheDocument();
    await userEvent.click(within(sheet).getByRole('button', { name: 'OK' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('buys a plan through the web checkout and syncs it', async () => {
    const { api } = me(
      { ...freePlan, webBillingApiKey: 'rcb_test', trialEligible: false },
      (api) => {
        api.subscription.sync = vi.fn(async () => plus({ source: 'web', plan: 'yearly' }));
      },
    );
    const sheet = await openPlus();
    expect(await within(sheet).findByText('$39.99 / year')).toBeInTheDocument();
    expect(within(sheet).getByText('$4.99 / month')).toBeInTheDocument();
    expect(within(sheet).getByRole('radio', { name: /Yearly/ })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await userEvent.click(within(sheet).getByRole('button', { name: 'Continue' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(rc.webPurchase).toHaveBeenCalledWith('rcb_test', 'a1', 'yearly', 'mina@example.com');
    expect(api.subscription.sync).toHaveBeenCalled();
    expect(await screen.findByText('Enlune Plus')).toBeInTheDocument();
  });

  it('shows nothing when the checkout is closed', async () => {
    rc.webPurchase.mockRejectedValue(new BillingCancelledError());
    const { api } = me({ ...freePlan, webBillingApiKey: 'rcb_test' }, (api) => {
      api.subscription.sync = vi.fn();
    });
    const sheet = await openPlus();
    await within(sheet).findByText('$39.99 / year');
    await userEvent.click(within(sheet).getByRole('radio', { name: /Monthly/ }));
    await userEvent.click(within(sheet).getByRole('button', { name: 'Continue' }));
    await waitFor(() => expect(rc.webPurchase).toHaveBeenCalled());
    expect(rc.webPurchase.mock.calls[0]?.[2]).toBe('monthly');
    expect(within(sheet).queryByRole('alert')).not.toBeInTheDocument();
    expect(api.subscription.sync).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog', { name: 'Enlune Plus' })).toBeInTheDocument();
  });

  it('starts the free trial with the test purchase on staging', async () => {
    const { api } = me({ ...freePlan, simulationAvailable: true, trialEligible: true }, (api) => {
      api.subscription.startTrial = vi.fn(async () =>
        plus({
          source: 'simulated',
          plan: 'yearly',
          trialing: true,
          trialEndsAt: in30Days,
          storeManaged: false,
        }),
      );
    });
    const sheet = await openPlus();
    expect(within(sheet).getAllByText('Test purchase (staging)')).toHaveLength(2);
    await userEvent.click(within(sheet).getByRole('button', { name: 'Start 3-day free trial' }));
    await waitFor(() => expect(api.subscription.startTrial).toHaveBeenCalledWith('yearly'));
    expect(await screen.findByText('Enlune Plus · Free trial')).toBeInTheDocument();
    expect(rc.webPrices).not.toHaveBeenCalled();
  });

  it('opens the customer portal for a web plan', async () => {
    rc.webManagementUrl.mockResolvedValue('https://billing.example/portal');
    const tab = { opener: {}, location: { href: '' }, close: vi.fn() };
    const open = vi.spyOn(window, 'open').mockReturnValue(tab as unknown as Window);
    me(plus({ source: 'web', webBillingApiKey: 'rcb_test' }));
    await userEvent.click(await screen.findByRole('button', { name: 'Manage subscription' }));
    await waitFor(() => expect(tab.location.href).toBe('https://billing.example/portal'));
    expect(rc.webManagementUrl).toHaveBeenCalledWith('rcb_test', 'a1');
    open.mockRestore();
  });

  it('sends App Store plans to the App Store', async () => {
    me(plus({ source: 'app_store' }));
    expect(
      await screen.findByText('Change or cancel it in the App Store, where you started it.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Manage subscription' })).not.toBeInTheDocument();
  });
});
