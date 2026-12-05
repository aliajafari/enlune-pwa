import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  ApiError,
  type Consultation,
  type ConsultationMessage,
  type DoctorSummary,
  type OwnDoctorProfile,
} from '@enlune/core';
import { consentGiven, meContext, renderApp, type TestApi } from '@/test/renderApp';
import {
  formatCountdown,
  initialOf,
  requestErrorMessage,
  uploadErrorMessage,
} from '@/routes/doctor/format';

const doctor: DoctorSummary = {
  id: 'd1',
  displayName: 'Dr. Sara Ahmadi',
  specialty: 'Gynecologist',
  bio: 'Ten years of women’s health.',
  rating: { count: 2, average: 4.5 },
};
const other: DoctorSummary = {
  id: 'd2',
  displayName: 'Dr. Leo Park',
  specialty: 'Endocrinologist',
};

const consultation = (over: Partial<Consultation> = {}): Consultation => ({
  id: 'c1',
  doctor: { id: 'd1', displayName: doctor.displayName },
  viewerRole: 'user',
  status: 'accepted',
  acceptedAt: '2026-12-01T10:00:00Z',
  rejectedAt: null,
  cancelledAt: null,
  closedAt: null,
  closedBy: null,
  createdAt: '2026-12-01T09:00:00Z',
  updatedAt: '2026-12-01T10:00:00Z',
  ...over,
});

const message = (over: Partial<ConsultationMessage>): ConsultationMessage => ({
  id: 'm1',
  consultationId: 'c1',
  senderRole: 'doctor',
  text: 'Hello, how can I help?',
  attachments: [],
  createdAt: new Date().toISOString(),
  readAt: null,
  ...over,
});

const ownProfile: OwnDoctorProfile = {
  id: 'd1',
  displayName: 'Dr. Sara Ahmadi',
  status: 'verified',
  verifiedAt: '2026-01-01T00:00:00Z',
  specialty: 'Gynecologist',
  bio: null,
  rating: { count: 0, average: null },
};

function directory(api: TestApi, mine: Consultation[] = []) {
  api.doctors.list = vi.fn(async () => [doctor, other]);
  api.consultations.mine = vi.fn(async () => mine);
}

function chat(api: TestApi, c: Consultation, items: ConsultationMessage[] = []) {
  api.consultations.get = vi.fn(async () => c);
  api.consultations.messages = vi.fn(async () => ({ items, nextCursor: null }));
  api.consultations.markRead = vi.fn(async () => undefined);
}

function asDoctor(api: TestApi, inbox: Consultation[] = []) {
  api.me.context = vi.fn(async () => meContext({ doctor: true }));
  api.consultations.inbox = vi.fn(async () => inbox);
  api.doctors.mine = vi.fn(async () => ownProfile);
  api.reviews.forDoctor = vi.fn(async () => ({
    summary: { count: 0, average: null },
    items: [],
    nextBefore: null,
  }));
}

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe('Doctor helpers', () => {
  it('words errors, initials and the countdown', () => {
    expect(initialOf('Dr. Mina')).toBe('M');
    expect(requestErrorMessage(new ApiError({ status: 409, code: 'conflict', message: 'x' }))).toBe(
      'You already have an open consultation with this doctor.',
    );
    expect(uploadErrorMessage(new ApiError({ status: 413, code: 'unknown', message: 'x' }))).toBe(
      'This file is larger than 10 MB.',
    );
    const now = new Date('2026-12-01T00:00:00Z');
    expect(formatCountdown(new Date('2026-12-03T05:30:00Z'), now)).toBe('2 d 5 h');
    expect(formatCountdown(new Date('2026-12-01T00:00:20Z'), now)).toBe('less than a minute');
  });
});

