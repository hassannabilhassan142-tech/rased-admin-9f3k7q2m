// views-ads.js — شاشة إدارة الإعلانات (محمية بـPIN) + عدّادات
import { loadAds, saveAds, adStats, exportAdsJson } from './ads.js?v=176';
import { getSettings, saveSettings } from './db.js?v=176';
import { escapeHtml, toast, modal, promptDialog, confirmDialog, downloadBlob, todayISO, flashSaved } from './util.js?v=176';
import { icon } from './icons.js?v=176';

const DEFAULT_PIN = '1234';
let unlocked = false;          // الرمز اتأكد في الشاشة نفسها

async function currentPin(){
  const s = await getSettings();
  if (!s.adminPin) { await saveSettings({ adminPin: DEFAULT_PIN }); return DEFAULT_PIN; }
  return String(s.adminPin);
}

function pinScreen(root){
  root.innerHTML = `
    <div class="appbar">
      <button class="iconbtn" data-nav="#/more" aria-label="رجوع">›</button>
      <div class="title">إدارة الإعلانات<div class="sub">محمية برمز</div></div>
    </div>
    <main>
      <div class="card">
        <p class="small muted" style="margin-bottom:10px">اكتب رمز الإدارة. الرمز بيتغيّر من الإعدادات.</p>
        <div class="field"><label for="pin-in">رمز الإدارة</label>
          <input id="pin-in" class="input" type="password" inputmode="numeric" autocomplete="off" placeholder="••••"></div>
        <button class="btn primary block" id="pin-go" style="margin-top:10px">دخول</button>
      </div>
    </main>`;
  root.querySelector('[data-nav]').addEventListener('click', e => { e.preventDefault(); location.hash = '#/more'; });
  const inp = root.querySelector('#pin-in');
  const go = async () => {
    const cur = await currentPin();
    if (String(inp.value) !== cur) { toast('الرمز غلط', 'err'); inp.value = ''; inp.focus(); return; }
    unlocked = true;
    renderAdsAdmin(root);
  };
  root.querySelector('#pin-go').addEventListener('click', go);
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
  setTimeout(() => inp.focus(), 60);
}

