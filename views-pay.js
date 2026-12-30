// views-pay.js — صفحة الدفع: إنستاباي + خطوات + واتساب (باقات المعلم + باقات المدرسة)
import { t } from './i18n.js';
import { PRICES, SCHOOL_BUNDLES, SCHOOL_PER_CLASS, schoolPriceFor } from './pricing.js';
import { escapeHtml, toast } from './util.js';
import { icon } from './icons.js';

// بيانات السداد المعتمدة — أي تعديل عليها في الملفات المنسوخة بيوقف عرضها
const APPROVED_PAY = {
  link: 'https://ipn.eg/S/hassan.fatah2098/instapay/0VoBLC',
  handle: 'hassan.fatah2098@instapay',
  wallet: '01031006464'
};
const INSTAPAY_LINK = 'https://ipn.eg/S/hassan.fatah2098/instapay/0VoBLC';
const INSTAPAY_HANDLE = 'hassan.fatah2098@instapay';
const SUPPORT = '201031006464';
const VODAFONE_CASH = '01031006464';

/** هل بيانات السداد هي المعتمدة بالحرف؟ */
export function paymentDataOk(){
  return INSTAPAY_LINK === APPROVED_PAY.link && INSTAPAY_HANDLE === APPROVED_PAY.handle && VODAFONE_CASH === APPROVED_PAY.wallet;
}

const SCHOOL_OPTS = SCHOOL_BUNDLES.map(b => ({
  code: b.code, name: t('pay_school_upto').replace('{n}', b.classes), price: b.price, classes: b.classes, school: true
}));
const tierName = (o) => o.code === 'B' ? t('tier_B') : o.code === 'P' ? t('tier_P')
  : o.code === 'BP5' ? t('tier_BP5') : o.code === 'BP10' ? t('tier_BP10')
  : o.school ? t('pay_school_upto').replace('{n}', o.classes) : o.name;
const tierNote = (o) => o.code === 'B' ? t('tier_B_note') : o.code === 'P' ? t('tier_P_note') : o.school ? t('pay_school_note') : o.note;

const OPTIONS = [PRICES.B, PRICES.P, PRICES.BP5, PRICES.BP10, ...SCHOOL_OPTS];   // باقات المعلمين موجودة هنا كمان زي كارت الفيديو

