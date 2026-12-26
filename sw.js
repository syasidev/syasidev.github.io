/*
 * 케모미미 프렌즈 서비스 워커 (앱 설치 + 오프라인, 2026-12-17).
 * 같은 사이트 파일은 '네트워크 먼저': 언제나 새 버전을 받고, 받은 것을 캐시에 넣어 둔다.
 * 인터넷이 끊기면 캐시에서 꺼낸다 → 한 번 열어 본 게임은 오프라인에서도 열린다.
 * 다른 사이트(Firebase, 글꼴 CDN)는 건드리지 않는다. 파일 구조를 크게 바꾸면 CACHE 이름의 숫자를 올린다.
 */
const CACHE = 'kemo-v6';
const CORE = ['./', 'index.html', 'assets/css/base.css', 'assets/js/common.js', 'assets/js/catalog.js', 'assets/js/i18n.js',
  'assets/js/formats.js', 'assets/js/home-button.js', 'assets/favicon.svg', 'manifest.webmanifest', 'offline.html'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => Promise.all(CORE.map((u) => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  e.respondWith(
    fetch(req).then((res) => {
      if (res.ok && res.type === 'basic') {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
      }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then((hit) => {
      if (hit) return hit;
      if (req.mode === 'navigate') return caches.match(url.pathname.replace(/\/?$/, '/') + 'index.html').then((h) => h || caches.match('offline.html'));
      return Response.error();
    }))
  );
});
