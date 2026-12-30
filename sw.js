// v294: offline play. The game, its built-in art and the content packs are kept on the iPad, so it opens with no internet.
// Pictures that live on other websites are replaced by a plain text card while offline. Saves stay in the iPad's own storage, as before.
var V = 'btl-offline-4111';
var SHELL = ['./', './index.html', './manifest.webmanifest'];
var PH = '<svg xmlns="http://www.w3.org/2000/svg" width="500" height="360" viewBox="0 0 500 360"><rect width="500" height="360" fill="#1b0f0a"/><rect x="10" y="10" width="480" height="340" fill="none" stroke="#c6a15b" stroke-width="3"/><text x="250" y="170" text-anchor="middle" fill="#e4c98a" font-family="Georgia,serif" font-size="26">Picture not on this iPad</text><text x="250" y="208" text-anchor="middle" fill="#d3c196" font-family="Georgia,serif" font-size="20">It loads again when you are online</text></svg>';
self.addEventListener('install', function (e) { self.skipWaiting(); e.waitUntil(caches.open(V).then(function (c) { return c.addAll(SHELL).catch(function () { }); })); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== V; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener('message', function (e) {
  if (!e.data || e.data.t !== 'warm') return;
  e.waitUntil(caches.open(V).then(function (c) {
    return c.match('./index.html').then(function (r) { return r ? r.text() : ''; }).then(function (html) {
      var set = {}; (html.match(/img\/[A-Za-z0-9_\-\.]+\.(webp|png|jpg)/g) || []).forEach(function (u) { set['./' + u] = 1; });
      (e.data.list || []).forEach(function (u) { set[u] = 1; });
      var urls = Object.keys(set), i = 0;
      function next() { if (i >= urls.length) return; var u = urls[i++]; return c.match(u).then(function (hit) { return hit || fetch(u).then(function (res) { if (res && res.ok) return c.put(u, res); }).catch(function () { }); }).then(next); }
      var workers = []; for (var k = 0; k < 4; k++) workers.push(next()); return Promise.all(workers);
    });
  }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request; if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) {
    if (req.destination === 'image' || /\.(jpe?g|png|webp|gif|svg)(\?|$)/i.test(url.pathname)) {
      e.respondWith(fetch(req).catch(function () { return new Response(PH, { headers: { 'Content-Type': 'image/svg+xml' } }); }));
    }
    return;
  }
  var isDoc = req.mode === 'navigate' || /\/(index\.html)?$/.test(url.pathname);
  if (isDoc) {
    e.respondWith(fetch(req).then(function (res) { if (res && res.ok) { var cp = res.clone(); caches.open(V).then(function (c) { c.put('./index.html', cp); }); } return res; }).catch(function () { return caches.open(V).then(function (c) { return c.match('./index.html').then(function (r) { return r || c.match('./'); }); }); }));
    return;
  }
  e.respondWith(caches.open(V).then(function (c) {
    return c.match(req, { ignoreSearch: true }).then(function (hit) {
      var net = fetch(req).then(function (res) { if (res && res.ok) c.put(req, res.clone()); return res; }).catch(function () { return hit; });
      return hit || net;
    });
  }));
});
