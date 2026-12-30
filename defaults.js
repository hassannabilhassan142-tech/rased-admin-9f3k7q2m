// defaults.js — أعمدة الرصد حسب سجل الوزارة الرسمي (ابتدائي/إعدادي) والموديل القديم (ثانوي)
// ابتدائي: ٢٠ أسبوع في الترم × ٤ مكوّنات (شفوي ٥ + المهام ٥ + الأنشطة ١٠ + الواجب والسلوك ٥ = ٢٥) + اختبارين ١٥/١٥
// إعدادي:  ٢٠ أسبوع في الترم × ٣ مكوّنات (تحريري ٢٠ + الأنشطة ١٠ + الواجب والسلوك ١٠ = ٤٠) + اختبارين ١٥/١٥
import { db } from './db.js?v=176';

const WKNAME = ['الأول','الثاني','الثالث','الرابع','الخامس','السادس','السابع','الثامن','التاسع','العاشر',
  'الحادي عشر','الثاني عشر','الثالث عشر','الرابع عشر','الخامس عشر','السادس عشر','السابع عشر','الثامن عشر',
  'التاسع عشر','العشرون'];

/**
 * مكوّنات الدرجة الأسبوعية — زي سجل الوزارة بالحرف.
 * ابتدائي: شفوي ٥ + المهام ٥ + إجمالي الأنشطة ١٠ + الواجب والسلوك ٥ = ٢٥
 * إعدادي:  تحريري ٢٠ + إجمالي الأنشطة ١٠ + الواجب والسلوك ١٠ = ٤٠
 */
export const COMPONENTS = {
  'ابتدائي': [
    { key: 'oral',  title: 'واجب منزلي',        max: 5 },
    { key: 'tasks', title: 'كراسة الحصة',       max: 5 },
    { key: 'act',   title: 'تقييم أسبوعي',      max: 10 },
    { key: 'hw',    title: 'المواظبة والسلوك',  max: 5 }
  ],
  // أسماء الإعدادي زي ورقة السجل في البرنامج القديم بالحرف (PMAX=[20,10,10])
  'إعدادي': [
    { key: 'written', title: 'تقييم أسبوعى',        max: 20 },
    { key: 'act',     title: 'كراس الواجب',          max: 10 },
    { key: 'hw',      title: 'المواظبة و السلوك',    max: 10 }
  ]
};

export const PLAN = {
  // ٢٠ أسبوع في الترم، ٥ مجموعات كل واحدة ٤ أسابيع + ورقة نهائية (سجل الوزارة)
  'ابتدائي': { weeks: 18, perTerm: 18, weekMax: 25, groups: 5, comps: COMPONENTS['ابتدائي'],
    exams: [{ title: 'الاختبار الأول', max: 15 }, { title: 'الاختبار الثاني', max: 15 }],
    examTotalMax: 10, finalMax: 40, official: true },
  'إعدادي': { weeks: 18, perTerm: 18, weekMax: 40, groups: 5, comps: COMPONENTS['إعدادي'],
    exams: [{ title: 'الاختبار الأول', max: 15 }, { title: 'الاختبار الثاني', max: 15 }],
    examTotalMax: 20, finalMax: 20, official: true },
  // الثانوي لسه على الموديل القديم لحد ما يوصل سجل الثانوي
  'ثانوي': { weeks: 16, perTerm: 8, weekMax: 20, groups: 0,
    comps: [{ key: 'w', title: 'الأسبوع', max: 20 }],
    exams: [{ title: 'امتحان (١)', max: 20 }, { title: 'امتحان (٢)', max: 20 }],
    examTotalMax: null, finalMax: null, official: false }
};

export function planFor(stage){
  return PLAN[String(stage || '').trim()] || PLAN['ابتدائي'];
}

/** وصف قصير للخطة يظهر في الواجهة */
export function planText(stage){
  const p = planFor(stage);
  if (p.official) return `${p.perTerm} أسبوع × ${p.comps.length} مكوّنات (${p.comps.map(c => c.title + ' ' + c.max).join(' + ')}) = ${p.weekMax} أسبوعيًا + اختبارين ${p.exams[0].max}/${p.exams[1].max}`;
  return `${p.weeks} أسبوع من ${p.weekMax} + ${p.exams.length} امتحان`;
}

/** مجموعات الأسابيع الأربعة: [{n:1, from:1, to:4}, …] */
export function weekGroups(stage){
  const p = planFor(stage);
  if (!p.groups) return [];
  // تقسيم البرنامج القديم بالحرف: BLOCKS=[[1,5],[6,10],[11,15],[16,18]]
  if (p.official) return [{ n: 1, from: 1, to: 5 }, { n: 2, from: 6, to: 10 }, { n: 3, from: 11, to: 15 }, { n: 4, from: 16, to: 18 }];
  const out = [];
  for (let g = 0; g < p.groups; g++) out.push({ n: g + 1, from: g * 4 + 1, to: g * 4 + 4 });
  return out;
}

