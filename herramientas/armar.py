"""Prepara Ovillo para publicar. Uso: python3 herramientas/armar.py [ruta/ovillo.html]
1. Escribe sw.js con una versión nueva cuando cambia algún archivo (así los teléfonos toman la actualización).
2. Si se indica una ruta, arma ahí la copia de un solo archivo, sin lector de PDF ni de fotos."""
import hashlib, pathlib, re, sys
base = pathlib.Path(__file__).resolve().parent.parent
NUCLEO = ["index.html", "lector.js", "tapiz.js", "tejer.js", "tapices.js", "leer.js", "manifest.webmanifest", "icon.svg", "icon-192.png", "icon-512.png", "fuentes/opendyslexic-latin-400-normal.woff2", "fuentes/opendyslexic-latin-700-normal.woff2"]
ver = hashlib.sha1(b"".join((base / f).read_bytes() for f in NUCLEO)).hexdigest()[:8]
lib = hashlib.sha1(b"".join(f.read_bytes() for f in sorted((base / "lib").rglob("*")) if f.is_file())).hexdigest()[:8]
lista = ", ".join(['"./"'] + [f'"./{f}"' for f in NUCLEO])
(base / "sw.js").write_text(f'''/* Generado por herramientas/armar.py */
const CACHE = "ovillo-{ver}", CACHE_LIB = "ovillo-lib-{lib}";
const ARCHIVOS = [{lista}];
self.addEventListener("install", e => {{ e.waitUntil(caches.open(CACHE).then(c => c.addAll(ARCHIVOS.map(a => new Request(a, {{cache: "reload"}})))).then(() => self.skipWaiting())); }});
// Solo borra versiones viejas de Ovillo: el dominio se comparte con otras apps.
self.addEventListener("activate", e => {{ e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("ovillo-") && k !== CACHE && k !== CACHE_LIB).map(k => caches.delete(k)))).then(() => self.clients.claim())); }});
self.addEventListener("fetch", e => {{
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return;
  const esLib = u.href.startsWith(new URL("lib/", self.registration.scope).href);
  e.respondWith(caches.open(esLib ? CACHE_LIB : CACHE).then(c => c.match(e.request, {{ignoreSearch: true}}).then(r => r || fetch(e.request).then(resp => {{
    if (resp.status === 200) c.put(e.request, resp.clone());
    return resp;
  }}).catch(err => {{ if (e.request.mode === "navigate") return c.match("./index.html"); throw err; }}))));
}});
''', encoding="utf-8")
print("sw.js versión", ver)
if len(sys.argv) > 1:
    h = (base / "index.html").read_text(encoding="utf-8")
    h = re.sub(r'<script src="([\w.]+)"></script>', lambda m: "<script>\n" + (base / m[1]).read_text(encoding="utf-8") + "</script>", h)
    h = re.sub(r'<link rel="(manifest|icon|apple-touch-icon)"[^>]*>\n', "", h)
    h = re.sub(r'<script>if \("serviceWorker".*?</script>\n', "", h, flags=re.S)
    pathlib.Path(sys.argv[1]).write_text(h, encoding="utf-8")
    print("copia de un archivo:", sys.argv[1])
