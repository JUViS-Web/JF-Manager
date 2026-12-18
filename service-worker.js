importScripts("./precache-manifest.js");

const MANIFEST = self.JF_PRECACHE_MANIFEST || { version: "jf-manager-shell-fallback", assets: ["./", "./index.html", "./offline.html"] };
const CACHE_NAME = MANIFEST.version;
const CACHE_PREFIX = "jf-manager-";
const CDN_CACHE = "jf-manager-cdn-v1";
const OFFLINE_URL = new URL("./offline.html", self.location.href).toString();
const PRECACHE_URLS = [...new Set(MANIFEST.assets.map(path => new URL(path, self.location.href).toString()))];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    // Installation is atomic: do not activate a worker with an incomplete app shell.
    await cache.addAll(PRECACHE_URLS);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME && key !== CDN_CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Cache only static files from the explicitly used jsDelivr CDN. API traffic is never cached.
  if (url.origin !== self.location.origin) {
    if (url.hostname !== "cdn.jsdelivr.net") return;
    event.respondWith((async () => {
      const cache = await caches.open(CDN_CACHE);
      try {
        const response = await fetch(request);
        if (response.ok && response.type !== "opaque") await cache.put(request, response.clone());
        return response;
      } catch {
        return (await cache.match(request)) || new Response("Offline: CDN-Datei wurde noch nicht geladen.", { status: 503, statusText: "Offline" });
      }
    })());
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      try {
        const response = await fetch(request);
        if (response.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put(request, response.clone());
        }
        return response;
      } catch {
        const cache = await caches.open(CACHE_NAME);
        return (await cache.match(request)) || (await cache.match(new URL("./index.html", self.location.href).toString())) || (await cache.match(OFFLINE_URL));
      }
    })());
    return;
  }

  // Static same-origin assets use cache-first. The manifest guarantees that all
  // shipped local modules and styles are available after a successful install.
  if (PRECACHE_URLS.includes(url.toString()) || /\.(?:html|js|css|webmanifest|png|svg|jpe?g|webp|ico|woff2?)$/i.test(url.pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request, { ignoreSearch: true });
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (response.ok) await cache.put(request, response.clone());
        return response;
      } catch {
        return new Response("Offline: Diese Datei wurde noch nicht lokal gespeichert.", { status: 503, statusText: "Offline" });
      }
    })());
  }
});

self.addEventListener("message", event => {
  if (event.data?.type === "JF_MANAGER_SKIP_WAITING") self.skipWaiting();
});
