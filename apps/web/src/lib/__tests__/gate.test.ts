import { describe, expect, it } from 'vitest';
import { resolveGate, type ContextState } from '../gate';

const ready = (o: Partial<Extract<ContextState, { state: 'ready' }>> = {}): ContextState => ({
  state: 'ready',
  onboardingCompleted: true,
  consentRequired: false,
  doctor: false,
  ...o,
});

describe('resolveGate', () => {
  it('waits while the session restores', () => {
    expect(resolveGate('app', 'restoring', ready())).toEqual({ kind: 'splash' });
  });
  it('keeps signed-out visitors on the auth screens', () => {
    expect(resolveGate('auth', 'signedOut', { state: 'loading' })).toEqual({ kind: 'render' });
    expect(resolveGate('app', 'signedOut', { state: 'loading' })).toEqual({
      kind: 'redirect',
      to: '/sign-in',
    });
  });
  it('sends signed-in users through consent, then Setup, then the app', () => {
    expect(resolveGate('app', 'signedIn', ready({ consentRequired: true }))).toEqual({
      kind: 'redirect',
      to: '/consent',
    });
    expect(resolveGate('consent', 'signedIn', ready({ onboardingCompleted: false }))).toEqual({
      kind: 'redirect',
      to: '/setup',
    });
    expect(resolveGate('auth', 'signedIn', ready())).toEqual({ kind: 'redirect', to: '/' });
    expect(resolveGate('app', 'signedIn', ready())).toEqual({ kind: 'render' });
  });
  it('lets doctors reach the app before consent and Setup', () => {
    expect(resolveGate('app', 'signedIn', ready({ doctor: true, consentRequired: true }))).toEqual({
      kind: 'render',
    });
  });
  it('shows the error screen when the account state cannot load', () => {
    expect(resolveGate('app', 'signedIn', { state: 'error' })).toEqual({ kind: 'error' });
  });
});
