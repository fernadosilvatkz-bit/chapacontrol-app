/* ChapaControl v115 — service worker.
   Cache-first SÓ para o app (mesma origem, GET). Nunca intercepta chamadas
   ao Supabase (outra origem) nem POST/PUT/DELETE: o estoque sempre vai
   direto ao servidor, sem risco de dado velho na gravação. */
var CACHE = "chapacontrol-v124";
var CORE = ["./", "./chapacontrol-v124.html", "./manifest.json"];

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) { return c.addAll(CORE); }).catch(function () {})
  );
  self.skipWaiting();
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    })
  );
  self.clients.claim();
});

self.addEventListener("fetch", function (e) {
  var u;
  try { u = new URL(e.request.url); } catch (x) { return; }
  if (e.request.method !== "GET") return;
  if (u.origin !== self.location.origin) return; /* Supabase e CDN passam direto */
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(function (hit) {
      var net = fetch(e.request).then(function (r) {
        if (r && r.ok) { var cp = r.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, cp); }); }
        return r;
      }).catch(function () { return hit; });
      return hit || net;
    })
  );
});
