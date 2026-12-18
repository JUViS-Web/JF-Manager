const CACHE_NAME = "jf-manager-shell-v38";
const APP_FILES = [
  "./",
  "./index.html",
  "./umfrage.html",
  "./styles.css",
  "./app.js",
  "./central-calendar.js",
  "./wettbewerbs-manager.js",
  "./wettbewerbs-manager.css",
  "./messenger-ui.js",
  "./pager-manager.js",
  "./pager-manager.css",
  "./communication-manager.js",
  "./communication-manager.css",
  "./manifest.webmanifest",
  "./assets/jfm-icon-192.png",
  "./assets/jfm-icon.svg",
  "./assets/IMG_5573.jpeg"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key => key.startsWith("jf-manager-shell-") && key !== CACHE_NAME)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;

  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  const isAppShell = /\.(?:html|js|css)$/.test(url.pathname) || url.pathname.endsWith("/");
  if (!isAppShell) {
    event.respondWith(
      caches.match(event.request).then(cached => cached || fetch(event.request))
    );
    return;
  }

  // Prefer the deployed version. Use the cached shell only when offline.
  event.respondWith(
    fetch(event.request, { cache: "no-cache" })
      .then(response => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() => caches.match(event.request).then(cached => cached || caches.match("./index.html")))
  );
});