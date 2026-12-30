// views-admin.js — تبويبات الإدارة: الطلبات + الباقات + توليد الأكواد
import { adminList, adminActivate, adminBundles, adminActivateBundle, adminLeads, adminActivity, adminEvents, adminSub, adminChats, adminChat, adminSendMessage, adminMint, adminSecurity, adminExport } from './cloud.js';
import { currentTermIndex, termLabel } from './activation.js';
import { PRICES, priceLabel } from './pricing.js';
import { escapeHtml, toast } from './util.js';
import { icon } from './icons.js';
import { getSettings } from './db.js';

const KEY_STORE = 'rased-seller-key';

// رقم العميل مخفي جزئيًا في القوايم — بيدوس عليه يبان كامل
function maskPhone(p){
  const d = String(p || '').replace(/\D/g, '');
  if (d.length < 7) return escapeHtml(String(p || ''));
  return `${d.slice(0, 4)}•••${d.slice(-3)}`;
}
function phoneCell(p){
  return `<span class="phone-cell" data-phone="${escapeHtml(String(p || ''))}" role="button" tabindex="0" title="دوس تشوف الرقم كامل">${maskPhone(p)}</span>`;
}

// سطر توضيحي تحت كل تاب — عشان الفرق يبقى واضح
const TAB_NOTES = {
  orders: 'طلبات الشراء الحقيقية اللي جاية من شاشة الدفع في التطبيق — دي اللي بتفعّلها أو تحوّلها لباقة.',
  bundles: 'باقات المعلمين (٥ أو ١٠ مقاعد) ومقاعد كل باقة.',
  leads: 'اللي سجّل اسمه ورقمه في أول تشغيل ومطلبش/ماكملش الدفع — دول مش طلبات، دول متابعة.',
  activity: 'مين فاتح التطبيق دلوقتي وإيه آخر شاشة.',
  chat: 'رسايل العملاء جوه التطبيق والرد عليها.',
  codes: 'توليد أكواد التفعيل بعد ما الدفع يتأكد.',
  security: 'حالة الأمان والإحصاءات.'
};

