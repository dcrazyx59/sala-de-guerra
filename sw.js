/*
 * The players' app kept on the phone, so its icon opens at a table with no
 * internet. Only this page's own few files: the war room itself is on the house
 * wifi, is never asked for from here and never kept.
 */
const CACHE = "sala-1";
const OWN = ["./", "manifest.webmanifest", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png", "icons/apple-touch-icon.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(OWN))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((name) => name !== CACHE).map((name) => caches.delete(name))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  // The master's computer, or anything else that is not this page: the browser's own business.
  if (e.request.method !== "GET" || url.origin !== self.location.origin) return;
  /*
   * The copy on the phone at once, and a fresh one fetched behind it for next
   * time. Waiting for the network first would hang on a wifi with no internet
   * for as long as the phone took to give up on it.
   */
  e.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const had = await cache.match(e.request, { ignoreSearch: true });
      const fresh = fetch(e.request).then((res) => {
        if (res.ok) void cache.put(e.request, res.clone());
        return res;
      });
      if (!had) return fresh;
      fresh.catch(() => undefined);
      return had;
    })
  );
});
