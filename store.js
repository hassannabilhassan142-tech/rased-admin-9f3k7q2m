// store.js — حالة التطبيق في الذاكرة + قراءة مُفهرسة من IndexedDB (بدون قراءة كل البيانات)
import { db, getSettings } from './db.js?v=189';

export const state = {
  settings: null,
  classes: [],
  cache: new Map(),   // classId → { cls, students, assessments, grades:Map, attendance }
};

export async function initStore(){
  state.settings = await getSettings();
  state.classes = await db.all('classes');
  return state.settings;
}

export async function reloadClasses(){
  state.classes = await db.all('classes');
  return state.classes;
}

export function getClass(classId){
  return state.classes.find(c => c.id === classId) || null;
}

/** تحميل بيانات فصل واحد فقط — بالاستعلام على الفهارس */
export async function loadClass(classId, { force = false } = {}){
  if (!force && state.cache.has(classId)) return state.cache.get(classId);
  let cls = getClass(classId);
  if (!cls) {
    cls = await db.get('classes', classId);      // احتياطي: الفصل موجود في التخزين بس مش في الذاكرة
    if (cls) state.classes.push(cls);
  }
  if (!cls) return null;
  const [students, assessments, attendance] = await Promise.all([
    db.byIndex('students', 'classId', classId),
    db.byIndex('assessments', 'classId', classId),
    db.byIndex('attendance', 'classId', classId)
  ]);
  students.sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.name.localeCompare(b.name, 'ar'));
  assessments.sort((a, b) => (a.date || '').localeCompare(b.date || '') || (a.createdAt || 0) - (b.createdAt || 0));

  // الدرجات: بنقرا بس اللي بيخص أعمدة الفصل ده (استعلام بالفهرس aid)
  const grades = new Map();      // sid → Map(aid → value)
  const gradeRows = [];
  await Promise.all(assessments.map(async a => {
    const list = await db.byIndex('grades', 'aid', a.id);
    for (const g of list) gradeRows.push(g);
  }));
  // صفوف مكررة لنفس الطالب ونفس العمود (معرّفات قديمة بصيغة sid|aid): بناخد الأحدث زمنًا
  // وبنسيب الباقي مقروء بس مش مؤثر — مفيش أي صف بيتمسح هنا
  const newest = new Map();   // "aid::sid" → row
  for (const g of gradeRows){
    const k = `${g.aid}::${g.sid}`;
    const prev = newest.get(k);
    if (!prev || (Number(g.at) || 0) >= (Number(prev.at) || 0)) newest.set(k, g);
  }
  for (const g of newest.values()){
    if (!grades.has(g.sid)) grades.set(g.sid, new Map());
    grades.get(g.sid).set(g.aid, g.value);
  }

  // الغياب في الامتحان: خانة معلمة absent — بتتحسب صفر وبتتعرض «غائب»
  const absent = new Map();      // sid → Set(aid)
  for (const g of gradeRows) {
    if (g && g.absent) {
      if (!absent.has(g.sid)) absent.set(g.sid, new Set());
      absent.get(g.sid).add(g.aid);
    }
  }
  // «بعذر»: الطالب بيتشال من المقام (مش صفر زي الغياب)
  const excused = new Map();     // sid → Set(aid)
  for (const g of gradeRows) {
    if (g && (g.excused || String(g.value || '').trim() === 'ع')) {
      if (!excused.has(g.sid)) excused.set(g.sid, new Set());
      excused.get(g.sid).add(g.aid);
    }
  }
  // سبب التظليل: الخانة المظللة بسبب مكتوب — sid → Map(aid → السبب)
  const shades = new Map();
  for (const g of gradeRows) {
    if (g && g.shade) {
      if (!shades.has(g.sid)) shades.set(g.sid, new Map());
      shades.get(g.sid).set(g.aid, String(g.shade));
    }
  }
  const data = { cls, students, assessments, attendance, grades, gradeRows, absent, excused, shades };
  state.cache.set(classId, data);
  return data;
}

export function invalidate(classId){ state.cache.delete(classId); }

export function setShade(classId, sid, aid, reason){
  const data = state.cache.get(classId);
  if (!data) return;
  if (!data.shades) data.shades = new Map();
  if (!data.shades.has(sid)) data.shades.set(sid, new Map());
  const m = data.shades.get(sid);
  if (reason) m.set(aid, String(reason)); else m.delete(aid);
}

export function setAbsent(classId, sid, aid, on){
  const data = state.cache.get(classId);
  if (!data) return;
  if (!data.absent) data.absent = new Map();
  if (!data.absent.has(sid)) data.absent.set(sid, new Set());
  const set = data.absent.get(sid);
  if (on) set.add(aid); else set.delete(aid);
}

export function setExcused(classId, sid, aid, on){
  const data = state.cache.get(classId);
  if (!data) return;
  if (!data.excused) data.excused = new Map();
  if (!data.excused.has(sid)) data.excused.set(sid, new Set());
  const set = data.excused.get(sid);
  if (on) set.add(aid); else set.delete(aid);
}

export function setGrade(classId, sid, aid, value){
  const data = state.cache.get(classId);
  if (!data) return;
  if (!data.grades.has(sid)) data.grades.set(sid, new Map());
  const m = data.grades.get(sid);
  if (value === null) m.delete(aid); else m.set(aid, value);
}

/** تقدم خفيف: بيعد الدرجات بالفهرس من غير ما يحمّل أي صف */
export async function lightProgress(classId){
  const assessments = await db.byIndex('assessments', 'classId', classId);
  const students = await db.countByIndex('students', 'classId', classId);
  let entered = 0;
  for (const a of assessments) entered += await db.countByIndex('grades', 'aid', a.id);
  const total = students * assessments.length;
  return { students, cols: assessments.length, entered, total, pct: total ? Math.round((entered / total) * 100) : 0 };
}

/** ملخص سريع لطلاب فصل: عدد الأعمدة المكتملة + آخر تحديث */
export function classProgress(data){
  const total = data.students.length * data.assessments.length;
  let entered = 0;
  for (const m of data.grades.values()) entered += m.size;
  return { entered, total, pct: total ? Math.round((entered / total) * 100) : 0 };
}
