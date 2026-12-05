import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import {
  addDays,
  ApiError,
  toLocalDate,
  type EmotionMessage,
  type PartnerDashboard,
  type PartnerInvitation,
  type PartnerLink,
} from '@enlune/core';
import { freePlan, renderApp, type TestApi } from '@/test/renderApp';
import { dayRange, inviteErrorMessage } from '@/routes/partner/copy';

const today = toLocalDate(new Date());
const plus = { ...freePlan, active: true, features: ['partner'] };

const ownerLink: PartnerLink = {
  id: 'l1',
  userAccountId: 'a1',
  partnerAccountId: 'p1',
  perspective: 'user',
  permissions: ['cycle_summary', 'prediction_summary'],
  createdAt: '2026-11-01T00:00:00Z',
  updatedAt: '2026-11-01T00:00:00Z',
  partnerDisplayName: 'Sam',
};

const feeling = (over: Partial<EmotionMessage>): EmotionMessage => ({
  id: 'm1',
  linkId: 'l1',
  senderAccountId: 'p1',
  recipientAccountId: 'a1',
  key: 'love_you',
  createdAt: new Date().toISOString(),
  readAt: null,
  ...over,
});

function noLink(api: TestApi) {
  api.partner.activeLink = vi.fn(async () => ({ link: null }));
  api.partner.invitations = vi.fn(async () => []);
}

