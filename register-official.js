// register-official.js — السجل الرسمي زي برنامج رصد القديم (v581) بالحرف.
// ابتدائي: ١٣ صفحة — غلاف، ٥ صفحات درجات (٤ أسابيع في الصفحة)، ٥ صفحات غياب، غياب كل يوم، محضر غلق.
// إعدادي: ١٤ صفحة — غلاف، محضر فتح، (غياب + درجات) × ٥، غياب كل يوم، محضر غلق.
import { planFor } from './defaults.js?v=176';
import { sortStudents } from './calc.js?v=176';
import { escapeHtml, fmt } from './util.js?v=176';

const AR = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
const ar = n => String(n === null || n === undefined ? '' : n).replace(/[0-9]/g, d => AR[+d]);
const V = v => (v === null || v === undefined || String(v).trim() === '') ? '' : escapeHtml(String(v));
/** اسم طويل في خانة الاسم (٢٦مم): بنصغّر خطه بدل ما يتقص في الطباعة */
const nmCls = name => { const L = [...String(name || '')].length; return L > 28 ? ' rg-nm-xs' : L > 20 ? ' rg-nm-sm' : ''; };
const DOTS = '…………………';

const ORD = ['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس', 'السادس', 'السابع', 'الثامن', 'التاسع', 'العاشر',
  'الحادي عشر', 'الثاني عشر', 'الثالث عشر', 'الرابع عشر', 'الخامس عشر', 'السادس عشر', 'السابع عشر', 'الثامن عشر',
  'التاسع عشر', 'العشرون'];

const DAYS_P = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس'];
const DAYS_S = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس'];

