/* InterPuente service worker.
 * - Glossary page and its data are cached so the glossary works offline after first load.
 * - Static build assets are cached on first use.
 * - Everything else goes to the network; navigations fall back to /offline.
 * Caches are cleared on sign-out (message {type: "clear"}).
 */
const VERSION = "v1";
const PAGES = `ip-pages-${VERSION}`;
const DATA = `ip-data-${VERSION}`;
const STATIC = `ip-static-${VERSION}`;
const OFFLINE_PAGES = ["/glossary"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(PAGES).then((c) => c.add(new Request("/offline", { credentials: "same-origin" }))).catch(() => {}),
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => !k.endsWith(VERSION)).map((k) => caches.delete(k))),
    ).then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "clear") {
    event.waitUntil(caches.keys().then((keys) => Promise.all(keys.map((k) => caches.delete(k)))));
  }
});

async function networkFirst(request, cacheName, cacheKey) {
  const cache = await caches.open(cacheName);
  try {
    const response = await fetch(request);
    if (response.ok && !response.redirected && response.type === "basic") {
      await cache.put(cacheKey || request, response.clone());
    }
    return response;
  } catch (err) {
    const cached = await cache.match(cacheKey || request);
    if (cached) return cached;
    throw err;
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(STATIC);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) await cache.put(request, response.clone());
  return response;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    event.respondWith(cacheFirst(request));
    return;
  }

  if (url.pathname === "/api/glossary") {
    event.respondWith(networkFirst(request, DATA, "/api/glossary"));
    return;
  }

  if (request.mode === "navigate") {
    const cacheable = OFFLINE_PAGES.includes(url.pathname);
    event.respondWith(
      (cacheable ? networkFirst(request, PAGES, url.pathname) : fetch(request)).catch(async () => {
        const cache = await caches.open(PAGES);
        return (await cache.match("/offline")) || Response.error();
      }),
    );
  }
});