export async function renderAdsAdmin(root){
  if (!unlocked) { pinScreen(root); return; }
  // بعد الرمز: هل الباقة بتسمح بإدارة الإعلانات؟
  try {
    const { accessInfo } = await import('./activation.js?v=176');
    const { FEATURE_TIER, PRICES } = await import('./pricing.js?v=176');
    const info = await accessInfo();
    const need = FEATURE_TIER.ads || 'P';
    const rank = { B: 1, P: 2, S: 3 };
    const allowed = info.active && (rank[info.tier] || 0) >= (rank[need] || 2);
    if (!allowed) {
      const { lockedHtml } = await import('./gate.js?v=176');
      root.innerHTML = await lockedHtml('ads', { back: '#/more' });
      return;
    }
  } catch {}

  const cfg = await loadAds(true);
  const ads = cfg.ads || [];
  const pin = await currentPin();

  root.innerHTML = `
    <div class="appbar">
      <button class="iconbtn" data-nav="#/more" aria-label="رجوع">›</button>
      <div class="title">إدارة الإعلانات<div class="sub">${ads.length} إعلان</div></div>
    </div>
    <main>
      <div class="card" id="pin-warn" ${pin === DEFAULT_PIN ? '' : 'hidden'} style="border-color:var(--err);background:var(--err-soft)">
        <p class="small" style="color:var(--err);font-weight:700;margin-bottom:6px">رمزك 1234 — أي حد يعرفه</p>
        <p class="tiny muted" style="margin-bottom:8px">غيّره لرقم من 4 لـ8 أرقام محدش يعرفه.</p>
        <button class="btn sm" id="pin-change">غيّر الرمز</button>
      </div>
      <div class="card">
        <p class="small muted">الإعلانات محلية وشغالة أوفلاين. تعدّلها هنا أو ترفع ملف <b>ads.json</b> جديد من السيرفر.</p>
        <div class="btnrow" style="margin-top:10px">
          <button class="btn primary" id="ad-new">＋ إعلان جديد</button>
          <button class="btn ghost" id="ad-export">نزّل ads.json</button>
        </div>
      </div>
      <div class="list" style="margin-top:12px">
        ${ads.length ? ads.map(a => {
          const st = adStats(a.id);
          return `<div class="item" data-id="${a.id}" style="align-items:flex-start">
            <div class="avatar">${a.active === false ? '⏸' : '▶'}</div>
            <div class="meta">
              <div class="t">${escapeHtml(a.text || '(بدون نص)')}</div>
              <div class="s">${escapeHtml(a.slot === 'register' ? 'شاشة السجل' : 'الرئيسية')} · ${escapeHtml(a.start || '—')} → ${escapeHtml(a.end || '—')}</div>
              <div class="s">مشاهدات ${st.views} · نقرات ${st.clicks}</div>
            </div>
            <button class="btn sm ghost" data-act="toggle">${a.active === false ? 'شغّل' : 'أوقف'}</button>
            <button class="btn sm danger" data-act="del">حذف</button>
          </div>`;
        }).join('') : `<div class="empty"><div class="big">${icon('megaphone',34)}</div><p>مفيش إعلانات. ضيف أول إعلان.</p></div>`}
      </div>
      <p class="tiny muted" style="margin-top:14px;text-align:center">رمز الإدارة الافتراضي 1234 — غيّره من الإعدادات (adminPin).</p>
    </main>`;

  const persist = async next => { await saveAds(next); flashSaved(); renderAdsAdmin(root); };

  root.querySelector('#pin-change')?.addEventListener('click', async () => {
    const np = await promptDialog({ title: 'رمز إدارة جديد', label: 'الرمز الجديد (4 لـ8 أرقام)', type: 'password', placeholder: '••••' });
    if (np === null) return;
    if (!/^[0-9]{4,8}$/.test(String(np))) { toast('الرمز لازم 4 لـ8 أرقام', 'err'); return; }
    await saveSettings({ adminPin: String(np) });
    toast('الرمز اتغيّر', 'ok');
    renderAdsAdmin(root);
  });

  root.querySelector('#ad-new').addEventListener('click', async () => {
    const text = await promptDialog({ title: 'إعلان جديد', label: 'نص الإعلان (سطر واحد)', placeholder: 'مثال: خصم 20% على الكتب الخارجية' });
    if (!text || !text.trim()) return;
    const url = await promptDialog({ title: 'لينك الإعلان', label: 'الرابط', placeholder: 'https://...' });
    const image = await promptDialog({ title: 'صورة الإعلان', label: 'رابط الصورة (اختياري)', placeholder: 'https://...jpg' });
    const start = await promptDialog({ title: 'تاريخ البداية', label: 'YYYY-MM-DD', value: todayISO() });
    const end = await promptDialog({ title: 'تاريخ النهاية', label: 'YYYY-MM-DD', value: '' });
    const slot = await modal({
      title: 'مكان الإعلان',
      body: '<p class="small">اختار المكان اللي هيظهر فيه.</p>',
      actions: [
        { label: 'الرئيسية', value: 'home', primary: true },
        { label: 'شاشة السجل', value: 'register' }
      ]
    });
    if (!slot) return;
    const id = 'ad-' + Date.now().toString(36);
    const next = { ...(await loadAds()), ads: [...((await loadAds()).ads || []), { id, slot, text: text.trim(), url: (url || '').trim(), image: (image || '').trim(), start: (start || '').trim(), end: (end || '').trim(), active: true }] };
    await persist(next);
    toast('الإعلان اتضاف', 'ok');
  });

  root.querySelector('#ad-export').addEventListener('click', async () => {
    const json = await exportAdsJson();
    downloadBlob(new Blob([json], { type: 'application/json' }), 'ads.json');
  });

  root.querySelector('.list').addEventListener('click', async e => {
    const btn = e.target.closest('button[data-act]');
    if (!btn) return;
    const id = btn.closest('.item').dataset.id;
    const cfgNow = await loadAds();
    const adsNow = cfgNow.ads || [];
    if (btn.dataset.act === 'toggle') {
      const next = { ...cfgNow, ads: adsNow.map(a => a.id === id ? { ...a, active: a.active === false } : a) };
      await persist(next);
    }
    if (btn.dataset.act === 'del') {
      const ok = await confirmDialog({ title: 'حذف الإعلان؟', body: 'هيتشال من التطبيق.', ok: 'احذف', danger: true });
      if (!ok) return;
      await persist({ ...cfgNow, ads: adsNow.filter(a => a.id !== id) });
    }
  });
}
