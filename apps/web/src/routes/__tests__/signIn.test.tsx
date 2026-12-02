import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { ApiError, createApiClient, createEndpoints, createMemoryStorage } from '@enlune/core';
import { Providers, routes } from '@/App';

const tokens = {
  session: { id: 's1', expiresAt: '2030-01-01T00:00:00Z' },
  accessToken: 'access',
  accessTokenExpiresAt: '2030-01-01T00:00:00Z',
  refreshToken: 'refresh',
  refreshTokenExpiresAt: '2030-01-01T00:00:00Z',
};

function setup(login: () => Promise<unknown>) {
  const client = createApiClient({
    baseUrl: '/api',
    storage: createMemoryStorage(),
    fetch: vi.fn(),
  });
  const api = createEndpoints(client);
  api.auth.login = vi.fn(login) as typeof api.auth.login;
  api.me.context = vi.fn(async () => ({
    profile: { displayName: 'Mina' },
    account: { email: 'mina@example.com' },
  })) as unknown as typeof api.me.context;
  const router = createMemoryRouter(routes, { initialEntries: ['/'] });
  render(
    <Providers services={{ client, api }}>
      <RouterProvider router={router} />
    </Providers>,
  );
  return { api, router };
}

describe('sign in', () => {
  it('redirects a signed-out visitor to sign in and validates the form', async () => {
    setup(async () => tokens);
    expect(await screen.findByRole('heading', { name: 'Enlune' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('Enter your email.')).toBeInTheDocument();
    expect(screen.getByText('Enter your password.')).toBeInTheDocument();
  });

  it('signs in and lands on Today with the greeting', async () => {
    const { api } = setup(async () => ({
      ...tokens,
      accountId: 'a',
      identityId: 'i',
      isNewAccount: false,
      emailVerified: true,
    }));
    await userEvent.type(await screen.findByLabelText('Email'), ' mina@example.com ');
    await userEvent.type(screen.getByLabelText('Password'), 'secret-pass');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('heading', { name: 'Hi, Mina' })).toBeInTheDocument();
    expect(api.auth.login).toHaveBeenCalledWith({
      email: 'mina@example.com',
      password: 'secret-pass',
    });
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument();
  });

  it('shows the wrong-password message', async () => {
    setup(async () => {
      throw new ApiError({ status: 401, code: 'invalid_authentication', message: 'no' });
    });
    await userEvent.type(await screen.findByLabelText('Email'), 'mina@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'wrong-pass');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent('Email or password is incorrect.'),
    );
  });
});
