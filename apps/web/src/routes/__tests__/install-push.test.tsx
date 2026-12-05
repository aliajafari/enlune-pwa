import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { NotificationItem } from '@enlune/core';
import { renderApp } from '@/test/renderApp';
import { notificationPath } from '@/routes/notifications/OpenNotificationPage';

const item = (over: Partial<NotificationItem>): NotificationItem => ({
  id: 'n1',
  category: 'consultation_chat',
  templateKey: 'consultation_message_received',
  referenceId: 'ref-1',
  deepLink: { destination: 'consultation', consultationId: 'c1' },
  readAt: null,
  createdAt: '2026-12-05T10:00:00Z',
  ...over,
});

afterEach(() => vi.restoreAllMocks());

describe('Notification taps', () => {
  it('maps deep links to screens', () => {
    expect(notificationPath(item({}))).toBe('/consultation/c1');
    expect(notificationPath(item({ deepLink: { destination: 'partner' } }))).toBe('/partner');
    expect(notificationPath(item({ deepLink: { destination: 'today' } }))).toBe('/');
    expect(notificationPath(undefined)).toBe('/');
  });

  it('opens the screen of the tapped notification and marks it read', async () => {
    const { api, router } = renderApp('/open-notification?ref=ref-1', {
      signedIn: true,
      setup: (api) => {
        api.notifications.inbox = vi.fn(async () => ({
          items: [item({ id: 'n0', referenceId: 'other' }), item({})],
          nextCursor: null,
        }));
        api.notifications.markRead = vi.fn(async () => ({ read: true as const }));
        api.consultations.get = vi.fn(() => new Promise<never>(() => {}));
      },
    });
    await waitFor(() => expect(router.state.location.pathname).toBe('/consultation/c1'));
    expect(api.notifications.markRead).toHaveBeenCalledWith('n1');
  });

  it('falls back to Today when the item is gone', async () => {
    const { router } = renderApp('/open-notification?ref=missing', {
      signedIn: true,
      setup: (api) => {
        api.notifications.inbox = vi.fn(async () => ({ items: [], nextCursor: null }));
      },
    });
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
  });
});

describe('Browser notifications switch', () => {
  it('explains when this browser cannot get notifications', async () => {
    renderApp('/me/notifications', {
      signedIn: true,
      setup: (api) => {
        api.notifications.preferences = vi.fn(async () => ({
          accountId: 'a1',
          enabled: true,
          emotionMessagesEnabled: true,
          periodRemindersEnabled: true,
          quietHoursStart: null,
          quietHoursEnd: null,
          createdAt: '2026-01-01T00:00:00Z',
          updatedAt: '2026-01-01T00:00:00Z',
        }));
      },
    });
    const card = await screen.findByRole('region', { name: 'This browser' });
    expect(
      within(card).getByRole('switch', { name: 'Notifications in this browser' }),
    ).toBeDisabled();
    expect(
      within(card).getByText("This browser can't show notifications from Enlune."),
    ).toBeInTheDocument();
  });
});

describe('Install card', () => {
  it('shows the Home Screen steps on iPhone Safari', async () => {
    const user = userEvent.setup();
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
    );
    renderApp('/me', {
      signedIn: true,
      setup: (api) => {
        api.me.profile = vi.fn(() => new Promise<never>(() => {}));
        api.notifications.preferences = vi.fn(() => new Promise<never>(() => {}));
        api.sessions.list = vi.fn(() => new Promise<never>(() => {}));
      },
    });
    const card = await screen.findByRole('region', { name: 'Install Enlune' });
    await user.click(within(card).getByRole('button', { name: 'Install' }));
    const sheet = await screen.findByRole('dialog', { name: 'Add Enlune to your Home Screen' });
    expect(within(sheet).getByText('Add to Home Screen')).toBeInTheDocument();
  });

  it('is hidden in a desktop browser without an install prompt', async () => {
    renderApp('/me', {
      signedIn: true,
      setup: (api) => {
        api.me.profile = vi.fn(() => new Promise<never>(() => {}));
        api.notifications.preferences = vi.fn(() => new Promise<never>(() => {}));
        api.sessions.list = vi.fn(() => new Promise<never>(() => {}));
      },
    });
    expect(await screen.findByRole('heading', { name: 'Mina' })).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Install Enlune' })).not.toBeInTheDocument();
  });
});
