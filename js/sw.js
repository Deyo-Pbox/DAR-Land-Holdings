/**
 * Service Worker for Offline Support
 * Caches assets and enables offline functionality
 */

const CACHE_NAME = "land-holdings-pwa-v1";
const assetsToCache = [
  "./",
  "./index.html",
  "./mobile.html",
  "./offline.html",
  "./manifest.json",
  "./favicon.svg",
  "./js/db.js",
  "./js/sync.js",
  "./js/app.js",
  "./js/sw.js",
];

/**
 * Install event - cache essential files
 */
self.addEventListener("install", (event) => {
  console.log("Service Worker installing...");

  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => {
        console.log("Caching app shell");
        return cache.addAll(assetsToCache);
      })
      .catch((error) => console.error("Cache addAll error:", error)),
  );

  self.skipWaiting();
});

/**
 * Activate event - clean up old caches
 */
self.addEventListener("activate", (event) => {
  console.log("Service Worker activating...");

  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((cacheName) => cacheName !== CACHE_NAME)
          .map((cacheName) => {
            console.log("Deleting old cache:", cacheName);
            return caches.delete(cacheName);
          }),
      );
    }),
  );

  self.clients.claim();
});

/**
 * Fetch event - serve from cache, fallback to network
 */
self.addEventListener("fetch", (event) => {
  const { request } = event;

  // Skip non-GET requests
  if (request.method !== "GET") {
    return;
  }

  // Skip API requests (let them go to network)
  if (request.url.includes("/api/")) {
    event.respondWith(
      fetch(request).catch(() => {
        // Return offline page if available
        return caches
          .match("./offline.html")
          .catch(
            () =>
              new Response("Offline - Please check your connection", {
                status: 503,
                statusText: "Service Unavailable",
              }),
          );
      }),
    );
    return;
  }

  // For other requests, use cache-first strategy
  event.respondWith(
    caches.match(request).then((response) => {
      if (response) {
        return response;
      }

      return fetch(request)
        .then((fetchResponse) => {
          if (
            !fetchResponse ||
            fetchResponse.status !== 200 ||
            fetchResponse.type === "error"
          ) {
            return fetchResponse;
          }

          const responseToCache = fetchResponse.clone();
          caches
            .open(CACHE_NAME)
            .then((cache) => cache.put(request, responseToCache));

          return fetchResponse;
        })
        .catch(() => {
          // If this is a navigation request, serve a cached shell page
          if (
            request.mode === "navigate" ||
            request.destination === "document"
          ) {
            const fallbackPage = request.url.includes("/mobile.html")
              ? "./mobile.html"
              : "./index.html";
            return caches
              .match(fallbackPage)
              .then(
                (fallbackResponse) =>
                  fallbackResponse || caches.match("./offline.html"),
              )
              .then(
                (fallback) =>
                  fallback ||
                  new Response("Offline - Please check your connection", {
                    status: 503,
                    statusText: "Service Unavailable",
                  }),
              );
          }

          return caches.match(request);
        });
    }),
  );
});

/**
 * Background sync (when connection returns)
 */
self.addEventListener("sync", (event) => {
  console.log("Background sync event:", event.tag);

  if (event.tag === "sync-changes") {
    event.waitUntil(
      // Notify client to sync
      self.clients.matchAll().then((clients) => {
        clients.forEach((client) => {
          client.postMessage({ type: "SYNC_CHANGES" });
        });
      }),
    );
  }
});

console.log("Service Worker loaded");
