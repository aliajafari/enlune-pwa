/* Web push for Enlune, loaded into the generated service worker (workbox importScripts).
 * The payload holds only generic copy and ids, never health details. */
/* global self, URL */
self.addEventListener('push', (event) => {
  let message;
  try {
    message = event.data ? event.data.json() : {};
  } catch {
    message = {};
  }
  const data = message.data || {};
  event.waitUntil(
    self.registration.showNotification(message.title || 'Enlune', {
      body: message.body || 'Something is waiting for you in Enlune.',
      icon: '/icons/icon-192.png',
      badge: '/icons/badge-96.png',
      tag: data.referenceId || undefined,
      data,
    }),
  );
});

/* A tap opens the matching screen: an open Enlune window navigates there, otherwise a new one. */
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const ref = event.notification.data && event.notification.data.referenceId;
  const url = ref ? '/open-notification?ref=' + encodeURIComponent(ref) : '/';
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const open = windows.find((client) => new URL(client.url).origin === self.location.origin);
      if (open) {
        await open.focus();
        open.postMessage({ type: 'enlune:navigate', url });
        return;
      }
      await self.clients.openWindow(url);
    })(),
  );
});
