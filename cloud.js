// cloud.js — التواصل مع سيرفر التفعيل (Cloudflare Worker) والتحقق من الإيصال
// التطبيق فيه المفتاح العام بس. مفيش أي مفتاح سري هنا.
import { deviceId } from './activation.js';

export const PUBLIC_SPKI = 'MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAENCAT66JgQHTwMmOKo+v91RgX8eYdedZM5EudNCgLoDRzmmEeNWbR8M+yDHpDJF05JqzfkgyTs0UrS6OL8wccfA==';
function publicKeyBytes(){ const bin = atob(PUBLIC_SPKI); return Uint8Array.from(bin, c => c.charCodeAt(0)); }

const DEFAULT_URL = 'https://rased-worker.hassan-nabilhassan142.workers.dev';
const KEY_QUEUE = 'rased-pending-order';

export function cloudUrl(settings){
  return (settings && settings.cloudUrl) || localStorage.getItem('rased-cloud-url') || DEFAULT_URL;
}

async function call(settings, path, { method = 'GET', body, key } = {}){
  const url = cloudUrl(settings).replace(/\/$/, '') + path;
  const headers = { 'Content-Type': 'application/json' };
  if (key) headers.Authorization = 'Bearer ' + key;
  let res;
  try {
    res = await fetch(url, { method, headers, body: body ? JSON.stringify(body) : undefined });
  } catch {
    throw new Error('مش قادر أوصل للسيرفر — اتأكد من الإنترنت ومن عنوان الـ Worker، وبعدين جرّب تاني');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) throw new Error(data.error || ('فشل الاتصال (' + res.status + ')'));
  return data;
}

export async function createOrder(settings, { name, phone, tier, method }){
  const body = { name, phone, tier, method, device: deviceId() };
  try {
    const r = await call(settings, '/api/orders', { method: 'POST', body });
    localStorage.setItem(KEY_QUEUE, JSON.stringify({ ...body, id: r.id, at: Date.now() }));
    return r;
  } catch (e){
    localStorage.setItem(KEY_QUEUE, JSON.stringify({ ...body, at: Date.now(), failed: String(e.message || e) }));
    throw e;
  }
}

export function queuedOrder(){
  try { return JSON.parse(localStorage.getItem(KEY_QUEUE) || 'null'); } catch { return null; }
}

/** إعادة إرسال طلب كان مستني الشبكة */
export async function retryQueued(settings){
  const q = queuedOrder();
  if (!q) return null;
  if (q.id) return q;
  const r = await call(settings, '/api/orders', { method: 'POST', body: { name: q.name, phone: q.phone, tier: q.tier, method: q.method, device: deviceId() } });
  localStorage.setItem(KEY_QUEUE, JSON.stringify({ ...q, id: r.id, failed: null }));
  return { ...q, id: r.id };
}

export function clearQueued(){ localStorage.removeItem(KEY_QUEUE); }

export async function orderStatus(settings, id){
  return call(settings, `/api/orders/status?id=${encodeURIComponent(id)}&device=${encodeURIComponent(deviceId())}`);
}

const b64uToBytes = s => {
  const pad = s.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(pad + '='.repeat((4 - (pad.length % 4)) % 4));
  return Uint8Array.from(bin, c => c.charCodeAt(0));
};

/** التحقق من إيصال السيرفر بالمفتاح العام — لو التوقيع مش صح، مفيش تفعيل */
export async function verifyReceipt(receipt){
  if (!receipt || typeof receipt !== 'string' || !receipt.includes('.')) return null;
  const [payloadB64, sigB64] = receipt.split('.');
  try {
    const key = await crypto.subtle.importKey('spki', publicKeyBytes(), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
    const ok = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, b64uToBytes(sigB64), b64uToBytes(payloadB64));
    if (!ok) return null;
    const payload = JSON.parse(new TextDecoder().decode(b64uToBytes(payloadB64)));
    if (payload.dev !== deviceId()) return null;          // إيصال جهاز تاني = مرفوض
    return payload;
  } catch { return null; }
}

export async function createBundleOrder(settings, { name, phone, seats, teachers }){
  const body = { name, phone, seats, teachers, device: deviceId() };
  return call(settings, '/api/bundles', { method: 'POST', body });
}

/** المعلم بيفعّل جهازه برقمه — أول جهاز بس */
export async function teacherClaim(settings, phone){
  return call(settings, '/api/teacher/claim', { method: 'POST', body: { phone, device: deviceId() } });
}

export async function adminBundles(settings, key){
  return call(settings, '/api/admin/bundles', { key });
}
export async function adminActivateBundle(settings, key, id){
  return call(settings, '/api/admin/activate-bundle', { method: 'POST', key, body: { id } });
}

export async function adminList(settings, key, status){
  return call(settings, '/api/admin/orders' + (status ? '?status=' + encodeURIComponent(status) : ''), { key });
}
export async function adminActivate(settings, key, id){
  return call(settings, '/api/admin/activate', { method: 'POST', key, body: { id } });
}

export async function adminLeads(settings, key){
  return call(settings, '/api/admin/leads', { key });
}

export async function adminActivity(settings, key){
  return call(settings, '/api/admin/activity', { key });
}

export async function adminEvents(settings, key, device){
  return call(settings, '/api/admin/events?device=' + encodeURIComponent(device), { key });
}


export async function adminSecurity(settings, key, limit = 100){
  return call(settings, '/api/admin/security?limit=' + encodeURIComponent(limit), { key });
}

export async function adminExport(settings, key){
  return call(settings, '/api/admin/export', { key });
}

export async function adminSub(settings, key, payload){
  return call(settings, '/api/admin/sub', { method: 'POST', key, body: payload });
}

export async function adminChats(settings, key){
  return call(settings, '/api/admin/chats', { key });
}
export async function adminChat(settings, key, device){
  return call(settings, '/api/admin/chat?device=' + encodeURIComponent(device), { key });
}
export async function adminSendMessage(settings, key, device, body){
  return call(settings, '/api/admin/message', { method: 'POST', key, body: { device, body } });
}

export async function adminMint(settings, key, payload){
  return call(settings, '/api/admin/mint', { method: 'POST', key, body: payload });
}
