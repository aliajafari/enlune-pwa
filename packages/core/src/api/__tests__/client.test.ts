import { describe, expect, it, vi } from 'vitest';
import { createApiClient, createMemoryStorage } from '../client';
import { ApiError } from '../errors';

type Handler = (url: string, init: RequestInit) => Response | Promise<Response>;

function json(status: number, body?: unknown) {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function tokens(n: number) {
  return {
    session: { id: 's1', expiresAt: '2030-01-01T00:00:00.000Z' },
    accessToken: `access-${n}`,
    accessTokenExpiresAt: '2030-01-01T00:00:00.000Z',
    refreshToken: `refresh-${n}`,
    refreshTokenExpiresAt: '2030-01-01T00:00:00.000Z',
  };
}

function setup(handler: Handler, initialRefresh: string | null = 'refresh-0') {
  const storage = createMemoryStorage(initialRefresh);
  const fetchMock = vi.fn((url: string, init: RequestInit) => Promise.resolve(handler(url, init)));
  const onSessionExpired = vi.fn();
  const client = createApiClient({
    baseUrl: 'http://api.test/',
    storage,
    fetch: fetchMock as unknown as typeof fetch,
    onSessionExpired,
  });
  const calls = (path: string) => fetchMock.mock.calls.filter(([u]) => u.endsWith(path));
  return { client, storage, fetchMock, onSessionExpired, calls };
}

const authHeader = (init: RequestInit) =>
  (init.headers as Record<string, string> | undefined)?.Authorization;

describe('api client', () => {
  it('sends JSON with the access token and parses the response', async () => {
    const { client, fetchMock } = setup(() => json(200, { ok: true }));
    await client.setSession(tokens(1));
    await expect(client.request('/v1/me/context')).resolves.toEqual({ ok: true });
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe('http://api.test/v1/me/context');
    expect(authHeader(init)).toBe('Bearer access-1');
  });

  it('sends raw bytes with their own content type', async () => {
    const { client, fetchMock } = setup(() => json(200, { avatarUrl: '/v1/me/avatar?v=1' }));
    await client.setSession(tokens(1));
    const data = new Blob(['jpeg']);
    await client.request('/v1/me/avatar', {
      method: 'PUT',
      raw: { data, contentType: 'image/jpeg' },
    });
    const [, init] = fetchMock.mock.calls[0]!;
    expect(init.body).toBe(data);
    expect((init.headers as Record<string, string>)['Content-Type']).toBe('image/jpeg');
  });

  it('builds an authenticated image source', async () => {
    const { client } = setup(() => json(200));
    expect(client.imageSource('/v1/me/avatar?v=1')).toEqual({
      uri: 'http://api.test/v1/me/avatar?v=1',
      headers: undefined,
    });
    await client.setSession(tokens(2));
    expect(client.imageSource('/v1/me/avatar?v=1').headers).toEqual({
      Authorization: 'Bearer access-2',
    });
  });

  it('maps Nest validation errors to field errors', async () => {
    const { client } = setup(() =>
      json(400, {
        statusCode: 400,
        message: [
          'email must be an email',
          'password must be longer than or equal to 8 characters',
        ],
        error: 'Bad Request',
      }),
    );
    const error = (await client
      .request('/v1/auth/register', { method: 'POST', body: {}, auth: false })
      .catch((e: unknown) => e)) as ApiError;
    expect(error).toBeInstanceOf(ApiError);
    expect(error.code).toBe('validation_failed');
    expect(error.fieldErrors.email).toEqual(['email must be an email']);
    expect(error.fieldErrors.password).toHaveLength(1);
  });

  it('maps stable backend messages to codes', async () => {
    const { client } = setup(() =>
      json(409, { statusCode: 409, message: 'email_already_registered', error: 'Conflict' }),
    );
    await expect(
      client.request('/v1/auth/register', { method: 'POST', body: {}, auth: false }),
    ).rejects.toMatchObject({ status: 409, code: 'email_already_registered' });
  });

  it('maps fetch failures to network_error', async () => {
    const { client } = setup(() => {
      throw new TypeError('Network request failed');
    });
    await expect(client.request('/v1/x', { auth: false })).rejects.toMatchObject({
      status: 0,
      code: 'network_error',
    });
  });

  it('refreshes once for concurrent 401s, rotates the refresh token and retries', async () => {
    let refreshCount = 0;
    const { client, storage, calls } = setup(async (url, init) => {
      if (url.endsWith('/v1/auth/refresh')) {
        refreshCount += 1;
        expect(JSON.parse(init.body as string)).toEqual({ refreshToken: 'refresh-1' });
        await new Promise((r) => setTimeout(r, 10));
        return json(201, tokens(2));
      }
      return authHeader(init) === 'Bearer access-2' ? json(200, { url }) : json(401, {});
    });
    await client.setSession(tokens(1));

    const results = await Promise.all([
      client.request('/v1/a'),
      client.request('/v1/b'),
      client.request('/v1/c'),
    ]);

    expect(results).toHaveLength(3);
    expect(refreshCount).toBe(1);
    expect(calls('/v1/auth/refresh')).toHaveLength(1);
    expect(await storage.get()).toBe('refresh-2');
  });

  it('restores a session from the stored refresh token', async () => {
    const { client, storage } = setup((url) =>
      url.endsWith('/v1/auth/refresh') ? json(201, tokens(5)) : json(200, {}),
    );
    await expect(client.restoreSession()).resolves.toBe(true);
    expect(client.hasAccessToken()).toBe(true);
    expect(await storage.get()).toBe('refresh-5');
  });

  it('signs out when the refresh is rejected', async () => {
    const { client, storage, onSessionExpired } = setup((url) =>
      url.endsWith('/v1/auth/refresh')
        ? json(401, { statusCode: 401, message: 'Invalid credentials' })
        : json(401, {}),
    );
    await client.setSession(tokens(1));
    await expect(client.request('/v1/me/context')).rejects.toMatchObject({ status: 401 });
    expect(onSessionExpired).toHaveBeenCalledTimes(1);
    expect(await storage.get()).toBeNull();
    expect(client.hasAccessToken()).toBe(false);
  });

  it('keeps the session when the refresh fails on the network', async () => {
    const { client, storage, onSessionExpired } = setup((url) => {
      if (url.endsWith('/v1/auth/refresh')) throw new TypeError('offline');
      return json(401, {});
    });
    await client.setSession(tokens(1));
    await expect(client.request('/v1/me/context')).rejects.toMatchObject({
      code: 'network_error',
    });
    expect(onSessionExpired).not.toHaveBeenCalled();
    expect(await storage.get()).toBe('refresh-1');
  });

  it('restoreSession returns false without a stored token', async () => {
    const { client, fetchMock } = setup(() => json(200, {}), null);
    await expect(client.restoreSession()).resolves.toBe(false);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('logout revokes the session and clears both tokens even if the call fails', async () => {
    const { client, storage, calls } = setup(() => json(500, {}));
    await client.setSession(tokens(1));
    await client.logout();
    expect(calls('/v1/auth/logout')).toHaveLength(1);
    expect(JSON.parse(calls('/v1/auth/logout')[0]![1].body as string)).toEqual({
      refreshToken: 'refresh-1',
    });
    expect(await storage.get()).toBeNull();
    expect(client.hasAccessToken()).toBe(false);
  });
});

describe('api client in cookie mode (web app)', () => {
  function cookieSetup(handler: Handler) {
    const storage = createMemoryStorage(null);
    const fetchMock = vi.fn((url: string, init: RequestInit) =>
      Promise.resolve(handler(url, init)),
    );
    const client = createApiClient({
      baseUrl: '/api',
      storage,
      fetch: fetchMock as unknown as typeof fetch,
      cookieSession: true,
    });
    return { client, storage, fetchMock };
  }
  const { refreshToken: _omit, ...webTokens } = tokens(2);
  void _omit;

  it('marks every request as the web client and sends cookies', async () => {
    const { client, fetchMock } = cookieSetup(() => json(200, {}));
    await client.request('/v1/auth/login', { method: 'POST', body: {}, auth: false });
    const [, init] = fetchMock.mock.calls[0]!;
    expect((init.headers as Record<string, string>)['X-Enlune-Client']).toBe('web');
    expect(init.credentials).toBe('same-origin');
  });

  it('restores the session from the cookie with an empty refresh body', async () => {
    const { client, fetchMock, storage } = cookieSetup((url) =>
      url.endsWith('/v1/auth/refresh') ? json(201, webTokens) : json(200, { ok: true }),
    );
    await expect(client.restoreSession()).resolves.toBe(true);
    const [, init] = fetchMock.mock.calls[0]!;
    expect(init.body).toBe('{}');
    expect(client.hasAccessToken()).toBe(true);
    await expect(storage.get()).resolves.toBeNull();
  });

  it('reports no session when the API has no cookie', async () => {
    const { client } = cookieSetup(() =>
      json(400, { error: { code: 'validation_failed', message: 'refreshToken required' } }),
    );
    await expect(client.restoreSession()).resolves.toBe(false);
    expect(client.hasAccessToken()).toBe(false);
  });

  it('logs out through the cookie', async () => {
    const { client, fetchMock } = cookieSetup(() => new Response(null, { status: 204 }));
    await client.setSession(webTokens);
    await client.logout();
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toBe('/api/v1/auth/logout');
    expect(init.body).toBe('{}');
    expect(client.hasAccessToken()).toBe(false);
  });
});
