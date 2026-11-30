/* 情報Ⅰ 期末対策：オフライン用（ページを更新したら VERSION の数字を上げると、すぐ新しい版に入れ替わります） */
const VERSION = 'joho1-v13';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable.png'];
const EXTRA = ['https://unpkg.com/qrcode-generator@1.4.4/qrcode.js'];

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(VERSION);
    await c.addAll(CORE);
    for (const u of EXTRA) { try { await c.add(new Request(u, { mode: 'no-cors' })); } catch (_) {} }
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== VERSION && k.startsWith('joho1-')) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  // ページ本体：まずネットから最新を取り、つながらなければ保存した版を出す
  if (r.mode === 'navigate' || (u.origin === location.origin && /\/(index\.html)?$/.test(u.pathname))) {
    e.respondWith((async () => {
      try {
        const res = await fetch(r);
        if (res.ok) { const c = await caches.open(VERSION); c.put('./index.html', res.clone()); }
        return res;
      } catch (_) {
        return (await caches.match('./index.html')) || (await caches.match('./')) || Response.error();
      }
    })());
    return;
  }
  // 画像・フォント・部品：保存した版をすぐ出し、裏で新しくする
  if (u.origin === location.origin || /(^|\.)fonts\.(googleapis|gstatic)\.com$|(^|\.)unpkg\.com$/.test(u.hostname)) {
    e.respondWith((async () => {
      const hit = await caches.match(r);
      const net = fetch(r).then(async res => {
        if (res.ok || res.type === 'opaque') { const c = await caches.open(VERSION); c.put(r, res.clone()); }
        return res;
      }).catch(() => hit || Response.error());
      return hit || net;
    })());
  }
});
