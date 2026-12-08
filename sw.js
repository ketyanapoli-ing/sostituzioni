// Sostituzioni - uso offline, ma sempre con la versione più recente quando c'è internet.
const CACHE = "sostituzioni-v28";
const BASE = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png"];

self.addEventListener("install", e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(
    BASE.map(u => fetch(new Request(u, { cache: "reload" })).then(r => r.ok && c.put(u, r)).catch(() => { }))
  )));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return; // OneDrive e altri servizi: non toccarli
  // Prima internet (versione aggiornata); solo se manca la rete usa la copia salvata.
  e.respondWith(
    fetch(new Request(req, { cache: "reload" })).then(r => {
      if (r && r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)).catch(() => { }); }
      return r;
    }).catch(() => caches.match(req).then(m => m || caches.match("./index.html")))
  );
});
