// Nocta service worker: lets the app open with no connection and install to a phone's home screen.
// The app page is always fetched fresh when online (so updates show up at once); the saved copy is only used offline.
// Live prices (Capital.com) and Edge Ledger are never cached.
const V = "nocta-v1";
const SHELL = ["./", "./manifest.webmanifest", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/apple-touch-icon.png"];
const CDN = /^https:\/\/(cdn\.jsdelivr\.net\/npm\/lightweight-charts@|fonts\.googleapis\.com\/|fonts\.gstatic\.com\/)/;

self.addEventListener("install", e => {
  e.waitUntil(caches.open(V).then(c => Promise.all(SHELL.map(u => c.add(u).catch(() => {})))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin === location.origin && url.pathname.startsWith("/api/")) return; // sync: always live, never cached
  if (url.origin === location.origin) {
    if (req.mode === "navigate") {
      // network first, offline falls back to the saved app page
      e.respondWith(fetch(req).then(r => { if (r.ok && !r.redirected) { const c = r.clone(); caches.open(V).then(x => x.put("./", c)); } return r; })
        .catch(() => caches.match("./").then(r => r || caches.match(req))));
      return;
    }
    // icons, manifest: use the saved copy, refresh it in the background
    e.respondWith(caches.match(req).then(hit => {
      const net = fetch(req).then(r => { if (r.ok) { const c = r.clone(); caches.open(V).then(x => x.put(req, c)); } return r; }).catch(() => hit);
      return hit || net;
    }));
    return;
  }
  if (CDN.test(req.url)) {
    // chart library and fonts: versioned files, keep the first good copy
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => { if (r.ok || r.type === "opaque") { const c = r.clone(); caches.open(V).then(x => x.put(req, c)); } return r; })));
  }
});
