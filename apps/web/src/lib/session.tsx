import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { SessionTokens } from '@enlune/core';
import { createServices, type Services } from './api';

type SessionValue = Services & {
  signedIn: boolean;
  signIn: (tokens: SessionTokens) => Promise<void>;
  signOut: () => Promise<void>;
};

const SessionContext = createContext<SessionValue | null>(null);

/** API client, query cache and signed-in state. Tests pass their own services. */
export function SessionProvider({
  children,
  services,
}: {
  children: React.ReactNode;
  services?: Services;
}) {
  const [signedIn, setSignedIn] = useState(false);
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 30_000 } } }),
  );
  const [svc] = useState<Services>(() => services ?? createServices(() => setSignedIn(false)));

  const signIn = useCallback(
    async (tokens: SessionTokens) => {
      await svc.client.setSession(tokens);
      setSignedIn(true);
    },
    [svc],
  );
  const signOut = useCallback(async () => {
    await svc.client.logout();
    queryClient.clear();
    setSignedIn(false);
  }, [svc, queryClient]);

  const value = useMemo(
    () => ({ ...svc, signedIn, signIn, signOut }),
    [svc, signedIn, signIn, signOut],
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
