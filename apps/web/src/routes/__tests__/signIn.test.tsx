import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '@enlune/core';
import { consentGiven, meContext, renderApp, tokens } from '@/test/renderApp';

describe('sign in', () => {
  it('redirects a signed-out visitor to sign in and validates the form', async () => {
    renderApp('/');
    expect(await screen.findByRole('heading', { name: 'Enlune' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('Enter your email.')).toBeInTheDocument();
    expect(screen.getByText('Enter your password.')).toBeInTheDocument();
  });

  it('signs in and lands on Today with the greeting', async () => {
    const { api } = renderApp('/sign-in', {
      setup: (api) => {
        api.auth.login = vi.fn(async () => ({
          ...tokens,
          refreshToken: '',
          accountId: 'a',
          identityId: 'i',
          isNewAccount: false,
          emailVerified: true,
        })) as typeof api.auth.login;
        api.me.context = vi.fn(async () => meContext());
        api.me.healthDataConsent = vi.fn(async () => consentGiven);
      },
    });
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
    renderApp('/sign-in', {
      setup: (api) => {
        api.auth.login = vi.fn(async () => {
          throw new ApiError({ status: 401, code: 'invalid_authentication', message: 'no' });
        });
      },
    });
    await userEvent.type(await screen.findByLabelText('Email'), 'mina@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'wrong-pass');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent('Email or password is incorrect.'),
    );
  });

  it('sends an unverified account to Check your email with a fresh link', async () => {
    const { api } = renderApp('/sign-in', {
      setup: (api) => {
        api.auth.login = vi.fn(async () => {
          throw new ApiError({ status: 403, code: 'email_not_verified', message: 'no' });
        });
        api.auth.requestEmailVerification = vi.fn(async () => ({ sent: true as const }));
      },
    });
    await userEvent.type(await screen.findByLabelText('Email'), 'mina@example.com');
    await userEvent.type(screen.getByLabelText('Password'), 'secret-pass');
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('heading', { name: 'Check your email' })).toBeInTheDocument();
    await waitFor(() =>
      expect(api.auth.requestEmailVerification).toHaveBeenCalledWith({ email: 'mina@example.com' }),
    );
  });

  it('restores a saved session straight into the app', async () => {
    renderApp('/sign-in', { signedIn: true });
    expect(await screen.findByRole('heading', { name: 'Hi, Mina' })).toBeInTheDocument();
  });
});
