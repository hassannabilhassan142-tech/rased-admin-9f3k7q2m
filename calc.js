// calc.js — حسابات المتوسطات والمجاميع والتقديرات (كلها من الأرقام الفعلية)
import { t } from './i18n.js?v=176';
import { toNum } from './util.js?v=176';

export const ATT_STATUS = {
  present: { label: 'حاضر', short: '✓' },
  absent:  { label: 'غايب', short: 'غ' },
  late:    { label: 'متأخر', short: 'م' },
  excused: { label: 'بعذر', short: 'ع' }
};

/** يرتب الطلاب حسب ترتيب الإدخال ثم الاسم */
export function sortStudents(students){
  return [...students].sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.name.localeCompare(b.name, 'ar'));
}

export function sortAssessments(list){
  return [...list].sort((a, b) => (a.date || '').localeCompare(b.date || '') || (a.createdAt || 0) - (b.createdAt || 0));
}

/** خريطة: studentId → Map(assessmentId → value). بتقبل مصفوفة صفوف أو Map جاهزة */
export function indexGrades(grades){
  if (grades instanceof Map) return grades;
  const map = new Map();
  for (const g of grades) {
    if (!map.has(g.sid)) map.set(g.sid, new Map());
    map.get(g.sid).set(g.aid, g.value);
  }
  return map;
}

/**
 * يحسب إحصاء كل طالب.
 * assessments: قايمة الأعمدة (كل واحد له max)
 * النتيجة لكل طالب: sum, count, average, percent, outOfMax, grade
 */
/** أوزان التقييم: أعمال السنة + امتحان الشهر (بتتظبط من الإعدادات) */
let WEIGHTS = { on: false, coursework: 60, exam: 40 };
export function setWeights(w){
  if (!w) { WEIGHTS = { on: false, coursework: 60, exam: 40 }; return; }
  const cw = Number(w.coursework), ex = Number(w.exam);
  WEIGHTS = {
    on: !!w.on && Number.isFinite(cw) && Number.isFinite(ex) && (cw + ex) > 0,
    coursework: Number.isFinite(cw) ? cw : 60,
    exam: Number.isFinite(ex) ? ex : 40
  };
}
export function getWeights(){ return { ...WEIGHTS }; }

const isExam = a => String(a?.kind || '') === 'شهري';

export function computeRows(students, assessments, grades, opts = {}){
  const { passGrade = 50 } = opts;
  const W = opts.weights ? (() => {
    const cw = Number(opts.weights.coursework), ex = Number(opts.weights.exam);
    return { on: !!opts.weights.on, coursework: cw, exam: ex };
  })() : WEIGHTS;
  const gmap = indexGrades(grades);
  return students.map(st => {
    const row = gmap.get(st.id) || new Map();
    let sum = 0, count = 0, maxSum = 0;
    const cells = assessments.map(a => {
      const v = row.has(a.id) ? row.get(a.id) : null;
      const val = v === null || v === undefined ? null : Number(v);
      const valid = val !== null && Number.isFinite(val) && val >= 0 && val <= a.max;
      if (valid) { sum += val; count += 1; maxSum += a.max; }
      return { aid: a.id, value: valid ? val : null, max: a.max };
    });
    const average = count ? sum / count : null;
    const rawPercent = maxSum ? (sum / maxSum) * 100 : null;
    // الوزن: بنجمع أعمال السنة لوحدها والامتحان لوحده، وبنرجّع توزيع الأوزان على المتاح بس
    let percent = rawPercent;
    let weighted = null;
    if (W.on){
      let cwSum = 0, cwMax = 0, exSum = 0, exMax = 0;
      assessments.forEach((a, i) => {
        const v = cells[i].value;
        if (v === null) return;
        if (isExam(a)) { exSum += v; exMax += a.max; }
        else { cwSum += v; cwMax += a.max; }
      });
      const parts = [];
      if (cwMax) parts.push({ pct: (cwSum / cwMax) * 100, w: W.coursework });
      if (exMax) parts.push({ pct: (exSum / exMax) * 100, w: W.exam });
      const wSum = parts.reduce((s2, p) => s2 + p.w, 0);
      if (wSum > 0){
        percent = parts.reduce((s2, p) => s2 + p.pct * (p.w / wSum), 0);
        weighted = { coursework: cwMax ? (cwSum / cwMax) * 100 : null, exam: exMax ? (exSum / exMax) * 100 : null, used: parts.length };
      }
    }
    return {
      student: st,
      cells,
      sum,
      count,
      average,
      percent,
      rawPercent,
      weighted,
      maxSum,
      grade: gradeLabel(percent, passGrade)
    };
  });
}

/** فلترة أعمدة الدرجات حسب الترم المختار. العمود من غير ترم (قديم) بيظهر في الترمين */
export const ALL_TERMS = 'كل الترمين';
export function filterByTerm(assessments, term){
  const tm = String(term || '').trim();
  if (!tm || tm === ALL_TERMS) return assessments;
  return assessments.filter(a => !a.term || a.term === tm);
}

export function gradeLabel(percent, passGrade = 50){
  if (percent === null || percent === undefined) return '—';
  const p = percent;
  const pass = Number(passGrade) || 50;
  // التقدير بيحترم درجة النجاح اللي المعلم حطها: أي حد تحت النجاح = ضعيف مهما كانت نسبته
  if (p < pass) return t('gr_fail');
  if (p >= 90) return t('gr_excellent');
  if (p >= 80) return t('gr_vgood');
  if (p >= 65) return t('gr_good');
  return t('gr_pass');
}

/** ملخص الفصل: متوسط الفصل، أعلى/أقل، عدد الناقص */
export function classSummary(rows, studentsCount){
  const withData = rows.filter(r => r.count > 0);
  const avg = withData.length ? withData.reduce((s, r) => s + r.average, 0) / withData.length : null;
  const perc = withData.length ? withData.reduce((s, r) => s + r.percent, 0) / withData.length : null;
  return {
    students: studentsCount,
    entered: withData.length,
    missing: studentsCount - withData.length,
    classAverage: avg,
    classPercent: perc
  };
}

/** عدد أيام الغياب لكل طالب من سجلات الحضور */
export function absenceCounts(attendance, legacyAbs){
  const map = new Map();
  if (legacyAbs) for (const [sid, n] of Object.entries(legacyAbs)) map.set(sid, Number(n) || 0);
  for (const a of attendance) {
    if (a.status !== 'absent') continue;
    map.set(a.studentId, (map.get(a.studentId) || 0) + 1);
  }
  return map;
}

/** تحقق من قيمة درجة مقابل الحد */
export function validateGrade(raw, max){
  const s = String(raw ?? '').trim();
  if (s === '') return { ok: true, value: null, empty: true };
  if (s.startsWith('-') || s.includes('−')) return { ok: false, reason: 'الدرجة مش بتقبل سالب' };
  const n = toNum(s);
  if (n === null) return { ok: false, reason: 'اكتب رقم فقط' };
  if (n < 0) return { ok: false, reason: 'الدرجة مش بتقبل سالب' };
  if (n > max) return { ok: false, reason: `الدرجة ${s} أكبر من الحد ${max} — اكتب من ٠ لـ${max}` };
  return { ok: true, value: n };
}
