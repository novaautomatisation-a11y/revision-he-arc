// Service worker minimal : l'app reste utilisable hors ligne après une première visite.
const CACHE = "revision-he-arc-2026-12-23T18:52:44Z";
const SHELL = ["./", "./index.html", "./app.js", "./app.css", "./manifest.webmanifest", "./icons/icon.svg"];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("revision-he-arc-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;
  // Serveur de la classe : jamais en cache (progression, compte, gestion des codes).
  if (url.pathname.startsWith("/api/")) return;
  // Écran du code (x-connexion) ou refus : on ne le garde pas comme page de l'appli.
  const aGarder = (res) => res.ok && !res.headers.get("x-connexion");

  // Pages : réseau d'abord, puis la coquille en cache.
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (aGarder(res)) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put("./index.html", copy)); }
          return res;
        })
        .catch(() => caches.match("./index.html"))
    );
    return;
  }

  // Fichiers : cache d'abord, mis à jour en arrière-plan.
  event.respondWith(
    caches.match(req).then((cached) => {
      const network = fetch(req)
        .then((res) => {
          if (aGarder(res)) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