export async function renderAdminView(root){
  const settings = await getSettings();
  const key = sessionStorage.getItem(KEY_STORE) || '';
  let tab = 'orders';

  root.innerHTML = `
    <div class="appbar">
      <button class="iconbtn" data-nav="#/more" aria-label="رجوع">${icon('chevron', 20)}</button>
      <div class="title">الإدارة<div class="sub">طلبات · باقات · أكواد</div></div>
      <button class="btn sm ghost" id="adm-logout" style="flex:0 0 auto">خروج</button>
    </div>
    <main>
      <div class="btnrow" id="adm-tabs">
        <button class="btn sm" data-tab="orders" aria-pressed="true">الطلبات</button>
        <button class="btn sm" data-tab="bundles" aria-pressed="false">الباقات</button>
        <button class="btn sm" data-tab="leads" aria-pressed="false">العملاء المحتملون</button>
        <button class="btn sm" data-tab="activity" aria-pressed="false">النشاط المباشر</button>
        <button class="btn sm" data-tab="chat" aria-pressed="false">المحادثات</button>
        <button class="btn sm" data-tab="codes" aria-pressed="false">توليد الأكواد</button>
        <button class="btn sm" data-tab="security" aria-pressed="false">الأمان</button>
      </div>
      <div class="card" style="border-color:var(--warn,#B8862B);background:var(--gold-soft,#FBF3E3);margin-top:8px">
        <p class="tiny" style="font-weight:700">⚠️ بيانات عملاء — الجلسة بتقفل لوحدها بعد 20 دقيقة من غير استخدام</p>
      </div>
      <p class="tiny muted" id="adm-note" style="margin-top:6px"></p>
      <div id="adm-pane" style="margin-top:12px"></div>
    </main>`;

  if (!key){
    root.querySelector('#adm-pane').innerHTML = '<div class="card"><p class="small">مفيش مفتاح بائع محفوظ. اقفل التطبيق وادخل تاني من البوّابة.</p></div>';
    return;
  }

  root.querySelector('#adm-logout')?.addEventListener('click', () => {
    try {
      sessionStorage.removeItem('rased-admin-unlocked');
      sessionStorage.removeItem(KEY_STORE);
      sessionStorage.removeItem('rased-admin-seen');
    } catch {}
    toast('خرجت من اللوحة', 'ok');
    setTimeout(() => location.reload(), 400);
  });

  const pane = root.querySelector('#adm-pane');
  root.querySelectorAll('#adm-tabs button').forEach(b => b.addEventListener('click', () => {
    tab = b.dataset.tab;
    root.querySelectorAll('#adm-tabs button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    draw();
  }));

  // كشف رقم العميل بالدوس عليه
  root.addEventListener('click', e => {
    const el = e.target.closest('.phone-cell');
    if (!el) return;
    el.textContent = el.dataset.phone;
    el.classList.add('revealed');
  });

  const note = root.querySelector('#adm-note');
  async function draw(){
    note.textContent = TAB_NOTES[tab] || '';
    if (tab === 'orders') return drawOrders();
    if (tab === 'bundles') return drawBundles();
    if (tab === 'leads') return drawLeads();
    if (tab === 'activity') return drawActivity();
    if (tab === 'chat') return drawChats();
    if (tab === 'security') return drawSecurity();
    return drawCodes();
  }

  async function drawOrders(){
    pane.innerHTML = '<p class="small muted">بيحمّل…</p>';
    try {
      const { orders } = await adminList(settings, key);
      if (!orders.length){ pane.innerHTML = '<p class="small muted">مفيش طلبات لسه.</p>'; return; }
      pane.innerHTML = orders.map(o => `
        <div class="card" style="margin-bottom:10px">
          <div class="row between"><b>${escapeHtml(o.name)}</b>
            <span class="badge ${o.status === 'activated' ? 'ok' : 'info'}">${o.status === 'activated' ? 'مفعّل' : (o.status === 'paid' ? 'مدفوع' : 'جديد')}</span></div>
          <div class="small muted">${phoneCell(o.phone)} · جهاز ${escapeHtml(o.device)}</div>
          <div class="small muted">${escapeHtml((PRICES[o.tier] || {}).name || o.tier)} · ${o.method === 'vodafone' ? 'فودافون كاش' : 'إنستاباي'} · ${escapeHtml(String(o.created_at || '').slice(0, 16).replace('T', ' '))}</div>
          ${o.status !== 'activated' ? `<button class="btn sm primary" data-act="order" data-id="${escapeHtml(o.id)}" style="margin-top:8px">فعّل</button>` : ''}
        </div>`).join('');
    } catch (e){ pane.innerHTML = `<p class="small" style="color:var(--err)">${escapeHtml(String(e.message || e))}</p>`; }
  }

  async function drawBundles(){
    pane.innerHTML = '<p class="small muted">بيحمّل…</p>';
    try {
      const { bundles } = await adminBundles(settings, key);
      if (!bundles.length){ pane.innerHTML = '<p class="small muted">مفيش باقات لسه.</p>'; return; }
      pane.innerHTML = bundles.map(b => {
        const used = (b.teachers || []).filter(t => t.device).length;
        return `<div class="card" style="margin-bottom:10px">
          <div class="row between"><b>${escapeHtml(b.name)}</b>
            <span class="badge ${b.status === 'activated' ? 'ok' : 'info'}">${b.status === 'activated' ? 'مفعّلة' : 'جديدة'}</span></div>
          <div class="small muted">${escapeHtml(b.phone)} · ${b.seats} مقاعد · مستخدم ${used}/${b.seats}</div>
          <div class="list" style="margin-top:8px">
            ${(b.teachers || []).map(t => `<div class="item" style="padding:6px 8px"><div class="meta">
              <div class="t" style="font-size:14px">${escapeHtml(t.name)} · ${escapeHtml(t.phone)}</div>
              <div class="s">${t.device ? 'مفعّل على ' + escapeHtml(t.device) : 'لسه ماستلمش'}</div></div></div>`).join('')}
          </div>
          ${b.status !== 'activated' ? `<button class="btn sm primary" data-act="bundle" data-id="${escapeHtml(b.id)}" style="margin-top:8px">فعّل الباقة</button>` : ''}
        </div>`;
      }).join('');
    } catch (e){ pane.innerHTML = `<p class="small" style="color:var(--err)">${escapeHtml(String(e.message || e))}</p>`; }
  }


  const SEC_LABELS = {
    activate_ok: 'تفعيل ناجح', activate_fail: 'محاولة تفعيل فاشلة', rate_limit: 'تجاوز حد المعدل',
    bad_seller_key: 'مفتاح بائع غلط', mint: 'توليد كود', turnstile_fail: 'فشل تحقق الروبوت', export: 'تصدير نسخة'
  };

  async function drawSecurity(){
    pane.innerHTML = '<p class="small muted">بيحمّل…</p>';
    let data;
    try { data = await adminSecurity(settings, key, 150); }
    catch (e){ pane.innerHTML = '<p class="small muted">مش قادر أجيب السجل — جرّب تاني.</p>'; return; }
    const counts = data.counts || [];
    const events = data.events || [];
    const chips = counts.map(c => `<span class="chip">${escapeHtml(SEC_LABELS[c.kind] || c.kind)}: <b>${c.n}</b></span>`).join(' ');
    pane.innerHTML = `
      <div class="card">
        <h3 style="margin-bottom:8px">آخر ٧ أيام</h3>
        <div class="btnrow" style="flex-wrap:wrap">${chips || '<span class="small muted">مفيش أحداث لسه.</span>'}</div>
        <p class="tiny muted" style="margin-top:8px">السجل بيسجل: التفعيل الناجح والفاشل، محاولات الكود الغلط، تجاوز حد المعدل، توليد الأكواد، والتصدير.</p>
      </div>
      <div class="card" style="margin-top:10px">
        <h3 style="margin-bottom:8px">نسخة احتياطية مشفّرة</h3>
        <p class="small muted">بتنزّل كل بيانات السيرفر ملف واحد مشفّر (AES-GCM) بكلمة سر بتكتبها إنت. من غير الكلمة دي الملف مش بيتفتح.</p>
        <button class="btn block" id="sec-export" style="margin-top:8px">نزّل نسخة مشفّرة</button>
        <p class="tiny muted" id="sec-export-msg" style="margin-top:6px"></p>
      </div>
      <div class="card" style="margin-top:10px">
        <h3 style="margin-bottom:8px">الأحداث</h3>
        ${events.length ? events.map(e => `
          <div style="padding:8px 0;border-bottom:1px solid var(--line)">
            <div class="small"><b>${escapeHtml(SEC_LABELS[e.kind] || e.kind)}</b> · ${escapeHtml(String(e.ts || '').replace('T', ' ').slice(0, 16))}</div>
            <div class="tiny muted">${escapeHtml(e.detail || '')}${e.device ? ' · جهاز ' + escapeHtml(e.device) : ''}${e.ip ? ' · ' + escapeHtml(e.ip) : ''}</div>
          </div>`).join('') : '<p class="small muted">مفيش أحداث.</p>'}
      </div>`;

    pane.querySelector('#sec-export')?.addEventListener('click', async () => {
      const msg = pane.querySelector('#sec-export-msg');
      const pass = prompt('كلمة سر التشفير (٨ حروف على الأقل) — احتفظ بيها، من غيرها الملف مش بيتفتح:');
      if (!pass || pass.length < 8){ if (msg) msg.textContent = 'محتاج كلمة سر ٨ حروف على الأقل.'; return; }
      if (msg) msg.textContent = 'بيجهّز النسخة…';
      try {
        const { dump } = await adminExport(settings, key);
        const enc = new TextEncoder();
        const salt = crypto.getRandomValues(new Uint8Array(16));
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const base = await crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveKey']);
        const aes = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 200000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
        const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aes, enc.encode(JSON.stringify(dump)));
        const out = { v: 1, kdf: 'PBKDF2-SHA256-200000', salt: [...salt], iv: [...iv], data: btoa(String.fromCharCode(...new Uint8Array(ct))) };
        const blob = new Blob([JSON.stringify(out)], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'rased-backup-' + new Date().toISOString().slice(0, 10) + '.enc.json';
        a.click();
        if (msg) msg.textContent = 'نزلت النسخة المشفّرة.';
      } catch (e){ if (msg) msg.textContent = 'التصدير فشل — جرّب تاني.'; }
    });
  }

  async function drawLeads(){
    pane.innerHTML = '<p class="small muted">بيحمّل…</p>';
    try {
      const { leads } = await adminLeads(settings, key);
      if (!leads || !leads.length){ pane.innerHTML = '<p class="small muted">مفيش عملاء محتملين لسه.</p>'; return; }
      const waLink = l => 'https://wa.me/2' + String(l.phone || '').replace(/^0/, '') + '?text=' + encodeURIComponent('أهلاً ' + (l.name || '') + '، معاك رصد برو. تحب أشرحلك الباقات؟');
      pane.innerHTML = leads.map(l => `
        <div class="card" style="margin-bottom:10px">
          <div class="row between"><b>${escapeHtml(l.name)}</b>
            <span class="badge info">${escapeHtml(String(l.created_at || '').slice(0, 16).replace('T', ' '))}</span></div>
          <div class="small muted">${phoneCell(l.phone)}${l.device ? ' · جهاز ' + escapeHtml(l.device) : ''}</div>
          ${l.tier ? `<div class="tiny muted">الباقة اللي اختارها: ${escapeHtml((PRICES[l.tier] || {}).name || l.tier)}</div>` : ''}
          <a class="btn sm" style="margin-top:8px" href="${waLink(l)}" target="_blank" rel="noopener">كلّمه على واتساب</a>
        </div>`).join('');
    } catch (e){ pane.innerHTML = `<p class="small" style="color:var(--err)">${escapeHtml(String(e.message || e))}</p>`; }
  }

  let activityTimer = null;
  let activityFilter = 'all';
  const clearActivityTimer = () => { if (activityTimer){ clearInterval(activityTimer); activityTimer = null; } };

  function tierBadge(u){
    const days = u.days_left;
    const tier = u.tier || 'trial';
    const names = { trial: 'تجربة', B: 'أساسي', P: 'برو', S: 'مدرسة' };
    if (u.sub_status === 'paused') return { cls: 'warn', text: 'موقوف مؤقتًا' };
    if (u.sub_status === 'cancelled') return { cls: 'err', text: 'ملغي' };
    if (tier === 'trial') return { cls: 'info', text: 'تجربة' + (Number.isFinite(days) ? ` · باقي ${days} يوم` : '') };
    if (Number.isFinite(days) && days < 0) return { cls: 'err', text: `${names[tier]} · منتهي` };
    if (Number.isFinite(days) && days <= 7) return { cls: 'warn', text: `${names[tier]} · باقي ${days} يوم` };
    return { cls: 'ok', text: `${names[tier]}${Number.isFinite(days) ? ` · باقي ${days} يوم` : ''}` };
  }

  const ago = iso => {
    if (!iso) return '—';
    const d = new Date(iso);
    const m = Math.round((Date.now() - d.getTime()) / 60000);
    if (m < 1) return 'الآن';
    if (m < 60) return `من ${m} دقيقة`;
    const h = Math.round(m / 60);
    if (h < 24) return `من ${h} ساعة`;
    return `من ${Math.round(h / 24)} يوم`;
  };

  async function drawActivity(){
    clearActivityTimer();
    pane.innerHTML = '<p class="small muted">بيحمّل…</p>';
    let users = [];
    try {
      const r = await adminActivity(settings, key);
      users = r.users || [];
    } catch (e){
      pane.innerHTML = `<p class="small" style="color:var(--err)">${escapeHtml(String(e.message || e))}</p>`;
      return;
    }
    const now = Date.now();
    const lastMs = u => new Date(u.last_seen || 0).getTime();
    const filtered = users.filter(u => {
      if (activityFilter === 'active24') return now - lastMs(u) < 86400000;
      if (activityFilter === 'stopped') return now - lastMs(u) > 3 * 86400000;
      if (activityFilter === 'payNoBuy') return Number(u.pay_opens || 0) > 0 && (u.tier === 'trial' || !u.tier);
      if (activityFilter === 'expiring') return Number.isFinite(u.days_left) && u.days_left >= 0 && u.days_left <= 7;
      if (activityFilter === 'expired') return Number.isFinite(u.days_left) && u.days_left < 0;
      return true;
    }).sort((a, b) => lastMs(b) - lastMs(a));

    const filters = [
      ['all', 'الأحدث نشاطًا'], ['active24', 'نشطين ٢٤ ساعة'], ['stopped', 'وقفوا'],
      ['payNoBuy', 'فتحوا الدفع ومشتروش'], ['expiring', 'قرب ينتهي'], ['expired', 'منتهي']
    ];

    pane.innerHTML = `
      <div class="btnrow" style="margin-bottom:10px">
        ${filters.map(([k, label]) => `<button class="btn sm" data-f="${k}" aria-pressed="${k === activityFilter}">${label}</button>`).join('')}
        <button class="btn sm primary" id="act-refresh">حدّث</button>
      </div>
      <p class="tiny muted" style="margin-bottom:10px">${filtered.length} مستخدم · بيتحدّث لوحده كل ٢٠ ثانية</p>
      ${filtered.length ? filtered.map(u => {
        const b = tierBadge(u);
        return `<div class="card" style="margin-bottom:10px">
          <div class="row between"><b>${escapeHtml(u.name || 'بدون اسم')}</b>
            <span class="badge ${b.cls}">${escapeHtml(b.text)}</span></div>
          <div class="small muted">${escapeHtml(u.phone || '—')} · جهاز ${escapeHtml(u.device || '')}</div>
          <div class="small muted">فصول ${u.classes ?? 0} · طلاب ${u.students ?? 0} · درجات ${u.grades ?? 0} · فتح الدفع ${u.pay_opens ?? 0}</div>
          <div class="tiny muted">آخر ظهور ${escapeHtml(ago(u.last_seen))} · آخر شاشة ${escapeHtml(u.screen || '—')}${u.sub_end ? ` · ينتهي ${escapeHtml(String(u.sub_end).slice(0, 10))}` : ''}</div>
          <div class="btnrow" style="margin-top:8px">
            <button class="btn sm" data-sub="pause" data-dev="${escapeHtml(u.device)}">إيقاف</button>
            <button class="btn sm" data-sub="resume" data-dev="${escapeHtml(u.device)}">تشغيل</button>
            <button class="btn sm" data-sub="renew" data-dev="${escapeHtml(u.device)}">تجديد</button>
            <button class="btn sm" data-sub="set-tier" data-dev="${escapeHtml(u.device)}">تغيير الباقة</button>
            <button class="btn sm" data-sub="reissue" data-dev="${escapeHtml(u.device)}">كود جديد</button>
            <button class="btn sm danger" data-sub="cancel" data-dev="${escapeHtml(u.device)}">إلغاء</button>
          </div>
          ${u.sub_code ? `<div class="tiny muted" style="margin-top:6px">الكود: <code dir="ltr">${escapeHtml(u.sub_code)}</code></div>` : ''}
          <button class="btn sm" data-tl="${escapeHtml(u.device)}" style="margin-top:8px">الخط الزمني</button>
          <div id="tl-${escapeHtml(u.device)}" style="margin-top:8px"></div>
        </div>`;
      }).join('') : '<p class="small muted">مفيش بيانات في الفلتر ده.</p>'}`;

    pane.querySelectorAll('[data-f]').forEach(btn => btn.addEventListener('click', () => { activityFilter = btn.dataset.f; drawActivity(); }));
    pane.querySelector('#act-refresh')?.addEventListener('click', () => drawActivity());
    pane.querySelectorAll('[data-sub]').forEach(btn => btn.addEventListener('click', async () => {
      const device = btn.dataset.dev;
      const action = btn.dataset.sub;
      let body = { device, action };
      try {
        if (action === 'renew'){
          const period = prompt('مدة التجديد: اكتب term (ترم) أو 3m أو 12m', 'term');
          if (!period) return;
          body.period = period.trim();
          const tier = prompt('الباقة: B (أساسي) أو P (برو) أو S (مدرسة)', 'P');
          if (tier) body.tier = tier.trim().toUpperCase();
        } else if (action === 'set-tier'){
          const tier = prompt('الباقة الجديدة: B (أساسي) أو P (برو) أو S (مدرسة)', 'P');
          if (!tier) return;
          body.tier = tier.trim().toUpperCase();
        } else if (action === 'pause' || action === 'cancel'){
          if (!confirm(action === 'pause' ? 'إيقاف اشتراك الجهاز ده مؤقتًا؟' : 'إلغاء الاشتراك نهائيًا؟')) return;
        }
        btn.disabled = true;
        const r = await adminSub(settings, key, body);
        toast(r.code ? `الكود: ${r.code}` : 'تم', 'ok');
        drawActivity();
      } catch (e){ toast(String(e.message || e), 'err'); btn.disabled = false; }
    }));
    pane.querySelectorAll('[data-tl]').forEach(btn => btn.addEventListener('click', async () => {
      const box = pane.querySelector('#tl-' + btn.dataset.tl);
      if (box.dataset.open === '1'){ box.innerHTML = ''; box.dataset.open = ''; return; }
      box.innerHTML = '<p class="tiny muted">بيحمّل…</p>';
      try {
        const { events } = await adminEvents(settings, key, btn.dataset.tl);
        box.dataset.open = '1';
        const names = { app_open: 'فتح البرنامج', screen: 'شاشة', class_added: 'ضاف فصل', student_added: 'ضاف طالب', grade_saved: 'رصد درجة', attendance_saved: 'سجل غياب', print_register: 'طبع سجل', excel_export: 'صدّر إكسل', pay_opened: 'فتح الدفع', activated: 'فعّل كود' };
        box.innerHTML = (events || []).map(e => {
          const t = names[e.type] || e.type;
          const meta = e.type === 'screen' ? (JSON.parse(e.meta || '{}').screen || '') : '';
          return `<div class="tiny muted" style="border-top:1px solid var(--line);padding:6px 0">${escapeHtml(String(e.created_at).slice(0, 16).replace('T', ' '))} · ${escapeHtml(t)} ${escapeHtml(meta)}</div>`;
        }).join('') || '<p class="tiny muted">مفيش أحداث.</p>';
      } catch (e){ box.innerHTML = `<p class="tiny" style="color:var(--err)">${escapeHtml(String(e.message || e))}</p>`; }
    }));
    activityTimer = setInterval(() => { if (tab === 'activity') drawActivity(); }, 20000);
  }

  let chatDevice = '';
  let chatTimer = null;

  async function drawChats(){
    if (chatTimer){ clearInterval(chatTimer); chatTimer = null; }
    if (chatDevice) return drawThread(chatDevice);
    pane.innerHTML = '<p class="small muted">بيحمّل…</p>';
    let chats = [];
    try { chats = (await adminChats(settings, key)).chats || []; }
    catch (e){ pane.innerHTML = `<p class="small" style="color:var(--err)">${escapeHtml(String(e.message || e))}</p>`; return; }
    if (!chats.length){ pane.innerHTML = '<p class="small muted">مفيش محادثات لسه — أول ما حد يبعتلك رسالة هتظهر هنا.</p>'; return; }
    pane.innerHTML = `
      <div class="field"><label for="chat-search">دوّر بالاسم أو الرقم أو الجهاز</label><input id="chat-search" class="input"></div>
      <div id="chat-list">${chats.map(c => `
        <div class="card" style="margin-bottom:10px" data-open="${escapeHtml(c.device)}">
          <div class="row between"><b>${escapeHtml(c.name || 'بدون اسم')}</b>
            ${Number(c.unread) ? `<span class="badge err">${c.unread} جديد</span>` : ''}</div>
          <div class="small muted">${escapeHtml(c.phone || '—')} · جهاز ${escapeHtml(c.device)}</div>
          <div class="small" style="margin-top:4px">${escapeHtml(String(c.last_body || '').slice(0, 80))}</div>
          <div class="tiny muted">${escapeHtml(String(c.last_at || '').slice(0, 16).replace('T', ' '))}</div>
        </div>`).join('')}</div>`;
    pane.querySelector('#chat-search').addEventListener('input', e => {
      const q = e.target.value.trim();
      pane.querySelectorAll('[data-open]').forEach(card => {
        card.hidden = q && !card.textContent.includes(q);
      });
    });
    pane.querySelectorAll('[data-open]').forEach(card => card.addEventListener('click', () => { chatDevice = card.dataset.open; drawThread(chatDevice); }));
  }

  async function drawThread(device){
    let msgs = [];
    try { msgs = (await adminChat(settings, key, device)).messages || []; }
    catch (e){ pane.innerHTML = `<p class="small" style="color:var(--err)">${escapeHtml(String(e.message || e))}</p>`; return; }
    pane.innerHTML = `
      <div class="row between" style="margin-bottom:8px">
        <button class="btn sm" id="chat-back">‹ المحادثات</button>
        <span class="tiny muted">جهاز ${escapeHtml(device)}</span>
      </div>
      <div class="card" style="min-height:220px">
        ${msgs.length ? msgs.map(m => {
          const mine = m.from_role === 'admin';
          return `<div style="margin:8px 0;display:flex;justify-content:${mine ? 'flex-end' : 'flex-start'}">
            <div style="max-width:82%;background:${mine ? 'var(--teal-100)' : 'var(--bg)'};border-radius:14px;padding:8px 12px">
              <div class="small">${escapeHtml(m.body)}</div>
              <div class="tiny muted" style="margin-top:4px">${escapeHtml(String(m.created_at).slice(11, 16))}${mine ? (m.read_at ? ' · اتقرأت' : ' · وصلت') : ''}</div>
            </div></div>`;
        }).join('') : '<p class="small muted">مفيش رسايل في المحادثة دي.</p>'}
      </div>
      <div class="card" style="margin-top:10px">
        <div class="field"><label for="chat-in">ردك</label><textarea id="chat-in" class="input" rows="3"></textarea></div>
        <button class="btn primary block" id="chat-send">ابعت</button>
      </div>`;
    pane.querySelector('#chat-back').addEventListener('click', () => { chatDevice = ''; drawChats(); });
    pane.querySelector('#chat-send').addEventListener('click', async () => {
      const ta = pane.querySelector('#chat-in');
      const body = ta.value.trim();
      if (!body) return;
      ta.value = '';
      try { await adminSendMessage(settings, key, device, body); drawThread(device); }
      catch (e){ toast(String(e.message || e), 'err'); }
    });
    chatTimer = setInterval(() => { if (tab === 'chat' && chatDevice === device) drawThread(device); }, 30000);
  }

  function drawCodes(){
    const saved = JSON.parse(localStorage.getItem('rased-minted') || '[]');
    pane.innerHTML = `
      <div class="card">
        <div class="field"><label for="m-tier">المستوى</label>
          <select id="m-tier" class="input">${Object.values(PRICES).map(t => `<option value="${t.code}">${escapeHtml(t.name)} — ${escapeHtml(priceLabel(t.code))}</option>`).join('')}</select></div>
        <div class="field"><label for="m-name">اسم المعلم</label><input id="m-name" class="input"></div>
        <div class="field"><label for="m-phone">رقمه</label><input id="m-phone" class="input" dir="ltr" inputmode="tel" maxlength="11" placeholder="01xxxxxxxxx"></div>
        <div class="field"><label for="m-device">رقم جهازه</label><input id="m-device" class="input" dir="ltr" maxlength="12" placeholder="من شاشة التفعيل عنده"></div>
        <div class="card" style="margin:10px 0;background:#FBF3E2;border-color:#EFD9AE">
          <div class="small" style="font-weight:700;margin-bottom:8px">ترحيل مشترك قديم</div>
          <div class="field"><label for="m-oldcode">كوده القديم (اختياري)</label><input id="m-oldcode" class="input" dir="ltr" placeholder="RSD-XXXX-XXXX-XXXX"></div>
          <div class="field"><label for="m-termend">تاريخ نهاية اشتراكه القديم</label><input id="m-termend" class="input" type="date"></div>
          <p class="tiny muted">بيتسجل مع الكود الجديد في قايمة الترحيل، وتقدر تصدّرها CSV.</p>
        </div>
        <button class="btn primary block" id="m-go">ولّد كود</button>
        <button class="btn ghost block" id="m-csv" style="margin-top:8px">صدّر قايمة الترحيل (CSV)</button>
        <div id="m-out" style="margin-top:10px"></div>
      </div>
      <div class="field" style="margin-top:12px"><label for="m-search">دوّر بالاسم أو الرقم أو الجهاز</label><input id="m-search" class="input"></div>
      <div id="m-list"></div>`;

    const listEl = pane.querySelector('#m-list');
    const drawList = (q = '') => {
      const needle = q.trim().toLowerCase();
      const rows = saved.slice().reverse().filter(c => !needle || String(c.name || '').toLowerCase().includes(needle) || String(c.phone || '').includes(needle) || String(c.device || '').toLowerCase().includes(needle) || String(c.code || '').toLowerCase().includes(needle));
      listEl.innerHTML = rows.slice(0, 50).map(c => `<div class="card" style="margin-bottom:8px">
        <div style="direction:ltr;text-align:left;font-family:var(--font-head)">${escapeHtml(c.code)}</div>
        <div class="small muted">${escapeHtml(c.name || 'بدون اسم')}${c.phone ? ' · ' + escapeHtml(c.phone) : ''}${c.device ? ' · جهاز ' + escapeHtml(c.device) : ' · بدون رقم جهاز'}</div>
        <div class="tiny muted">${escapeHtml(c.termLabel || '')}${c.migrated ? ' · ترحيل' : ''}${c.oldCode ? ' · قديم ' + escapeHtml(c.oldCode) : ''}${c.termEnd ? ' · نهاية ' + escapeHtml(c.termEnd) : ''}</div></div>`).join('') || '<p class="small muted">مفيش نتائج.</p>';
    };
    drawList();
    pane.querySelector('#m-search').addEventListener('input', e => drawList(e.target.value));
    pane.querySelector('#m-csv').addEventListener('click', () => {
      const rows = saved.filter(c => c.migrated);
      if (!rows.length) { toast('مفيش مشتركين مرحّلين لسه', 'err'); return; }
      const head = 'code,tier,name,phone,device,old_code,old_term_end,created_at';
      const csv = [head, ...rows.map(c => [c.code, c.tier, (c.name || '').replace(/,/g, ' '), c.phone || '', c.device || '', c.oldCode || '', c.termEnd || '', new Date(c.at).toISOString()].join(','))].join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'migration-list.csv'; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 3000);
    });
    pane.querySelector('#m-go').addEventListener('click', async () => {
      const tier = pane.querySelector('#m-tier').value;
      const name = pane.querySelector('#m-name').value.trim();
      const phone = pane.querySelector('#m-phone').value.replace(/\D/g, '');
      const device = pane.querySelector('#m-device').value.toUpperCase().replace(/[^A-Z0-9]/g, '');
      if (!device) toast('من غير رقم الجهاز الكود هيفتح أي جهاز', 'err');
      // الكود بيتولد على السيرفر (المفتاح الخاص هناك) — مش في المتصفح
      const oldCode = (pane.querySelector('#m-oldcode')?.value || '').trim().toUpperCase();
      const termEnd = (pane.querySelector('#m-termend')?.value || '').trim();
      const minted = await adminMint(settings, key, { tier, name, phone, device, end: termEnd || undefined });
      const code = minted.code;
      saved.push({ code, tier, name, phone, device, oldCode, termEnd, migrated: !!(oldCode || termEnd), termLabel: `${(PRICES[tier] || {}).name || ''} · ${termLabel(currentTermIndex())}`, at: Date.now() });
      localStorage.setItem('rased-minted', JSON.stringify(saved.slice(-500)));
      pane.querySelector('#m-out').innerHTML = `<div class="card"><div style="direction:ltr;text-align:left;font-family:var(--font-head)">${escapeHtml(code)}</div>
        <div class="small muted">${escapeHtml(name || 'بدون اسم')}${phone ? ' · ' + phone : ''}${device ? ' · جهاز ' + device : ''}</div></div>`;
      drawList(pane.querySelector('#m-search').value);
    });
  }

  pane.addEventListener('click', async e => {
    const btn = e.target.closest('button[data-act]');
    if (!btn) return;
    btn.disabled = true;
    try {
      if (btn.dataset.act === 'order') await adminActivate(settings, key, btn.dataset.id);
      else await adminActivateBundle(settings, key, btn.dataset.id);
      toast('اتفعّل', 'ok');
      draw();
    } catch (err){ toast(String(err.message || err), 'err'); btn.disabled = false; }
  });

  await draw();
}
