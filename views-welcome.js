// views-welcome.js — أول تشغيل: الاسم والرقم، وبعدها شاشة تعريف بالبرنامج والباقات وطرق الدفع
import { PRICES, priceLabel } from './pricing.js?v=176';
import { escapeHtml, toast, fmt } from './util.js?v=176';
import { icon } from './icons.js?v=176';
import { postLead, flushLeadQueue } from './api.js?v=176';

const SUPPORT = '201031006464';
const INSTAPAY_LINK = 'https://ipn.eg/S/hassan.fatah2098/instapay/0VoBLC';
const INSTAPAY_HANDLE = 'hassan.fatah2098@instapay';
const VODAFONE_CASH = '01031006464';

const digits = v => String(v || '').replace(/\D/g, '');
const phoneOk = v => /^01[0125]\d{8}$/.test(digits(v));

const OPTIONS = [
  { code: 'B', name: 'أساسي', price: PRICES.B.price, label: priceLabel('B') },
  { code: 'P', name: 'برو', price: PRICES.P.price, label: priceLabel('P') },
  { code: 'S', name: 'مدرسة', price: null, label: priceLabel('S') }
];

/** الخطوة ١: الاسم والرقم */
export function renderLeadStep(root, { onDone }){
  root.hidden = false;
  root.innerHTML = `
    <main style="padding-top:26px">
      <div style="text-align:center;margin-bottom:18px">
        <div style="font-family:var(--font-head);font-size:30px;color:var(--teal-700)">رصد برو</div>
        <p class="small muted" style="margin-top:6px">سجل الدرجات والغياب، اطبع السجل، وابعت النتيجة لولي الأمر.</p>
      </div>
      <div class="card">
        <h3 style="margin-bottom:10px">قبل ما نبدأ</h3>
        <div class="field"><label for="wl-name">الاسم</label>
          <input id="wl-name" class="input" placeholder="اسمك" autocomplete="name"></div>
        <div class="field"><label for="wl-phone">رقم التليفون</label>
          <input id="wl-phone" class="input" dir="ltr" inputmode="tel" maxlength="11" placeholder="01xxxxxxxxx" autocomplete="tel"></div>
        <button class="btn primary block" id="wl-go" style="margin-top:6px">دخول</button>
        <p id="wl-msg" class="small" style="margin-top:8px;min-height:18px"></p>
      </div>
    </main>`;

  const nameEl = root.querySelector('#wl-name');
  const phoneEl = root.querySelector('#wl-phone');
  const msg = root.querySelector('#wl-msg');
  const go = root.querySelector('#wl-go');
  const refresh = () => {
    const ok = nameEl.value.trim().length >= 2 && phoneOk(phoneEl.value);
    go.style.opacity = ok ? '' : '.55';
    return ok;
  };
  nameEl.addEventListener('input', refresh);
  phoneEl.addEventListener('input', refresh);
  go.addEventListener('click', async () => {
    const name = nameEl.value.trim();
    const phone = digits(phoneEl.value);
    if (name.length < 2){ if (msg) msg.textContent = 'اكتب اسمك (حرفين على الأقل).'; if (msg) msg.style.color = 'var(--err)'; return; }
    if (!phoneOk(phone)){ if (msg) msg.textContent = 'رقم الموبايل لازم يبقى مصري: ٠١ + ٩ أرقام.'; if (msg) msg.style.color = 'var(--err)'; return; }
    go.disabled = true;
    if (msg) msg.style.color = 'var(--muted)';
    if (msg) msg.textContent = 'ثانية واحدة…';
    try { await postLead({ name, phone, source: 'first-run' }); }   // لو النت قطع بيتحفظ ويتبعت بعدين
    catch { /* مفيش نت — بنكمّل عادي، والبيانات هتتبعت لما يرجع */ }
    onDone({ name, phone });
  });
  refresh();
}

