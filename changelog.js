// changelog.js — سجل تعديلات الدرجات (على الجهاز، بدون أي سيرفر)
import { db } from './db.js?v=189';

const MAX = 400;

/** بيتسجل بس لما القيمة تتغير فعلًا */
export async function logGradeChange({ classId, studentId, studentName, aid, columnTitle, from, to }){
  const before = from === null || from === undefined ? null : Number(from);
  const after = to === null || to === undefined ? null : Number(to);
  if (before === after) return;
  const entry = {
    id: `gl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    type: 'grade-change', at: new Date().toISOString(),
    classId, studentId, studentName: String(studentName || ''), aid, columnTitle: String(columnTitle || ''),
    from: before, to: after
  };
  await db.put('log', entry);
  // حد أقصى: بنشيل الأقدم
  try {
    const all = await db.all('log');
    const mine = all.filter(e => e.type === 'grade-change').sort((a, b) => (a.at || '').localeCompare(b.at || ''));
    if (mine.length > MAX){
      for (const e of mine.slice(0, mine.length - MAX)) await db.del('log', e.id);
    }
  } catch {}
}

export async function gradeChanges(classId, limit = 40){
  const all = await db.all('log');
  return all.filter(e => e.type === 'grade-change' && (!classId || e.classId === classId))
    .sort((a, b) => (b.at || '').localeCompare(a.at || ''))
    .slice(0, limit);
}
