/* 7.13 Service worker: guarda os arquivos e as fontes para jogar sem internet */
const CACHE = 'rad-v8';
const FILES = ['./', 'index.html', 'css/style.css?v=8', 'manifest.json', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/favicon.png',
  'js/text.js?v=8', 'js/data.js?v=8', 'js/roster.js?v=8', 'js/islands.js?v=8', 'js/progress.js?v=8', 'js/state.js?v=8', 'js/audio.js?v=8', 'js/units.js?v=8',
  'js/save.js?v=8', 'js/battle.js?v=8', 'js/enemies.js?v=8', 'js/attacks.js?v=8', 'js/ults.js?v=8', 'js/render.js?v=8', 'js/roll.js?v=8', 'js/ui.js?v=8', 'js/screens.js?v=8', 'js/main.js?v=8'];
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
