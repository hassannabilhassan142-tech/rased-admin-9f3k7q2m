// activation.js — نظام أكواد التفعيل
// الكود الجديد: RSD2-XXXX-XXXX-XX  (يتحقق منه أوفلاين بدون إنترنت)
// الكود القديم: RSD-XXXX-XXXX      (بيتقبل ويتحول لكود جديد، عشان حق اللي دفع ما يروحش)
import { db, getSettings, saveSettings } from './db.js';
import { WORKER_URL } from './api.js';
import { FEATURE_TIER, FREE_FEATURES as FREE_TIER_FEATURES, TIER_RANK, TRIAL_DAYS, TRIAL_FEATURES } from './pricing.js';

const DEVICE_KEY = 'rased-device-id';   // نفس المفتاح اللي في api.js — رقم جهاز واحد للتطبيق كله
const DEMO_KEY = 'rased-demo';

const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';   // Crockford base32 (من غير I,L,O,U)
const TERM_BASE_YEAR = 2026;
const TERM_DAYS = 210;           // مدة الترم

const enc = new TextEncoder();

export function isDemoMode(){
  try { return sessionStorage.getItem(DEMO_KEY) === '1'; } catch { return false; }
}
export function setDemoMode(){ try { sessionStorage.setItem(DEMO_KEY, '1'); } catch {} }

/** رقم الجهاز: ثابت على الجهاز، بيتولد مرة واحدة ويفضل في التخزين المحلي */
export function deviceId(){
  let v = null;
  try { v = localStorage.getItem(DEVICE_KEY); } catch {}
  if (v && /^[A-Z0-9]{8,12}$/.test(v)) return v;
  const buf = new Uint8Array(8);
  crypto.getRandomValues(buf);
  v = Array.from(buf).map(b => ALPHABET[b % 32]).join('').slice(0, 8);
  try { localStorage.setItem(DEVICE_KEY, v); } catch {}
  return v;
}

/** بصمة قصيرة من رقم الجهاز — بتتحط جوه الكود عشان الرسالة تبقى واضحة */
export function deviceTag(device){
  const d = String(device || '').toUpperCase();
  let h = 2166136261;
  for (const ch of d){ h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  const v = h >>> 0;
  return ALPHABET[v % 32] + ALPHABET[(v >>> 5) % 32];
}

export function formatCode(n){
  if (n.length === 17) return `RSD2-${n.charAt(4)}-${n.slice(5, 9)}-${n.slice(9, 13)}-${n.slice(13, 15)}-${n.slice(15)}`;
  return `RSD2-${n.charAt(4)}-${n.slice(5, 9)}-${n.slice(9, 13)}-${n.slice(13)}`;
}

export function normalize(code){
  return String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function looksLegacy(code){
  const n = normalize(code);
  return /^RSD[A-Z0-9]{8}$/.test(n) && !n.startsWith('RSD2');
}

export function looksNew(code){
  const n = normalize(code);
  return /^RSD2[BPS][A-Z0-9]{10}$/.test(n) || /^RSD2[BPS][A-Z0-9]{12}$/.test(n);
}

function tierOf(n){
  const t = n.charAt(4);
  return ['B', 'P', 'S'].includes(t) ? t : 'B';
}

export function currentTermIndex(d = new Date()){
  const m = d.getMonth();
  const schoolYearStart = m >= 8 ? d.getFullYear() : d.getFullYear() - 1;   // العام الدراسي يبدأ سبتمبر
  const half = (m >= 8 || m === 0) ? 0 : 1;                                  // سبتمبر–يناير ترم أول
  return Math.max(0, Math.min(63, (schoolYearStart - TERM_BASE_YEAR) * 2 + half));
}

/** عدد الأيام من 1 يناير 2026 (تشفير التاريخ) */
function daysSinceBase(d = new Date()){
  const base = Date.UTC(TERM_BASE_YEAR, 0, 1);
  return Math.max(0, Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - base) / 86400000));
}

