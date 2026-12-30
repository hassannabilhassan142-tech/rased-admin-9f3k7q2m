// backup.js — نسخة احتياطية واستعادة (ضمن برو)، واسم ملف بتاريخ صحيح
import { exportAll, importAll, getSettings, saveSettings } from './db.js?v=176';
import { fileStamp, downloadBlob, toast } from './util.js?v=176';
import { t } from './i18n.js?v=176';

export function backupFilename(d = new Date()){
  return `رصد-برو-نسخة-${fileStamp(d)}.json`;
}

// ---------- تشفير ملف النسخة الاحتياطية (AES-GCM + PBKDF2) ----------
const ENC_TAG = 'rased-enc-1';

const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (str) => Uint8Array.from(atob(str), c => c.charCodeAt(0));

async function deriveKey(password, salt){
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 150000, hash: 'SHA-256' },
    base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']
  );
}

export async function encryptBackupData(data, password){
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(password, salt);
  const plain = new TextEncoder().encode(JSON.stringify(data));
  const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain);
  return JSON.stringify({ app: ENC_TAG, v: 1, kdf: 'PBKDF2-SHA256-150k', salt: b64(salt), iv: b64(iv), data: b64(cipher) }, null, 1);
}

export function isEncryptedBackup(text){
  try { const j = JSON.parse(text); return j && j.app === ENC_TAG; } catch { return false; }
}

export async function decryptBackupText(text, password){
  const j = JSON.parse(text);
  if (!j || j.app !== ENC_TAG) throw new Error('الملف مش نسخة مشفّرة');
  const key = await deriveKey(password, unb64(j.salt));
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(j.iv) }, key, unb64(j.data));
  return JSON.parse(new TextDecoder().decode(plain));
}

export async function makeBackup(password){
  const data = await exportAll();
  const payload = password ? await encryptBackupData(data, password) : JSON.stringify(data, null, 2);
  const blob = new Blob([payload], { type: password ? 'application/octet-stream' : 'application/json' });
  const name = password ? backupFilename().replace(/\.json$/, '.rased-enc') : backupFilename();
  downloadBlob(blob, name);
  await saveSettings({ lastBackupAt: new Date().toISOString() });
  return name;
}

export async function restoreBackup(file, password){
  const text = await file.text();
  let data;
  if (isEncryptedBackup(text)){
    if (!password) throw new Error('النسخة دي مشفّرة — محتاج الباسورد');
    data = await decryptBackupText(text, password);
  } else {
    try { data = JSON.parse(text); } catch { throw new Error('الملف مش JSON صالح'); }
  }
  const res = await importAll(data, { replace: true });
  await saveSettings({ onboarded: true });
  return res;
}

/** تجهيز النسخة من غير تنزيل — للتنزيل أو المشاركة أو النسخ كنص (تلات مسارات) */
export async function prepareBackup(password){
  const data = await exportAll();
  const text = password ? await encryptBackupData(data, password) : JSON.stringify(data, null, 2);
  const name = password ? backupFilename().replace(/\.json$/, '.rased-enc') : backupFilename();
  const blob = new Blob([text], { type: password ? 'application/octet-stream' : 'application/json' });
  return { name, text, blob };
}

/** بعد أي نسخة ناجحة (تنزيل/مشاركة/نسخ) بنسجل التاريخ */
export async function markBackedUp(){
  await saveSettings({ lastBackupAt: new Date().toISOString() });
}

/** قراءة الملف ومعاينته قبل الاسترجاع — من غير أي كتابة على الجهاز */
export async function readBackupSummary(file, password){
  const text = await file.text();
  let data;
  if (isEncryptedBackup(text)){
    if (!password) throw new Error('النسخة دي مشفّرة — محتاج الباسورد');
    data = await decryptBackupText(text, password);
  } else {
    try { data = JSON.parse(text); } catch { throw new Error('الملف مش JSON صالح'); }
  }
  const arr = k => Array.isArray(data && data[k]) ? data[k] : [];
  const classes = arr('classes');
  return {
    data,
    summary: {
      classes,
      students: arr('students').length,
      grades: arr('grades').length,
      attendance: arr('attendance').length,
      assessments: arr('assessments').length,
      exportedAt: (data && (data.exportedAt || data.at || data.exported_at)) || null
    }
  };
}

/** الاسترجاع من بيانات مقروءة بالفعل (بعد المعاينة) */
export async function restoreFromData(data){
  const res = await importAll(data, { replace: true });
  await saveSettings({ onboarded: true });
  return res;
}

/** هل محتاج تنبيه نسخة احتياطية؟ */
export function backupStatus(settings){
  const on = settings.weeklyReminder !== false;
  if (!settings.lastBackupAt) return { needs: on, days: null, text: t('bkp_never') };
  const days = Math.floor((Date.now() - new Date(settings.lastBackupAt).getTime()) / 86400000);
  if (days >= 7) return { needs: on, days, text: t('bkp_days').replace('{n}', days) };
  return { needs: false, days, text: t('bkp_recent').replace('{n}', days) };
}
