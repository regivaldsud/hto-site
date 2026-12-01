/* Guarda só a casca do site (páginas, estilo, fontes, ícones) para abrir
   rápido e sem internet. As vagas e os pedidos NUNCA vêm do cache: vão
   sempre ao sistema da recepção. Mudou o site? Troque a VERSAO. */
var VERSAO = 'hto-site-4.46.0-b';
var CASCA = ['./', 'index.html', 'styles.css', 'app.js', 'tema.js', 'hotel-dados.js', 'manifest.webmanifest',
  'fonts/archivo-latin.woff2', 'fonts/inter-latin.woff2', 'fonts/inter-latin-ext.woff2', 'fonts/roboto-mono-latin.woff2',
  'img/mark.svg', 'img/favicon.svg', 'img/HTO-192.png'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSAO).then(function (c) { return c.addAll(CASCA); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== VERSAO; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== self.location.origin) return;   // a API vai direto à rede
  /* Rede primeiro (o site sempre atualizado); sem rede, a casca guardada. */
  e.respondWith(fetch(e.request).then(function (r) {
    var copia = r.clone(); caches.open(VERSAO).then(function (c) { c.put(e.request, copia); });
    return r;
  }).catch(function () { return caches.match(e.request).then(function (r) { return r || caches.match('index.html'); }); }));
});