/** أول يوم في السنة الدراسية: ١٢ سبتمبر من أول سنة في "2026/2027" — نفس تاريخ أول أسبوع في السجل */
function yearStart(yearStr){
  const m = /(\d{4})/.exec(String(yearStr || ''));
  const y = m ? Number(m[1]) : new Date().getFullYear();
  return new Date(Date.UTC(y, 8, 12));
}

const iso = d => d.toISOString().slice(0, 10);

/**
 * تاريخ الأسبوع داخل الترم: أسبوع كل ٧ أيام، وفيه أسبوع راحة بعد الأسبوع الرابع
 * (زي تواريخ السجل: ٩/١٢ … ١٠/٣ ثم ١٠/١٧ … ١/٣٠).
 */
function weekDate(start, termIdx, w){
  const wk = w - 1;
  const off = wk * 7 + (termIdx ? 21 * 7 : 0);
  return new Date(start.getTime() + off * 86400000);
}

/**
 * يبني أعمدة الترم المطلوب لفصل جديد حسب سجل الوزارة.
 * term: 'الترم الأول' | 'الترم الثاني' | 'كل الترمين'
 */
export function buildDefaultColumns({ classId, stage, term = 'الترم الأول', year }){
  const plan = planFor(stage);
  const start = yearStart(year);
  const terms = term === 'كل الترمين' ? ['الترم الأول', 'الترم الثاني'] : [term || 'الترم الأول'];
  const out = [];
  const base = Date.now();
  let n = 0;

  for (const tm of terms){
    const termIdx = tm === 'الترم الثاني' ? 1 : 0;
    for (let w = 1; w <= plan.perTerm; w++){
      const d = weekDate(start, termIdx, w);
      const wname = WKNAME[w - 1] || String(w);
      for (const c of plan.comps){
        const single = plan.comps.length === 1;
        out.push({
          id: `as-${classId}-t${termIdx + 1}-w${w}-${c.key}`,
          classId,
          title: single ? `الأسبوع ${wname}` : `أسبوع ${w} · ${c.title}`,
          short: single ? wname : c.title,
          max: c.max,
          comp: c.key,
          week: w,
          block: w <= 5 ? 1 : w <= 10 ? 2 : w <= 15 ? 3 : 4,
          date: iso(d),
          kind: single ? 'أسبوعي' : 'مكوّن',
          term: tm,
          createdAt: base + (n++)
        });
      }
    }
    // الاختبارات في الورقة النهائية (١٥ + ١٥)
    plan.exams.forEach((ex, i) => {
      const d = weekDate(start, termIdx, plan.perTerm + 1);
      out.push({
        id: `as-${classId}-t${termIdx + 1}-ex${i + 1}`,
        classId,
        title: ex.title,
        short: ex.title,
        max: ex.max,
        comp: 'exam' + (i + 1),
        week: null,
        block: 0,
        date: iso(d),
        kind: 'اختبار',
        term: tm,
        createdAt: base + (n++)
      });
    });
  }
  return out;
}

/** ينشئ الأعمدة الافتراضية لفصل (مرة واحدة — لو عنده أعمدة مايعملش حاجة) */
/**
 * يعيد بناء أعمدة الفصل على خطة مرحلة جديدة.
 * بيحافظ على أي عمود ليه نفس الاسم (وبالتالي درجاته)، وبيمسح الباقي — بعد تأكيد المستخدم.
 */
export async function rebuildColumnsForStage(cls, newStage, term){
  const old = await db.byIndex('assessments', 'classId', cls.id);
  const terms = [...new Set(old.map(a => a.term).filter(Boolean))];
  const termArg = terms.length > 1 ? 'كل الترمين' : (terms[0] || term || 'الترم الأول');
  const fresh = buildDefaultColumns({ classId: cls.id, stage: newStage, term: termArg, year: cls.year });
  const byTitle = new Map();
  for (const a of old) if (!byTitle.has(a.title)) byTitle.set(a.title, a);
  const used = new Set();
  const rows = fresh.map(f => {
    const m = byTitle.get(f.title);
    if (m && !used.has(m.id)) { used.add(m.id); return { ...f, id: m.id }; }
    return f;
  });
  const removed = old.filter(a => !used.has(a.id));
  await db.bulkPut('assessments', rows);
  let gradesRemoved = 0;
  for (const a of removed){
    let gs = [];
    try { gs = await db.byIndex('grades', 'aid', a.id); } catch {}
    for (const g of gs) { await db.del('grades', g.id); gradesRemoved++; }
    await db.del('assessments', a.id);
  }
  return { total: rows.length, kept: used.size, removed: removed.length, gradesRemoved, term: termArg };
}

export async function seedDefaultColumns(cls, term){
  const have = await db.byIndex('assessments', 'classId', cls.id);
  if (have.length) return { created: 0, skipped: true };
  const rows = buildDefaultColumns({ classId: cls.id, stage: cls.stage, term, year: cls.year });
  await db.bulkPut('assessments', rows);
  return { created: rows.length, skipped: false };
}
