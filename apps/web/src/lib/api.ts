import {
  createApiClient,
  createEndpoints,
  createMemoryStorage,
  type ApiClient,
  type Endpoints,
} from '@enlune/core';

/**
 * The API is served from this same origin under /api (Caddy in production, Vite's proxy in
 * development), so no CORS. VITE_API_URL may point elsewhere for local experiments.
 */
export const API_BASE_URL: string = import.meta.env.VITE_API_URL || '/api';

export type Services = { client: ApiClient; api: Endpoints };

/**
 * The access token lives in memory only. The refresh token is an HttpOnly cookie set by the API
 * (`__Host-enlune_rt`, same origin, SameSite=Strict) that page script can never read; a reload
 * restores the session from it.
 */
export function createServices(onSessionExpired?: () => void): Services {
  const client = createApiClient({
    baseUrl: API_BASE_URL,
    storage: createMemoryStorage(),
    onSessionExpired,
    cookieSession: true,
  });
  return { client, api: createEndpoints(client) };
}
