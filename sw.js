const CACHE_NAME = "label-iq-v3";

const CORE_ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./audio/crackers-green-safe-child.mp3",
  "./audio/crackers-green-safe-adult.mp3",
  "./audio/crackers-green-safe-senior.mp3",
  "./audio/crackers-red-allergy-child.mp3",
  "./audio/crackers-red-allergy-adult.mp3",
  "./audio/crackers-red-allergy-senior.mp3",
  "./audio/popcorn-yellow-sugar-child.mp3",
  "./audio/popcorn-yellow-sugar-adult.mp3",
  "./audio/popcorn-yellow-sugar-senior.mp3",
  "./audio/detergent-red-hazard-child.mp3",
  "./audio/detergent-red-hazard-adult.mp3",
  "./audio/detergent-red-hazard-senior.mp3",
  "./audio/detergent-green-safe-adult.mp3",
  "./audio/detergent-green-safe-senior.mp3",
  "./audio/peanut-red-allergy-child.mp3",
  "./audio/peanut-red-allergy-adult.mp3",
  "./audio/peanut-red-allergy-senior.mp3",
  "./audio/gummies-yellow-cross-child.mp3",
  "./audio/gummies-yellow-cross-adult.mp3",
  "./audio/gummies-yellow-cross-senior.mp3"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Never cache external API calls (Gemini, ElevenLabs, Open Food Facts)
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.status === 200) {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
        }
        return res;
      });
    })
  );
});
