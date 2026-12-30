// register-official.js — سجل الوزارة الرسمي ١٢ صفحة (غلاف، محضر فتح سجل، غياب+درجات لكل ٤ أسابيع، إجمالي الغياب، الورقة النهائية)
import { planFor, weekGroups } from './defaults.js';
import { sortStudents } from './calc.js';
import { escapeHtml, fmt, fmtDate } from './util.js';

const AR = ['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
const ar = n => String(n).replace(/[0-9]/g, d => AR[+d]);
const V = v => (v === null || v === undefined || String(v).trim() === '') ? '' : escapeHtml(String(v));
/** صياغة الوزارة على الغلاف: «الابتدائية» / «الإعدادية» / «الثانوية» */
function stageWord(st){
  const t = String(st || '').trim();
  if (t === 'ابتدائي') return 'الابتدائية';
  if (t === 'إعدادي') return 'الإعدادية';
  if (t === 'ثانوي') return 'الثانوية';
  return t;
}

function head(settings){
  return `<div class="rg-head">
    <div class="rg-col"><span>إدارة</span><b>${V(settings.administration) || '…………………'}</b></div>
    <div class="rg-col"><span>مدرسة</span><b>${V(String(settings.school || '').replace(/^\s*مدرسة\s+/, '')) || '…………………'}</b></div>
    <div class="rg-col"><span>مديرية التربية والتعليم بـ</span><b>${V(settings.directorate) || '…………………'}</b></div>
  </div>`;
}
function stackHead(settings){
  // مطابق للورقة الرسمية: تلات لافتات متراكبة فوق يمين — التربية / ادارة / مدرسة — والقيمة جنب كل واحدة
  const sch = V(String(settings.school || '').replace(/^\s*مدرسة\s+/, ''));
  return `<div class="rg-stack">
    <div class="rg-hl"><span>التربية</span><b>${V(settings.directorate) || '…………………'}</b></div>
    <div class="rg-hl"><span>ادارة</span><b>${V(settings.administration) || '…………………'}</b></div>
    <div class="rg-hl"><span>مدرسة</span><b>${sch || '…………………'}</b></div>
  </div>`;
}

const sig = () => `<div class="rg-sig"><span>معلم المادة</span><span>موجه المادة</span><span>مدير المدرسة</span></div>`;

/** بيانات الطلاب وأعمدتهم جاهزة للرسم */
function prepare({ cls, students, assessments, grades, attendance }){
  const plan = planFor(cls.stage);
  const sts = sortStudents(students || []);
  const byWeek = new Map();
  const comps = plan.comps || [];
  for (const a of assessments || []){
    if (!a.week) continue;
    const w = Number(a.week);
    if (!byWeek.has(w)) byWeek.set(w, new Map());
    byWeek.get(w).set(a.comp || 'w', a);
  }
  const exams = (assessments || []).filter(a => a.kind === 'اختبار').sort((x, y) => String(x.id).localeCompare(String(y.id)));
  const att = (attendance || []).filter(r => r.date);
  const weekDates = new Map();
  for (const a of assessments || []){ if (a.week && a.date && !weekDates.has(Number(a.week))) weekDates.set(Number(a.week), a.date); }
  const val = (sid, aid) => { const m = (grades && grades.get) ? grades.get(sid) : null; if (!m || !m.has(aid)) return null; const v = Number(m.get(aid)); return Number.isFinite(v) ? v : null; };
  return { plan, sts, byWeek, comps, exams, att, weekDates, val };
}

function attendanceSheet({ cls, settings, prep, group, withTotals }){
  const { sts, att, weekDates } = prep;
  const weeks = [];
  for (let w = group.from; w <= group.to; w++){
    const d = weekDates.get(w);
    const days = d ? att.filter(r => {
      const dd = new Date(r.date + 'T00:00:00');
      const wd = new Date(d + 'T00:00:00');
      return dd >= wd && dd < new Date(wd.getTime() + 7 * 86400000);
    }) : [];
    const dates = [...new Set(days.map(r => r.date))].sort().slice(0, 8);
    weeks.push({ w, d, dates });
  }
  const status = (sid, date) => { const r = att.find(x => x.studentId === sid && x.date === date); return r ? r.status : null; };
  const totalOf = (sid, kind) => att.filter(r => r.studentId === sid && r.status === kind).length;
  return `<section class="rg-page">
    ${stackHead(settings)}
    <h2 class="rg-title">سجل رصد غياب فصل</h2>
    <table class="rg-table rg-att">
      <thead>
        <tr>
          <th class="rg-no" rowspan="2">م</th>
          <th class="rg-nm" rowspan="2">الاسم</th>
          ${weeks.map(wk => `<th colspan="${Math.max(wk.dates.length, 1)}">الأسبوع ${ar(wk.w)}${wk.d ? ' — ' + ar(new Date(wk.d + 'T00:00:00').getDate()) + '/' + ar(new Date(wk.d + 'T00:00:00').getMonth() + 1) : ''}</th>`).join('')}
          ${withTotals ? `<th colspan="3">إجمالي الغياب</th>` : ''}
        </tr>
        <tr>
          ${weeks.map(wk => wk.dates.length ? wk.dates.map(dt => `<th class="rg-d">${ar(new Date(dt + 'T00:00:00').getDate())}</th>`).join('') : `<th class="rg-d">—</th>`).join('')}
          ${withTotals ? `<th class="rg-d">بعذر</th><th class="rg-d">بدون عذر</th><th class="rg-d">الإجمالي</th>` : ''}
        </tr>
      </thead>
      <tbody>
        ${sts.map((st, i) => `<tr>
          <td class="rg-no">${ar(i + 1)}</td>
          <td class="rg-nm">${V(st.name)}</td>
          ${weeks.map(wk => wk.dates.length ? wk.dates.map(dt => { const s = status(st.id, dt); return `<td>${s === 'absent' ? 'غ' : s === 'excused' ? 'ب' : s === 'present' ? '✓' : ''}</td>`; }).join('') : `<td></td>`).join('')}
          ${withTotals ? (()=>{ const ex = totalOf(st.id, 'excused'), ab = totalOf(st.id, 'absent'); return (ex + ab) === 0 ? '<td></td><td></td><td></td>' : `<td>${ar(ex)}</td><td>${ar(ab)}</td><td>${ar(ex + ab)}</td>`; })() : ''}
        </tr>`).join('')}
      </tbody>
    </table>
    <div class="rg-foot">${V(cls.name)} · ${V(cls.subject)} · ${V(cls.grade)}</div>
  </section>`;
}

function gradesSheet({ cls, settings, prep, group }){
  const { sts, byWeek, comps, val, weekDates } = prep;
  const weeks = [];
  for (let w = group.from; w <= group.to; w++) weeks.push({ w, cols: comps.map(c => ({ c, a: (byWeek.get(w) || new Map()).get(c.key) })) });
  const rowTotal = (sid, wk) => {
    let any = false, sum = 0;
    for (const { a } of wk.cols){ if (!a) continue; const v = val(sid, a.id); if (v !== null){ any = true; sum += v; } }
    return any ? sum : null;
  };
  return `<section class="rg-page">
    ${stackHead(settings)}
    <h2 class="rg-title">سجل رصد درجات فصل</h2>
    <table class="rg-table rg-gr">
      <thead>
        <tr>
          <th class="rg-no" rowspan="3">م</th>
          <th class="rg-nm" rowspan="3">الاسم</th>
          ${weeks.map(wk => `<th colspan="${comps.length + 1}">الأسبوع ${ar(wk.w)} ${weekDates.get(wk.w) ? '— ' + ar(new Date(weekDates.get(wk.w) + 'T00:00:00').getDate()) + '/' + ar(new Date(weekDates.get(wk.w) + 'T00:00:00').getMonth() + 1) : ''}</th>`).join('')}
        </tr>
        <tr>
          ${weeks.map(() => comps.map(c => `<th class="rg-c">${V(c.title)}</th>`).join('') + `<th class="rg-c rg-sum">المجموع</th>`).join('')}
        </tr>
        <tr>
          ${weeks.map(() => comps.map(c => `<th class="rg-d">${ar(c.max)}</th>`).join('') + `<th class="rg-d rg-sum">${ar(prep.plan.weekMax)}</th>`).join('')}
        </tr>
      </thead>
      <tbody>
        ${sts.map((st, i) => `<tr>
          <td class="rg-no">${ar(i + 1)}</td>
          <td class="rg-nm">${V(st.name)}</td>
          ${weeks.map(wk => wk.cols.map(({ a }) => `<td>${a && val(st.id, a.id) !== null ? ar(fmt(val(st.id, a.id))) : ''}</td>`).join('') + `<td class="rg-sum">${rowTotal(st.id, wk) === null ? '' : ar(fmt(rowTotal(st.id, wk)))}</td>`).join('')}
        </tr>`).join('')}
      </tbody>
    </table>
    <div class="rg-foot">${V(cls.name)} · ${V(cls.subject)} · ${V(cls.grade)}</div>
  </section>`;
}

function finalSheet({ cls, settings, prep }){
  const { sts, byWeek, comps, val, exams, plan, att } = prep;
  const weeksList = [];
  for (let w = 1; w <= plan.perTerm; w++) weeksList.push(w);
  const compAvg = (sid, key) => {
    let sum = 0, n = 0;
    for (const w of weeksList){ const a = (byWeek.get(w) || new Map()).get(key); if (a){ const v = val(sid, a.id); if (v !== null){ sum += v; n++; } } }
    return n ? sum / n : null;
  };
  const examVal = (sid, i) => exams[i] ? val(sid, exams[i].id) : null;
  const examSum = sid => { const a = examVal(sid, 0), b = examVal(sid, 1); return (a === null && b === null) ? null : (a || 0) + (b || 0); };
  const absDays = sid => att.filter(r => r.studentId === sid && (r.status === 'absent' || r.status === 'excused')).length;
  return `<section class="rg-page">
    ${stackHead(settings)}
    <h2 class="rg-title">سجل رصد درجات فصل</h2>
    <table class="rg-table rg-gr">
      <thead>
        <tr>
          <th class="rg-no" rowspan="3">م</th>
          <th class="rg-nm" rowspan="3">الاسم</th>
          ${[plan.perTerm - 3, plan.perTerm - 2].map(w => `<th colspan="${comps.length + 1}">الأسبوع ${ar(w)}</th>`).join('')}
          <th colspan="${comps.length + 1}">متوسط الفصل الدراسي الأول</th>
          <th colspan="3">الاختبارات</th>
          <th rowspan="3" class="rg-final">الدرجة النهائية<br><span class="rg-d">${ar(plan.finalMax || 0)}</span></th>
          <th rowspan="3" class="rg-days">عدد أيام التغيب</th>
        </tr>
        <tr>
          ${[plan.perTerm - 3, plan.perTerm - 2].map(() => comps.map(c => `<th class="rg-c">${V(c.title)}</th>`).join('') + `<th class="rg-c rg-sum">المجموع</th>`).join('')}
          ${comps.map(c => `<th class="rg-c">${V(c.title)}</th>`).join('')}<th class="rg-c rg-sum">المجموع</th>
          <th class="rg-c">الأول</th><th class="rg-c">الثاني</th><th class="rg-c rg-sum">مجموع الاختبارات</th>
        </tr>
        <tr>
          ${[plan.perTerm - 3, plan.perTerm - 2].map(() => comps.map(c => `<th class="rg-d">${ar(c.max)}</th>`).join('') + `<th class="rg-d rg-sum">${ar(plan.weekMax)}</th>`).join('')}
          ${comps.map(c => `<th class="rg-d">${ar(c.max)}</th>`).join('')}<th class="rg-d rg-sum">${ar(plan.weekMax)}</th>
          <th class="rg-d">${ar(exams[0] ? exams[0].max : 15)}</th><th class="rg-d">${ar(exams[1] ? exams[1].max : 15)}</th><th class="rg-d rg-sum">${ar(plan.examTotalMax || 0)}</th>
        </tr>
      </thead>
      <tbody>
        ${sts.map((st, i) => {
          const parts = comps.map(c => compAvg(st.id, c.key));
          const tot = parts.every(p => p === null) ? null : parts.reduce((s, p) => s + (p || 0), 0);
          const wkCell = (w) => {
            const cols = comps.map(c => (byWeek.get(w) || new Map()).get(c.key));
            let any = false, sum = 0;
            const cells = cols.map(a => { const v = a ? val(st.id, a.id) : null; if (v !== null){ any = true; sum += v; } return `<td>${v === null ? '' : ar(fmt(v))}</td>`; }).join('');
            return cells + `<td class="rg-sum">${any ? ar(fmt(sum)) : ''}</td>`;
          };
          return `<tr>
            <td class="rg-no">${ar(i + 1)}</td>
            <td class="rg-nm">${V(st.name)}</td>
            ${wkCell(plan.perTerm - 3)}${wkCell(plan.perTerm - 2)}
            ${parts.map(p => `<td>${p === null ? '' : ar(fmt(Math.round(p * 10) / 10))}</td>`).join('')}
            <td class="rg-sum">${tot === null ? '' : ar(fmt(Math.round(tot * 10) / 10))}</td>
            <td>${examVal(st.id, 0) === null ? '' : ar(fmt(examVal(st.id, 0)))}</td>
            <td>${examVal(st.id, 1) === null ? '' : ar(fmt(examVal(st.id, 1)))}</td>
            <td class="rg-sum">${examSum(st.id) === null ? '' : ar(fmt(examSum(st.id)))}</td>
            <td class="rg-final"></td>
            <td>${ar(absDays(st.id) || 0)}</td>
          </tr>`;
        }).join('')}
      </tbody>
    </table>
  </section>`;
}

function coverPage({ cls, settings, plan }){
  return `<section class="rg-page rg-cover">
    <div class="rg-top">مديرية التربية والتعليم بـ ${V(settings.directorate) || '…………………'} · إدارة ${V(settings.administration) || '…………………'} · مدرسة ${V(String(settings.school || '').replace(/^\s*مدرسة\s+/, '')) || '…………………'}</div>
    <h1>سجل رصد درجات<br>للمرحلة ${stageWord(cls.stage || settings.stage)}</h1>
    <table class="rg-cover-tbl">
      <tr><th>اسم المعلم</th><td>${V(settings.teacher) || V(cls.teacher)}</td></tr>
      <tr><th>المادة</th><td>${V(cls.subject) || V(settings.subject)}</td></tr>
      <tr><th>الصف</th><td>${V(cls.grade)}</td></tr>
      <tr><th>الفصل</th><td>${V(cls.name)}</td></tr>
    </table>
    <p class="rg-year">للعام الدراسي ${V(settings.year) || '…………'}</p>
  </section>`;
}

function openRecordPage({ cls, settings }){
  // مطابق للورقة الرسمية: مفيش هيدر فوق العنوان، التاريخ بيتكتب بالإيد، واللجنة ٤ وظائف
  const y = String(settings.year || '').match(/\d{4}/);
  const startYear = y ? y[0] : '…………';
  return `<section class="rg-page">
    <h2 class="rg-title">محضر فتح سجل</h2>
    <p class="rg-body">إنه في يوم …………… الموافق ……… / ……… / ${ar(startYear)}م وبمعرفة اللجنة المشكلة لهذا الغرض تم اعتماد السجل العام الدراسي ${V(settings.year) || '…………'}م، وذلك بعد التأكد من صلاحيته وجاهزيته للعمل به من تاريخه.</p>
    <p class="rg-body">والذي يبدأ العمل به من (١) وينتهي العمل به عند س ( ) وقد تم ترقيمه وختمه بخاتم المدرسة.</p>
    <table class="rg-table rg-committee">
      <thead>
        <tr><th colspan="4" style="text-align:center;font-weight:700">أعضاء اللجنة</th></tr>
        <tr><th class="rg-no">م</th><th>الاسم</th><th>الوظيفة</th><th>التوقيع</th></tr>
      </thead>
      <tbody>${[1, 2, 3].map(i => `<tr><td class="rg-no">${ar(i)}-</td><td></td><td></td><td></td></tr>`).join('')}</tbody>
    </table>
    <div class="rg-sig"><span>معلم المادة</span><span>موجه المادة</span><span>وكيل المدرسة</span><span>مدير المدرسة</span></div>
  </section>`;
}

/** السجل الرسمي كامل: ١٢ صفحة */
export function buildOfficialRegisterHtml(data){
  const prep = prepare(data);
  const { plan } = prep;
  if (!plan.official) return null;
  const groups = weekGroups(data.cls.stage);
  const pages = [coverPage({ ...data, plan }), openRecordPage(data)];
  for (const g of groups){
    if (g.n < 5){
      pages.push(attendanceSheet({ ...data, prep, group: g }));
      pages.push(gradesSheet({ ...data, prep, group: g }));
    } else {
      pages.push(attendanceSheet({ ...data, prep, group: g, withTotals: true }));
      pages.push(finalSheet({ ...data, prep }));
    }
  }
  return `<div class="rg-doc">${pages.join('')}</div>`;
}

export const REGISTER_CSS = `
.rg-doc{background:#fff;color:#111;font-family:'Noto Naskh Arabic','Noto Sans Arabic',serif}
.rg-page{width:210mm;min-height:297mm;padding:10mm 8mm;box-sizing:border-box;background:#fff;color:#111;page-break-after:always;display:flex;flex-direction:column}
.rg-page:last-child{page-break-after:auto}
.rg-head{display:flex;justify-content:space-between;font-size:9pt;margin-bottom:2mm}
.rg-head span{color:#555;margin-inline-end:2mm}
.rg-top{text-align:center;font-size:10pt;margin-bottom:4mm}
.rg-title{text-align:center;font-size:15pt;font-weight:700;margin:0 0 3mm}
.rg-cover{justify-content:center;align-items:center;text-align:center}
.rg-cover h1{font-size:26pt;line-height:1.5;margin:10mm 0}
.rg-cover-tbl{border-collapse:collapse;width:120mm;margin:0 auto}
.rg-cover-tbl th,.rg-cover-tbl td{border:1px solid #333;padding:3mm;font-size:11pt}
.rg-cover-tbl th{background:#f2f2f2;width:40mm}
.rg-year{font-size:13pt;margin-top:10mm}
.rg-table{width:100%;border-collapse:collapse;table-layout:fixed}
.rg-table th,.rg-table td{border:1px solid #333;font-size:7pt;padding:0 1px;height:4.6mm;text-align:center;overflow:hidden}
.rg-table thead th{background:#f4f4f4;font-weight:700;font-size:6.2pt;line-height:1.15}
.rg-no{width:6mm}
.rg-nm{width:34mm;text-align:right;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding-inline-start:1.5mm!important}
.rg-d{font-size:6pt;font-weight:400;color:#333}
.rg-c{font-size:5.8pt}
.rg-sum{background:#fafafa;font-weight:700}
.rg-final{width:12mm;font-size:6pt}
.rg-days{width:10mm;font-size:5.6pt}
.rg-body{font-size:10pt;line-height:2;margin:0 0 4mm}
.rg-committee td{height:10mm}
.rg-stack{display:flex;flex-direction:column;align-items:flex-start;gap:1.2mm;font-size:9pt;line-height:1.5}
.rg-stack .rg-hl{display:flex;gap:2mm;align-items:baseline}
.rg-stack .rg-hl span{font-weight:700;min-width:16mm}
.rg-stack .rg-hl b{font-weight:400;border-bottom:.4pt solid #333;min-width:52mm;padding:0 1mm}
.rg-sig{display:flex;justify-content:space-between;margin-top:6mm;font-size:9pt}
.rg-note{font-size:8pt;color:#444;margin-top:2mm}
.rg-foot{margin-top:auto;font-size:7.5pt;color:#666;text-align:center;padding-top:3mm}
/* على الشاشة: المعاينة بتتصغّر لجوه الشاشة، والطباعة بتفضل A4 كامل */
.sheet-preview .rg-doc{zoom:.42}
.sheet-preview .rg-page{page-break-after:auto; margin:0 auto 6mm; box-shadow:0 1px 6px rgba(0,0,0,.12)}
@supports not (zoom:1){ .sheet-preview .rg-doc{transform:scale(.42); transform-origin:top right} }
@media print{ @page{size:A4 portrait;margin:0} .rg-doc{background:#fff; zoom:1 !important} .rg-page{box-shadow:none} }
`;
