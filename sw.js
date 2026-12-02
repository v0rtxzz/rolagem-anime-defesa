/* 7.13 Service worker: guarda os arquivos e as fontes para jogar sem internet */
const CACHE = 'rad-v10';
const FILES = ['./', 'index.html', 'css/style.css?v=10', 'manifest.json', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/favicon.png',
  'js/text.js?v=10', 'js/data.js?v=10', 'js/roster.js?v=10', 'js/islands.js?v=10', 'js/progress.js?v=10', 'js/state.js?v=10', 'js/audio.js?v=10', 'js/units.js?v=10',
  'js/save.js?v=10', 'js/battle.js?v=10', 'js/enemies.js?v=10', 'js/attacks.js?v=10', 'js/ults.js?v=10', 'js/render.js?v=10', 'js/roll.js?v=10', 'js/ui.js?v=10', 'js/help.js?v=10', 'js/screens.js?v=10', 'js/main.js?v=10'];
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
    : fetch(req, { cache: 'no-cache' }).then(res => { const cp = res.clone(); caches.open(CACHE).then(c => c.put(req, cp)); return res; }).catch(() => caches.match(req, { ignoreSearch: false }).then(r => r || caches.match('index.html'))));
});
