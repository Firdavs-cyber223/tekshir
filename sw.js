// Offline support: the whole app (checker + official agency list + guides) works without internet after the first visit.
const CACHE = "tekshir-v9";
const FILES = ["./", "index.html", "style.css", "app.js", "tools.js", "shot.js", "extras.js", "assistant.js", "checker.js", "manifest.json", "icon.svg",
  "content.json", "redflags.json", "agencies.json"];
self.addEventListener("install", (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  if (new URL(e.request.url).origin !== self.location.origin) return;   // never cache third-party responses
  e.respondWith(fetch(e.request).then((r) => { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});
