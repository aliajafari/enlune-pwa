import { useQuery } from '@tanstack/react-query';
import { useSession } from './session';

export const meContextKey = ['me', 'context'] as const;
export const healthDataConsentKey = ['me', 'health-data-consent'] as const;

/** GET /v1/me/context while signed in: name, onboarding state, doctor and partner roles. */
export function useMeContext() {
  const { api, signedIn } = useSession();
  return useQuery({
    queryKey: meContextKey,
    queryFn: () => api.me.context(),
    enabled: signedIn,
    staleTime: 60_000,
  });
}

/** GET /v1/me/health-data-consent while signed in. `required` users go to /consent. */
export function useHealthDataConsent() {
  const { api, signedIn } = useSession();
  return useQuery({
    queryKey: healthDataConsentKey,
    queryFn: () => api.me.healthDataConsent(),
    enabled: signedIn,
    staleTime: 5 * 60_000,
  });
}
