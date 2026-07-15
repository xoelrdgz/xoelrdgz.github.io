const CACHE_NAME = 'xr-portfolio-v6';
const STATIC_ASSETS = [
    '/',
    '/css/style.css',
    '/css/syntax.css',
    '/js/script.js',
    '/assets/fonts/AtkinsonHyperlegibleNext-wght.ttf',
    '/assets/fonts/MartianGrotesk-wdth-wght.woff2',
    '/assets/fonts/AtkinsonHyperlegibleMono-wght.ttf',
    '/favicon.ico',
    '/assets/favicon.svg',
    '/assets/favicon-32.png',
    '/assets/icon-192.png'
];

self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(STATIC_ASSETS))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys().then(keys =>
            Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)))
        ).then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', event => {
    const url = new URL(event.request.url);

    if (
        url.pathname === '/sitemap.xml' ||
        url.pathname === '/robots.txt'
    ) {
        return;
    }

    if (
        event.request.method !== 'GET' ||
        !event.request.url.startsWith(self.location.origin)
    ) {
        return;
    }

    event.respondWith(
        fetch(event.request)
            .then(response => {
                if (response.ok && (
                    url.pathname.endsWith('.css') ||
                    url.pathname.endsWith('.js') ||
                    url.pathname.endsWith('.woff2') ||
                    url.pathname.endsWith('.ttf') ||
                    url.pathname.endsWith('.svg')
                )) {
                    const clone = response.clone();
                    caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
                }
                return response;
            })
            .catch(() => caches.match(event.request))
    );
});
