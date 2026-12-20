---
layout: compress
permalink: '/sw.js'
# PWA service worker
---

self.importScripts('{{ "/assets/js/data/swcache.js" | relative_url }}');

const cacheName = 'chirpy-{{ "now" | date: "%s" }}';

function verifyDomain(url) {
  for (const domain of allowedDomains) {
    const regex = RegExp(`^http(s)?:\\/\\/${domain}\\/`);
    if (regex.test(url)) {
      return true;
    }
  }

  return false;
}

function isExcluded(url) {
  for (const item of denyUrls) {
    if (url === item) {
      return true;
    }
  }
  return false;
}

function cachePut(request, response) {
  if (request.method !== 'GET' || !verifyDomain(request.url) || isExcluded(request.url)) {
    return;
  }
  const responseToCache = response.clone();
  caches.open(cacheName).then((cache) => {
    cache.put(request, responseToCache);
  });
}

self.addEventListener('install', (event) => {
  /* Take over on the next load instead of waiting for the visitor to accept the
     update: for a content site a stale cached page is a worse failure than a
     silent update. */
  self.skipWaiting();
  event.waitUntil(
    caches.open(cacheName).then((cache) => {
      return cache.addAll(resource);
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keyList) => {
        return Promise.all(
          keyList.map((key) => {
            if (key !== cacheName) {
              return caches.delete(key);
            }
          })
        );
      })
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  const request = event.request;

  if (request.method !== 'GET') {
    return;
  }

  /* Navigations (the HTML itself) are NETWORK-FIRST: an online visitor must never
     be served a cached copy of a page that has since been rebuilt. Assets keep the
     cache-first behaviour because they are content-addressed by URL. */
  const isNavigation =
    request.mode === 'navigate' || (request.headers.get('accept') || '').includes('text/html');

  if (isNavigation) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          cachePut(request, response);
          return response;
        })
        .catch(() =>
          caches.match(request).then((cached) => cached || caches.match('{{ "/" | relative_url }}'))
        )
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((response) => {
      if (response) {
        return response;
      }

      return fetch(request).then((fetched) => {
        cachePut(request, fetched);
        return fetched;
      });
    })
  );
});
