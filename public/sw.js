/* Vijaya Sweets & Bakery: service worker for admin order alerts. */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));

self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { title: 'Vijaya Sweets & Bakery', body: e.data ? e.data.text() : '' }; }
  e.waitUntil(self.registration.showNotification(d.title || 'New order', {
    body: d.body || '',
    icon: '/img/brand/vsb-logo-256.png',
    badge: '/img/favicon-48.png',
    tag: d.tag || undefined,
    renotify: !!d.tag,
    requireInteraction: true,
    vibrate: [200, 100, 200, 100, 200],
    data: { url: d.url || '/admin' }
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || '/admin', self.location.origin).href;
  e.waitUntil((async () => {
    const wins = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const w of wins) if (w.url.includes('/admin')) { await w.focus(); return w.navigate(url); }
    return self.clients.openWindow(url);
  })());
});
