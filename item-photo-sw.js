var CACHE = 'item-photo-v2';
var ASSETS = ['./item-photo.html', './item-photo.js', './app.css'];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) { return cache.addAll(ASSETS); }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (key) { return key !== CACHE; }).map(function (key) { return caches.delete(key); }));
    }).then(function () { return self.clients.claim(); })
  );
});

function isPhotoAsset(url) {
  return /\/item-photo\.html$/.test(url.pathname) ||
    /\/item-photo\.js$/.test(url.pathname) ||
    /\/app\.css$/.test(url.pathname);
}

self.addEventListener('fetch', function (event) {
  var url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin || !isPhotoAsset(url)) return;
  event.respondWith(
    fetch(event.request).then(function (response) {
      var copy = response.clone();
      caches.open(CACHE).then(function (cache) { cache.put(event.request, copy); });
      return response;
    }).catch(function () {
      return caches.match(event.request, { ignoreSearch: true }).then(function (hit) {
        if (hit) return hit;
        if (/\/item-photo\.html$/.test(url.pathname)) return caches.match('./item-photo.html');
        return caches.match(event.request);
      });
    })
  );
});
