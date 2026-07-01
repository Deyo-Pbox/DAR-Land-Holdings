/*
 * Service Worker for Offline Support
 * Caches assets and enables offline functionality
 */

const CACHE_NAME = 'land-holdings-pwa-v3';
const assetsToCache = [
  './',
  './index.html',
  './offline.html',
  './manifest.json',
  './js/db.js',
  './js/sync.js',
  './js/app.js',
  './sw.js'
];

/**
 * Install event - cache essential files
 */
self.addEventListener('install', event => {
  console.log('Service Worker installing...');
  
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('Caching app shell');
        return cache.addAll(assetsToCache);
      })
      .catch(error => console.error('Cache addAll error:', error))
  );
  
  self.skipWaiting();
});

/**
 * Activate event - clean up old caches
 */
self.addEventListener('activate', event => {
  console.log('Service Worker activating...');
  
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames
          .filter(cacheName => cacheName !== CACHE_NAME)
          .map(cacheName => {
            console.log('Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          })
      );
    })
  );
  
  self.clients.claim();
});

/**
 * Fetch event - serve from cache, fallback to network
 */
self.addEventListener('fetch', event => {
  const { request } = event;
  
  // Skip non-GET requests
  if (request.method !== 'GET') {
    return;
  }

  // Skip API requests (let them go to network)
  if (request.url.includes('/api/')) {
    event.respondWith(
      fetch(request)
        .catch(() => {
          return caches.match('./offline.html')
            .catch(() => new Response('Offline - Please check your connection', 
              { status: 503, statusText: 'Service Unavailable' }));
        })
    );
    return;
  }

  // For other requests, use cache-first strategy
  event.respondWith(
    caches.match(request)
      .then(response => {
        if (response) {
          return response;
        }

        return fetch(request)
          .then(response => {
            if (!response || response.status !== 200 || response.type === 'error') {
              return response;
            }

            const responseToCache = response.clone();
            caches.open(CACHE_NAME)
              .then(cache => {
                cache.put(request, responseToCache);
              });

            return response;
          })
          .catch(() => {
            if (request.destination === 'document') {
              return caches.match('./index.html')
                .catch(() => new Response('Offline - Please check your connection',
                  { status: 503, statusText: 'Service Unavailable' }));
            }
          });
      })
  );
});

/**
 * Background sync (when connection returns)
 */
self.addEventListener('sync', event => {
  console.log('Background sync event:', event.tag);
  
  if (event.tag === 'sync-changes') {
    event.waitUntil(
      self.clients.matchAll().then(clients => {
        clients.forEach(client => {
          client.postMessage({ type: 'SYNC_CHANGES' });
        });
      })
    );
  }
});

console.log('Service Worker loaded');
