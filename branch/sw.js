/* ============================================================
   سيرفس وركر: بيخلي التطبيق قابل للتثبيت على الشاشة الرئيسية
   وبيفتح حتى لو الشبكة قطعت. الشبكة الأول، والكاش بديل.
   ============================================================ */

const CACHE = 'branch-app-v1';
const ASSETS = [
    './',
    'index.html',
    'styles.css',
    'app.js',
    'manifest.webmanifest',
    'icon.svg',
    'icon-192.png',
    'icon-512.png',
    'icon-maskable-512.png',
];

self.addEventListener('install', function (event) {
    event.waitUntil(
        caches
            .open(CACHE)
            .then(function (cache) {
                return cache.addAll(ASSETS);
            })
            .then(function () {
                return self.skipWaiting();
            })
    );
});

self.addEventListener('activate', function (event) {
    event.waitUntil(
        caches
            .keys()
            .then(function (keys) {
                return Promise.all(
                    keys
                        .filter(function (key) {
                            return key !== CACHE;
                        })
                        .map(function (key) {
                            return caches.delete(key);
                        })
                );
            })
            .then(function () {
                return self.clients.claim();
            })
    );
});

self.addEventListener('fetch', function (event) {
    if (event.request.method !== 'GET') return;
    event.respondWith(
        fetch(event.request)
            .then(function (response) {
                const copy = response.clone();
                caches
                    .open(CACHE)
                    .then(function (cache) {
                        cache.put(event.request, copy);
                    })
                    .catch(function () {});
                return response;
            })
            .catch(function () {
                return caches.match(event.request).then(function (hit) {
                    return hit || caches.match('index.html');
                });
            })
    );
});
