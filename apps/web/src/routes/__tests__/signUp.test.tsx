import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '@enlune/core';
import { renderApp } from '@/test/renderApp';

async function fill() {
  await userEvent.type(await screen.findByLabelText('Your name'), 'Mina');
  await userEvent.type(screen.getByLabelText('Email'), 'mina@example.com');
  await userEvent.type(screen.getByLabelText('Password'), 'long-enough');
}

describe('sign up', () => {
  it('requires the Terms box, then creates the account and asks to check email', async () => {
    const { api } = renderApp('/sign-up', {
      setup: (api) => {
        api.auth.register = vi.fn(async () => ({
          accountId: 'a',
          identityId: 'i',
          isNewAccount: true as const,
          emailVerificationRequired: true as const,
          emailVerificationTokenExpiresAt: '2030-01-01T00:00:00Z',
        }));
      },
    });
    await fill();
    expect(screen.getByText('At least 8 characters')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(api.auth.register).not.toHaveBeenCalled();

    await userEvent.click(
      screen.getByRole('checkbox', { name: 'I agree to the Terms and Privacy Policy' }),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByRole('heading', { name: 'Check your email' })).toBeInTheDocument();
    expect(screen.getByText('mina@example.com')).toBeInTheDocument();
    expect(api.auth.register).toHaveBeenCalledWith({
      name: 'Mina',
      email: 'mina@example.com',
      password: 'long-enough',
    });
  });

  it('points to sign in when the email is taken', async () => {
    renderApp('/sign-up', {
      setup: (api) => {
        api.auth.register = vi.fn(async () => {
          throw new ApiError({ status: 409, code: 'email_already_registered', message: 'taken' });
        });
      },
    });
    await fill();
    await userEvent.click(
      screen.getByRole('checkbox', { name: 'I agree to the Terms and Privacy Policy' }),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));
    expect(
      await screen.findByText('An account with this email already exists. Sign in instead.'),
    ).toBeInTheDocument();
  });

  it('opens the legal pages from the API in a new tab', async () => {
    renderApp('/sign-up');
    const link = await screen.findByRole('link', { name: 'Privacy Policy' });
    expect(link).toHaveAttribute('href', '/api/v1/legal/privacy');
    expect(link).toHaveAttribute('target', '_blank');
  });
});

describe('password recovery and email links', () => {
  it('sends a reset link', async () => {
    const { api } = renderApp('/forgot-password', {
      setup: (api) => {
        api.auth.requestPasswordReset = vi.fn(async () => ({ sent: true }) as never);
      },
    });
    await userEvent.type(await screen.findByLabelText('Email'), 'mina@example.com');
    await userEvent.click(screen.getByRole('button', { name: 'Send reset link' }));
    expect(await screen.findByRole('status')).toHaveTextContent(
      'If an account exists for mina@example.com',
    );
    expect(api.auth.requestPasswordReset).toHaveBeenCalledWith({ email: 'mina@example.com' });
  });

  it('sets a new password from the email link and returns to sign in', async () => {
    const { api } = renderApp('/reset-password?token=t1', {
      setup: (api) => {
        api.auth.resetPassword = vi.fn(async () => ({}) as never);
      },
    });
    await userEvent.type(await screen.findByLabelText('New password'), 'new-password');
    await userEvent.type(screen.getByLabelText('Confirm new password'), 'new-password');
    await userEvent.click(screen.getByRole('button', { name: 'Update password' }));
    expect(
      await screen.findByText('Your password is updated. Sign in with the new one.'),
    ).toBeInTheDocument();
    expect(api.auth.resetPassword).toHaveBeenCalledWith({ token: 't1', password: 'new-password' });
  });

  it('explains a reset link without a token', async () => {
    renderApp('/reset-password');
    expect(await screen.findByRole('alert')).toHaveTextContent('This reset link is not valid.');
    expect(screen.getByRole('button', { name: 'Update password' })).toBeDisabled();
  });

  it('confirms the email and sends a signed-out visitor to sign in', async () => {
    const { api } = renderApp('/verify-email?token=v1', {
      setup: (api) => {
        api.auth.verifyEmail = vi.fn(async () => ({
          accountId: 'a',
          identityId: 'i',
          emailVerified: true as const,
        }));
      },
    });
    expect(
      await screen.findByText('Your email is confirmed. Sign in to continue.'),
    ).toBeInTheDocument();
    await waitFor(() => expect(api.auth.verifyEmail).toHaveBeenCalledWith({ token: 'v1' }));
  });

  it('says when a confirmation link has expired', async () => {
    renderApp('/verify-email?token=old', {
      setup: (api) => {
        api.auth.verifyEmail = vi.fn(async () => {
          throw new ApiError({ status: 400, code: 'token_expired', message: 'expired' });
        });
      },
    });
    expect(await screen.findByRole('heading', { name: 'Link not valid' })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('expired or was already used');
  });
});
