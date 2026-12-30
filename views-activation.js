// views-activation.js — تفعيل رصد برو + أداة توليد الأكواد لصاحب التطبيق
import { activate, getActivation, deactivate, termLabel, currentTermIndex, deviceId } from './activation.js';
import { PRICES, priceLabel, tierInfo, SCHOOL_BUNDLES, SCHOOL_PER_CLASS } from './pricing.js';
import { escapeHtml, toast, modal, confirmDialog, fmtDate } from './util.js';
import { state } from './store.js';
import { getSettings, saveSettings } from './db.js';
import { icon } from './icons.js';
import { t } from './i18n.js';
import { track } from './telemetry.js';

const tierName = (o) => o.code === 'B' ? t('tier_B') : o.code === 'P' ? t('tier_P')
  : o.code === 'BP5' ? t('tier_BP5') : o.code === 'BP10' ? t('tier_BP10') : o.code === 'S' ? t('tier_S') : o.name;
const tierNote = (o) => o.code === 'B' ? t('tier_B_note') : o.code === 'P' ? t('tier_P_note') : o.note;
const tierMark = (o) => o.code === 'B' ? 'B' : o.code === 'P' ? 'P' : String(o.seats || '');
export async function renderActivationView(root){
  const a = await getActivation();
  root.innerHTML = `
    <div class="appbar">
      <button class="iconbtn" data-nav="#/more" aria-label="رجوع">›</button>
      <div class="title">رصد برو<div class="sub">${t('act_title')}</div></div>
    </div>
    <main>
      <div class="card" style="${a.active ? 'border-color:var(--ok);background:var(--ok-soft)' : ''}">
        <h3 style="margin-bottom:6px">${a.active ? t('act_active_line').replace('{name}', escapeHtml(tierName(tierInfo(a.tier) || {code:'B'}))) : t('act_trial_copy')}</h3>
        ${a.active
          ? `<p class="small">${escapeHtml(a.termLabel || '')}${a.expires ? ` — ${t('act_ends')} ${escapeHtml(fmtDate(String(a.expires).slice(0, 10)) || '—')}` : ''}</p>
             ${a.demo
               ? `<p class="small" style="margin-top:4px;font-weight:700;color:var(--ok)">${t('act_preview')}</p>`
               : `<p class="small" style="margin-top:4px;font-weight:700;color:${(a.daysLeft ?? 0) <= 14 ? 'var(--err)' : 'var(--ok)'}">${t('act_left')} ${a.daysLeft ?? 0} ${t('act_days_term')}</p>
             ${(a.daysLeft ?? 0) <= 14 ? `<p class="tiny muted">${t('act_term_soon')}</p>` : ''}`}
             <p class="tiny muted" style="margin-top:4px">${escapeHtml(tierInfo(a.tier)?.note || '')}</p>
             <p class="tiny muted" style="margin-top:6px">${t('act_code')} ${escapeHtml(a.code)}</p>
             <button class="btn danger block" id="deact" style="margin-top:12px">${t('act_deact')}</button>`
          : `<p class="small muted">${t('act_trial_note')}</p>
             <p class="small" style="margin-top:8px">${t('act_need_code')}</p>`}
      </div>

      <div class="card">
        <h3 style="margin-bottom:8px">${t('act_levels')}</h3>
        <div class="list">
          ${['B', 'P', 'BP5', 'BP10'].map(code => PRICES[code]).filter(Boolean).map(pl => `<div class="item" style="${a.active && a.tier === pl.code ? 'border-color:var(--ok)' : ''}">
            <div class="avatar">${escapeHtml(tierMark(pl))}</div>
            <div class="meta"><div class="t">${escapeHtml(tierName(pl))} — ${pl.price} ${t('pay_egp_term')}</div>
              <div class="s">${escapeHtml(tierNote(pl))}</div></div>
            ${a.active && a.tier === pl.code ? `<span class="badge ok">${t('act_active')}</span>` : ''}
          </div>`).join('')}
        </div>
      </div>

      <div class="card">
        <h3 style="margin-bottom:4px">${t('act_school')}</h3>
        <p class="tiny muted" style="margin-bottom:10px">${t('act_school_note')}</p>
        <div class="list">
          ${SCHOOL_BUNDLES.map(b => `<div class="item">
            <div class="avatar">${icon('school', 20)}</div>
            <div class="meta">
              <div class="t">${t('pay_school_upto').replace('{n}', b.classes)}</div>
              <div class="s">${b.price} ${t('pay_egp_term')}</div>
              <div class="s" style="color:var(--teal-700)">${t('pay_school_note')}</div>
            </div>
            <button class="btn sm primary" data-nav="#/pay?school=${b.code}">${t('act_order')}</button>
          </div>`).join('')}
        </div>
        <p class="tiny muted" style="margin-top:10px">${t('pay_over40').replace('{p}', SCHOOL_PER_CLASS)}</p>
      </div>



      <div class="card">
        <h3 style="margin-bottom:8px">${t('act_device')}</h3>
        <p class="small muted" style="margin-bottom:8px">الكود بيرتبط بالجهاز ده. ابعت الرقم ده مع صورة التحويل عشان يوصلك كود شغال عليه.</p>
        <div class="row between" style="gap:10px">
          <code id="dev-id" style="font-family:var(--font-head);font-size:20px;letter-spacing:2px;direction:ltr">${deviceId()}</code>
          <button class="btn sm" id="copy-dev">${t('act_copy_device')}</button>
        </div>
        <p class="tiny muted" style="margin-top:8px">${t('act_device_note')}</p>
      </div>

      <div class="card">
        <h3 style="margin-bottom:8px">${t('act_have_code')}</h3>
        <div class="field">
          <label for="code-in">${t('act_code_label')}</label>
          <input id="code-in" class="input" placeholder="RSD2-B-XXXX-XXXX-XX أو RSD-XXXX-XXXX" dir="ltr" style="text-align:center;letter-spacing:1px">
          <span class="hint">الأكواد القديمة (RSD-XXXX-XXXX) بتتقبل وتتحول لكود جديد تلقائيًا — حقك محفوظ.</span>
        </div>
        <div id="ts-wrap" style="margin:10px 0;display:flex;justify-content:center"></div>
        <button class="btn primary block" id="do-activate">${t('act_do')}</button>
        <a class="btn ghost block" href="#/pay" style="margin-top:10px">${t('act_no_code')}</a>
        <div id="act-msg" style="margin-top:10px"></div>
      </div>

    </main>`;



  root.querySelector('#copy-dev').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(deviceId()); toast('رقم الجهاز اتنسخ', 'ok'); }
    catch { toast('رقم الجهاز: ' + deviceId()); }
  });

  // Turnstile — تحقق إن المستخدم مش روبوت (بيشتغل لما يكون فيه نت)
  let tsToken = '';
  const TS_SITE_KEY = '0x4AAAAAAHIzJUJ7AD9OeqqZ';
  (function loadTurnstile(){
    const wrap = root.querySelector('#ts-wrap');
    if (!wrap) return;
    const render = () => {
      try {
        window.turnstile.render(wrap, {
          sitekey: TS_SITE_KEY, language: 'ar', theme: 'light',
          callback: t => { tsToken = t; }
        });
      } catch {}
    };
    if (window.turnstile) return render();
    const sc = document.createElement('script');
    sc.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    sc.async = true; sc.defer = true;
    sc.onload = render;
    document.head.appendChild(sc);
  })();

  root.querySelector('#do-activate').addEventListener('click', async () => {
    const input = root.querySelector('#code-in');
    const msg = root.querySelector('#act-msg');
    const res = await activate(input.value, tsToken);
    if (res && res.ok) track('activated', { tier: res.tier });
    if (res.ok) {
      msg.innerHTML = `<p class="small" style="color:var(--ok);font-weight:700">تم التفعيل${res.convertedFrom ? ' — الكود القديم اتحول لكود جديد' : ''} · ${escapeHtml(res.termLabel || '')}</p>`;
      toast('رصد برو اتفعّل', 'ok');
      setTimeout(() => { if (location.hash.startsWith('#/activate')) renderActivationView(root); }, 900);
    } else {
      msg.innerHTML = `<p class="small err-text">${escapeHtml(res.reason || 'الكود مش صح')}</p>`;
      try { if (window.turnstile) window.turnstile.reset(); } catch {}
      tsToken = '';
      toast(res.reason || 'الكود مش صح', 'err');
    }
  });

  root.querySelector('#deact')?.addEventListener('click', async () => {
    const ok = await confirmDialog({ title: 'إلغاء التفعيل؟', body: 'البيانات هتفضل زي ما هي، بس مزايا رصد برو هتقفل.', ok: 'ألغِ التفعيل', danger: true });
    if (!ok) return;
    await deactivate();
    toast('اتلغى التفعيل');
    renderActivationView(root);
  });




}
