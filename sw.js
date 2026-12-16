const CACHE = 'poetry-formatter-v43';
const CORE = ['index.html', 'maker.html', 'easycover.html', 'cover.html', 'merch.html', 'manifest.json', 'manifest-maker.json', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'lora-fonts.js', 'assets/globe-default.png', 'assets/neopoet-logo-white.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  // Pages (HTML): always try the network first so updates show up right away;
  // the saved copy is only used when offline.
  const isPage = e.request.mode === 'navigate' || /\.html?(\?|$)/.test(new URL(e.request.url).pathname) || new URL(e.request.url).pathname.endsWith('/');
  if (isPage) {
    e.respondWith(
      fetch(e.request, {cache: 'no-store'}).then(res => {
        if (res.ok && e.request.url.startsWith(self.location.origin)) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy));
        }
        return res;
      }).catch(() => caches.match(e.request))
    );
    return;
  }
  e.respondWith(
    caches.match(e.request).then(cached => {
      const network = fetch(e.request).then(res => {
        // keep our own files, plus the fonts and the PDF tool, so the program works offline
        const keep = e.request.url.startsWith(self.location.origin) || /^https:\/\/(cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)\//.test(e.request.url);
        if (keep && (res.ok || res.type === 'opaque')) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy));
        }
        return res;
      }).catch(() => cached);
      return cached || network;
    })
  );
});
