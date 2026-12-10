/* Service worker: guarda a app em cache para funcionar sem internet.
 * Ao alterar ficheiros, aumentar VERSAO para os dispositivos receberem a nova versão.
 */
const VERSAO = 'v1';
const CACHE = 'jogos-' + VERSAO;

const FICHEIROS = [
  './',
  'index.html',
  'css/style.css',
  'js/app.js',
  'manifest.webmanifest',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/apple-touch-icon.png'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE).then(cache => cache.addAll(FICHEIROS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(nomes => Promise.all(nomes.filter(n => n !== CACHE).map(n => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

// Primeiro a cache (rápido e offline); atualiza em segundo plano quando há internet.
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;

  event.respondWith(
    caches.open(CACHE).then(cache =>
      cache.match(req, { ignoreSearch: true }).then(emCache => {
        const daRede = fetch(req)
          .then(resp => {
            if (resp && resp.ok) cache.put(req, resp.clone());
            return resp;
          })
          .catch(() => emCache || (req.mode === 'navigate' ? cache.match('index.html') : undefined));
        return emCache || daRede;
      })
    )
  );
});
