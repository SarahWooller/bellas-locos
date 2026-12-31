const BUILD_ID = "__BUILD_ID__";
const CACHE_NAME = `bellas-loco-${BUILD_ID}`;
const CORE_ASSETS = [
  "./",
  "./index.html",
  "./style.css",
  "./engine.js",
  "./maps.js",
  "./app.js",
  "./manifest.json",
  "./icons/icon.svg",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/apple-touch-icon.png",
  "./art/map-clouds.webp",
  "./art/country-taiwan.webp",
  "./art/country-cuba.webp",
  "./art/country-kenya.webp",
  "./art/country-britain.webp",
  "./art/country-new-zealand.webp",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      // Bypass HTTP cache when precaching so an update always fetches fresh files
      Promise.all(
        CORE_ASSETS.map((url) =>
          fetch(new Request(url, { cache: "reload" })).then((resp) => {
            if (resp && resp.ok) {
              return cache.put(url, resp);
            }
          })
        )
      )
    )
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k.startsWith("bellas-loco-") && k !== CACHE_NAME)
          .map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Cache-first for versioned country map artwork (cached on demand & cleared on new BUILD_ID)
  if (url.pathname.includes("/art/country-")) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((resp) => {
          if (resp && resp.ok) {
            const copy = resp.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return resp;
        });
      })
    );
    return;
  }

  // Network-first when online; instant cached fallback when offline
  event.respondWith(
    fetch(req)
      .then((resp) => {
        if (resp && resp.ok) {
          const copy = resp.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
        }
        return resp;
      })
      .catch(() =>
        caches.match(req).then((cached) => {
          if (cached) return cached;
          if (req.mode === "navigate") return caches.match("./index.html");
          return Response.error();
        })
      )
  );
});
