const CACHE_NAME = 'ovalia-pwa-v17';
const DATA_CACHE = 'ovalia-data-v17';

const CORE_ASSETS = [
  './',
  './index.html',
  './icons/ovalia-logo-512.png',
  './icons/ovalia-logo.svg',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k !== CACHE_NAME && k !== DATA_CACHE)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Ne jamais mettre en cache les endpoints locaux /api/
  if (url.pathname.startsWith('/api/')) return;

  // Données JSON dynamiques : Network First avec secours cache
  if (url.pathname.includes('/data/')) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(DATA_CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  // Manifest PWA : toujours Network First sans cache HTTP pour éviter les WebAPK obsolètes
  if (url.pathname.endsWith('manifest.webmanifest')) {
    event.respondWith(
      fetch(request, { cache: 'no-store' }).catch(() => caches.match(request))
    );
    return;
  }

  // Navigation HTML : Network First pour toujours obtenir la dernière version
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // Ressources applicatives : Stale-While-Revalidate
  event.respondWith(
    caches.match(request).then((cached) => {
      const networkFetch = fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached);
      return cached || networkFetch;
    })
  );
});

// Notifications Push ciblées (opt-in)
self.addEventListener('push', (event) => {
  if (!event.data) return;
  let payload = { title: 'OVALIA', body: 'Nouvelle alerte rugby', url: './' };
  try {
    const parsed = event.data.json();
    payload = {
      title: typeof parsed.title === 'string' ? parsed.title : 'OVALIA',
      body: typeof parsed.body === 'string' ? parsed.body : 'Nouvelle alerte rugby',
      url: typeof parsed.url === 'string' && parsed.url.startsWith('https://') ? parsed.url : './',
    };
  } catch {
    payload.body = event.data.text();
  }

  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: './icons/ovalia-logo-512.png',
      badge: './icons/ovalia-logo-512.png',
      data: { url: payload.url },
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = (event.notification.data && event.notification.data.url) || './';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ('focus' in client) return client.focus();
      }
      return self.clients.openWindow(targetUrl);
    })
  );
});
