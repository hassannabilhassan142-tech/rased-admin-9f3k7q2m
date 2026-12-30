// seed.js — ثوابت وبيانات تجريبية (للعرض فقط، بتتحمّل لو المستخدم طلب)
import { t } from './i18n.js?v=176';
// زي البرنامج القديم: ابتدائي وإعدادي بس في الاختيارات. الفصول القديمة على «ثانوي» بتفضل تتفتح زي ما هي
export const STAGES = ['ابتدائي', 'إعدادي'];
export const LEGACY_STAGES = ['ثانوي'];

export const DEMO_NAMES = [
  'محمد أحمد عبد الرحمن', 'سارة محمود السيد', 'عمر خالد إبراهيم', 'ملك حسين علي',
  'يوسف طارق محمد', 'نور الدين مصطفى', 'حبيبة أشرف فؤاد', 'أحمد سمير حسن',
  'مريم عادل رشاد', 'كريم وليد صابر', 'جنى إسلام فتحي', 'زياد ماهر أنور',
  'روان سامح رمضان', 'عبد الرحمن ياسر', 'هنا أيمن كمال', 'مازن شريف لطفي',
  'سلمى مجدي فايز', 'حمزة رمضان سعد', 'لمار هشام زكي', 'مروان عصام نبيل'
];

/** بيانات تجريبية: فصل 20 طالب + 4 أعمدة درجات + 5 أيام غياب */
export async function seedDemoData(db, settings){
  const classId = 'cl-demo';
  const now = Date.now();
  await db.put('classes', { id: classId, name: '٣/١ (تجريبي)', grade: 'الثالث الابتدائي', stage: settings.stage || 'ابتدائي', createdAt: now, demo: true });
  const students = DEMO_NAMES.map((name, i) => ({
    id: `st-demo-${i}`, classId, name, order: i, seat: 100 + i, createdAt: now
  }));
  await db.bulkPut('students', students);

  const weeks = [
    { title: t('demo_w1'), max: 10, date: '2026-09-24' },
    { title: t('demo_w2'), max: 10, date: '2026-10-01' },
    { title: t('demo_w3'), max: 10, date: '2026-10-08' },
    { title: t('demo_month'), max: 20, date: '2026-10-15' }
  ];
  const assessments = weeks.map((w, i) => ({
    id: `as-demo-${i}`, classId, title: w.title, max: w.max, date: w.date, kind: i === 3 ? 'شهري' : 'أسبوعي', createdAt: now + i
  }));
  await db.bulkPut('assessments', assessments);

  const grades = [];
  students.forEach((s, si) => {
    assessments.forEach((a, ai) => {
      if ((si + ai) % 7 === 3) return; // بعض الخانات فاضية زي الواقع
      const ratio = 0.5 + ((si * 7 + ai * 13) % 50) / 100;
      grades.push({ id: `${a.id}::${s.id}`, aid: a.id, sid: s.id, value: Math.round(a.max * ratio), at: now });
    });
  });
  await db.bulkPut('grades', grades);

  const dates = ['2026-10-18', '2026-10-19', '2026-10-20', '2026-10-21', '2026-10-22'];
  const att = [];
  students.forEach((s, si) => {
    dates.forEach((d, di) => {
      const absent = (si * 3 + di) % 17 === 0;
      att.push({ id: `${classId}::${d}::${s.id}`, classId, date: d, studentId: s.id, status: absent ? 'absent' : 'present', at: now });
    });
  });
  await db.bulkPut('attendance', att);
  return { classId, students: students.length };
}

/** بيانات مدرسة تجريبية لتقرير المدير: ٣ فصول بمعلمين مختلفين */
export async function seedSchoolDemo(db, settings){
  const now = Date.now();
  const teachers = ['أ. محمود سيد', 'أ. سارة علي', 'أ. كريم فتحي'];
  const names = DEMO_NAMES;
  for (let ci = 0; ci < 3; ci++){
    const classId = `cl-school-${ci}`;
    const cls = { id: classId, name: `${ci + 2}/${1 + ci}`, grade: ci === 0 ? 'الثاني الابتدائي' : (ci === 1 ? 'الثالث الابتدائي' : 'الرابع الابتدائي'), stage: settings.stage || 'ابتدائي', teacher: teachers[ci], subject: settings.subject || 'رياضيات', createdAt: now + ci, demo: true };
    await db.put('classes', cls);
    const studs = names.slice(ci * 5, ci * 5 + 12).map((name, i) => ({ id: `st-school-${ci}-${i}`, classId, name, order: i, seat: 200 + i, createdAt: now }));
    await db.bulkPut('students', studs);
    const weeks = [
      { title: t('demo_w1'), max: 10, date: '2026-09-24' },
      { title: t('demo_w2'), max: 10, date: '2026-10-01' },
      { title: t('demo_month'), max: 20, date: '2026-10-15' }
    ];
    const as = weeks.map((w, i) => ({ id: `as-school-${ci}-${i}`, classId, title: w.title, max: w.max, date: w.date, kind: i === 2 ? 'شهري' : 'أسبوعي', createdAt: now + i }));
    await db.bulkPut('assessments', as);
    const grades = [];
    studs.forEach((st, si) => as.forEach((a, ai) => {
      if ((si + ai + ci) % 6 === 2) return;
      const ratio = 0.45 + ((si * 11 + ai * 7 + ci * 5) % 55) / 100;
      grades.push({ id: `${a.id}::${st.id}`, aid: a.id, sid: st.id, value: Math.round(a.max * ratio), at: now - (2 - ai) * 86400000 });
    }));
    await db.bulkPut('grades', grades);
    const att = [];
    for (const d of ['2026-10-04', '2026-10-05', '2026-10-06']){
      studs.forEach((st, si) => {
        const absent = (si + ci) % 9 === 0;
        att.push({ id: `${classId}::${d}::${st.id}`, classId, date: d, studentId: st.id, status: absent ? 'absent' : 'present', at: now });
      });
    }
    await db.bulkPut('attendance', att);
  }
}
