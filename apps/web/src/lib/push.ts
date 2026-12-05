import { useCallback, useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { isApiError } from '@enlune/core';
import { isIos, isStandalone } from './device';
import { useSession } from './session';
import { keyBytes, pushSupported, register, registration, removeWebPush } from './webPush';

export { pushSupported } from './webPush';

/**
 * Where web push stands in this browser:
 * - `unsupported`: no Push API (old browser, private window on some browsers)
 * - `needs-install`: iPhone/iPad Safari, which only delivers pushes to an installed web app
 * - `unavailable`: the server has web push turned off
 * - `blocked`: the person denied notifications for this site
 * - `off` / `on`
 */
export type PushState =
  'loading' | 'unsupported' | 'needs-install' | 'unavailable' | 'blocked' | 'off' | 'on';

export const pushStateKey = ['push', 'state'] as const;

/** The switch on the Notifications page. */
export function useWebPush() {
  const { api, signedIn } = useSession();
  const client = useQueryClient();
  const [busy, setBusy] = useState(false);
  const query = useQuery({
    queryKey: pushStateKey,
    enabled: signedIn,
    retry: false,
    staleTime: 0,
    queryFn: async (): Promise<PushState> => {
      if (!pushSupported()) return isIos() && !isStandalone() ? 'needs-install' : 'unsupported';
      try {
        await api.notifications.webPushKey();
      } catch (error) {
        if (isApiError(error) && error.status === 404) return 'unavailable';
        throw error;
      }
      if (Notification.permission === 'denied') return 'blocked';
      const subscription = await (await registration())?.pushManager.getSubscription();
      return subscription && Notification.permission === 'granted' ? 'on' : 'off';
    },
  });
  const set = useCallback((state: PushState) => client.setQueryData(pushStateKey, state), [client]);

  const enable = useCallback(async () => {
    setBusy(true);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        set(permission === 'denied' ? 'blocked' : 'off');
        return false;
      }
      const { publicKey } = await api.notifications.webPushKey();
      const worker = await navigator.serviceWorker.ready;
      const subscription = await worker.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: keyBytes(publicKey),
      });
      await register(api, subscription);
      set('on');
      return true;
    } finally {
      setBusy(false);
    }
  }, [api, set]);

  const disable = useCallback(async () => {
    setBusy(true);
    try {
      await removeWebPush(api);
      set('off');
    } finally {
      setBusy(false);
    }
  }, [api, set]);

  const state: PushState = query.data ?? (query.isError ? 'off' : 'loading');
  return { state, busy, enable, disable };
}

/**
 * On every signed-in start: when this browser is subscribed, register it again (the browser may
 * have rotated the subscription). No prompt is ever shown from here.
 */
export function useRefreshWebPush() {
  const { api, signedIn } = useSession();
  useEffect(() => {
    if (!signedIn || !pushSupported() || Notification.permission !== 'granted') return;
    void (async () => {
      try {
        const subscription = await (await registration())?.pushManager.getSubscription();
        if (subscription) await register(api, subscription);
      } catch {
        // Web push off on the server, or offline: try again next start.
      }
    })();
  }, [api, signedIn]);
}
