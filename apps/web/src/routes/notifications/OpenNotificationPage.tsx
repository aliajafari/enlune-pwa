import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import type { NotificationItem } from '@enlune/core';
import { Splash } from '@/components/Splash';
import { useAppMode } from '@/lib/mode';
import { useSession } from '@/lib/session';

/** Where a notification leads, from its inbox item's deep link. */
export function notificationPath(item: NotificationItem | undefined): string {
  if (!item) return '/';
  switch (item.deepLink.destination) {
    case 'consultation':
      return item.deepLink.consultationId
        ? `/consultation/${item.deepLink.consultationId}`
        : '/doctor';
    case 'partner':
      return '/partner';
    default:
      return '/';
  }
}

/**
 * A tapped notification lands here (`/open-notification?ref=`). The push carries only the reference
 * id, so the matching inbox item decides the screen; it is marked read on the way.
 */
export function OpenNotificationPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { api } = useSession();
  const { mode, setMode } = useAppMode();
  const ref = params.get('ref');

  useEffect(() => {
    let live = true;
    void (async () => {
      let item: NotificationItem | undefined;
      try {
        if (ref) item = (await api.notifications.inbox()).items.find((i) => i.referenceId === ref);
        if (item && !item.readAt) await api.notifications.markRead(item.id).catch(() => {});
      } catch {
        // Offline or signed out: fall back to the home screen.
      }
      if (!live) return;
      const path = notificationPath(item);
      // Personal screens open in the personal profile; a doctor's chat opens anywhere.
      if (mode === 'doctor' && path !== '/' && !path.startsWith('/consultation/')) setMode('user');
      void navigate(path, { replace: true });
    })();
    return () => {
      live = false;
    };
    // Runs once per tapped notification.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref]);

  return <Splash />;
}
