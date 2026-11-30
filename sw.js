/* 7.13 Service worker: guarda os arquivos e as fontes para jogar sem internet */
const CACHE = 'rad-v6';
const FILES = ['./', 'index.html', 'css/style.css?v=6', 'manifest.json', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/favicon.png',
  'js/text.js?v=6', 'js/data.js?v=6', 'js/roster.js?v=6', 'js/progress.js?v=6', 'js/state.js?v=6', 'js/audio.js?v=6', 'js/units.js?v=6',
  'js/save.js?v=6', 'js/battle.js?v=6', 'js/enemies.js?v=6', 'js/attacks.js?v=6', 'js/ults.js?v=6', 'js/render.js?v=6', 'js/roll.js?v=6', 'js/ui.js?v=6', 'js/main.js?v=6'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const isFont = /fonts\.(googleapis|gstatic)\.com/.test(req.url);
  // rede primeiro para os arquivos do jogo (pega versões novas); cache primeiro para as fontes
  e.respondWith(isFont
    ? caches.match(req).then(r => r || fetch(req).then(res => { const cp = res.clone(); caches.open(CACHE).then(c => c.put(req, cp)); return res; }))
    : fetch(req).then(res => { const cp = res.clone(); caches.open(CACHE).then(c => c.put(req, cp)); return res; }).catch(() => caches.match(req, { ignoreSearch: false }).then(r => r || caches.match('index.html'))));
});