export function renderPayView(root){
  import('./telemetry.js').then(m => m.track('pay_opened')).catch(() => {});
  const qs = new URLSearchParams((location.hash.split('?')[1] || ''));
  const wanted = qs.get('school');
  let tier = SCHOOL_OPTS.some(o => o.code === wanted) ? wanted : 'P';

  root.innerHTML = `
    <div class="appbar">
      <button class="iconbtn" data-nav="#/activate" aria-label="${t('back')}">${icon('chevron', 20)}</button>
      <div class="title">${t('pay_title')}<div class="sub">${t('pay_sub')}</div></div>
    </div>
    <main>
      <div class="card">
        <h3 style="margin-bottom:8px">${t('pay_prices')}</h3>
        <div class="row between" style="padding:10px 0;border-bottom:1px solid var(--line)">
          <div style="min-width:0"><b>${escapeHtml(tierName(PRICES.B))}</b><div class="tiny muted">${escapeHtml(tierNote(PRICES.B))}</div></div>
          <div style="font-family:var(--font-head);font-size:20px;color:var(--teal-700);white-space:nowrap;flex:0 0 auto;margin-inline-start:14px">${PRICES.B.price} <span class="tiny muted" style="font-size:12px">${t('pay_egp_term')}</span></div>
        </div>
        <div class="row between" style="padding:10px 0;border-bottom:1px solid var(--line)">
          <div style="min-width:0"><b>${escapeHtml(tierName(PRICES.P))}</b><div class="tiny muted">${escapeHtml(tierNote(PRICES.P))}</div></div>
          <div style="font-family:var(--font-head);font-size:20px;color:var(--teal-700);white-space:nowrap;flex:0 0 auto;margin-inline-start:14px">${PRICES.P.price} <span class="tiny muted" style="font-size:12px">${t('pay_egp_term')}</span></div>
        </div>
        <p class="tiny muted" style="margin:12px 0 6px;font-weight:700;color:var(--teal-700)">${t('pay_school_bundles')}</p>
        ${SCHOOL_OPTS.map(o => `
          <div class="row between" style="padding:10px 0;border-bottom:1px solid var(--line)">
            <div style="min-width:0"><b>${escapeHtml(tierName(o))}</b><div class="tiny muted">${t('pay_school_note')}</div></div>
            <div style="font-family:var(--font-head);font-size:20px;color:var(--gold-700,var(--teal-700));white-space:nowrap;flex:0 0 auto;margin-inline-start:14px">${o.price} <span class="tiny muted" style="font-size:12px">${t('pay_egp_term')}</span></div>
          </div>`).join('')}
        <p class="tiny muted" style="margin-top:8px">${t('pay_over40').replace('{p}', SCHOOL_PER_CLASS)}</p>
        <p class="tiny muted" style="margin-top:12px">${t('pay_trial')}</p>
      </div>

      <div class="card" style="margin-top:12px">
        <h3 style="margin-bottom:10px">${t('pay_step1')}</h3>
        <p class="small muted" style="margin-bottom:12px" id="pay-amount-hint">${t('pay_amount_hint')}</p>
        ${paymentDataOk() ? `
        <div style="border:1px solid var(--line);border-radius:14px;padding:14px;margin-bottom:12px">
          <div class="tiny muted" style="margin-bottom:6px">${t('pay_wallet_label')}</div>
          <div style="font-family:var(--font-head);font-size:24px;letter-spacing:2px;direction:ltr;text-align:center;color:var(--teal-700)">${VODAFONE_CASH}</div>
          <p class="tiny muted" style="margin-top:6px;text-align:center">${t('pay_same_number')}</p>
          <button class="btn primary block" id="copy-vf" style="margin-top:10px">${t('pay_copy_number')}</button>
        </div>
        <div style="border:1px solid var(--line);border-radius:14px;padding:14px">
          <div class="tiny muted" style="margin-bottom:6px">${t('pay_instapay_link')}</div>
          <div id="ipn-link" dir="ltr" style="direction:ltr;text-align:left;font-size:12px;line-height:1.7;word-break:break-all;overflow-wrap:anywhere;background:#F4F8F9;border:1px solid var(--line);border-radius:10px;padding:10px;color:var(--teal-700)">${INSTAPAY_LINK}</div>
          <div class="small" style="margin-top:8px;direction:ltr;text-align:center;color:var(--teal-700)">${INSTAPAY_HANDLE}</div>
          <button class="btn primary block" id="copy-link" style="margin-top:10px">${t('pay_copy_link')}</button>
          <a class="btn ghost block" href="${INSTAPAY_LINK}" target="_blank" rel="noopener noreferrer" style="margin-top:8px">${t('pay_open_instapay')}</a>
        </div>` : `<div style="border:1px solid var(--err);border-radius:14px;padding:14px;color:var(--err)">
          <b class="small">${t('pay_unverified')}</b>
          <p class="tiny" style="margin-top:6px">${t('pay_unverified_note')}</p>
        </div>`}
      </div>

      <div class="card" style="margin-top:12px">
        <h3 style="margin-bottom:10px">${t('pay_step2')}</h3>
        <div class="field"><label>${t('pay_bundle_wanted')}</label>
          <div class="btnrow" id="tier-pick">
            ${OPTIONS.map(o => `<button class="btn sm" data-tier="${o.code}" aria-pressed="${o.code === tier}">${escapeHtml(tierName(o))} — ${o.price} ${t('pay_egp')}</button>`).join('')}
          </div>
        </div>
        <div class="field" id="school-box" hidden>
          <label for="school-name">${t('pay_school_name')}</label>
          <input class="input" id="school-name" placeholder="${t('pay_school_name_ph')}">
          <span class="hint">${t('pay_school_name_hint')}</span>
        </div>
        <div class="field"><label for="buyer-name" id="buyer-name-label">${t('pay_buyer_name')}</label>
          <input class="input" id="buyer-name" placeholder="${t('pay_buyer_ph')}" autocomplete="name"></div>
        <div class="field"><label for="buyer-phone">${t('pay_phone')}</label>
          <input class="input" id="buyer-phone" dir="ltr" inputmode="tel" maxlength="11" placeholder="01xxxxxxxxx"></div>
        <div class="field" id="classes-box" hidden>
          <label for="classes-n">${t('pay_classes_n')}</label>
          <input class="input" id="classes-n" dir="ltr" inputmode="numeric" placeholder="${t('pay_classes_ph')}">
        </div>
        <a class="btn block" id="wa-btn" href="https://wa.me/${SUPPORT}" target="_blank" rel="noopener" aria-disabled="true">${t('pay_send_wa')}</a>
        <p class="tiny muted" id="wa-hint" style="margin-top:8px">${t('pay_wa_hint')}</p>
      </div>

      <div class="card" style="margin-top:12px">
        <h3 style="margin-bottom:10px">${t('pay_step3')}</h3>
        <p class="small muted" style="margin-bottom:12px">${t('pay_step3_body')}</p>
        <a class="btn gold block" href="#/activate">${t('pay_have_code')}</a>
      </div>

      <p class="tiny muted" style="text-align:center;margin-top:16px">${t('pay_footer')}</p>
    </main>`;

  const nameEl = root.querySelector('#buyer-name');
  const phoneEl = root.querySelector('#buyer-phone');
  const schoolEl = root.querySelector('#school-name');
  const classesEl = root.querySelector('#classes-n');
  const schoolBox = root.querySelector('#school-box');
  const classesBox = root.querySelector('#classes-box');
  const nameLabel = root.querySelector('#buyer-name-label');
  const amountHint = root.querySelector('#pay-amount-hint');
  const waBtn = root.querySelector('#wa-btn');
  const waHint = root.querySelector('#wa-hint');
  const tierBtns = [...root.querySelectorAll('#tier-pick button')];
  const digits = v => String(v || '').replace(/\D/g, '');
  const phoneOk = v => /^01[0125]\d{8}$/.test(digits(v));

  function opt(){ return OPTIONS.find(o => o.code === tier) || PRICES.P; }

  function refreshWa(){
    const o = opt();
    const isSchool = !!o.school;
    schoolBox.hidden = !isSchool;
    classesBox.hidden = !isSchool;
    nameLabel.textContent = isSchool ? t('pay_principal_name') : t('pay_buyer_name');
    nameEl.placeholder = isSchool ? t('pay_principal_name') : t('pay_buyer_ph');
    const name = nameEl.value.trim();
    const phone = digits(phoneEl.value);
    const school = schoolEl.value.trim();
    const classes = Number(digits(classesEl.value)) || 0;
    // سعر المدرسة بيتحسب بعدد الفصول الفعلي (مش سعر الباقة الثابت)
    const computed = isSchool && classes >= 1 ? schoolPriceFor(classes) : null;
    const price = computed || o.price;
    amountHint.textContent = t('pay_selected').replace('{name}', tierName(o)).replace('{price}', price)
      + (isSchool && computed ? ` (${classes} ${t('pay_classes_word')} × ${SCHOOL_PER_CLASS} ${t('pay_egp')} ${t('pay_or_tier')})` : '');
    const ok = name.length >= 3 && phoneOk(phone) && (!isSchool || (school.length >= 3 && classes >= 1 && classes <= 300));

    const lines = ['تحويل إنستاباي — تفعيل رصد برو'];
    if (isSchool) lines.push('نوع الطلب: باقة مدرسة');
    lines.push(`الاسم: ${name || '—'}`);
    lines.push(`الموبايل: ${phone || '—'}`);
    if (isSchool){
      lines.push(`المدرسة: ${school || '—'}`);
      lines.push(`عدد الفصول: ${classes || '—'}`);
    }
    lines.push(`الباقة: ${o.name} (${price} جنيه/الترم)`);
    if (isSchool && computed) lines.push(`السعر لعدد ${classes} فصل: ${price} جنيه`);
    lines.push('هبعت صورة التحويل هنا.');
    waBtn.href = `https://wa.me/${SUPPORT}?text=${encodeURIComponent(lines.join('\n'))}`;
    waBtn.setAttribute('aria-disabled', String(!ok));
    waBtn.style.pointerEvents = ok ? '' : 'none';
    waBtn.style.opacity = ok ? '' : '.5';
    waHint.textContent = ok
      ? t('pay_ready')
      : (name.length < 3 ? t('pay_need_name').replace('{what}', isSchool ? t('pay_principal_name') : t('pay_buyer_name'))
        : (!phoneOk(phone) ? t('pay_need_phone')
        : t('pay_need_school')));
  }

  [nameEl, phoneEl, schoolEl, classesEl].forEach(el => el.addEventListener('input', refreshWa));
  tierBtns.forEach(b => b.addEventListener('click', () => {
    tier = b.dataset.tier;
    tierBtns.forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    refreshWa();
  }));
  waBtn.addEventListener('click', e => { if (waBtn.getAttribute('aria-disabled') === 'true') e.preventDefault(); });
  refreshWa();

  root.querySelector('#copy-vf')?.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(VODAFONE_CASH); toast(t('pay_copied_num'), 'ok'); }
    catch { toast(t('pay_copy_manual')); }
  });

  root.querySelector('#copy-link')?.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(INSTAPAY_LINK); toast(t('pay_copied_link'), 'ok'); }
    catch { toast(t('pay_copy_manual')); }
  });
}
