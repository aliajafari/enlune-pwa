import type { Endpoints } from '@enlune/core';
import { browserLabel, existingInstallationId, installationId } from './device';

export function pushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

export async function registration(): Promise<ServiceWorkerRegistration | null> {
  if (!pushSupported()) return null;
  return (await navigator.serviceWorker.getRegistration()) ?? null;
}

export function keyBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const padded = base64url.replace(/-/g, '+').replace(/_/g, '/');
  const raw = atob(padded + '='.repeat((4 - (padded.length % 4)) % 4));
  const bytes = new Uint8Array(new ArrayBuffer(raw.length));
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  return bytes;
}

export async function register(api: Endpoints, subscription: PushSubscription) {
  await api.notifications.registerDevice({
    installationId: installationId(),
    platform: 'web',
    provider: 'webpush',
    pushToken: JSON.stringify(subscription.toJSON()),
    deviceLabel: browserLabel(),
  });
}

/**
 * Turns this browser's notifications off on the server and in the browser (sign-out, or the
 * switch). Never throws: signing out must not fail because of it.
 */
export async function removeWebPush(api: Endpoints): Promise<void> {
  try {
    const id = existingInstallationId();
    const subscription = await (await registration())?.pushManager.getSubscription();
    if (subscription) await subscription.unsubscribe();
    if (id && subscription) await api.notifications.removeDevice(id);
  } catch {
    // Already gone, offline, or the session ended first.
  }
}
