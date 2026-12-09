self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(clients.claim());
});

self.addEventListener('fetch', (event) => {
  event.respondWith(fetch(event.request));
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
  const options = {
    body: notifData.body || extraData.body || '',
    icon: notifData.icon || '/logo.png',
    badge: notifData.badge || '/logo.png',
    tag: extraData.tag || 'time-twisters-push',
    renotify: true,
    data: {
      targetTab: extraData.targetTab || 'home',
      url: extraData.url || '/'
    }
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetTab = event.notification?.data?.targetTab || 'home';
  const targetUrl = `/?tab=${encodeURIComponent(targetTab)}`;

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          client.focus();
          if ('postMessage' in client) {
            client.postMessage({ type: 'OPEN_TAB', tab: targetTab });
          }
          return;
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
    })
  );
});