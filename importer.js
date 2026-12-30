// importer.js — استيراد بيانات التطبيق القديم وأكواده، بدون فقدان وبتكرار آمن
import { db, getSettings, saveSettings } from './db.js?v=176';
import { normalize } from './activation.js?v=176';
import { todayISO } from './util.js?v=176';

const WKNAME = ['الأول','الثاني','الثالث','الرابع','الخامس','السادس','السابع','الثامن','التاسع','العاشر',
  'الحادي عشر','الثاني عشر','الثالث عشر','الرابع عشر','الخامس عشر','السادس عشر','السابع عشر','الثامن عشر'];
const MKLAB = ['واجب منزلي', 'كراسة الحصة', 'تقييم أسبوعي', 'المواظبة والسلوك'];
const MAXES = [5, 5, 10, 5];
const WEEK_MAX = MAXES.reduce((a, b) => a + b, 0);   // 25

function hash(str){
  let h1 = 0x811c9dc5, h2 = 0x01000193;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 16777619) >>> 0;
    h2 = Math.imul(h2 + c, 2654435761) >>> 0;
  }
  return (h1.toString(36) + h2.toString(36)).slice(0, 10);
}

const num = v => {
  if (v === null || v === undefined || v === '') return null;
  const s = String(v).replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).replace(/٫/g, '.').replace(/,/g, '.');
  const n = parseFloat(s);
  return Number.isFinite(n) ? n : null;
};

export function isOldBackup(data){
  return !!data && typeof data === 'object' && Array.isArray(data.classes)
    && data.classes.some(c => c && Array.isArray(c.students));
}

/**
 * استيراد نسخة احتياطية من التطبيق القديم.
 * - المعرّفات محسوبة من المحتوى، فتکرار الاستيراد بيحدّث نفس الصفوف مش بيضيف نسخ.
 * - الدرجات الأسبوعية بتتجمّع في عمود واحد لكل أسبوع (من ٢٥) زي مجموع مكونات القديم.
 * - تفاصيل القديم (٤ مكونات لكل أسبوع + الغياب + الامتحانات) بتتحفظ كما هي في class.legacy.
 */
export async function importOldBackup(data, { onProgress } = {}){
  if (!isOldBackup(data)) throw new Error('الملف مش نسخة احتياطية من التطبيق القديم');

  const classes = [], students = [], assessments = [], grades = [];
  const stats = { classes: 0, students: 0, grades: 0, weeks: 0, exams: 0, absences: 0, skippedWeeks: 0 };

  data.classes.forEach((oc, ci) => {
    if (!oc || typeof oc !== 'object') return;
    const name = String(oc.name || `فصل ${ci + 1}`).trim();
    const cid = 'imp-cl-' + hash(name + '|' + (oc.grade || '') + '|' + ci);

    const legacyAbs = {};
    let absTotal = 0;

    classes.push({
      id: cid,
      name,
      grade: String(oc.grade || ''),
      stage: data.stage || 'ابتدائي',
      createdAt: Date.now(),
      imported: true,
      legacy: {
        marks: oc.marks || {},
        exams: oc.exams || {},
        abs: oc.abs || {},
        skip: oc.skip || {},
        att: oc.att || {},
        att5: oc.att5 || null,
        att6: oc.att6 || 0
      }
    });
    stats.classes++;

    const oldToNew = new Map();
    const classStudents = [];
    (oc.students || []).forEach((os, si) => {
      if (!os || os.name === undefined || os.name === null) return;
      const sname = String(os.name).trim();
      if (!sname) return;
      const sid = 'imp-st-' + hash(cid + '|' + sname + '|' + si);
      const rec = { id: sid, classId: cid, name: sname, order: si, createdAt: Date.now(), imported: true };
      students.push(rec);
      classStudents.push(rec);
      if (os.id !== undefined) oldToNew.set(String(os.id), sid);
      oldToNew.set('name:' + sname, sid);
      stats.students++;
    });
    const newId = (oldId, name) => oldToNew.get(String(oldId)) || oldToNew.get('name:' + String(name || '').trim());

    // الغياب القديم: عدد أيام في كل أسبوع (من غير تواريخ)
    const abs = oc.abs || {};
    Object.keys(abs).forEach(w => {
      const perStudent = abs[w] || {};
      Object.keys(perStudent).forEach(oldSid => {
        const sid = newId(oldSid);
        if (!sid) return;
        const n = num(perStudent[oldSid]);
        if (n && n > 0) { legacyAbs[sid] = (legacyAbs[sid] || 0) + n; absTotal += n; }
      });
    });
    if (absTotal) {
      const cls = classes[classes.length - 1];
      cls.legacyAbs = legacyAbs;
      stats.absences = absTotal;
    }

    // الأعمدة الأسبوعية
    const marks = oc.marks || {};
    const skip = oc.skip || {};
    for (let w = 1; w <= 18; w++) {
      if (skip[w]) { stats.skippedWeeks++; continue; }
      const weekData = marks[w] || {};
      const hasAny = Object.keys(weekData).length > 0;
      if (!hasAny) continue;
      const aid = 'imp-as-' + hash(cid + '|w' + w);
      assessments.push({
        id: aid, classId: cid, title: `الأسبوع ${WKNAME[w - 1] || w}`, max: WEEK_MAX,
        date: '', kind: 'أسبوعي', createdAt: w, imported: true, week: w
      });
      stats.weeks++;
      Object.keys(weekData).forEach(oldSid => {
        const sid = newId(oldSid);
        const cells = weekData[oldSid];
        if (!sid || !Array.isArray(cells)) return;
        let sum = 0, any = false;
        cells.slice(0, 4).forEach((v, i) => {
          const n = num(v);
          if (n === null) return;
          any = true;
          sum += Math.max(0, Math.min(n, MAXES[i]));
        });
        if (!any) return;
        grades.push({ id: `${aid}::${sid}`, aid, sid, value: Math.round(sum * 100) / 100, at: Date.now(), imported: true });
        stats.grades++;
      });
    }

    // الامتحانات: قيمتها محفوظة بالمئات في القديم (85 → 8500)
    const exams = oc.exams || {};
    const examCols = ['e1', 'e2'].filter(k => Object.keys(exams).some(oldSid => exams[oldSid] && exams[oldSid][k] !== undefined && exams[oldSid][k] !== ''));
    examCols.forEach((k, ki) => {
      const aid = 'imp-as-' + hash(cid + '|' + k);
      assessments.push({
        id: aid, classId: cid, title: k === 'e1' ? 'امتحان (١)' : 'امتحان (٢)', max: 100,
        date: '', kind: 'امتحان', createdAt: 100 + ki, imported: true
      });
      stats.exams++;
      Object.keys(exams).forEach(oldSid => {
        const sid = newId(oldSid);
        const raw = exams[oldSid]?.[k];
        const n = num(raw);
        if (!sid || n === null) return;
        const val = Math.round((n / 100) * 100) / 100;   // 8500 → 85
        grades.push({ id: `${aid}::${sid}`, aid, sid, value: Math.min(100, Math.max(0, val)), at: Date.now(), imported: true });
        stats.grades++;
      });
    });

    onProgress?.({ class: name, students: classStudents.length });
  });

  await db.bulkPut('classes', classes);
  await db.bulkPut('students', students);
  await db.bulkPut('assessments', assessments);
  await db.bulkPut('grades', grades);

  await addLog({
    type: 'old-backup',
    at: new Date().toISOString(),
    source: 'Rased-backup (التطبيق القديم)',
    stats
  });

  return stats;
}

