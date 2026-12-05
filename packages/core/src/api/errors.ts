/** Stable error codes the app reacts to. Unknown backend messages map to a status-based code. */
export type ApiErrorCode =
  | 'network_error'
  | 'validation_failed'
  | 'invalid_authentication'
  | 'email_not_verified'
  | 'email_already_registered'
  | 'invalid_email_verification_token'
  | 'token_expired'
  | 'unauthorized'
  | 'forbidden'
  | 'not_found'
  | 'conflict'
  | 'rate_limited'
  | 'bad_request'
  | 'server_error'
  | 'unknown';

export type FieldErrors = Record<string, string[]>;

export class ApiError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;
  readonly fieldErrors: FieldErrors;

  constructor(input: {
    status: number;
    code: ApiErrorCode;
    message: string;
    fieldErrors?: FieldErrors;
  }) {
    super(input.message);
    this.name = 'ApiError';
    this.status = input.status;
    this.code = input.code;
    this.fieldErrors = input.fieldErrors ?? {};
  }
}

export function isApiError(value: unknown): value is ApiError {
  return value instanceof ApiError;
}

const KNOWN_CODES: readonly ApiErrorCode[] = [
  'invalid_authentication',
  'email_not_verified',
  'email_already_registered',
  'invalid_email_verification_token',
];

function codeForStatus(status: number): ApiErrorCode {
  if (status === 400) return 'bad_request';
  if (status === 401) return 'unauthorized';
  if (status === 403) return 'forbidden';
  if (status === 404) return 'not_found';
  if (status === 409) return 'conflict';
  if (status === 410) return 'token_expired';
  if (status === 429) return 'rate_limited';
  if (status >= 500) return 'server_error';
  return 'unknown';
}

/**
 * class-validator messages start with the property path, e.g. "email must be an email" or
 * "property foo should not exist". Returns the field name or null.
 */
function fieldOf(message: string): string | null {
  const unknownProp = /^property (\S+) should not exist$/.exec(message);
  if (unknownProp?.[1]) return unknownProp[1];
  const first = /^([A-Za-z][\w.]*)\s/.exec(message);
  return first?.[1] ?? null;
}

/**
 * Maps a NestJS error body (`{ statusCode, message: string | string[], error }`) to ApiError.
 */
export function toApiError(status: number, body: unknown): ApiError {
  const raw =
    body && typeof body === 'object' && 'message' in body
      ? (body as { message: unknown }).message
      : undefined;

  if (Array.isArray(raw)) {
    const fieldErrors: FieldErrors = {};
    const messages = raw.filter((m): m is string => typeof m === 'string');
    for (const m of messages) {
      const field = fieldOf(m) ?? '_';
      (fieldErrors[field] ??= []).push(m);
    }
    return new ApiError({
      status,
      code: 'validation_failed',
      message: messages[0] ?? 'Invalid request',
      fieldErrors,
    });
  }

  const message = typeof raw === 'string' ? raw : `Request failed with status ${status}`;
  const code = (KNOWN_CODES as readonly string[]).includes(message)
    ? (message as ApiErrorCode)
    : codeForStatus(status);
  return new ApiError({ status, code, message });
}

export function networkError(cause: unknown): ApiError {
  const err = new ApiError({
    status: 0,
    code: 'network_error',
    message: cause instanceof Error ? cause.message : 'Network request failed',
  });
  return err;
}
