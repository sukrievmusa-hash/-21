// Jazylam: сервис-воркер для установки как приложение.
// Ничего не кэширует из рабочих данных: страницы и скрипты всегда берутся из сети.
// Только если интернета нет — показывает страницу «Нет подключения».
const CACHE = 'jz-offline-v1';
const OFFLINE = ['offline.html', 'icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(OFFLINE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('jz-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // Supabase, Telegram и т.д. — не трогаем
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).catch(() => caches.match('offline.html')));
    return;
  }
  if (/\/icon-512\.png$/.test(url.pathname)) {
    e.respondWith(fetch(req).catch(() => caches.match('icon-512.png')));
  }
});
