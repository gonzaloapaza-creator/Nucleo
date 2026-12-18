/* Cambiar BUILD al publicar una actualización. Nunca elimina cachés de otras apps:
   solo las de este juego en este mismo ámbito (prefijo actual y prefijos anteriores del proyecto). */
const SCOPE = new URL(self.registration.scope).pathname;
const PREFIX = "nucleo-ultima-luz-" + SCOPE + "-";
// Hasta la v5.0 el proyecto se llamaba "nucleo-horizonte": sus cachés se limpian al activar.
const OLD_PREFIXES = ["nucleo-horizonte-v4-" + SCOPE + "-"];
const BUILD = PREFIX + "20261217-orden-2";
const PORTRAITS = ["base", "talk", "focus", "command", "worry", "alarm", "surprise", "think", "idea", "cheer", "peace", "laugh"].map(
  (k) => "assets/LITH/web/lith-" + k + ".webp",
);
const FILES = [
  "./",
  "index.html",
  "css/styles.css",
  "css/campaign.css",
  "css/visual.css",
  "js/config.js",
  "js/campaign.js",
  "js/storage.js",
  "js/audio.js",
  "js/engine.js",
  "js/renderer.js",
  "js/platform.js",
  "js/presentation.js",
  "js/lith-companion.js",
  "js/lith.js",
  "js/app.js",
  "manifest.webmanifest",
  "assets/icon.svg",
  "assets/icon-192.png",
  "assets/icon-512.png",
  "assets/icon-maskable.png",
  ...PORTRAITS,
];
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(BUILD).then((cache) => cache.addAll(FILES)));
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k !== BUILD && [PREFIX, ...OLD_PREFIXES].some((p) => k.startsWith(p)))
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});
self.addEventListener("message", (event) => {
  if (event.data?.type === "ACTIVATE_UPDATE") self.skipWaiting();
});
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (
    event.request.method !== "GET" ||
    url.origin !== self.location.origin ||
    !url.href.startsWith(self.registration.scope)
  )
    return;
  event.respondWith(
    caches.open(BUILD).then(async (cache) => {
      // Un conjunto coherente de scripts y HTML por versión, también sin red.
      const known = await cache.match(event.request, { ignoreSearch: true });
      if (known) return known;
      try {
        return await fetch(event.request);
      } catch (error) {
        if (event.request.mode === "navigate")
          return await cache.match("index.html");
        throw error;
      }
    }),
  );
});
