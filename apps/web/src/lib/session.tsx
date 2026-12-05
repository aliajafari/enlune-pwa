import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { SessionTokens } from '@enlune/core';
import { createServices, type Services } from './api';
import { removeWebPush } from './webPush';

export type AuthStatus = 'restoring' | 'signedIn' | 'signedOut';

type SessionValue = Services & {
  status: AuthStatus;
  signedIn: boolean;
  signIn: (tokens: Pick<SessionTokens, 'accessToken'>) => Promise<void>;
  signOut: () => Promise<void>;
};

const SessionContext = createContext<SessionValue | null>(null);

/**
 * API client, query cache and signed-in state. On start it restores the session from the
 * refresh cookie. Tests pass their own services.
 */
export function SessionProvider({
  children,
  services,
}: {
  children: React.ReactNode;
  services?: Services;
}) {
  const [status, setStatus] = useState<AuthStatus>('restoring');
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 30_000 } } }),
  );
  const [svc] = useState<Services>(() => services ?? createServices(() => setStatus('signedOut')));

  useEffect(() => {
    let alive = true;
    svc.client
      .restoreSession()
      .catch(() => false)
      .then((ok) => {
        if (alive) setStatus((s) => (s === 'restoring' ? (ok ? 'signedIn' : 'signedOut') : s));
      });
    return () => {
      alive = false;
    };
  }, [svc]);

  const signIn = useCallback(
    async (tokens: Pick<SessionTokens, 'accessToken'>) => {
      await svc.client.setSession(tokens);
      setStatus('signedIn');
    },
    [svc],
  );
  const signOut = useCallback(async () => {
    // This browser stops getting the account's notifications.
    await removeWebPush(svc.api);
    await svc.client.logout();
    queryClient.clear();
    setStatus('signedOut');
  }, [svc, queryClient]);

  const value = useMemo(
    () => ({ ...svc, status, signedIn: status === 'signedIn', signIn, signOut }),
    [svc, status, signIn, signOut],
  );
  return (
    <QueryClientProvider client={queryClient}>
      <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
    </QueryClientProvider>
  );
}

export function useSession(): SessionValue {
  const ctx = useContext(SessionContext);
  if (!ctx) throw new Error('useSession must be used inside SessionProvider');
  return ctx;
}
