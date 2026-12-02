import { isApiError } from '../api/errors';

export const messages = {
  network: "Can't reach Enlune. Check your connection and try again.",
  generic: 'Something went wrong. Please try again.',
  rateLimited: 'Too many attempts. Wait a minute and try again.',
  wrongPassword: 'Email or password is incorrect.',
  emailTaken: 'An account with this email already exists. Sign in instead.',
  unverified: 'Confirm your email first. Open the link we sent you, or send a new one.',
  oauthFailed: "We couldn't sign you in with that account. Try again or use your email.",
  oauthNameRequired: 'We need your name to create the account. Try again and share your name.',
  resetInvalid: 'This reset link is not valid. Request a new one.',
  resetExpired: 'This reset link has expired or was already used. Request a new one.',
  verifyInvalid: 'This confirmation link is not valid.',
  verifyExpired: 'This confirmation link has expired or was already used.',
} as const;

/** Friendly copy for class-validator field errors returned by the backend. */
const fieldMessages: Record<string, string> = {
  email: 'Enter a valid email address.',
  password: 'Use 8 to 200 characters.',
  name: 'Use 1 to 80 characters.',
};

export function fieldErrorsFrom(error: unknown): Record<string, string> {
  if (!isApiError(error) || error.code !== 'validation_failed') return {};
  const out: Record<string, string> = {};
  for (const field of Object.keys(error.fieldErrors)) {
    if (fieldMessages[field]) out[field] = fieldMessages[field];
  }
  return out;
}

/** Errors every auth call shares: offline, throttled, server down. */
export function commonErrorMessage(error: unknown): string {
  if (!isApiError(error)) return messages.generic;
  if (error.code === 'network_error') return messages.network;
  if (error.code === 'rate_limited') return messages.rateLimited;
  return messages.generic;
}