/** الخطوة ٢: تعريف بالبرنامج + الباقات + الدفع + خطوات التفعيل */
export function renderWelcomeStep(root, { lead, onDone }){
  let chosen = 'P';
  const pack = () => OPTIONS.find(o => o.code === chosen) || OPTIONS[1];
  const waHref = () => {
    const p = pack();
    const msg = [
      'أهلاً، عايز أفعّل رصد برو',
      `الاسم: ${lead.name}`,
      `الموبايل: ${lead.phone}`,
      `الباقة: ${p.name} (${p.label})`
    ].join('\n');
    return `https://wa.me/${SUPPORT}?text=${encodeURIComponent(msg)}`;
  };

  root.innerHTML = `
    <main>
      <div style="text-align:center;margin:8px 0 16px">
        <div style="font-family:var(--font-head);font-size:26px;color:var(--teal-700)">أهلاً ${escapeHtml(lead.name)}</div>
        <p class="small muted" style="margin-top:6px">ده اللي بيقدمه رصد برو، والباقات وطرق الدفع.</p>
      </div>

      <div class="card">
        <h3 style="margin-bottom:10px">إيه اللي بيعمله</h3>
        <div class="list">
          <div class="item"><div class="avatar">${icon('users', 20)}</div><div class="meta"><div class="t">رصد سريع</div><div class="s">فصول وطلاب، إدخال درجات بالأصابع أو بالصوت، ولصق من إكسل.</div></div></div>
          <div class="item"><div class="avatar">${icon('print', 20)}</div><div class="meta"><div class="t">سجل A4 وطباعة</div><div class="s">سجل رسمي جاهز للطباعة أو PDF مع المجموع والمتوسط والتقدير.</div></div></div>
          <div class="item"><div class="avatar">${icon('chart', 20)}</div><div class="meta"><div class="t">غياب وتحليلات</div><div class="s">حضور وغياب لكل يوم، وتحليل مستوى الفصل والطلاب الضعاف.</div></div></div>
          <div class="item"><div class="avatar">${icon('download', 20)}</div><div class="meta"><div class="t">إكسل ونسخة احتياطية</div><div class="s">تصدير بمعادلات حقيقية، ونسخة احتياطية ترجّع كل حاجة على أي جهاز.</div></div></div>
          <div class="item"><div class="avatar">${icon('card', 20)}</div><div class="meta"><div class="t">كارت الطالب ورابط ولي الأمر</div><div class="s">كارت صورة للواتساب، ورابط يفتح لولي الأمر درجات ابنه.</div></div></div>
          <div class="item"><div class="avatar">${icon('assistant', 20)}</div><div class="meta"><div class="t">يشتغل أوفلاين</div><div class="s">من غير إنترنت خالص — البيانات على جهازك.</div></div></div>
        </div>
      </div>

      <div class="card">
        <h3 style="margin-bottom:4px">الباقات</h3>
        <p class="tiny muted" style="margin-bottom:10px">اختار الباقة اللي تناسبك — من غير كود بترصد الأسبوع الأول بس (الأسبوع كله بخاناته).</p>
        <div class="btnrow" id="wl-packs">
          ${OPTIONS.map(o => `<button class="btn sm" data-p="${o.code}" aria-pressed="${o.code === chosen}">${escapeHtml(o.name)} — ${escapeHtml(o.label)}</button>`).join('')}
        </div>
      </div>

      <div class="card">
        <h3 style="margin-bottom:10px">طرق الدفع</h3>
        <p class="small muted" style="margin-bottom:10px">إنستاباي أو فودافون كاش — وبعد التحويل ابعت صورة التحويل على واتساب.</p>
        <a class="btn primary block" href="${INSTAPAY_LINK}" target="_blank" rel="noopener">افتح إنستاباي</a>
        <div class="field" style="margin-top:12px">
          <label>عنوان إنستاباي</label>
          <input class="input" dir="ltr" readonly value="${INSTAPAY_HANDLE}" style="font-size:14px">
        </div>
        <div class="field">
          <label>فودافون كاش</label>
          <input class="input" dir="ltr" readonly value="${VODAFONE_CASH}" style="font-size:16px;text-align:center;letter-spacing:1px">
        </div>
      </div>

      <div class="card">
        <h3 style="margin-bottom:10px">خطوات التفعيل</h3>
        <p class="small">١ · حوّل قيمة الباقة على إنستاباي أو فودافون كاش.</p>
        <p class="small">٢ · ابعت صورة التحويل على واتساب مع اسمك ورقمك.</p>
        <p class="small">٣ · هيوصلك كود الترم — افتح «رصد برو» → «عندي كود» → الصقه → فعّل.</p>
        <p class="tiny muted" style="margin-top:8px">الكود بيرتبط بجهازك، وصالح لترم واحد.</p>
      </div>

      <a class="btn gold block" id="wl-wa" href="${waHref()}" target="_blank" rel="noopener">كلّمني على واتساب</a>
      <button class="btn ghost block" id="wl-later" style="margin-top:10px">ابدأ التجربة دلوقتي</button>
      <p class="tiny muted" style="text-align:center;margin-top:12px">من غير كود: الرصد في الأسبوع الأول بس. تقدر تفعّل في أي وقت.</p>
    </main>`;

  const wa = root.querySelector('#wl-wa');
  const packs = [...root.querySelectorAll('#wl-packs button')];
  const refresh = () => {
    const p = pack();
    wa.href = waHref();
    packs.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.p === chosen)));
  };
  packs.forEach(b => b.addEventListener('click', () => { chosen = b.dataset.p; refresh(); }));
  root.querySelector('#wl-later').addEventListener('click', () => onDone());
  refresh();
  flushLeadQueue().catch(() => {});
}

/** الشاشة كاملة: الخطوة ١ وبعدها الخطوة ٢، وبعدها نكمل لإنشاء الملف */
export function renderWelcomeFlow(root, { onFinish }){
  renderLeadStep(root, {
    onDone: lead => {
      renderWelcomeStep(root, { lead, onDone: () => onFinish(lead) });
    }
  });
}
