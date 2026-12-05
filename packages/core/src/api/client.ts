import { ApiError, isApiError, networkError, toApiError } from './errors';
import type { RefreshResponse, SessionTokens } from './types';

/** Persists the refresh token (mobile: secure store; tests and scripts: memory). The web app keeps it in an HttpOnly cookie instead. */
export interface RefreshTokenStorage {
  get(): Promise<string | null>;
  set(token: string): Promise<void>;
  clear(): Promise<void>;
}

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export type RequestOptions = {
  method?: HttpMethod;
  body?: unknown;
  /** Send the access token and refresh on 401. Default true. */
  auth?: boolean;
  /** Raw bytes instead of a JSON body (avatar upload). */
  raw?: { data: Blob; contentType: string };
  /** `blob`: return the body as a Blob (the web app's owner-only avatar image). */
  responseType?: 'json' | 'blob';
};

/** An authenticated image: absolute URL plus the Bearer header. */
export type ImageSource = { uri: string; headers?: Record<string, string> };

export type ApiClientOptions = {
  baseUrl: string;
  storage: RefreshTokenStorage;
  fetch?: typeof fetch;
  /** Called when the session ends without the user asking (refresh rejected). */
  onSessionExpired?: () => void;
  /**
   * Web app: the API keeps the refresh token in an HttpOnly cookie (sent because of the
   * `X-Enlune-Client: web` header) and leaves it out of response bodies. `storage` is not used.
   */
  cookieSession?: boolean;
};

export type ApiClient = {
  request<T>(path: string, options?: RequestOptions): Promise<T>;
  /** Stores tokens from login/register/oauth/refresh. */
  setSession(tokens: Pick<SessionTokens, 'accessToken'> & { refreshToken?: string }): Promise<void>;
  /** Restores a session from the stored refresh token. Returns false when there is none. */
  restoreSession(): Promise<boolean>;
  /** Single-flight refresh; concurrent callers share one POST /v1/auth/refresh. */
  refresh(): Promise<string>;
  /** Revokes the session server-side (best effort) and clears both tokens. */
  logout(): Promise<void>;
  /** Clears both tokens locally. */
  clearSession(): Promise<void>;
  hasAccessToken(): boolean;
  /** Absolute URL plus Bearer header for an owner-only API image such as the avatar. */
  imageSource(path: string): ImageSource;
};

export function createApiClient(options: ApiClientOptions): ApiClient {
  const baseUrl = options.baseUrl.replace(/\/+$/, '');
  const doFetch = options.fetch ?? ((...args: Parameters<typeof fetch>) => fetch(...args));
  const { storage } = options;
  const cookie = options.cookieSession === true;

  let accessToken: string | null = null;
  let refreshInFlight: Promise<string> | null = null;

  async function send<T>(
    path: string,
    { method = 'GET', body, raw, responseType = 'json' }: RequestOptions,
    token: string | null,
  ): Promise<T> {
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (raw) headers['Content-Type'] = raw.contentType;
    else if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (token) headers.Authorization = `Bearer ${token}`;
    if (cookie) headers['X-Enlune-Client'] = 'web';

    let response: Response;
    try {
      response = await doFetch(`${baseUrl}${path}`, {
        method,
        headers,
        body: raw ? raw.data : body === undefined ? undefined : JSON.stringify(body),
        ...(cookie ? { credentials: 'same-origin' as const } : {}),
      });
    } catch (cause) {
      throw networkError(cause);
    }

    if (responseType === 'blob' && response.ok) return (await response.blob()) as T;
    const text = response.status === 204 ? '' : await response.text();
    let parsed: unknown = undefined;
    if (text) {
      try {
        parsed = JSON.parse(text);
      } catch {
        parsed = text;
      }
    }
    if (!response.ok) throw toApiError(response.status, parsed);
    return parsed as T;
  }

  async function setSession(
    tokens: Pick<SessionTokens, 'accessToken'> & { refreshToken?: string },
  ) {
    accessToken = tokens.accessToken;
    if (!cookie && tokens.refreshToken) await storage.set(tokens.refreshToken);
  }

  async function clearSession() {
    accessToken = null;
    if (!cookie) await storage.clear();
  }

  /** The refresh token to send in a body: the cookie carries it in cookie mode. */
  async function bodyToken(): Promise<string | null> {
    return cookie ? null : storage.get();
  }

  async function expire() {
    await clearSession();
    options.onSessionExpired?.();
  }

  async function doRefresh(): Promise<string> {
    const refreshToken = await bodyToken();
    if (!cookie && !refreshToken) {
      accessToken = null;
      throw new ApiError({ status: 401, code: 'unauthorized', message: 'No session' });
    }
    try {
      const tokens = await send<RefreshResponse>(
        '/v1/auth/refresh',
        { method: 'POST', body: refreshToken ? { refreshToken } : {} },
        null,
      );
      await setSession(tokens);
      return tokens.accessToken;
    } catch (error) {
      // A rejected refresh token (401, or any 4xx) ends the session. Network and 5xx errors keep
      // the stored token so the user is not signed out by a flaky connection.
      if (isApiError(error) && error.status >= 400 && error.status < 500) await expire();
      throw error;
    }
  }

  function refresh(): Promise<string> {
    refreshInFlight ??= doRefresh().finally(() => {
      refreshInFlight = null;
    });
    return refreshInFlight;
  }

  async function request<T>(path: string, opts: RequestOptions = {}): Promise<T> {
    if (opts.auth === false) return send<T>(path, opts, null);

    const used = accessToken ?? (await refresh());
    try {
      return await send<T>(path, opts, used);
    } catch (error) {
      if (!isApiError(error) || error.status !== 401) throw error;
      // Another request may already have rotated the token while this one was in flight.
      const fresh = accessToken && accessToken !== used ? accessToken : await refresh();
      return send<T>(path, opts, fresh);
    }
  }

  async function restoreSession(): Promise<boolean> {
    if (!cookie && !(await storage.get())) return false;
    try {
      await refresh();
      return true;
    } catch (error) {
      if (isApiError(error) && error.status >= 400 && error.status < 500) return false;
      throw error;
    }
  }

  async function logout() {
    const refreshToken = await bodyToken();
    if (cookie || refreshToken) {
      try {
        await send(
          '/v1/auth/logout',
          { method: 'POST', body: refreshToken ? { refreshToken } : {} },
          null,
        );
      } catch {
        // Logout is best effort: the local session is cleared regardless.
      }
    }
    await clearSession();
  }

  return {
    request,
    setSession,
    restoreSession,
    refresh,
    logout,
    clearSession,
    hasAccessToken: () => accessToken !== null,
    imageSource: (path) => ({
      uri: `${baseUrl}${path}`,
      headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
    }),
  };
}

/** In-memory storage for tests and node scripts. */
export function createMemoryStorage(initial: string | null = null): RefreshTokenStorage {
  let value = initial;
  return {
    get: async () => value,
    set: async (token) => {
      value = token;
    },
    clear: async () => {
      value = null;
    },
  };
}
