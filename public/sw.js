const CACHE_NAME = 'tt-hub-shell-v1';

self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin || url.pathname.startsWith('/api/')) {
    return;
  }

  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request))
  );
});

self.addEventListener('push', (event) => {
  if (!event.data) return;

  let payload = {};
  try {
    payload = event.data.json();
  } catch {
    payload = {
      notification: {
        title: 'Time Twisters Hub',
        body: event.data.text()
      }
    };
  }

  const notifData = payload.notification || {};
  const extraData = payload.data || {};

  const title = notifData.title || extraData.title || 'Time Twisters Hub';
  const targetTab = extraData.targetTab || 'home';

  const options = {
    body: notifData.body || extraData.body || '',
    icon: notifData.icon || '/logo.png',
    badge: notifData.badge || '/logo.png',
    tag: extraData.tag || 'time-twisters-push',
    renotify: true,
    data: {
      targetTab,
      url: extraData.url || `/?tab=${encodeURIComponent(targetTab)}`
    }
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetTab = event.notification?.data?.targetTab || 'home';
  const targetUrl = `/?tab=${encodeURIComponent(targetTab)}`;

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.startsWith(self.location.origin) && 'focus' in client) {
          return client.focus().then((focusedClient) => {
            if (focusedClient && 'postMessage' in focusedClient) {
              focusedClient.postMessage({ type: 'OPEN_TAB', tab: targetTab });
            }
          });
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});