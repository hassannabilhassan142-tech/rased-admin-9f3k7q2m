// util.js — أدوات مساعدة عامة (نصوص، تواريخ محلية، تنبيهات، مودال)
const AR_DIGITS = ['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];

/** يحوّل أي أرقام عربية/فارسية إلى أرقام لاتينية، ويشيل أي حاجة مش رقم أو نقطة */
export function normalizeNumberInput(raw){
  let s = String(raw ?? '');
  s = s.replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
       .replace(/[۰-۹]/g, d => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)));
  const hadMinus = /^-/.test(s.trim()) || /[-−]/.test(s);
  s = s.replace(/[^\d.]/g, '');           // حروف، مسافات، فواصل → تتشال
  if (hadMinus && s) s = '-' + s;          // السالب يفضل سالب عشان يترفض بوضوح
  const parts = s.split('.');
  if (parts.length > 2) s = parts[0] + '.' + parts.slice(1).join('');
  return s;
}

export function toNum(raw){
  const s = normalizeNumberInput(raw);
  if (s === '' || s === '.') return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

export function fmt(n, maxFrac = 2){
  if (n === null || n === undefined || Number.isNaN(n)) return '—';
  const r = Math.round(n * 100) / 100;
  return (Number.isInteger(r) ? String(r) : String(r)).replace('.', '.');
}

export function pct(n){ return fmt(n, 1) + '%'; }

export function escapeHtml(s){
  return String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

export function uid(prefix = 'id'){
  return prefix + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
}

/** تاريخ اليوم بالتوقيت المحلي للجهاز (مش UTC) — YYYY-MM-DD */
export function todayISO(d = new Date()){
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** طابع زمني محلي لاسم الملف: YYYY-MM-DD-HHMM */
export function fileStamp(d = new Date()){
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`;
}

import { getLang } from './i18n.js?v=176';

const EN_MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const EN_DAYS = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];

const AR_MONTHS = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
const AR_DAYS = ['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];

export function fmtDate(iso){
  if (!iso) return '—';
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  const dt = new Date(y, m - 1, d);
  const months = getLang() === 'en' ? EN_MONTHS : AR_MONTHS;
  return `${d} ${months[m - 1]} ${y}`;
}

export function fmtDateShort(iso){
  if (!iso) return '—';
  const [y, m, d] = iso.split('-').map(Number);
  return `${d}/${m}`;
}

export function fmtDay(iso){
  if (!iso) return '';
  const [y, m, d] = iso.split('-').map(Number);
  const days = getLang() === 'en' ? EN_DAYS : AR_DAYS;
  return days[new Date(y, m - 1, d).getDay()];
}

export function daysBetween(aISO, bISO){
  const [ay, am, ad] = aISO.split('-').map(Number);
  const [by, bm, bd] = bISO.split('-').map(Number);
  return Math.round((new Date(by, bm - 1, bd) - new Date(ay, am - 1, ad)) / 86400000);
}

export function sortArabic(arr, key = x => x){
  const col = new Intl.Collator('ar-EG', { numeric: true, sensitivity: 'base' });
  return [...arr].sort((a, b) => col.compare(String(key(a)).trim(), String(key(b)).trim()));
}

// ---------- تنبيهات ----------
export function toast(msg, kind = '', ms = 2000){
  const root = document.getElementById('toast-root');
  if (!root) return;
  // توست واحد بس في المرة — الجديد بيمسح القديم فورًا
  root.innerHTML = '';
  const el = document.createElement('div');
  el.className = 'toast ' + kind;
  el.textContent = msg;
  root.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity .25s'; }, ms);
  setTimeout(() => el.remove(), ms + 300);
}

// ---------- مودال ----------
export function modal({ title, body = '', actions = [{ label: 'تم', value: true, primary: true }], onMount }){
  return new Promise(resolve => {
    const root = document.getElementById('modal-root');
    const back = document.createElement('div');
    back.className = 'modal-back';
    back.innerHTML = `
      <div class="modal" role="dialog" aria-modal="true" aria-label="${escapeHtml(title)}">
        <h2>${escapeHtml(title)}</h2>
        <div class="body">${body}</div>
        <div class="actions"></div>
      </div>`;
    const actionsEl = back.querySelector('.actions');
    let settled = false;
    const close = v => {
      if (settled) return; settled = true;
      back.remove();
      document.removeEventListener('keydown', onKey);
      resolve(v);
    };
    actions.forEach(a => {
      const b = document.createElement('button');
      b.className = 'btn ' + (a.primary ? 'primary' : (a.danger ? 'danger' : ''));
      b.textContent = a.label;
      b.addEventListener('click', () => {
        if (a.keepOpen) { a.onClick?.(); return; }
        close(a.value);
      });
      actionsEl.appendChild(b);
    });
    const onKey = e => { if (e.key === 'Escape') close(null); };
    document.addEventListener('keydown', onKey);
    back.addEventListener('click', e => { if (e.target === back) close(null); });
    root.appendChild(back);
    onMount?.(back, close);
    back.querySelector('.btn')?.focus();
  });
}

export function confirmDialog({ title, body = '', ok = 'تأكيد', cancel = 'إلغاء', danger = false }){
  return modal({
    title, body,
    actions: [
      { label: cancel, value: false },
      { label: ok, value: true, primary: !danger, danger }
    ]
  });
}

export function promptDialog({ title, label, value = '', placeholder = '', type = 'text', ok = 'حفظ' }){
  let current = value;
  return modal({
    title,
    body: `<div class="field"><label for="pd-in">${escapeHtml(label)}</label>
           <input id="pd-in" class="input" type="${type}" value="${escapeHtml(value)}" placeholder="${escapeHtml(placeholder)}" autocomplete="off"></div>`,
    actions: [{ label: 'إلغاء', value: null }, { label: ok, value: '__ok__', primary: true }],
    onMount(back, close){
      const input = back.querySelector('#pd-in');
      current = input.value;
      input.addEventListener('input', () => { current = input.value; });
      input.addEventListener('keydown', e => {
        if (e.key === 'Enter') { e.preventDefault(); current = input.value; close('__ok__'); }
      });
      setTimeout(() => { input.focus(); input.select(); }, 60);
    }
  }).then(v => (v === '__ok__' ? current : null));
}

export function downloadBlob(blob, filename){
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.rel = 'noopener';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function pickFile({ accept = '', multiple = false } = {}){
  return new Promise(resolve => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.multiple = multiple;
    input.style.position = 'fixed'; input.style.opacity = '0'; input.style.pointerEvents = 'none';
    document.body.appendChild(input);
    input.addEventListener('change', () => {
      const files = Array.from(input.files || []);
      input.remove();
      resolve(multiple ? files : files[0] || null);
    }, { once: true });
    input.click();
  });
}

export function readTextFile(file){
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result || ''));
    r.onerror = () => reject(r.error);
    r.readAsText(file, 'utf-8');
  });
}

/* مؤشر «اتحفظ» عائم — تستخدمه أي شاشة بتحفظ لوحدها */
let savedChipEl = null, savedChipTimer = null;
export function flashSaved(text = 'اتحفظ ✓'){
  try { navigator.vibrate?.(8); } catch {}
  if (!savedChipEl) {
    savedChipEl = document.createElement('div');
    savedChipEl.className = 'saved-chip';
    savedChipEl.setAttribute('role', 'status');
    savedChipEl.setAttribute('aria-live', 'polite');
    document.body.appendChild(savedChipEl);
  }
  savedChipEl.textContent = text;
  savedChipEl.classList.add('on');
  clearTimeout(savedChipTimer);
  savedChipTimer = setTimeout(() => savedChipEl.classList.remove('on'), 1300);
}


/** نسخ نص: بيجرّب clipboard API وبعدين طريقة قديمة بتشتغل جوه WebView. بيرجّع true لو نجح */
export async function copyText(text){
  const val = String(text == null ? '' : text);
  try {
    if (navigator.clipboard && navigator.clipboard.writeText){
      await navigator.clipboard.writeText(val);
      return true;
    }
  } catch {}
  try {
    const ta = document.createElement('textarea');
    ta.value = val;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, val.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return !!ok;
  } catch { return false; }
}