describe('Partner helpers', () => {
  it('words invite errors and date ranges', () => {
    expect(inviteErrorMessage(new ApiError({ status: 409, code: 'conflict', message: 'x' }))).toBe(
      'One of you already has a partner or a pending invite.',
    );
    expect(
      inviteErrorMessage(new ApiError({ status: 403, code: 'forbidden', message: 'x' })),
    ).toMatch(/couldn't invite this email/);
    expect(dayRange('2026-10-21', '2026-10-25')).toBe('Oct 21 – Oct 25');
    expect(dayRange('2026-10-21', '2026-10-21')).toBe('Oct 21');
  });
});

describe('Partner', () => {
  it('offers Enlune Plus to an owner without it', async () => {
    renderApp('/partner', { signedIn: true, setup: noLink });
    expect(
      await screen.findByRole('region', { name: 'Partner is part of Enlune Plus' }),
    ).toBeInTheDocument();
  });

  it('invites a partner by email with the chosen permissions', async () => {
    const user = userEvent.setup();
    const { api } = renderApp('/partner', {
      signedIn: true,
      setup: (api) => {
        noLink(api);
        api.subscription.get = vi.fn(async () => plus);
        api.partner.invite = vi.fn(async () => ({}) as never);
      },
    });
    const email = await screen.findByLabelText("Partner's email");
    await user.click(screen.getByRole('button', { name: 'Send invite' }));
    expect(screen.getByText('Enter your partner’s email.')).toBeInTheDocument();
    await user.type(email, 'Sam@Example.com');
    await user.click(screen.getByRole('checkbox', { name: 'Daily status' }));
    await user.click(screen.getByRole('button', { name: 'Send invite' }));
    await waitFor(() =>
      expect(api.partner.invite).toHaveBeenCalledWith({
        targetIdentity: 'sam@example.com',
        permissions: ['cycle_summary', 'prediction_summary', 'daily_status'],
      }),
    );
  });

  it('accepts a received invitation without Enlune Plus', async () => {
    const user = userEvent.setup();
    const invitation: PartnerInvitation = {
      id: 'i1',
      userAccountId: 'o1',
      targetAccountId: 'a1',
      permissions: ['prediction_summary'],
      status: 'pending',
      expiresAt: addDays(today, 5) + 'T00:00:00Z',
      respondedAt: null,
      createdAt: '2026-12-01T00:00:00Z',
      updatedAt: '2026-12-01T00:00:00Z',
      senderDisplayName: 'Lea',
    };
    const { api } = renderApp('/partner', {
      signedIn: true,
      setup: (api) => {
        api.partner.activeLink = vi.fn(async () => ({ link: null }));
        api.partner.invitations = vi.fn(async () => [invitation]);
        api.partner.accept = vi.fn(async () => ({}));
      },
    });
    expect(await screen.findByRole('heading', { name: 'Lea invited you' })).toBeInTheDocument();
    const shared = screen.getByRole('list', { name: 'Shared with you' });
    expect(within(shared).getByText('Next period prediction')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Accept invitation' }));
    await waitFor(() => expect(api.partner.accept).toHaveBeenCalledWith('i1'));
  });

  it('shows feelings, marks them read and sends one', async () => {
    const user = userEvent.setup();
    const { api } = renderApp('/partner', {
      signedIn: true,
      setup: (api) => {
        api.subscription.get = vi.fn(async () => plus);
        api.partner.activeLink = vi.fn(async () => ({ link: ownerLink }));
        api.partner.messages = vi.fn(async () => ({
          items: [feeling({})],
          nextCursor: null,
        }));
        api.partner.markRead = vi.fn(async () => ({}));
        api.partner.send = vi.fn(async () => feeling({ id: 'm2', senderAccountId: 'a1' }));
      },
    });
    expect(await screen.findByRole('heading', { name: 'Sam' })).toBeInTheDocument();
    expect(screen.getByText('Sees 2 of 3 things you share')).toBeInTheDocument();
    expect(await screen.findByRole('img', { name: /^Love you\. Sam · / })).toBeInTheDocument();
    await waitFor(() => expect(api.partner.markRead).toHaveBeenCalledWith('l1'));
    await user.click(screen.getByRole('button', { name: 'Send Miss you' }));
    await waitFor(() => expect(api.partner.send).toHaveBeenCalledWith('l1', 'miss_you'));
  });

  it('changes what the partner sees and unlinks after a second tap', async () => {
    const user = userEvent.setup();
    const { api } = renderApp('/partner', {
      signedIn: true,
      setup: (api) => {
        api.subscription.get = vi.fn(async () => plus);
        api.partner.activeLink = vi.fn(async () => ({ link: ownerLink }));
        api.partner.messages = vi.fn(async () => ({ items: [], nextCursor: null }));
        api.partner.updatePermissions = vi.fn(async () => ownerLink);
        api.partner.unlink = vi.fn(async () => undefined);
      },
    });
    await user.click(await screen.findByRole('button', { name: 'Sharing settings' }));
    const sheet = await screen.findByRole('dialog', { name: 'What Sam can see' });
    await user.click(within(sheet).getByRole('checkbox', { name: 'Cycle summary' }));
    await user.click(within(sheet).getByRole('button', { name: 'Done' }));
    await waitFor(() =>
      expect(api.partner.updatePermissions).toHaveBeenCalledWith('l1', ['prediction_summary']),
    );
    await user.click(await screen.findByRole('button', { name: 'Sharing settings' }));
    const again = await screen.findByRole('dialog', { name: 'What Sam can see' });
    await user.click(within(again).getByRole('button', { name: 'Unlink partner' }));
    await user.click(within(again).getByRole('button', { name: 'Yes, unlink Sam' }));
    await waitFor(() => expect(api.partner.unlink).toHaveBeenCalledWith('l1'));
  });

  it('shows the partner side for free with what is shared today', async () => {
    const link: PartnerLink = { ...ownerLink, perspective: 'partner', userDisplayName: 'Mia' };
    const dashboard = {
      link,
      predictionSummary: {
        nextPeriod: { startDate: addDays(today, 3), endDate: addDays(today, 7) },
        confidence: 'medium',
      },
      dailyStatus: {
        localDate: today,
        hasLog: true,
        symptomCount: 2,
        moodCount: 1,
        painLevel: 4,
        energyLevel: null,
      },
    } as unknown as PartnerDashboard;
    renderApp('/partner', {
      signedIn: true,
      setup: (api) => {
        api.partner.activeLink = vi.fn(async () => ({ link }));
        api.partner.dashboard = vi.fn(async () => dashboard);
        api.partner.messages = vi.fn(async () => ({ items: [], nextCursor: null }));
      },
    });
    expect(await screen.findByRole('heading', { name: 'Supporting Mia' })).toBeInTheDocument();
    const next = await screen.findByRole('region', { name: 'Next period' });
    expect(within(next).getByText('In 3 days')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Pain: 4 / 10' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Energy: not logged' })).toBeInTheDocument();
  });

  it('says sharing is paused when the owner’s plan ended', async () => {
    const link: PartnerLink = { ...ownerLink, perspective: 'partner', userDisplayName: 'Mia' };
    renderApp('/partner', {
      signedIn: true,
      setup: (api) => {
        api.partner.activeLink = vi.fn(async () => ({ link }));
        api.partner.dashboard = vi.fn(async () => {
          throw new ApiError({ status: 402, code: 'unknown', message: 'payment_required' });
        });
        api.partner.messages = vi.fn(async () => ({ items: [], nextCursor: null }));
      },
    });
    expect(await screen.findByText('Sharing is paused')).toBeInTheDocument();
  });
});
