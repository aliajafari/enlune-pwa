import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import {
  ApiError,
  type ActiveSession,
  type CycleHistory,
  type NotificationPreferences,
  type Profile,
} from '@enlune/core';
import { renderApp, type TestApi } from '@/test/renderApp';
import { profileChanges } from '@/routes/me/EditProfilePage';
import { deleteErrorMessage } from '@/routes/me/DeleteAccountSheet';
import { formatClock, shiftTime } from '@/routes/me/format';
import { barShares, formatRange } from '@/routes/history/format';

const profile: Profile = {
  accountId: 'a',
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
};

const sessions: ActiveSession[] = [
  {
    id: 'other',
    current: false,
    deviceName: 'Pixel 8 · Android 15',
    active: true,
    createdAt: '2026-11-01T10:00:00Z',
    lastUsedAt: '2026-12-01T10:00:00Z',
    expiresAt: '2027-01-01T00:00:00Z',
    revokedAt: null,
  },
  {
    id: 'this',
    current: true,
    active: true,
    createdAt: '2026-12-05T08:00:00Z',
    lastUsedAt: '2026-12-05T08:00:00Z',
    expiresAt: '2027-01-05T00:00:00Z',
    revokedAt: null,
  },
];

const prefs: NotificationPreferences = {
  accountId: 'a',
  enabled: true,
  emotionMessagesEnabled: true,
  periodRemindersEnabled: true,
  quietHoursStart: null,
  quietHoursEnd: null,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

function account(api: TestApi) {
  api.me.profile = vi.fn(async () => profile);
  api.sessions.list = vi.fn(async () => ({ sessions }));
  api.notifications.preferences = vi.fn(async () => prefs);
}

describe('Me helpers', () => {
  it('sends only the profile fields that changed', () => {
    const draft = {
      displayName: ' Mina ',
      birthDate: '1996-04-12',
      usualCycleLengthDays: 30,
      usualPeriodLengthDays: 5,
      timezone: 'Europe/Berlin',
    };
    expect(profileChanges(profile, draft)).toEqual({ usualCycleLengthDays: 30 });
    expect(profileChanges(profile, { ...draft, displayName: '' })).toEqual({
      displayName: null,
      usualCycleLengthDays: 30,
    });
  });

  it('formats times, ranges and bars', () => {
    expect(shiftTime('23:30', 30)).toBe('00:00');
    expect(shiftTime('00:00', -30)).toBe('23:30');
    expect(formatClock('22:30')).toBe('10:30 PM');
    expect(formatClock('00:00')).toBe('12:00 AM');
    expect(formatRange('2025-12-30', '2026-01-03')).toBe('Dec 30, 2025 – Jan 3, 2026');
    expect(formatRange('2026-09-22', '2026-09-26')).toBe('Sep 22 – Sep 26');
    expect(barShares(5, 28)).toEqual({ cycle: 0.7, period: 0.125 });
    expect(barShares(5, 60).cycle).toBe(1);
  });

  it('words delete errors', () => {
    expect(deleteErrorMessage(new ApiError({ status: 403, code: 'forbidden', message: 'x' }))).toBe(
      'That password is not right.',
    );
  });
});

describe('Me', () => {
  it('shows the profile, cycle basics, plan and settings', async () => {
    renderApp('/me', { signedIn: true, setup: account });
    expect(await screen.findByRole('heading', { name: 'Mina' })).toBeInTheDocument();
    expect(screen.getByText('mina@example.com')).toBeInTheDocument();
    expect(await screen.findByRole('img', { name: 'Age: 30 years' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Cycle: 28 days' })).toBeInTheDocument();
    expect(await screen.findByText('Free plan')).toBeInTheDocument();
    expect(screen.getByRole('radiogroup', { name: 'Appearance' })).toBeInTheDocument();
    expect(
      await screen.findByRole('button', { name: /Signed-in devices\s*2/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Reminders and quiet hours\s*On/ }),
    ).toBeInTheDocument();
  });

  it('edits the cycle length and goes back to Me', async () => {
    const user = userEvent.setup();
    const { api, router } = renderApp('/me/edit', {
      signedIn: true,
      setup: (api) => {
        account(api);
        api.me.updateProfile = vi.fn(async (body) => ({ ...profile, ...body }) as Profile);
      },
    });
    await user.click(await screen.findByRole('button', { name: 'Increase cycle length' }));
    await user.click(screen.getByRole('button', { name: 'Save' }));
    await waitFor(() =>
      expect(api.me.updateProfile).toHaveBeenCalledWith({ usualCycleLengthDays: 29 }),
    );
    await waitFor(() => expect(router.state.location.pathname).toBe('/me'));
  });

  it('signs out another device', async () => {
    const user = userEvent.setup();
    const { api } = renderApp('/me/devices', {
      signedIn: true,
      setup: (api) => {
        account(api);
        api.sessions.revoke = vi.fn(async () => undefined);
      },
    });
    const other = await screen.findByRole('region', { name: 'Pixel 8 · Android 15' });
    expect(screen.getByRole('region', { name: 'This device' })).toBeInTheDocument();
    await user.click(within(other).getByRole('button', { name: 'Sign out this device' }));
    await waitFor(() => expect(api.sessions.revoke).toHaveBeenCalledWith('other'));
  });

  it('turns on quiet hours and moves them', async () => {
    const user = userEvent.setup();
    const { api } = renderApp('/me/notifications', {
      signedIn: true,
      setup: (api) => {
        account(api);
        let current = prefs;
        api.notifications.updatePreferences = vi.fn(async (body) => {
          current = { ...current, ...body };
          return current;
        });
      },
    });
    await user.click(await screen.findByRole('switch', { name: 'Quiet hours' }));
    expect(api.notifications.updatePreferences).toHaveBeenCalledWith({
      quietHoursStart: '22:00',
      quietHoursEnd: '07:00',
    });
    await user.click(await screen.findByRole('button', { name: 'From later' }));
    expect(api.notifications.updatePreferences).toHaveBeenLastCalledWith({
      quietHoursStart: '22:30',
    });
  });

  it('shows the latest cycles and the Plus offer on the free plan', async () => {
    const history: CycleHistory = {
      cycles: [
        {
          startDate: '2026-11-26',
          endDate: '2026-11-30',
          periodLengthDays: 5,
          cycleLengthDays: null,
        },
        {
          startDate: '2026-10-29',
          endDate: '2026-11-02',
          periodLengthDays: 5,
          cycleLengthDays: 28,
        },
      ],
      totalCount: 4,
      limited: true,
      stats: null,
    };
    renderApp('/history', {
      signedIn: true,
      setup: (api) => {
        api.cycle.history = vi.fn(async () => history);
      },
    });
    expect(await screen.findByText('See your averages')).toBeInTheDocument();
    expect(
      screen.getByRole('region', { name: 'Oct 29 – Nov 2, period 5 days, cycle 28 days' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Current cycle')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Unlock 2 older cycles' })).toBeInTheDocument();
  });

  it('withdraws consent and lands on the consent screen', async () => {
    const user = userEvent.setup();
    const { api, router } = renderApp('/me', {
      signedIn: true,
      setup: (api) => {
        account(api);
        api.me.withdrawHealthDataConsent = vi.fn(async () => ({
          currentVersion: 'v1',
          acceptedVersion: null,
          acceptedAt: null,
          withdrawnAt: '2026-12-05T08:00:00Z',
          required: true,
        }));
      },
    });
    await user.click(await screen.findByRole('button', { name: 'Withdraw health-data consent' }));
    const sheet = await screen.findByRole('dialog', { name: 'Withdraw your consent?' });
    await user.click(within(sheet).getByRole('button', { name: 'Withdraw consent' }));
    expect(api.me.withdrawHealthDataConsent).toHaveBeenCalled();
    await waitFor(() => expect(router.state.location.pathname).toBe('/consent'));
  });

  it('deletes the account after DELETE and the password', async () => {
    const user = userEvent.setup();
    const { api, router } = renderApp('/me', {
      signedIn: true,
      setup: (api) => {
        account(api);
        api.me.deleteAccount = vi.fn(async () => undefined);
      },
    });
    await user.click(await screen.findByRole('button', { name: 'Delete account' }));
    const sheet = await screen.findByRole('dialog', { name: 'Delete your account?' });
    const submit = within(sheet).getByRole('button', { name: 'Delete account' });
    expect(submit).toBeDisabled();
    await user.type(within(sheet).getByLabelText('Type DELETE to confirm'), 'delete');
    await user.type(within(sheet).getByLabelText('Your password'), 'secret-password');
    await user.click(submit);
    await waitFor(() =>
      expect(api.me.deleteAccount).toHaveBeenCalledWith({ password: 'secret-password' }),
    );
    await waitFor(() => expect(router.state.location.pathname).toBe('/sign-in'));
  });
});
