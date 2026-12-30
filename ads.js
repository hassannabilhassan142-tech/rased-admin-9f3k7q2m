// ads.js — إعلانات محلية: ملف إعدادات واحد (ads.json) + عدّاد مشاهدات/نقرات + إغلاق يومي
const LS_CONFIG = 'rased.ads.config';
const LS_STATS = 'rased.ads.stats';
const LS_DISMISS = 'rased.ads.dismiss';

const todayISO = () => {
  const d = new Date();
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

/** الإعلانات الافتراضية: من ملف ads.json (وبتتحدث من غير كود) */
let cache = null;

export async function loadAds(force = false){
  if (cache && !force) return cache;
  const local = localStorage.getItem(LS_CONFIG);
  if (local) {
    try { cache = JSON.parse(local); return cache; } catch {}
  }
  try {
    const res = await fetch('ads.json', { cache: 'no-cache' });
    if (res.ok) {
      const data = await res.json();
      cache = data;
      return cache;
    }
  } catch {}
  cache = { ads: [] };
  return cache;
}

export async function saveAds(config){
  cache = config;
  localStorage.setItem(LS_CONFIG, JSON.stringify(config));
  return config;
}

function stats(){
  try { return JSON.parse(localStorage.getItem(LS_STATS) || '{}'); } catch { return {}; }
}
function saveStats(s){ localStorage.setItem(LS_STATS, JSON.stringify(s)); }

export function adStats(id){
  const s = stats();
  return { views: s[id]?.views || 0, clicks: s[id]?.clicks || 0 };
}

export function trackView(id){
  const s = stats();
  s[id] = s[id] || { views: 0, clicks: 0 };
  s[id].views++;
  saveStats(s);
}

export function trackClick(id){
  const s = stats();
  s[id] = s[id] || { views: 0, clicks: 0 };
  s[id].clicks++;
  saveStats(s);
}

function dismissedToday(){
  try { return JSON.parse(localStorage.getItem(LS_DISMISS) || '{}'); } catch { return {}; }
}

export function dismissAd(id){
  const d = dismissedToday();
  d[id] = todayISO();
  localStorage.setItem(LS_DISMISS, JSON.stringify(d));
}

export function isDismissed(id){
  return dismissedToday()[id] === todayISO();
}

/** الإعلان الظاهر في مكان معيّن (أو null) */
export async function adFor(slot){
  const cfg = await loadAds();
  const now = todayISO();
  const list = (cfg.ads || []).filter(a =>
    a && a.active !== false && a.slot === slot &&
    (!a.start || a.start <= now) && (!a.end || a.end >= now) &&
    !isDismissed(a.id)
  );
  return list[0] || null;
}

/** HTML لكارت الإعلان */
export function adHtml(ad, { compact = false } = {}){
  if (!ad) return '';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  return `<div class="card ad-card" data-ad="${esc(ad.id)}" style="position:relative;padding:0;overflow:hidden;${compact ? '' : 'margin-bottom:12px'}">
    <button class="ad-close" data-ad-close="${esc(ad.id)}" aria-label="إغلاق الإعلان"
      style="position:absolute;inset-inline-end:8px;top:8px;width:36px;height:36px;border-radius:50%;border:0;background:rgba(10,36,43,.55);color:#fff;font-size:18px;cursor:pointer;z-index:2">×</button>
    <a href="${esc(ad.url || '#')}" data-ad-click="${esc(ad.id)}" target="_blank" rel="noopener" style="display:block;color:inherit;text-decoration:none">
      ${ad.image ? `<img src="${esc(ad.image)}" alt="${esc(ad.text || 'إعلان')}" loading="lazy" style="width:100%;height:${compact ? 90 : 150}px;object-fit:cover;display:block">` : ''}
      <div style="padding:10px 14px 12px">
        <div class="small" style="font-weight:600">${esc(ad.text || '')}</div>
        <div class="tiny muted" style="margin-top:2px">إعلان</div>
      </div>
    </a>
  </div>`;
}

/** يربط أحداث الإغلاق والنقر داخل عنصر */
export function bindAdEvents(root){
  root.querySelectorAll('[data-ad-close]').forEach(btn => {
    btn.addEventListener('click', e => {
      e.preventDefault(); e.stopPropagation();
      dismissAd(btn.dataset.adClose);
      btn.closest('.ad-card')?.remove();
    });
  });
  root.querySelectorAll('[data-ad-click]').forEach(a => {
    a.addEventListener('click', () => trackClick(a.dataset.adClick));
  });
}

export async function exportAdsJson(){
  const cfg = await loadAds();
  return JSON.stringify(cfg, null, 2);
}