/** آخر يوم في الترم: الترم الأول بينتهي ٣١ يناير، والتاني ٣٠ يونيو */
export function termEnd(termIdx){
  const year = TERM_BASE_YEAR + Math.floor(termIdx / 2);
  const half = termIdx % 2;
  return half === 0 ? new Date(year + 1, 0, 31) : new Date(year + 1, 5, 30);
}

/** باقي كام يوم في الترم (الكود بيخلص بآخر الترم) */
/** تاريخ محلي بصيغة YYYY-MM-DD (بدون تحويل UTC) */
function localISO(d){
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function daysLeftInTerm(termIdx, d = new Date()){
  const end = termEnd(termIdx);
  const ms = end.getTime() - new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  return Math.max(0, Math.ceil(ms / 86400000));
}

export function termLabel(termIdx){
  const year = TERM_BASE_YEAR + Math.floor(termIdx / 2);
  const half = termIdx % 2 === 0 ? 'الترم الأول' : 'الترم الثاني';
  return `${half} ${year}/${year + 1}`;
}

/** التحقق من إيصال السيرفر بالمفتاح العام (المفتاح الخاص مش موجود هنا خالص) */
const PUBLIC_SPKI = 'MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAENCAT66JgQHTwMmOKo+v91RgX8eYdedZM5EudNCgLoDRzmmEeNWbR8M+yDHpDJF05JqzfkgyTs0UrS6OL8wccfA==';
function publicKeyBytes(){ const bin = atob(PUBLIC_SPKI); return Uint8Array.from(bin, c => c.charCodeAt(0)); }

function b64urlToBytes(str){
  const b = str.replace(/-/g, '+').replace(/_/g, '/');
  const pad = (4 - (b.length % 4)) % 4;
  const bin = atob(b + '='.repeat(pad));
  return Uint8Array.from(bin, c => c.charCodeAt(0));
}

export async function verifyReceipt(receipt){
  try {
    const [dataPart, sigPart] = String(receipt || '').split('.');
    if (!dataPart || !sigPart) return null;
    const key = await crypto.subtle.importKey('spki', publicKeyBytes(), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
    const ok = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, b64urlToBytes(sigPart), b64urlToBytes(dataPart));
    if (!ok) return null;
    return JSON.parse(new TextDecoder().decode(b64urlToBytes(dataPart)));
  } catch { return null; }
}

/** حالة التفعيل الحالية */
export async function getActivation(){
  if (isDemoMode()) return { active: true, tier: 'S', demo: true, termLabel: 'وضع العرض', daysLeft: null, source: 'demo' };
  const s = await getSettings();
  if (!s.activation?.code) return { active: false };
  const a = s.activation;
  const end = a.payload?.end ? new Date(a.payload.end) : null;
  const sameDevice = !a.device || a.device === deviceId();
  if (end && end > new Date() && sameDevice){
    return { active: true, tier: a.tier || 'B', term: a.payload.term,
      termLabel: a.payload.term != null ? termLabel(a.payload.term) : '',
      expires: a.payload.end, daysLeft: Math.max(0, Math.ceil((end - new Date()) / 864e5)),
      code: a.code, source: a.source, activatedAt: a.activatedAt };
  }
  return { active: false, expired: !!end && end <= new Date(), deviceMismatch: !sameDevice, tier: a.tier, code: a.code };
}

/**
 * التفعيل: السيرفر هو اللي بيتحقق من الكود ويرجّع إيصال موقّع، والتطبيق بيتحقق من الإيصال بالمفتاح العام.
 * محتاج نت مرة واحدة للتفعيل.
 */
export async function activate(rawCode){
  const n = normalize(rawCode);
  if (!n) return { ok: false, reason: 'اكتب الكود' };
  const dev = deviceId();          // رقم واحد ثابت للطلب وللمقارنة
  let res, data;
  try {
    res = await fetch(WORKER_URL + '/api/activate', {
      method: 'POST', headers: (() => { const h = { 'Content-Type': 'application/json' }; try { const k = sessionStorage.getItem('rased-seller-key'); if (k) h.Authorization = 'Bearer ' + k; } catch {} return h; })(),
      body: JSON.stringify({ code: n, device: dev })
    });
    data = await res.json().catch(() => ({}));
  } catch {
    return { ok: false, offline: true, reason: 'التفعيل محتاج إنترنت مرة واحدة — وصّل النت وجرّب تاني.' };
  }
  if (!res.ok || data.ok === false) return { ok: false, reason: data.error || 'الكود مش مقبول — راجع صاحب البرنامج' };
  const payload = await verifyReceipt(data.receipt);
  if (!payload || payload.dev !== dev)
    return { ok: false, reason: 'الإيصال مش متحقق منه — جرّب تاني أو كلّم صاحب البرنامج' };
  await saveSettings({ activation: {
    code: data.code, tier: data.tier, source: 'server', device: dev,
    activatedAt: new Date().toISOString(), payload: { term: data.term, end: data.end }
  } });
  return { ok: true, tier: data.tier, term: data.term, termLabel: termLabel(data.term), expires: data.end,
    daysLeft: Math.max(0, Math.ceil((new Date(data.end) - new Date()) / 864e5)) };
}

export async function deactivate(){
  const s = await getSettings();
  const { activation, ...rest } = s;
  const { db } = await import('./db.js');
  await db.put('settings', { ...rest, k: 'app' });   // كتابة مباشرة: بتشيل التفعيل فعلاً
  return true;
}

export const FREE_FEATURES = FREE_TIER_FEATURES;

/** حالة التجربة: أسبوعين من أول تشغيل، والرصد بس */
export async function trialInfo(){
  const s = await getSettings();
  const started = s.trialStartedAt || s.createdAt || s.firstRunAt || '';
  if (!started) return { active: true, daysLeft: TRIAL_DAYS, started: '' };
  const start = new Date(started);
  const elapsed = Math.floor((Date.now() - start.getTime()) / 86400000);
  const left = Math.max(0, TRIAL_DAYS - elapsed);
  return { active: left > 0, daysLeft: left, started };
}

/** يسجل بداية التجربة أول مرة (مرة واحدة بس) */
export async function ensureTrialStarted(){
  const s = await getSettings();
  if (!s.trialStartedAt) {
    await saveSettings({ trialStartedAt: s.createdAt || new Date().toISOString() });
  }
}

/** هل الميزة دي مفتوحة دلوقتي؟ (كود مفعّل → حسب المستوى · من غير كود → الرصد في التجربة بس) */
export async function featureAllowed(feature){
  if (FREE_FEATURES.includes(feature)) return true;
  if (isDemoMode()) return true;      // وضع العرض: كل حاجة مفتوحة
  const a = await getActivation();
  if (a.active) {
    const need = FEATURE_TIER[feature];
    if (!need) return true;                                // أي كود مفتوح بيفتح الأساسيات
    return (TIER_RANK[a.tier] || 1) >= (TIER_RANK[need] || 1);
  }
  // مفيش كود: التجربة بتفتح الرصد بس
  const t = await trialInfo();
  return t.active && TRIAL_FEATURES.includes(feature);
}

/** تفاصيل مفيدة للشاشات المقفولة */
export async function accessInfo(){
  const a = await getActivation();
  const t = await trialInfo();
  return { active: !!a.active, tier: a.tier || null, termLabel: a.termLabel || '', daysLeft: a.daysLeft ?? null, trial: t };
}

/** مستوى التفعيل الحالي: 'B' | 'P' | 'S' | null */
export async function currentTier(){
  const a = await getActivation();
  return a.active ? (a.tier || 'B') : null;
}
