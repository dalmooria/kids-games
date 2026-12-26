// 같은 주소(origin)의 다른 캐시는 건드리지 않도록 이 게임의 캐시만 다룬다
const CACHE_PREFIX = 'blocky-fishing-';
const CACHE_NAME = CACHE_PREFIX + 'v1';
const FILES = ['./', './style.css', './fonts/fonts.css', './vendor/three-0.159.0.min.js', '../../shared/guard.js',
  ...['data', 'models', 'world', 'detail', 'props', 'audio', 'online', 'game', 'ui', 'main'].map((n) => `./js/${n}.js`)];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(FILES)));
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
  const { request } = event;
  if (request.method !== 'GET' || !request.url.startsWith(self.location.origin)) return;
  event.respondWith(caches.open(CACHE_NAME).then(async (cache) => {
    // 글꼴과 three.js 는 내용이 바뀌지 않으므로 캐시 우선
    const fixed = /\.woff2$|\/vendor\//.test(request.url);
    const cached = fixed && await cache.match(request);
    if (cached) return cached;
    // 나머지는 네트워크 우선: 새 버전 배포가 바로 보이도록
    try {
      const res = await fetch(request);
      if (res.status === 200) event.waitUntil(cache.put(request, res.clone()));
      return res;
    } catch (e) {
      const old = await cache.match(request);
      if (old) return old;
      throw e;
    }
  }));
});
