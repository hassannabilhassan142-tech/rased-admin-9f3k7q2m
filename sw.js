// sw.js — عمل أوفلاين كامل. التحديث مش بيتنفذ لوحده في نص الشغل:
// لما تنزل نسخة جديدة، التطبيق بيعرض شريط «فيه نسخة جديدة» والمستخدم هو اللي يضغط تحديث.
const CACHE = 'rased-admin-1-197';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './ads.json',
  './app.css',
  './fonts.css',
  './app.js',
  './db.js',
  './store.js',
  './util.js',
  './calc.js',
  './xlsx.js',
  './export.js',
  './print.js',
  './backup.js',
  './seed.js',
  './voice.js',
  './views-grade.js',
  './views-students.js',
  './views-attendance.js',
  './views-register.js',
  './views-analytics.js',
  './views-sheet.js',
  './views-activation.js',
  './views-parent.js',
  './activation.js',
  './pricing.js',
  './ads.js',
  './icons.js',
  './gate.js',
  './views-pay.js',
  './views-video.js',
  './admin-boot.js',
  './api.js',
  './telemetry.js',
  './views-messages.js',
  './views-welcome.js',
  './views-manager.js',
  './views-admin.js',
  './views-ads.js',
  './card.js',
  './importer.js',
  './assistant.js',
  './kb.js',
  './views-assistant.js',
  './icon-192.png',
  './icon-512.png',
  './maskable-512.png'
];

// الفيديو والبوستر بيتحطوا في الكاش وقت التثبيت، وبأمان: لو ملف ناقص مش بيكسر التطبيق
const MEDIA = ['./video/explain.mp4', './video/explain-poster.jpg'];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => Promise.allSettled(
        [...ASSETS, ...MEDIA].map(u => c.add(new Request(u, { cache: 'reload' })))
      ))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', e => {
  if (e.data?.type === 'SKIP_WAITING') self.skipWaiting();
});

// طلبات Range (الفيديو): بنقص الملف من الكاش ونرجّع 206 عشان السيك يشتغل أوفلاين
async function rangeResponse(req){
  const cache = await caches.open(CACHE);
  let full = await cache.match(req, { ignoreSearch: true });
  if (!full) full = await cache.match(new URL(req.url).pathname).catch(() => null);
  if (!full) full = await fetch(req).catch(() => null);
  if (!full) return new Response('', { status: 504 });
  const buf = await full.arrayBuffer();
  const m = /bytes=(\d*)-(\d*)/.exec(req.headers.get('range') || '');
  let start = m && m[1] ? parseInt(m[1], 10) : 0;
  let end = m && m[2] ? parseInt(m[2], 10) : buf.byteLength - 1;
  if (!isFinite(start) || start < 0) start = 0;
  end = Math.min(isFinite(end) ? end : buf.byteLength - 1, buf.byteLength - 1);
  if (start > end) start = 0;
  const chunk = buf.slice(start, end + 1);
  return new Response(chunk, { status: 206, headers: {
    'Content-Type': full.headers.get('Content-Type') || 'video/mp4',
    'Content-Range': `bytes ${start}-${end}/${buf.byteLength}`,
    'Accept-Ranges': 'bytes',
    'Content-Length': String(chunk.byteLength),
    'Cache-Control': 'no-store'
  }});
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  if (req.headers.get('range')){ e.respondWith(rangeResponse(req)); return; }

  // الملفات المحلية: كاش أولاً مع تحديث في الخلفية
  e.respondWith(
    caches.match(req).then(hit => {
      const fetching = fetch(req).then(res => {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(req, copy));
        }
        return res;
      }).catch(() => hit);
      return hit || fetching;
    })
  );
});
