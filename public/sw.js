const CACHE_NAME = 'mangaread-images-cache-v1';

// Install event - skip waiting to activate worker immediately
self.addEventListener('install', (event) => {
  self.skipWaiting();
});

// Activate event - claim all clients immediately
self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

// Intercept fetch requests for images and serve from cache first
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // We only cache image assets, cover folders, or common image extensions
  const isImageRequest = 
    event.request.destination === 'image' ||
    url.pathname.startsWith('/covers/') ||
    url.pathname.match(/\.(png|jpg|jpeg|webp|svg|gif|ico)$/i);

  // Avoid caching non-GET requests or Next.js internal hot-reloads/API calls
  if (event.request.method !== 'GET' || url.pathname.startsWith('/api/') || url.pathname.startsWith('/_next/')) {
    return;
  }

  if (isImageRequest) {
    event.respondWith(
      caches.open(CACHE_NAME).then((cache) => {
        return cache.match(event.request).then((cachedResponse) => {
          if (cachedResponse) {
            // Return cached resource instantly!
            return cachedResponse;
          }

          // Otherwise fetch from network, save to cache in the background, and return response
          return fetch(event.request).then((networkResponse) => {
            if (networkResponse && networkResponse.status === 200) {
              cache.put(event.request, networkResponse.clone());
            }
            return networkResponse;
          }).catch(() => {
            // Offline fallback
            return Response.error();
          });
        });
      })
    );
  }
});
