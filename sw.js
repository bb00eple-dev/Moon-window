/* 월창 기록소 — 오프라인 지원. 새 버전을 올릴 때 VERSION만 바꾸면 돼요. */
const VERSION = 'v52-202612250900';
const CACHE = 'mw-log-' + VERSION;
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './images/moon-day.jpg', './images/moon-night.jpg', './images/sea-day.jpg', './images/sea-deep.jpg', './images/mul-jelly.jpg', './images/mul-light.jpg', './images/cloud.jpg'];
self.addEventListener('install', e => {
  /* 브라우저에 남은 예전 파일 말고 서버의 새 파일을 받아 둠 */
  e.waitUntil(caches.open(CACHE).then(c => Promise.allSettled(CORE.map(u => fetch(u, { cache: 'reload' }).then(r => r.ok && c.put(u, r))))));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('mw-log') && k !== CACHE && k !== 'mw-log-fonts').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  /* 앱 화면: 인터넷이 되면 언제나 최신 파일, 안 되면 저장해 둔 파일 */
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req, { cache: 'no-store' }).then(r => { if (r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put('./index.html', cp)); } return r; })
      .catch(() => caches.match('./index.html').then(r => r || caches.match('./'))));
    return;
  }
  /* 글꼴: 저장해 둔 걸 먼저 쓰고 뒤에서 갱신 */
  if (/fonts\.(googleapis|gstatic)\.com$|cdn\.jsdelivr\.net$/.test(url.hostname)) {
    e.respondWith(caches.open('mw-log-fonts').then(c => c.match(req).then(hit => {
      if (hit && hit.type === 'opaque' && req.mode === 'cors') hit = null;   // 글꼴 이름 찾기 같은 cors 요청엔 opaque 저장본을 주지 않음
      const net = fetch(req).then(r => { if (r.ok || (r.type === 'opaque' && req.mode !== 'cors')) c.put(req, r.clone()); return r; }).catch(() => hit || Response.error());
      return hit || net;
    })));
    return;
  }
  /* 같은 사이트의 그림·아이콘: 인터넷 먼저, 안 되면 저장본 */
  if (url.origin === location.origin) e.respondWith(fetch(req).then(r => { if (r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(req, cp)); } return r; }).catch(() => caches.match(req)));
});
