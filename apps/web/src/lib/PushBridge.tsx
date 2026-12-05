import { useEffect } from 'react';
import { useNavigate } from 'react-router';
import { useRefreshWebPush } from './push';

/**
 * Signed-in app only: keeps this browser's push registration fresh, and follows notification taps
 * that the service worker hands to an already open window.
 */
export function PushBridge() {
  const navigate = useNavigate();
  useRefreshWebPush();
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    const onMessage = (event: MessageEvent<{ type?: string; url?: string }>) => {
      const url = event.data?.url;
      if (event.data?.type === 'enlune:navigate' && url?.startsWith('/')) void navigate(url);
    };
    navigator.serviceWorker.addEventListener('message', onMessage);
    return () => navigator.serviceWorker.removeEventListener('message', onMessage);
  }, [navigate]);
  return null;
}
