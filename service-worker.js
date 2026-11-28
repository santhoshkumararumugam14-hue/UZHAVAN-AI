const CACHE_NAME = 'kisanmitra-ai-v24';
const STATIC_ASSETS = [
  '/static/style.css',
  '/static/part_c.css',
  '/static/script.js',
  '/districts.json',
  '/districts_latlon.json'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(STATIC_ASSETS))
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  // Never cache API, auth, or HTML document routes so login state is never stale
  if (
    url.pathname.startsWith('/api/')
    || url.pathname === '/'
    || url.pathname === '/login'
    || url.pathname === '/signup'
    || url.pathname === '/profile'
    || url.pathname === '/logout'
    || url.pathname === '/predict'
  ) {
    return event.respondWith(fetch(event.request));
  }
  // Network-first for HTML/CSS/JS so updates apply immediately, falling back to cache offline
  event.respondWith(
    fetch(event.request)
      .then(resp => {
        if (resp && resp.status === 200 && event.request.method === 'GET') {
          const clone = resp.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
        }
        return resp;
      })
      .catch(() => caches.match(event.request))
  );
});