/** استيراد قايمة أكواد قديمة (CSV: كود، تاريخ، حالة) وتحويلها لأكواد جديدة */
export async function importLegacyCodesCsv(text){
  const lines = String(text || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const rows = [];
  for (const line of lines) {
    const parts = line.split(/[,;\t]/).map(p => p.trim().replace(/^"|"$/g, ''));
    const norm = parts.map(normalize).find(p => /^RSD[A-Z0-9]{8}$/.test(p) && !p.startsWith('RSD2'));
    if (!norm) continue;
    const oldFormatted = `RSD-${norm.slice(3, 7)}-${norm.slice(7, 11)}`;
    const date = parts.find(p => /^\d{4}-\d{2}-\d{2}$/.test(p)) || '';
    const status = parts.find(p => /^(active|used|expired|valid|شغال|منتهي|مستخدم)$/i.test(p)) || '';
    rows.push({ old: oldFormatted, date, status });
  }
  if (!rows.length) throw new Error('مفيش أكواد بالشكل القديم في الملف');

  const existing = new Map((await db.all('codes')).map(c => [c.old, c]));
  let created = 0, already = 0;
  const out = [];
  for (const r of rows) {
    if (existing.has(r.old)) { already++; out.push(existing.get(r.old)); continue; }
    // الأكواد القديمة اتلغت على السيرفر — مفيش تحويل محلي
    throw new Error('الأكواد القديمة مابقاش ليها تحويل — صاحب البرنامج هو اللي يصدر أكواد جديدة من لوحة الإدارة');
    const code = '', term = 0;
    const rec = { old: r.old, new: code, term, date: r.date, status: r.status, convertedAt: new Date().toISOString() };
    out.push(rec);
    created++;
  }
  await db.bulkPut('codes', out.filter(r => !existing.has(r.old)));

  await addLog({
    type: 'legacy-codes',
    at: new Date().toISOString(),
    source: 'قايمة أكواد قديمة (CSV)',
    stats: { total: rows.length, created, already }
  });

  return { total: rows.length, created, already, rows: out };
}

/** تصدير خريطة الأكواد القديمة → الجديدة كـCSV */
export async function codesCsv(){
  const rows = await db.all('codes');
  const head = 'الكود القديم,الكود الجديد,الترم,تاريخ الكود,الحالة,تاريخ التحويل';
  return [head, ...rows.map(r => [r.old, r.new, r.term, r.date || '', r.status || '', r.convertedAt].join(','))].join('\n');
}

export async function addLog(entry){
  const rec = { id: 'log-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6), ...entry };
  await db.put('log', rec);
  return rec;
}

export async function listLog(){
  const all = await db.all('log');
  return all.sort((a, b) => (b.at || '').localeCompare(a.at || ''));
}
