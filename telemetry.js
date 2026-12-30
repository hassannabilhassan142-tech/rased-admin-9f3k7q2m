// telemetry.js — أحداث الاستخدام (للنشاط المباشر في لوحة الأدمن). مفيش أي بيانات طلاب: أسماء وأرقام المعلمين وأعداد بس.
import { WORKER_URL, deviceCode, fetchWithTimeout } from './api.js?v=197';

const Q = 'rased-events-queue';
const MAX = 200;

function snapshot(){
  try {
    const s = JSON.parse(localStorage.getItem('rased-telemetry-snapshot') || '{}');
    return s || {};
  } catch { return {}; }
}

/** التطبيق بيحدّث البيانات اللي بتتبعت مع كل حدث (الاسم، الباقة، الأعداد) */
export function setContext(ctx){
  try {
    const cur = snapshot();
    localStorage.setItem('rased-telemetry-snapshot', JSON.stringify({ ...cur, ...ctx }));
  } catch {}
}

export function track(type, meta = {}){
  let q = [];
  try { q = JSON.parse(localStorage.getItem(Q) || '[]'); } catch { q = []; }
  const ctx = snapshot();
  q.push({ type, ts: new Date().toISOString(), meta, device: deviceCode(), ...ctx });
  if (q.length > MAX) q = q.slice(-MAX);
  try { localStorage.setItem(Q, JSON.stringify(q)); } catch {}
  scheduleFlush();
}

let timer = null;
function scheduleFlush(){
  if (timer) return;
  timer = setTimeout(() => { timer = null; flush().catch(() => {}); }, 4000);
}

export async function flush(){
  let q = [];
  try { q = JSON.parse(localStorage.getItem(Q) || '[]'); } catch { return false; }
  if (!q.length) return true;
  const batch = q.slice(0, 40);
  try {
    const res = await fetchWithTimeout(WORKER_URL + '/api/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ events: batch })
    }, 6000);
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.ok === false) throw new Error('fail');
    const rest = q.slice(batch.length);
    localStorage.setItem(Q, JSON.stringify(rest));
    return true;
  } catch {
    return false;   // بيتحفظ وبيتبعت أول ما الشبكة ترجع
  }
}

/** مرة واحدة عند تشغيل التطبيق: إرسال المعلّق + متابعة دورية */
export function startTelemetry(){
  if (window.__rasedTelemetry) return;
  window.__rasedTelemetry = true;
  window.addEventListener('online', () => flush().catch(() => {}));
  setInterval(() => { if (navigator.onLine) flush().catch(() => {}); }, 45000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush().catch(() => {}); });
  flush().catch(() => {});
}
