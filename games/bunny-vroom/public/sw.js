// 같은 주소(origin)의 다른 사이트 캐시는 건드리지 않도록 이 게임의 캐시만 다룬다
const CACHE_PREFIX = 'bunny-vroom-';
const CACHE_NAME = CACHE_PREFIX + 'v3';
const matchOwn = (request) => caches.open(CACHE_NAME).then((cache) => cache.match(request));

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
      Promise.all(keys.filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  // 페이지(HTML)는 네트워크 우선: 새 버전 배포가 바로 보이도록
  if (event.request.mode === 'navigate') {
    event.respondWith(fetch(event.request).catch(() => matchOwn('./')));
    return;
  }
  event.respondWith(
    matchOwn(event.request).then((cached) => cached || fetch(event.request))
  );
});
