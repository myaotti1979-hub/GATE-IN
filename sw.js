// 画面の部品だけを保存（データは毎回ドライブから読む。ドライブの中身はキャッシュしない）
const CACHE = 'gatein-viewer-v70';
const FILES = ['./', './index.html', './style.css', './app.js', './config.js', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (u.origin !== location.origin) return;            // Google のログインやドライブは素通し
  // 画面の部品は毎回サーバーに新しいかを確かめる（GitHub の配信は10分覚えられるので、入れた版がすぐ届かないことがあった。v70・2026/12/19）。つながらないときは保存した分
  const req = e.request.method === 'GET' ? new Request(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }) : e.request;
  e.respondWith(fetch(req).then(r => { const c = r.clone(); if (e.request.method === 'GET' && r.ok) caches.open(CACHE).then(x => x.put(e.request, c)); return r; }).catch(() => caches.match(e.request)));
});
