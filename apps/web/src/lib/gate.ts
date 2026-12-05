import type { AuthStatus } from './session';

/** Route groups: signed-out screens, health-data consent, Setup, the app. */
export type RouteGroup = 'auth' | 'consent' | 'onboarding' | 'app';

export const paths = {
  signIn: '/sign-in',
  consent: '/consent',
  setup: '/setup',
  home: '/',
} as const;

export type ContextState =
  | { state: 'loading' }
  | { state: 'error' }
  | {
      state: 'ready';
      onboardingCompleted: boolean;
      consentRequired: boolean;
      /** The account can open the doctor workspace. */
      doctor: boolean;
    };

export type GateDecision =
  { kind: 'splash' } | { kind: 'error' } | { kind: 'render' } | { kind: 'redirect'; to: string };

const groupHome: Record<RouteGroup, string> = {
  auth: paths.signIn,
  consent: paths.consent,
  onboarding: paths.setup,
  app: paths.home,
};

/**
 * Same rules as the mobile app (period-app-mobile src/features/auth/gate.ts): signed-out users
 * only reach the auth screens; signed-in users see consent until it is recorded, then Setup
 * until onboarding is complete, then the app. Doctors reach the app first (their workspace logs
 * no health data of their own).
 */
export function resolveGate(
  group: RouteGroup,
  status: AuthStatus,
  context: ContextState,
): GateDecision {
  if (status === 'restoring') return { kind: 'splash' };
  if (status === 'signedOut') {
    return group === 'auth' ? { kind: 'render' } : { kind: 'redirect', to: paths.signIn };
  }
  if (context.state === 'loading') return { kind: 'splash' };
  if (context.state === 'error') return { kind: 'error' };
  const personal: RouteGroup = context.consentRequired
    ? 'consent'
    : context.onboardingCompleted
      ? 'app'
      : 'onboarding';
  if (personal === group) return { kind: 'render' };
  if (context.doctor && personal !== 'app' && group === 'app') return { kind: 'render' };
  return { kind: 'redirect', to: groupHome[context.doctor ? 'app' : personal] };
}
