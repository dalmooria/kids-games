const CACHE_NAME = 'bunny-vroom-v2';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      cache.addAll([
        './',
        './manifest.json',
        './assets/characters/mochi_front.png',
        './assets/characters/mochi_back.png',
        './assets/characters/pingu_front.png',
        './assets/characters/pingu_back.png',
        './assets/characters/berry_front.png',
        './assets/characters/berry_back.png',
        './assets/characters/somi_front.png',
        './assets/characters/somi_back.png',
        './assets/characters/byuri_front.png',
        './assets/characters/byuri_back.png',
        './assets/characters/luna_front.png',
        './assets/characters/luna_back.png',
      ])
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  // 페이지(HTML)는 네트워크 우선: 새 버전 배포가 바로 보이도록
  if (event.request.mode === 'navigate') {
    event.respondWith(fetch(event.request).catch(() => caches.match('./')));
    return;
  }
  event.respondWith(
    caches.match(event.request).then((cached) => cached || fetch(event.request))
  );
});
