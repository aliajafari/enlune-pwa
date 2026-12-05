import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ApiError, toLocalDate, type HealthDataConsent } from '@enlune/core';
import { consentGiven, meContext, renderApp } from '@/test/renderApp';

const consentNeeded: HealthDataConsent = {
  ...consentGiven,
  acceptedVersion: null,
  acceptedAt: null,
  required: true,
};

describe('consent and setup', () => {
  it('asks for health-data consent before anything else, then continues to Setup', async () => {
    let consent = consentNeeded;
    const { api } = renderApp('/', {
      signedIn: true,
      setup: (api) => {
        api.me.context = vi.fn(async () => meContext({ onboardingCompleted: false }));
        api.me.healthDataConsent = vi.fn(async () => consent);
        api.me.giveHealthDataConsent = vi.fn(async () => {
          consent = consentGiven;
          return consentGiven;
        });
      },
    });
    expect(await screen.findByRole('heading', { name: 'Your health data' })).toBeInTheDocument();
    const continueButton = screen.getByRole('button', { name: 'Continue' });
    expect(continueButton).toBeDisabled();
    await userEvent.click(screen.getByRole('checkbox', { name: /I agree that Enlune processes/ }));
    await userEvent.click(continueButton);
    expect(await screen.findByRole('heading', { name: 'About you' })).toBeInTheDocument();
    expect(api.me.giveHealthDataConsent).toHaveBeenCalledWith('v1');
  });

  it('asks to read again when the consent text changed meanwhile', async () => {
    renderApp('/consent', {
      signedIn: true,
      setup: (api) => {
        api.me.healthDataConsent = vi.fn(async () => consentNeeded);
        api.me.giveHealthDataConsent = vi.fn(async () => {
          throw new ApiError({ status: 409, code: 'conflict', message: 'changed' });
        });
      },
    });
    await userEvent.click(
      await screen.findByRole('checkbox', { name: /I agree that Enlune processes/ }),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Continue' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('This text was just updated.');
    expect(screen.getByRole('checkbox', { name: /I agree/ })).toHaveAttribute(
      'aria-checked',
      'false',
    );
  });

  it('needs a last period date or "I don\'t remember", then saves the profile', async () => {
    let completed = false;
    const { api } = renderApp('/setup', {
      signedIn: true,
      setup: (api) => {
        api.me.context = vi.fn(async () => meContext({ onboardingCompleted: completed }));
        api.me.updateProfile = vi.fn(async () => {
          completed = true;
          return {} as never;
        });
      },
    });
    const year = Number(toLocalDate(new Date()).slice(0, 4)) - 27;
    expect(await screen.findByText('You are 27 years old')).toBeInTheDocument();
    expect(screen.getByRole('slider', { name: 'Birth year' })).toHaveAttribute(
      'aria-valuenow',
      String(year),
    );

    await userEvent.click(screen.getByRole('button', { name: 'Continue' }));
    expect(await screen.findByText('Pick a date, or tap "I don\'t remember".')).toBeInTheDocument();
    expect(api.me.updateProfile).not.toHaveBeenCalled();

    // Two years older with the keyboard, a longer cycle with the + button.
    const wheel = screen.getByRole('slider', { name: 'Birth year' });
    fireEvent.keyDown(wheel, { key: 'ArrowLeft' });
    fireEvent.keyDown(wheel, { key: 'ArrowLeft' });
    expect(await screen.findByText('You are 29 years old')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Increase cycle length' }));
    expect(screen.getByRole('spinbutton', { name: 'Cycle length' })).toHaveAttribute(
      'aria-valuenow',
      '29',
    );

    await userEvent.click(screen.getByRole('button', { name: "I don't remember" }));
    await userEvent.click(screen.getByRole('button', { name: 'Continue' }));
    expect(await screen.findByRole('heading', { name: 'Hi, Mina' })).toBeInTheDocument();
    expect(api.me.updateProfile).toHaveBeenCalledWith(
      expect.objectContaining({
        birthDate: `${year - 2}-01-01`,
        usualCycleLengthDays: 29,
        usualPeriodLengthDays: 5,
        locale: 'en',
      }),
    );
  });

  it('records the picked first day of the last period', async () => {
    let completed = false;
    const today = toLocalDate(new Date());
    const { api } = renderApp('/setup', {
      signedIn: true,
      setup: (api) => {
        api.me.context = vi.fn(async () => meContext({ onboardingCompleted: completed }));
        api.me.updateProfile = vi.fn(async () => {
          completed = true;
          return {} as never;
        });
        api.cycle.upsertBleedingDay = vi.fn(async () => ({}) as never);
      },
    });
    await userEvent.click(
      await screen.findByRole('button', { name: /First day of your last period: Choose a date/ }),
    );
    const dialog = await screen.findByRole('dialog', { name: 'First day of your last period' });
    const day = Number(today.slice(8));
    const buttons = dialog.querySelectorAll('button[aria-pressed]');
    await userEvent.click(buttons[day - 1] as HTMLElement);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await userEvent.click(screen.getByRole('button', { name: 'Continue' }));
    expect(await screen.findByRole('heading', { name: 'Hi, Mina' })).toBeInTheDocument();
    expect(api.cycle.upsertBleedingDay).toHaveBeenCalledWith(today, { level: 'medium' });
  });
});