function kindOf(stage){
  return String(stage || '').includes('إعداد') ? 'prep' : 'primary';
}
function stageWord(stage){
  return kindOf(stage) === 'prep' ? 'الإعدادية' : 'الابتدائية';
}
function termWord(term){
  return String(term || '').includes('ثاني') ? 'الفصل الدراسي الثاني' : 'الفصل الدراسي الأول';
}
/** 2026-09-12 → 2026/9/12 زي البرنامج القديم */
function latDate(iso){
  if (!iso) return '';
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso));
  if (!m) return '';
  return `${m[1]}/${+m[2]}/${+m[3]}`;
}
function addDays(iso, n){
  const d = new Date(iso + 'T00:00:00');
  d.setDate(d.getDate() + n);
  const p = x => String(x).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
const dayNum = iso => ar(new Date(iso + 'T00:00:00').getDate());
const num = v => (v === null || v === undefined || !Number.isFinite(Number(v))) ? '' : ar(fmt(Math.round(Number(v) * 10) / 10));
/** المتوسطات والمجاميع بتطبع منزلتين عشريتين (والرقم الصحيح من غير كسور) — زي البرنامج القديم */
const num2 = v => {
  if (v === null || v === undefined || !Number.isFinite(Number(v))) return '';
  const r = Math.floor(Number(v) + 0.5);
  return ar(fmt(r));
};

/** ترويسة الصفحات الداخلية */
function pageHead({ settings, cls, title, subtitle, left }){
  const sch = String(settings.school || '').replace(/^\s*مدرسة\s+/, '');
  return `<div class="rg-ph">
    <div class="rg-ph-side">
      <div><span>إدارة:</span> <b>${V(settings.administration) || DOTS}</b></div>
      <div><span>مدرسة:</span> <b>${V(sch) || DOTS}</b></div>
    </div>
    <div class="rg-ph-mid">
      <h2 class="rg-ptitle">${escapeHtml(title)}</h2>
      <div class="rg-psub">${subtitle}</div>
    </div>
    <div class="rg-ph-side rg-ph-left">
      ${(left || []).map(l => `<div><span>${escapeHtml(l[0])}:</span> <b>${V(l[1]) || DOTS}</b></div>`).join('')}
    </div>
  </div>`;
}

function pageFoot({ settings, cls, n, total, prep }){
  return `<div class="rg-pfoot">
    <div class="rg-pf-sig"><span>مدير المدرسة</span><span>موجه المادة</span><span>${prep ? 'معلم المادة' : 'مدرس المادة'}</span></div>
    <div class="rg-pf-num">صفحة ${ar(n)} من ${ar(total)}</div>
  </div>`;
}

/** تجهيز البيانات */
/** «غ» في خلية درجة = صفر محسوب (زي البرنامج القديم)، والخلية الفاضية مش محسوبة */
/** درجة كل اختبار شهري — رقم واحد بيقرأه الرأس والحساب */
const EXAM_MAX = 15;
/** درجة الشهر من «ظبط المتوسطات» — الافتراضي ١٥ زي القديم */
const exMax = prep => Number(prep && prep.rules && prep.rules.examMax) || 15;

function isGh(v){ const t = String(v === null || v === undefined ? '' : v).trim(); return t === 'غ' || t === 'غ.'; }
/** تقريب لصحيح (half-up) — البرنامج القديم بيقرّب كل متوسط لصحيح قبل الجمع */
function r0(x){ return x === null || x === undefined || !Number.isFinite(x) ? null : Math.floor(x + 0.5); }
/** تقريب لنصفيين (half-up) قبل الجمع */
function r2(x){ return x === null || x === undefined || !Number.isFinite(x) ? null : Math.floor(x * 100 + 0.5) / 100; }

function prepare({ cls, students, assessments, grades, attendance, rules: rulesIn }){
  const plan = planFor(cls.stage);
  const sts = sortStudents(students || []);
  const comps = plan.comps || [];
  const perTerm = plan.perTerm || 18;
  const byWeek = new Map();
  const weekDates = new Map();
  for (const a of assessments || []){
    if (!a.week) continue;
    const w = Number(a.week);
    if (!byWeek.has(w)) byWeek.set(w, new Map());
    byWeek.get(w).set(a.comp || 'w', a);
    if (a.date){
      const cur = weekDates.get(w);
      if (!cur || a.date < cur) weekDates.set(w, a.date);
    }
  }
  const exams = (assessments || []).filter(a => a.kind === 'اختبار' || a.comp === 'exam1' || a.comp === 'exam2')
    .sort((x, y) => String(x.comp).localeCompare(String(y.comp)));
  const raw = (sid, aid) => {
    const m = grades && grades.get ? grades.get(sid) : null;
    if (!m || !m.has(aid)) return null;
    const v = m.get(aid);
    if (v === null || v === undefined || v === '') return null;
    return v;
  };
  const val = (sid, aid) => {
    const v = raw(sid, aid);
    if (v === null) return null;
    if (isGh(v)) return 0;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
  };
  const att = (attendance || []).filter(r => r.date);
  const rules = Object.assign({ evalWeeks: 'recorded', otherWeeks: 'recorded', exams: 'avg', examMax: 15 }, rulesIn || {});
  return { plan, sts, comps, perTerm, byWeek, weekDates, exams, val, raw, att, rules };
}

function weekLabel(w, date){
  return `الأسبوع ${ORD[w - 1] || w}${date ? ' ' + latDate(date) : ''}`;
}

/** صف أسبوع في ورقة الدرجات */
function weekCells(prep, st, w){
  const { comps, byWeek, val, raw } = prep;
  const cells = comps.map(c => {
    const a = (byWeek.get(w) || new Map()).get(c.key);
    const v = a ? val(st.id, a.id) : null;
    const rv = a ? raw(st.id, a.id) : null;
    const isE3 = String(rv === null || rv === undefined ? '' : rv).trim() === 'ع';
    return `<td>${isE3 ? 'ع' : (v === null ? '' : (isGh(rv) ? 'غ' : num(v)))}</td>`;
  }).join('');
  let any = false, sum = 0;
  for (const c of comps){
    const a = (byWeek.get(w) || new Map()).get(c.key);
    const v = a ? val(st.id, a.id) : null;
    if (v !== null){ any = true; sum += v; }
  }
  return cells + `<td class="rg-sum">${any ? num2(sum) : ''}</td>`;
}

function compAvg(prep, sid, key){
  const { comps, byWeek, val, perTerm, rules } = prep;
  let sum = 0, n = 0;
  for (let w = 1; w <= perTerm; w++){
    const a = (byWeek.get(w) || new Map()).get(key);
    if (!a) continue;
    const v = val(sid, a.id);
    if (v !== null){ sum += v; n++; }
  }
  if (!n) return null;
  // «ظبط المتوسطات» زي البرنامج القديم: التقييم على ١٢ أسبوع، والباقي على ١٦، أو على الأسابيع المسجّلة
  const isEval = String(key) === 'act';
  const nominal = isEval ? (rules.evalWeeks === 'nominal' ? 12 : 0) : (rules.otherWeeks === 'nominal' ? 16 : 0);
  return r0(sum / (nominal || n));
}

function weekTotalAvg(prep, sid){
  const { byWeek, comps, val, perTerm } = prep;
  let sum = 0, n = 0;
  for (let w = 1; w <= perTerm; w++){
    let any = false, t = 0;
    for (const c of comps){
      const a = (byWeek.get(w) || new Map()).get(c.key);
      if (!a) continue;
      const v = val(sid, a.id);
      if (v !== null){ any = true; t += v; }
    }
    if (any){ sum += t; n++; }
  }
  return n ? r0(sum / n) : null;
}

/** ورقة درجات: ٤ أسابيع في الصفحة */
function gradeSheet(ctx){
  const { settings, cls, prep, group, n, total, isLast } = ctx;
  const { comps, perTerm, weekDates, sts, val, exams, plan } = prep;
  const weeks = [];
  for (let w = group.from; w <= Math.min(group.to, perTerm); w++) weeks.push(w);
  const compCols = comps.length + 1;
  const finalCols = isLast ? 5 : 0;

  const head1 = `<tr>
      <th rowspan="3" class="rg-no">م</th>
      <th rowspan="3" class="rg-nm">الأسماء</th>
      ${weeks.map(w => `<th colspan="${compCols}">${weekLabel(w, weekDates.get(w))}</th>`).join('')}
      ${isLast ? `<th colspan="${compCols}">متوسط الفصل الدراسي الأول</th><th colspan="3">الاختبارات</th><th rowspan="3" class="rg-vcol">درجة الفصل الدراسي الأول<div class="rg-mx">${ar((plan.weekMax || 25) + exMax(prep))}</div></th><th rowspan="3" class="rg-vcol">الإجمالي<div class="rg-mx">${ar((plan.weekMax || 25) + exMax(prep))}</div></th>` : ''}
    </tr>`;
  const head2 = `<tr>
      ${weeks.map(() => comps.map(c => `<th class="rg-c">${V(c.title)}</th>`).join('') + `<th class="rg-c rg-sum">المجموع</th>`).join('')}
      ${isLast ? comps.map(c => `<th class="rg-c">${V(c.title)}</th>`).join('') + `<th class="rg-c rg-sum">المجموع</th><th class="rg-c">الأول</th><th class="rg-c">الثاني</th><th class="rg-c rg-sum">المتوسط</th>` : ''}
    </tr>`;
  const head3 = `<tr>
      ${weeks.map(() => comps.map(c => `<th class="rg-mx">${ar(c.max)}</th>`).join('') + `<th class="rg-mx rg-sum">${ar(plan.weekMax)}</th>`).join('')}
      ${isLast ? comps.map(c => `<th class="rg-mx">${ar(c.max)}</th>`).join('') + `<th class="rg-mx rg-sum">${ar(plan.weekMax)}</th><th class="rg-mx">${ar(exMax(prep))}</th><th class="rg-mx">${ar(exMax(prep))}</th><th class="rg-mx rg-sum">${ar(exMax(prep) * 2)}</th>` : ''}
    </tr>`;

  const rows = sts.map((st, i) => {
    let tail = '';
    if (isLast){
      const parts = comps.map(c => compAvg(prep, st.id, c.key));
      const anyAvg = parts.some(p => p !== null);
      const workAvg = anyAvg ? parts.reduce((s, p) => s + (p || 0), 0) : null;
      const e1 = exams[0] ? val(st.id, exams[0].id) : null;
      const e2 = exams[1] ? val(st.id, exams[1].id) : null;
      const sumExams = (e1 || 0) + (e2 || 0);
      const bothExams = e1 !== null && e2 !== null;
      const examAvg = (e1 === null && e2 === null) ? null
        : (prep.rules.exams === 'sum' ? r0(sumExams) : r0(sumExams / (bothExams ? 2 : 1)));
      const semGrade = (workAvg === null && examAvg === null) ? null : (workAvg || 0) + (examAvg || 0);
      tail = parts.map(p => `<td>${p === null ? '' : num2(p)}</td>`).join('')
        + `<td class="rg-sum">${workAvg === null ? '' : num2(workAvg)}</td>`
        + `<td>${e1 === null ? '' : num(e1)}</td><td>${e2 === null ? '' : num(e2)}</td>`
        + `<td class="rg-sum">${examAvg === null ? '' : num2(examAvg)}</td>`
        + `<td class="rg-vcol">${semGrade === null ? '' : num2(semGrade)}</td>`
        + `<td class="rg-vcol rg-sum">${semGrade === null ? '' : num2(semGrade)}</td>`;
    }
    return `<tr>
      <td class="rg-no">${ar(i + 1)}</td>
      <td class="rg-nm${nmCls(st.name)}">${V(st.name)}</td>
      ${weeks.map(w => weekCells(prep, st, w)).join('')}
      ${tail}
    </tr>`;
  }).join('');

  return `<section class="rg-page">
    ${pageHead({ settings, cls, title: 'سجل رصد درجات فصل',
      subtitle: `${termWord(settings.term)} — العام الدراسي ${V(settings.year) || DOTS}`,
      left: [['الصف', cls.grade], ['المادة', cls.subject || settings.subject]] })}
    <table class="rg-t rg-grade"><thead>${head1}${head2}${head3}</thead><tbody>${rows}</tbody></table>
    ${pageFoot({ settings, cls, n, total, prep: false })}
  </section>`;
}

/** ورقة غياب: ٤ أسابيع في الصفحة */
function absenceSheet(ctx){
  const { settings, cls, prep, group, n, total, isLast, kind } = ctx;
  const { perTerm, weekDates, sts, att } = prep;
  const days = kind === 'prep' ? DAYS_S : DAYS_P;
  const weeks = [];
  for (let w = group.from; w <= Math.min(group.to, perTerm); w++) weeks.push(w);
  const weekDatesFor = w => {
    const d = weekDates.get(w);
    if (!d) return days.map(() => '');
    // البرنامج القديم: بداية الأسبوع = السبت اللي فيه تاريخ الأسبوع
    return days.map((_, i) => addDays(d, i));
  };
  const status = (sid, date) => {
    const r = att.find(x => x.studentId === sid && x.date === date);
    return r ? r.status : null;
  };
  const extra = isLast ? 3 : 0;

  const head1 = `<tr>
      <th rowspan="3" class="rg-no">م</th>
      <th rowspan="3" class="rg-nm">الأسماء</th>
      ${weeks.map(w => `<th colspan="${days.length + 1}">${weekLabel(w, weekDates.get(w))}</th>`).join('')}
      ${isLast ? `<th colspan="3">اجمالي الغياب</th>` : ''}
    </tr>`;
  const head2 = `<tr>
      ${weeks.map(() => days.map(d => `<th class="rg-c rg-day">${d}</th>`).join('') + `<th class="rg-c rg-day">الغياب</th>`).join('')}
      ${isLast ? `<th class="rg-c">عمودي</th><th class="rg-c">افقي</th><th class="rg-c">اجمالي غياب</th>` : ''}
    </tr>`;
  const head3 = `<tr>
      ${weeks.map(w => {
        const ds = weekDatesFor(w);
        return ds.map(d => `<th class="rg-mx">${d ? dayNum(d) : ''}</th>`).join('') + `<th class="rg-mx"></th>`;
      }).join('')}
      ${isLast ? `<th class="rg-mx"></th><th class="rg-mx"></th><th class="rg-mx"></th>` : ''}
    </tr>`;

  const rows = sts.map((st, i) => {
    const cells = weeks.map(w => {
      const ds = weekDatesFor(w);
      let cnt = 0;
      const tds = ds.map(d => {
        const s = d ? status(st.id, d) : null;
        if (s === 'absent') cnt++;                 // «ع» مش غياب — مش بيتحسب في العدد
        return `<td>${s === 'absent' ? 'غ' : s === 'excused' ? 'ع' : ''}</td>`;
      }).join('');
      return tds + `<td class="rg-sum">${cnt ? ar(cnt) : ''}</td>`;
    }).join('');
    const tot = att.filter(r => r.studentId === st.id && r.status === 'absent').length;
    const tail = isLast ? `<td>${tot ? ar(tot) : ''}</td><td></td><td class="rg-sum">${tot ? ar(tot) : ''}</td>` : '';
    return `<tr><td class="rg-no">${ar(i + 1)}</td><td class="rg-nm${nmCls(st.name)}">${V(st.name)}</td>${cells}${tail}</tr>`;
  }).join('');

  return `<section class="rg-page">
    ${pageHead({ settings, cls, title: kind === 'prep' ? 'سجل رصد غياب فصل' : 'سجل غياب فصل',
      subtitle: kind === 'prep'
        ? `${termWord(settings.term)} — ${V(settings.year) || DOTS}`
        : `${termWord(settings.term)} — العام الدراسي ${V(settings.year) || DOTS}`,
      left: [['الصف', cls.grade], ['الفصل', cls.name]] })}
    <table class="rg-t rg-att"><thead>${head1}${head2}${head3}</thead><tbody>${rows}</tbody></table>
    ${pageFoot({ settings, cls, n, total, prep: kind === 'prep' })}
  </section>`;
}

/** آخر ورقة درجات في الإعدادي: ٢ أسبوع + متوسط (٤ أعمدة) + اختبارات + درجة الفصل + إجمالي ٧٠ */
function prepFinalGradeSheet(ctx){
  const { settings, cls, prep, group, n, total } = ctx;
  const { comps, perTerm, weekDates, sts, val, exams, plan } = prep;
  const weeks = [];
  for (let w = group.from; w <= Math.min(group.to, perTerm); w++) weeks.push(w);
  const compCols = comps.length + 1;
  const head1 = `<tr>
      <th rowspan="3" class="rg-no">م</th>
      <th rowspan="3" class="rg-nm">الأسماء</th>
      ${weeks.map(w => `<th colspan="${compCols}">${weekLabel(w, weekDates.get(w))}</th>`).join('')}
      <th colspan="${compCols}">متوسط الفصل الدراسي الأول</th>
      <th colspan="3">الاختبارات</th>
      <th rowspan="3" class="rg-vcol">درجة الفصل الدراسي الأول<div class="rg-mx">${ar(plan.weekMax)}</div></th>
      <th rowspan="3" class="rg-vcol">اجمالى درجات العام الدراسى<div class="rg-mx">${ar((plan.weekMax || 40) + exMax(prep) * 2)}</div></th>
    </tr>`;
  const head2 = `<tr>
      ${weeks.map(() => comps.map(c => `<th class="rg-c">${V(c.title)}</th>`).join('') + `<th class="rg-c rg-sum">المجموع</th>`).join('')}
      ${comps.map(c => `<th class="rg-c">${V(c.title)}</th>`).join('')}<th class="rg-c rg-sum">المجموع</th>
      <th class="rg-c">الأول</th><th class="rg-c">الثاني</th><th class="rg-c rg-sum">المجموع</th>
    </tr>`;
  const head3 = `<tr>
      ${weeks.map(() => comps.map(c => `<th class="rg-mx">${ar(c.max)}</th>`).join('') + `<th class="rg-mx rg-sum">${ar(plan.weekMax)}</th>`).join('')}
      ${comps.map(c => `<th class="rg-mx">${ar(c.max)}</th>`).join('')}<th class="rg-mx rg-sum">${ar(plan.weekMax)}</th>
      <th class="rg-mx">${ar(exMax(prep))}</th><th class="rg-mx">${ar(exMax(prep))}</th><th class="rg-mx rg-sum">${ar(exMax(prep) * 2)}</th>
    </tr>`;
  const rows = sts.map((st, i) => {
    const avgs = comps.map(c => compAvg(prep, st.id, c.key));
    const anyAvg = avgs.some(a => a !== null);
    const sem = anyAvg ? avgs.reduce((a, x) => a + (x || 0), 0) : null;
    const e1 = exams[0] ? val(st.id, exams[0].id) : null;
    const e2 = exams[1] ? val(st.id, exams[1].id) : null;
    const eSum = (e1 === null && e2 === null) ? null : (e1 || 0) + (e2 || 0);
    const grand = (sem === null && eSum === null) ? null : (sem || 0) + (eSum || 0);
    return `<tr>
      <td class="rg-no">${ar(i + 1)}</td>
      <td class="rg-nm${nmCls(st.name)}">${V(st.name)}</td>
      ${weeks.map(w => weekCells(prep, st, w)).join('')}
      ${avgs.map(a => `<td>${a === null ? '' : num2(a)}</td>`).join('')}
      <td class="rg-sum">${sem === null ? '' : num2(sem)}</td>
      <td>${e1 === null ? '' : num(e1)}</td><td>${e2 === null ? '' : num(e2)}</td>
      <td class="rg-sum">${eSum === null ? '' : num2(eSum)}</td>
      <td class="rg-vcol">${sem === null ? '' : num2(sem)}</td>
      <td class="rg-vcol rg-sum">${grand === null ? '' : num2(grand)}</td>
    </tr>`;
  }).join('');
  return `<section class="rg-page">
    ${pageHead({ settings, cls, title: 'سجل رصد درجات فصل',
      subtitle: `${termWord(settings.term)} — ${V(settings.year) || DOTS}`,
      left: [['الصف', cls.grade], ['الفصل', cls.name]] })}
    <table class="rg-t rg-grade"><thead>${head1}${head2}${head3}</thead><tbody>${rows}</tbody></table>
    ${pageFoot({ settings, cls, n, total, prep: true })}
  </section>`;
}

/** غياب كل يوم */
function dailyLogPage(ctx){
  const { settings, cls, prep, n, total, kind } = ctx;
  const { att, sts, weekDates, perTerm } = prep;
  const byName = new Map(sts.map(s => [s.id, s.name]));
  // زي البرنامج القديم: ورقة «غياب كل يوم» بتعدّ الغياب بس (حالة absent).
  // اللي بعذر («ع») مش غايب ومش بيتحسب في العدد ولا في الأسماء.
  const dates = [...new Set(att.filter(r => r.status === 'absent').map(r => r.date))].sort();
  const dayName = iso => {
    const d = new Date(iso + 'T00:00:00').getDay(); // 0=الأحد
    const names = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    return names[d];
  };
  const weekOf = iso => {
    for (let w = 1; w <= perTerm; w++){
      const d = weekDates.get(w);
      if (!d) continue;
      if (iso >= d && iso < addDays(d, 7)) return w;
    }
    return null;
  };
  const rows = dates.map((d, i) => {
    const abs = att.filter(r => r.date === d && r.status === 'absent');
    const w = weekOf(d);
    return `<tr>
      <td>${latDate(d)}</td>
      <td>${dayName(d)}</td>
      <td>${w ? 'الأسبوع ' + (ORD[w - 1] || ar(w)) : ''}</td>
      <td>${ar(abs.length)}</td>
      <td class="rg-nm-list">${abs.map(r => `${ar(sts.findIndex(s => s.id === r.studentId) + 1)} ${escapeHtml(byName.get(r.studentId) || '')}`).join(' · ')}</td>
    </tr>`;
  }).join('');
  const empty = dates.length ? '' : `<tr><td colspan="5" class="rg-empty">مفيش غياب مسجل في الفصل ده لحد دلوقتي</td></tr>`;
  return `<section class="rg-page">
    ${pageHead({ settings, cls, title: 'غياب كل يوم',
      subtitle: kind === 'prep' ? `${termWord(settings.term)} — ${V(settings.year) || DOTS}` : `${termWord(settings.term)} — ${V(settings.year) || DOTS}`,
      left: [['الصف', cls.grade], ['الفصل', cls.name]] })}
    <table class="rg-t rg-daily">
      <thead>
        <tr><th class="rg-d-date">التاريخ</th><th>اليوم</th><th>الأسبوع</th><th class="rg-d-cnt">عدد</th><th>أسماء الغائبين</th></tr>
      </thead>
      <tbody>${rows}${empty}</tbody>
    </table>
    ${pageFoot({ settings, cls, n, total, prep: kind === 'prep' })}
  </section>`;
}

/** الغلاف — ابتدائي (زي البرنامج القديم) */
function coverPrimary({ settings, cls, prep }){
  const sch = String(settings.school || '').replace(/^\s*مدرسة\s+/, '');
  const teacher = settings.teacher || cls.teacher || '';
  return `<section class="rg-page rg-cover">
    <div class="rg-cov-h">مديرية التربية والتعليم بـ <b>${V(settings.directorate) || DOTS}</b></div>
    <div class="rg-cov-h">إدارة <b>${V(settings.administration) || DOTS}</b> التعليمية</div>
    <div class="rg-cov-h">مدرسة <b>${V(sch) || DOTS}</b></div>
    <h1 class="rg-cov-title">سجل الدرجات والغياب</h1>
    <div class="rg-cov-stage">المرحلة الابتدائية</div>
    <div class="rg-cov-year">العام الدراسي ${V(settings.year) || DOTS}</div>
    <table class="rg-cov-t">
      <tr><th>المادة</th><td>${V(cls.subject || settings.subject)}</td></tr>
      <tr><th>الصف</th><td>${V(cls.grade)}</td></tr>
      <tr><th>الفصل</th><td>${V(cls.name)}</td></tr>
      <tr><th>اسم المعلم</th><td>${V(teacher)}</td></tr>
      <tr><th>عدد التلاميذ</th><td>${ar(prep.sts.length)}</td></tr>
    </table>
    <div class="rg-cov-mgr">مدير المدرسة</div>
  </section>`;
}

/** الغلاف — إعدادي */
function coverPrep({ settings, cls, prep }){
  const sch = String(settings.school || '').replace(/^\s*مدرسة\s+/, '');
  const teacher = settings.teacher || cls.teacher || '';
  return `<section class="rg-page rg-cover">
    <div class="rg-cov-h">مديرية التربية والتعليم بـ <b>${V(settings.directorate) || DOTS}</b></div>
    <div class="rg-cov-h">إدارة <b>${V(settings.administration) || DOTS}</b> التعليمية</div>
    <div class="rg-cov-h">مدرسة <b>${V(sch) || DOTS}</b></div>
    <h1 class="rg-cov-title">سجل رصد درجات</h1>
    <div class="rg-cov-stage">المرحلة الإعدادية</div>
    <table class="rg-cov-t rg-cov-t-prep">
      <tr><th>اسم المعلم</th><td>${V(teacher)}</td></tr>
      <tr><th>المادة</th><td>${V(cls.subject || settings.subject)}</td></tr>
      <tr><th>الصف</th><td>${V(cls.grade)}</td></tr>
      <tr><th>الفصل</th><td>${V(cls.name)}</td></tr>
    </table>
    <div class="rg-cov-year">العام الدراسي ${V(settings.year) || DOTS}</div>
  </section>`;
}

/** محضر فتح — إعدادي فقط */
function openRecordPrep({ settings, cls, n, total }){
  const y = /(\d{4})/.exec(String(settings.year || ''));
  const startYear = y ? y[1] : DOTS;
  const sch = String(settings.school || '').replace(/^\s*مدرسة\s+/, '');
  return `<section class="rg-page">
    <div class="rg-ph-side rg-ph-top">
      <div><span>محافظة:</span> <b>${V(settings.governorate) || DOTS}</b></div>
      <div><span>إدارة:</span> <b>${V(settings.administration) || DOTS}</b></div>
      <div><span>مدرسة:</span> <b>${V(sch) || DOTS}</b></div>
    </div>
    <h2 class="rg-open-title">محضر فتح سجل رصد الدرجات والغياب للمرحلة الإعدادية للعام الدراسي ${V(settings.year) || DOTS}</h2>
    <p class="rg-body">إنه في يوم ${DOTS} الموافق ${DOTS} / ${DOTS} / ${DOTS}م، وبمعرفة لجنة النظام والمراقبة المشكَّلة لهذا الغرض تم فتح هذا السجل بعد التأكد من صلاحيته وجاهزيته للعمل به من تاريخه، لمادة ${V(cls.subject || settings.subject) || DOTS} — فصل ${V(cls.name)}.</p>
    <p class="rg-body">والذي يبدأ العمل به من ص(١) وينتهي العمل به عند ص(${ar(total)}) وقد تم ترقيمه وختمه بخاتم المدرسة.</p>
    <table class="rg-t rg-committee">
      <thead><tr><th class="rg-no">م</th><th>الاسم</th><th>الوظيفة</th><th>التوقيع</th></tr></thead>
      <tbody>${[1, 2, 3].map(i => `<tr><td class="rg-no">${ar(i)}</td><td></td><td></td><td></td></tr>`).join('')}</tbody>
    </table>
    <div class="rg-pf-sig rg-sig-4"><span>مدير المدرسة</span><span>وكيل المدرسة</span><span>موجه المادة</span><span>معلم المادة</span></div>
  </section>`;
}

/** محضر الغلق */
function closeRecord({ settings, cls, prep, n, total, kind }){
  const sch = String(settings.school || '').replace(/^\s*مدرسة\s+/, '');
  const year = V(settings.year) || DOTS;
  const term = termWord(settings.term);
  if (kind === 'prep'){
    return `<section class="rg-page">
      <div class="rg-ph-side rg-ph-top">
        <div><span>محافظة:</span> <b>${V(settings.governorate) || DOTS}</b></div>
        <div><span>إدارة:</span> <b>${V(settings.administration) || DOTS}</b></div>
        <div><span>مدرسة:</span> <b>${V(sch) || DOTS}</b></div>
      </div>
      <h2 class="rg-open-title">محضر غلق سجل رصد الدرجات والغياب للمرحلة الإعدادية للعام الدراسي ${year}</h2>
      <p class="rg-body">أقر أنا: ${DOTS} معلم مادة ${DOTS} فصل ${V(cls.name)}</p>
      <p class="rg-body">بأنني انتهيت من رصد درجات أعمال السنة والغياب لهذا الفصل، وأن درجات أعمال السنة مطابقة لمستوى الطلاب الفعلي، وأي كشط أو شطب أو تعديل في الدرجات تحت مسئوليتي وحدي دون أدنى مسئولية على لجنة النظام والمراقبة.</p>
      <p class="rg-body rg-body-center">وهذا إقرار مني بذلك</p>
      <p class="rg-body rg-body-center">المقر بما فيه / ${DOTS}</p>
      <div class="rg-pf-sig"><span>مدير المدرسة</span><span>موجه المادة</span><span>معلم المادة</span></div>
    </section>`;
  }
  return `<section class="rg-page">
    <div class="rg-ph-side rg-ph-top">
      <div><span>محافظة:</span> <b>${V(settings.governorate) || DOTS}</b></div>
      <div><span>إدارة:</span> <b>${V(settings.administration) || DOTS}</b></div>
      <div><span>مدرسة:</span> <b>${V(sch) || DOTS}</b></div>
    </div>
    <h2 class="rg-open-title">محضر غلق سجل الدرجات و الغياب للعام الدراسي ${year}</h2>
    <p class="rg-body">أقر أنا: ${DOTS} معلم مادة ${DOTS} فصل ${V(cls.name)}</p>
    <p class="rg-body">${term} للعام الدراسي ${year} بأنني انتهيت من تدريس المنهج كاملاً، وأقر بأن درجات أعمال السنة مطابقة لمستوى تلاميذ الفصل الفعلي، و أي كشط أو شطب أو مزيل أو أي تعديلات في الدرجات تحت مسئوليتي و دون أدني مسئولية على لجنة النظام و المراقبة</p>
    <p class="rg-body rg-body-center">وهذا إقرار مني بذلك</p>
    <p class="rg-body rg-body-center">المقر بما فيه/ ${DOTS}</p>
    <div class="rg-pf-sig"><span>مدير المدرسة</span><span>الموجه</span><span>المعلم المشرف</span></div>
  </section>`;
}

/** السجل الرسمي كامل */
export function buildOfficialRegisterHtml(data){
  const prep = prepare({ ...data, rules: (data.settings && data.settings.rules) || {} });
  const kind = kindOf(data.cls.stage || data.settings.stage);
  const groups = [];
  for (let g = 0; g < 5; g++) groups.push({ from: g * 4 + 1, to: Math.min(g * 4 + 4, prep.perTerm) });
  const total = kind === 'prep' ? 14 : 13;
  const pages = [];
  let n = 1;

  if (kind === 'prep'){
    pages.push(coverPrep({ ...data, prep }));
    pages.push(openRecordPrep({ ...data, prep, n: ++n, total }));
    for (const g of groups){
      const isLast = g.from === groups[groups.length - 1].from;
      pages.push(absenceSheet({ ...data, prep, group: g, n: ++n, total, isLast, kind }));
      pages.push(isLast
        ? prepFinalGradeSheet({ ...data, prep, group: g, n: ++n, total, kind })
        : gradeSheet({ ...data, prep, group: g, n: ++n, total, isLast: false, kind }));
    }
    pages.push(dailyLogPage({ ...data, prep, n: ++n, total, kind }));
    pages.push(closeRecord({ ...data, prep, n: ++n, total, kind }));
  } else {
    pages.push(coverPrimary({ ...data, prep }));
    for (const g of groups){
      pages.push(gradeSheet({ ...data, prep, group: g, n: ++n, total, isLast: g.from === groups[groups.length - 1].from, kind }));
    }
    for (const g of groups){
      pages.push(absenceSheet({ ...data, prep, group: g, n: ++n, total, isLast: g.from === groups[groups.length - 1].from, kind }));
    }
    pages.push(dailyLogPage({ ...data, prep, n: ++n, total, kind }));
    pages.push(closeRecord({ ...data, prep, n: ++n, total, kind }));
  }
  return `<div class="rg-doc">${pages.join('')}</div>`;
}

export function registerPageCount(stage){
  return kindOf(stage) === 'prep' ? 14 : 13;
}

export const REGISTER_CSS = `
.rg-doc{background:#fff;color:#111;font-family:'Noto Sans Arabic','Noto Kufi Arabic',sans-serif}
.rg-page{width:210mm;min-height:297mm;padding:8mm 6mm 6mm;box-sizing:border-box;background:#fff;color:#111;page-break-after:always;display:flex;flex-direction:column;overflow:hidden}
.rg-page:last-child{page-break-after:auto}
.rg-ph{display:flex;justify-content:space-between;align-items:flex-start;gap:4mm;margin-bottom:2mm}
.rg-ph-side{font-size:8pt;line-height:1.7;min-width:42mm}
.rg-ph-side span{color:#222}
.rg-ph-side b{font-weight:400;border-bottom:.4pt dotted #555;min-width:26mm;display:inline-block}
.rg-ph-left{text-align:left}
.rg-ph-mid{text-align:center;flex:1}
.rg-ptitle{font-size:14pt;font-weight:700;margin:0 0 1mm}
.rg-psub{font-size:8pt;color:#222}
.rg-ph-top{display:block;text-align:right;margin-bottom:4mm}
.rg-open-title{text-align:center;font-size:12.5pt;font-weight:700;border:1pt solid #222;border-radius:2mm;padding:2mm 3mm;margin:0 0 6mm}
.rg-t{width:100%;border-collapse:collapse;table-layout:fixed}
.rg-t th,.rg-t td{border:.6pt solid #222;font-size:6.4pt;padding:0 1px;height:4.4mm;text-align:center;overflow:hidden;line-height:1.1}
.rg-t thead th{background:#f3f3f3;font-weight:700}
.rg-grade thead th{font-size:5.8pt}
.rg-att thead th{font-size:5.4pt}
.rg-no{width:5mm}
.rg-nm{width:26mm;text-align:right;padding-inline-start:1mm!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rg-nm-sm{font-size:5.4pt}
.rg-nm-xs{font-size:4.7pt}
.rg-c{font-size:5.4pt}
.rg-mx{font-size:5.6pt;font-weight:400;background:#fafafa}
.rg-sum{background:#f7f7f7;font-weight:700}
.rg-vcol{width:11mm;font-size:5.2pt;line-height:1.15}
.rg-day{font-size:5pt}
.rg-daily th,.rg-daily td{font-size:8pt;height:6mm}
.rg-d-date{width:22mm}
.rg-d-cnt{width:12mm}
.rg-nm-list{text-align:right;padding-inline:1.5mm!important;font-size:7.5pt}
.rg-empty{text-align:center;font-size:9pt;color:#333;height:12mm}
.rg-body{font-size:10pt;line-height:2;margin:0 0 4mm}
.rg-body-center{text-align:center}
.rg-committee{margin:6mm 0}
.rg-committee th,.rg-committee td{font-size:9pt;height:9mm}
.rg-cover{align-items:center;text-align:center;justify-content:flex-start;padding-top:14mm}
.rg-cov-h{font-size:11pt;margin-bottom:3mm;min-width:120mm}
.rg-cov-h b{font-weight:400;border-bottom:.5pt dotted #333;display:inline-block;min-width:70mm}
.rg-cov-title{font-size:30pt;font-weight:700;margin:22mm 0 4mm;letter-spacing:.5pt}
.rg-cov-stage{font-size:15pt;margin-bottom:6mm}
.rg-cov-year{font-size:13pt;margin:10mm 0}
.rg-cov-t{border-collapse:collapse;width:120mm;margin:8mm auto 0}
.rg-cov-t th,.rg-cov-t td{border:.8pt solid #222;padding:2mm 3mm;font-size:11pt;text-align:right}
.rg-cov-t th{background:#f6f6f6;width:42mm;font-weight:700}
.rg-cov-t td{width:78mm}
.rg-cov-t-prep{width:110mm;margin:6mm auto}
.rg-cov-t-prep th{width:40mm;text-align:right;padding-inline-start:3mm}
.rg-cov-t-prep td{text-align:right;padding-inline-start:3mm}
.rg-cov-mgr{font-size:11pt;margin-top:12mm}
.rg-pfoot{margin-top:auto;padding-top:3mm}
.rg-pf-sig{display:flex;justify-content:space-between;font-size:8pt;margin-bottom:2mm}
.rg-sig-4{justify-content:space-around;margin-top:10mm}
.rg-pf-num{font-size:7pt;color:#333;text-align:left}
.sheet-preview .rg-doc{zoom:.42}
.sheet-preview .rg-page{page-break-after:auto;margin:0 auto 6mm;box-shadow:0 1px 6px rgba(0,0,0,.12)}
@supports not (zoom:1){ .sheet-preview .rg-doc{transform:scale(.42);transform-origin:top right} }
@media print{ @page{size:A4 portrait;margin:0} .rg-doc{background:#fff;zoom:1 !important} .rg-page{box-shadow:none} }
`;
