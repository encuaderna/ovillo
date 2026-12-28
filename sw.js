/* Generado por herramientas/armar.py */
const CACHE = "ovillo-e237c94f", CACHE_LIB = "ovillo-lib-2551a460";
const ARCHIVOS = ["./", "./index.html", "./lector.js", "./tapiz.js", "./tejer.js", "./tapices.js", "./leer.js", "./manifest.webmanifest", "./icon.svg", "./icon-192.png", "./icon-512.png", "./fuentes/opendyslexic-latin-400-normal.woff2", "./fuentes/opendyslexic-latin-700-normal.woff2"];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS.map(a => new Request(a, {cache: "reload"})))).then(() => self.skipWaiting())); });
// Solo borra versiones viejas de Ovillo: el dominio se comparte con otras apps.
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("ovillo-") && k !== CACHE && k !== CACHE_LIB).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  const esLib = u.href.startsWith(new URL("lib/", self.registration.scope).href);
  e.respondWith(caches.open(esLib ? CACHE_LIB : CACHE).then(c => c.match(e.request, {ignoreSearch: true}).then(r => r || fetch(e.request).then(resp => {
    if (resp.status === 200) c.put(e.request, resp.clone());
    return resp;
  }).catch(err => { if (e.request.mode === "navigate") return c.match("./index.html"); throw err; }))));
});
