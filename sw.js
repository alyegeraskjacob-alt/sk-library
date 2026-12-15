/* SK DIGITAL LIBRARY : le site reste ouvert hors connexion (pages déjà visitées).
   Réseau d'abord, cache en secours. Supabase et les paiements ne sont jamais mis en cache. */
const V = "skdl-v3";
const SHELL = ["./", "index.html", "css/style.css", "css/site.css", "js/config.js", "js/dialogs.js",
  "js/app-1.js", "js/app-2.js", "js/auth.js", "js/reader.js", "js/premium.js", "js/reviews.js"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(V).then(c => Promise.allSettled(SHELL.map(u => c.add(u)))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.method !== "GET" || new URL(r.url).origin !== location.origin) return;
  e.respondWith(
    fetch(r).then(res => { const c = res.clone(); caches.open(V).then(x => x.put(r, c)); return res; })
      .catch(() => caches.match(r).then(m => m || caches.match("index.html")))
  );
});
