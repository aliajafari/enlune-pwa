import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { NotificationItem, Subscription } from '@enlune/core';
import { freePlan, renderApp } from '@/test/renderApp';
import { timeAgo } from '@/lib/inbox';

const plusWith = (features: string[]): Subscription => ({
  ...freePlan,
  active: true,
  plan: 'monthly',
  features,
});

const item = (over: Partial<NotificationItem>): NotificationItem => ({
  id: 'n1',
  category: 'partner_emotion_message',
  templateKey: 'love_you',
  referenceId: 'r1',
  deepLink: { destination: 'partner' },
  readAt: null,
  createdAt: new Date().toISOString(),
  ...over,
});

describe('notifications inbox', () => {
  it('shows the unread count on the Today bell and opens the inbox', async () => {
    const { router } = renderApp('/', {
      signedIn: true,
      setup: (api) => {
        api.notifications.unreadCount = vi.fn(async () => ({ unreadCount: 3 }));
        api.notifications.inbox = vi.fn(async () => ({ items: [item({})], nextCursor: null }));
      },
    });
    await userEvent.click(await screen.findByRole('button', { name: 'Notifications, 3 unread' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/inbox'));
    expect(
      await screen.findByRole('button', { name: /Your partner sent you love, Just now, unread/ }),
    ).toBeInTheDocument();
  });

  it('marks an item read and follows its link', async () => {
    const { api, router } = renderApp('/inbox', {
      signedIn: true,
      setup: (api) => {
        api.notifications.inbox = vi.fn(async () => ({
          items: [
            item({
              id: 'n2',
              category: 'consultation_lifecycle',
              templateKey: 'consultation_accepted',
              deepLink: { destination: 'consultation', consultationId: 'c9' },
            }),
          ],
          nextCursor: null,
        }));
        api.notifications.markRead = vi.fn(async () => ({ read: true as const }));
      },
    });
    await userEvent.click(
      await screen.findByRole('button', { name: /Your doctor accepted your request/ }),
    );
    expect(api.notifications.markRead).toHaveBeenCalledWith('n2');
    await waitFor(() => expect(router.state.location.pathname).toBe('/consultation/c9'));
  });

  it('marks everything read', async () => {
    const { api } = renderApp('/inbox', {
      signedIn: true,
      setup: (api) => {
        api.notifications.inbox = vi.fn(async () => ({ items: [item({})], nextCursor: null }));
        api.notifications.markAllRead = vi.fn(async () => ({ read: true as const }));
      },
    });
    await userEvent.click(await screen.findByRole('button', { name: 'Mark all as read' }));
    expect(api.notifications.markAllRead).toHaveBeenCalled();
  });

  it('says when there is nothing yet', async () => {
    renderApp('/inbox', {
      signedIn: true,
      setup: (api) => {
        api.notifications.inbox = vi.fn(async () => ({ items: [], nextCursor: null }));
      },
    });
    expect(await screen.findByText(/Nothing yet/)).toBeInTheDocument();
  });

  it('words times like the mobile app', () => {
    const now = new Date('2026-12-13T12:00:00Z');
    expect(timeAgo('2026-12-13T11:55:00Z', now)).toBe('5 min ago');
    expect(timeAgo('2026-12-13T09:00:00Z', now)).toBe('3 h ago');
    expect(timeAgo('2026-12-12T09:00:00Z', now)).toBe('Yesterday');
  });
});

describe('FAQ bot', () => {
  it('offers Enlune Plus on the free plan', async () => {
    renderApp('/faq', { signedIn: true });
    expect(await screen.findByRole('button', { name: 'Get Enlune Plus' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'FAQ bot', level: 2 })).toBeInTheDocument();
  });

  it('searches the answers with Plus', async () => {
    const { api } = renderApp('/faq', {
      signedIn: true,
      setup: (api) => {
        api.subscription.get = vi.fn(async () => plusWith(['faq_bot']));
        api.faq.search = vi.fn(async (q?: string) => ({
          items: q
            ? [
                {
                  id: 'f2',
                  category: 'Cycle',
                  question: 'Why is my period late?',
                  answer: 'Stress.',
                },
              ]
            : [{ id: 'f1', category: 'Basics', question: 'What is a cycle?', answer: 'Days.' }],
        }));
      },
    });
    expect(await screen.findByText('What is a cycle?')).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Ask a question'), 'late');
    await userEvent.click(screen.getByRole('button', { name: 'Search' }));
    expect(await screen.findByText('Why is my period late?')).toBeInTheDocument();
    expect(api.faq.search).toHaveBeenLastCalledWith('late');
  });
});

describe('suggestions for today', () => {
  it('offers Enlune Plus on the free plan', async () => {
    renderApp('/recommendations', { signedIn: true });
    expect(await screen.findByRole('button', { name: 'Get Enlune Plus' })).toBeInTheDocument();
  });

  it('lists the suggestions with their words', async () => {
    renderApp('/recommendations', {
      signedIn: true,
      setup: (api) => {
        api.subscription.get = vi.fn(async () => plusWith(['recommendations']));
        api.recommendations.forDate = vi.fn(async (date: string) => ({
          date,
          cyclePhase: 'menstrual' as const,
          recommendations: [
            { key: 'seed_warm_compress', type: 'lifestyle' as const, matchedReasons: [] },
            { key: 'new_rule_key', type: 'meal' as const, matchedReasons: [] },
          ],
          disclaimer: '',
        }));
      },
    });
    expect(await screen.findByText('Warmth for cramps')).toBeInTheDocument();
    expect(screen.getByText('New rule key')).toBeInTheDocument();
    expect(screen.getByText('Picked for your period days.')).toBeInTheDocument();
  });
});
