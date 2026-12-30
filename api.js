// api.js — التواصل مع سيرفر رصد برو (Cloudflare Worker). مفيش أي مفتاح هنا: ده عميل بس.
export const WORKER_URL = 'https://rased-worker.hassan-nabilhassan142.workers.dev';

const QUEUE = 'rased-lead-queue';

/** fetch بمهلة — أي طلب للسيرفر بيسيب الشغل يكمّل لوحده لو الشبكة بطيئة أو واقعة */
export async function fetchWithTimeout(url, opts = {}, ms = 8000){
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try { return await fetch(url, { ...opts, signal: ctrl.signal }); }
  finally { clearTimeout(t); }
}

/** رقم الجهاز: نفس اللي في شاشة التفعيل */
export function deviceCode(){
  let id = localStorage.getItem('rased-device-id');
  if (!id){
    const bytes = new Uint8Array(4);
    crypto.getRandomValues(bytes);
    id = Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
    localStorage.setItem('rased-device-id', id);
  }
  return id;
}

/** تسجيل عميل محتمل: بيتبعت للسيرفر، ولو النت قطع بيتحفظ ويتبعت بعدين */
export async function postLead({ name, phone, tier, source = 'first-run' }){
  const body = { name, phone, tier: tier || null, source, device: deviceCode() };
  try {
    const res = await fetch(WORKER_URL + '/api/leads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.ok === false) throw new Error(data.error || 'فشل');
    localStorage.removeItem(QUEUE);
    return { ok: true };
  } catch (e){
    localStorage.setItem(QUEUE, JSON.stringify({ ...body, at: Date.now() }));
    return { ok: false, queued: true };
  }
}

/** إعادة إرسال أي عميل محتمل كان مستني الشبكة */
export async function flushLeadQueue(){
  let q = null;
  try { q = JSON.parse(localStorage.getItem(QUEUE) || 'null'); } catch {}
  if (!q) return false;
  const r = await postLead(q);
  return r.ok;
}

/** حالة الاشتراك من السيرفر (السيرفر هو اللي بيقرر) */
export async function fetchLicense(){
  try {
    const res = await fetch(WORKER_URL + '/api/license?device=' + encodeURIComponent(deviceCode()));
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.ok === false) return null;
    return data;
  } catch { return null; }   // أوفلاين: نكمل بالحالة المحلية
}
