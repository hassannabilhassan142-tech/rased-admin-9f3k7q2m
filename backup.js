// backup.js — نسخة احتياطية واستعادة (ضمن برو)، واسم ملف بتاريخ صحيح
import { exportAll, importAll, getSettings, saveSettings } from './db.js';
import { fileStamp, downloadBlob, toast } from './util.js';

export function backupFilename(d = new Date()){
  return `رصد-برو-نسخة-${fileStamp(d)}.json`;
}

export async function makeBackup(){
  const data = await exportAll();
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const name = backupFilename();
  downloadBlob(blob, name);
  await saveSettings({ lastBackupAt: new Date().toISOString() });
  return name;
}

export async function restoreBackup(file){
  const text = await file.text();
  let data;
  try { data = JSON.parse(text); } catch { throw new Error('الملف مش JSON صالح'); }
  const res = await importAll(data, { replace: true });
  await saveSettings({ onboarded: true });
  return res;
}

/** هل محتاج تنبيه نسخة احتياطية؟ */
export function backupStatus(settings){
  if (!settings.lastBackupAt) return { needs: true, text: 'لسه مأخدتش نسخة احتياطية' };
  const days = Math.floor((Date.now() - new Date(settings.lastBackupAt).getTime()) / 86400000);
  if (days >= 7) return { needs: true, text: `آخر نسخة احتياطية من ${days} يوم` };
  return { needs: false, text: `آخر نسخة من ${days} يوم` };
}
