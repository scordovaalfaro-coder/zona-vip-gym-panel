// Service Worker básico para ZONA VIP GYM
// Permite instalar la PWA en el celular sin caché agresivo
// (para que siempre tenga la versión más nueva)

const VERSION = 'zvg-v1';

self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

// Estrategia: network-first (siempre buscar lo nuevo, usar caché solo si no hay red)
self.addEventListener('fetch', (event) => {
  // No cachear API calls (siempre datos frescos)
  if (event.request.url.includes('/api/')) return;
  // No cachear backups (downloads)
  if (event.request.url.includes('/backups/')) return;

  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request))
  );
});