describe('Doctor tab', () => {
  it('lists consultations and doctors, filters by search and requests a chat', async () => {
    const user = userEvent.setup();
    const { api, router } = renderApp('/doctor', {
      signedIn: true,
      setup: (api) => {
        directory(api, [
          consultation({
            id: 'c0',
            doctor: { id: 'd9', displayName: 'Dr. Old' },
            status: 'closed',
            closedAt: '2026-11-20T00:00:00Z',
          }),
        ]);
        api.consultations.request = vi.fn(async () =>
          consultation({ id: 'c2', status: 'pending' }),
        );
        chat(api, consultation({ id: 'c2', status: 'pending' }));
      },
    });
    expect(await screen.findByRole('button', { name: /Dr\. Old, Closed/ })).toBeInTheDocument();
    const list = await screen.findByRole('list', { name: 'Doctors' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);
    await user.type(screen.getByLabelText('Search'), 'endo');
    expect(within(list).getAllByRole('listitem')).toHaveLength(1);
    await user.clear(screen.getByLabelText('Search'));
    await user.click(screen.getByRole('button', { name: 'Request Dr. Sara Ahmadi' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/consultation/c2'));
    expect(api.consultations.request).toHaveBeenCalledWith('d1');
    expect(await screen.findByText('Request sent')).toBeInTheDocument();
  });

  it('opens the chat instead of a second request with the same doctor', async () => {
    const user = userEvent.setup();
    const { router } = renderApp('/doctor', {
      signedIn: true,
      setup: (api) => {
        directory(api, [consultation()]);
        chat(api, consultation());
      },
    });
    await user.click(await screen.findByRole('button', { name: 'Open Dr. Sara Ahmadi' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/consultation/c1'));
  });

  it('shows a doctor profile with bio and reviews', async () => {
    renderApp('/doctors/d1', {
      signedIn: true,
      setup: (api) => {
        directory(api);
        api.reviews.forDoctor = vi.fn(async () => ({
          summary: { count: 1, average: 5 },
          items: [
            {
              id: 'r1',
              consultationId: 'x',
              rating: 5,
              comment: 'Very kind',
              createdAt: '2026-11-01T00:00:00Z',
            },
          ],
          nextBefore: null,
        }));
      },
    });
    expect(await screen.findByRole('heading', { name: 'Dr. Sara Ahmadi' })).toBeInTheDocument();
    expect(screen.getByText('Ten years of women’s health.')).toBeInTheDocument();
    expect(await screen.findByText('Very kind')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: '5 out of 5 stars' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Request a consultation' })).toBeInTheDocument();
  });
});

describe('Consultation chat', () => {
  it('shows messages, marks them read, sends text and ends the chat', async () => {
    const user = userEvent.setup();
    const { api } = renderApp('/consultation/c1', {
      signedIn: true,
      setup: (api) => {
        chat(api, consultation(), [
          message({
            id: 'm2',
            senderRole: 'user',
            text: 'I have cramps',
            readAt: new Date().toISOString(),
          }),
          message({ id: 'm1' }),
        ]);
        api.consultations.send = vi.fn(async () => message({ id: 'm3', senderRole: 'user' }));
        api.consultations.close = vi.fn(async () =>
          consultation({ status: 'closed', closedAt: new Date().toISOString(), closedBy: 'user' }),
        );
        api.consultations.mine = vi.fn(async () => []);
        api.reviews.mine = vi.fn(async () => {
          throw new ApiError({ status: 404, code: 'not_found', message: 'none' });
        });
      },
    });
    expect(await screen.findByText('Hello, how can I help?')).toBeInTheDocument();
    expect(screen.getByText('I have cramps')).toBeInTheDocument();
    expect(screen.getByText(/· Read/)).toBeInTheDocument();
    await waitFor(() => expect(api.consultations.markRead).toHaveBeenCalledWith('c1'));

    await user.type(screen.getByLabelText('Message'), 'Thanks');
    await user.click(screen.getByRole('button', { name: 'Send' }));
    await waitFor(() =>
      expect(api.consultations.send).toHaveBeenCalledWith('c1', { text: 'Thanks' }),
    );
    expect(screen.getByLabelText('Message')).toHaveValue('');

    await user.click(screen.getByRole('button', { name: 'End consultation' }));
    expect(api.consultations.close).toHaveBeenCalledWith('c1', 'user');
    expect(await screen.findByText('Chat ended')).toBeInTheDocument();
    expect(screen.getByText(/deleted for both of you in (2 d 23 h|3 d 0 h)/)).toBeInTheDocument();
    expect(screen.queryByLabelText('Message')).not.toBeInTheDocument();
  });

  it('rates a closed consultation', async () => {
    const user = userEvent.setup();
    const { api } = renderApp('/consultation/c1', {
      signedIn: true,
      setup: (api) => {
        chat(
          api,
          consultation({
            status: 'closed',
            closedAt: new Date().toISOString(),
            closedBy: 'doctor',
          }),
        );
        api.reviews.mine = vi.fn(async () => {
          throw new ApiError({ status: 404, code: 'not_found', message: 'none' });
        });
        api.reviews.submit = vi.fn(async () => ({
          id: 'r1',
          consultationId: 'c1',
          rating: 4,
          comment: 'Helpful',
          createdAt: new Date().toISOString(),
        }));
        api.reviews.forDoctor = vi.fn(async () => ({
          summary: { count: 0, average: null },
          items: [],
          nextBefore: null,
        }));
      },
    });
    expect(await screen.findByText('The doctor ended this chat')).toBeInTheDocument();
    await user.click(await screen.findByRole('button', { name: 'Rate the doctor' }));
    const dialog = await screen.findByRole('dialog', { name: 'Rate your visit' });
    expect(within(dialog).getByRole('button', { name: 'Send review' })).toBeDisabled();
    await user.click(within(dialog).getByRole('radio', { name: '4 stars' }));
    await user.type(within(dialog).getByLabelText('Comment (optional)'), 'Helpful');
    await user.click(within(dialog).getByRole('button', { name: 'Send review' }));
    expect(api.reviews.submit).toHaveBeenCalledWith('c1', { rating: 4, comment: 'Helpful' });
    expect(await screen.findByText('You rated this visit 4 of 5. Thank you.')).toBeInTheDocument();
  });

  it('uploads a PDF: create, PUT, complete, wait for the check, then send', async () => {
    const user = userEvent.setup();
    const put = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(null, { status: 200 }));
    const { api } = renderApp('/consultation/c1', {
      signedIn: true,
      setup: (api) => {
        chat(api, consultation());
        api.attachments.create = vi.fn(async () => ({
          attachmentId: 'f1',
          method: 'PUT' as const,
          uploadUrl: 'https://files.example/f1',
          requiredHeaders: { 'Content-Type': 'application/pdf' },
          expiresAt: '2030-01-01T00:00:00Z',
        }));
        api.attachments.complete = vi.fn(async () => undefined);
        api.attachments.get = vi.fn(async () => ({
          id: 'f1',
          fileName: 'labs.pdf',
          kind: 'pdf' as const,
          status: 'ready' as const,
          contentType: 'application/pdf',
          sizeBytes: 4,
          rejectionCode: null,
          createdAt: '2026-12-01T00:00:00Z',
          updatedAt: '2026-12-01T00:00:00Z',
        }));
        api.consultations.send = vi.fn(async () =>
          message({ id: 'm9', senderRole: 'user', text: null }),
        );
      },
    });
    const input = await screen.findByTestId('chat-file-input');
    await user.upload(input, new File(['%PDF'], 'labs.pdf', { type: 'application/pdf' }));
    await waitFor(() =>
      expect(api.consultations.send).toHaveBeenCalledWith('c1', { attachmentIds: ['f1'] }),
    );
    expect(api.attachments.create).toHaveBeenCalledWith('c1', {
      fileName: 'labs.pdf',
      contentType: 'application/pdf',
      sizeBytes: 4,
    });
    expect(put).toHaveBeenCalledWith(
      'https://files.example/f1',
      expect.objectContaining({ method: 'PUT', headers: { 'Content-Type': 'application/pdf' } }),
    );
    expect(api.attachments.complete).toHaveBeenCalledWith('c1', 'f1');
  });

  it('keeps a failed upload with Retry', async () => {
    const user = userEvent.setup();
    renderApp('/consultation/c1', {
      signedIn: true,
      setup: (api) => {
        chat(api, consultation());
        api.attachments.create = vi.fn(async () => {
          throw new ApiError({ status: 413, code: 'unknown', message: 'too big' });
        });
      },
    });
    await user.upload(
      await screen.findByTestId('chat-file-input'),
      new File(['x'], 'scan.png', { type: 'image/png' }),
    );
    expect(await screen.findByText('This file is larger than 10 MB.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
  });
});

describe('Doctor workspace', () => {
  it('opens for a doctor who picks it in Me, and accepts a request', async () => {
    const user = userEvent.setup();
    const pending = consultation({ id: 'c5', status: 'pending', viewerRole: 'doctor' });
    const { api, router } = renderApp('/me', {
      signedIn: true,
      setup: (api) => {
        asDoctor(api, [pending]);
        api.me.profile = vi.fn(async () => {
          throw new ApiError({ status: 404, code: 'not_found', message: 'x' });
        });
        api.consultations.accept = vi.fn(async () => ({ ...pending, status: 'accepted' as const }));
        chat(api, { ...pending, status: 'accepted' });
      },
    });
    const card = await screen.findByRole('region', { name: 'Switch profile' });
    await user.click(within(card).getByRole('radio', { name: /Doctor/ }));
    expect(await screen.findByRole('heading', { name: 'New requests (1)' })).toBeInTheDocument();
    expect(screen.getByLabelText('1 new')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Accept' }));
    expect(api.consultations.accept).toHaveBeenCalledWith('c5');
    await waitFor(() => expect(router.state.location.pathname).toBe('/consultation/c5'));
    expect(await screen.findByRole('heading', { name: 'Patient' })).toBeInTheDocument();
  });

  it('edits the public profile and switches back to personal', async () => {
    const user = userEvent.setup();
    localStorage.setItem('enlune.mode', 'doctor');
    const { api } = renderApp('/?tab=profile', {
      signedIn: true,
      setup: (api) => {
        asDoctor(api);
        api.doctors.updateMine = vi.fn(async (body) => ({ ...ownProfile, ...body }));
      },
    });
    expect(await screen.findByText('Verified doctor')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Edit public profile' }));
    const dialog = await screen.findByRole('dialog', { name: 'Your public profile' });
    await user.type(within(dialog).getByLabelText('About you'), 'I help with PCOS.');
    await user.click(within(dialog).getByRole('button', { name: 'Save' }));
    expect(api.doctors.updateMine).toHaveBeenCalledWith({
      specialty: 'Gynecologist',
      bio: 'I help with PCOS.',
    });
    expect(await screen.findByText('I help with PCOS.')).toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: /Personal/ }));
    expect(await screen.findByRole('link', { name: /Calendar/ })).toBeInTheDocument();
    expect(localStorage.getItem('enlune.mode')).toBe('user');
  });

  it('lets a doctor skip consent until they pick the personal profile', async () => {
    const user = userEvent.setup();
    const { router } = renderApp('/', {
      signedIn: true,
      setup: (api) => {
        asDoctor(api);
        api.me.healthDataConsent = vi.fn(async () => ({ ...consentGiven, required: true }));
      },
    });
    expect(await screen.findByRole('heading', { name: 'New requests' })).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: /Profile/ }));
    await user.click(await screen.findByRole('radio', { name: /Personal/ }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/consent'));
    await user.click(await screen.findByRole('button', { name: 'Back to doctor workspace' }));
    expect(await screen.findByRole('heading', { name: 'New requests' })).toBeInTheDocument();
  });
});
