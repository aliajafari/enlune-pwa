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
 * Step 0: the session lives in memory only (a reload signs out). Step 1 moves the refresh token
 * into an HttpOnly cookie set by the API, which page script can never read.
 */
export function createServices(onSessionExpired?: () => void): Services {
  const client = createApiClient({
    baseUrl: API_BASE_URL,
    storage: createMemoryStorage(),
    onSessionExpired,
  });
  return { client, api: createEndpoints(client) };
}
