// export.js — تصدير إكسل بمعادلات حقيقية (SUM / AVERAGE / COUNTIF / IF / MAX / MIN)
import { buildWorkbook, STYLE, colName } from './xlsx.js?v=197';
import { computeRows, sortStudents, sortAssessments, absenceCounts, ATT_STATUS } from './calc.js?v=197';
import { fileStamp } from './util.js?v=197';

function titleRow(text, span){
  const row = [{ v: text, s: STYLE.title }];
  for (let i = 1; i < span; i++) row.push({ v: '', s: STYLE.title });
  row.__merge = span;
  return row;
}

export function buildClassWorkbook({ cls, students, assessments, grades, attendance, settings, order, absent }){
  // ترتيب الكنترول: بأرقام الجلوس تصاعديًا، واللي من غير رقم في الآخر، وبعدها بالاسم
  const withSeat = order === 'control';
  const sts = withSeat
    ? [...students].sort((a, b) => {
        const sa = Number(a.seat) > 0 ? Number(a.seat) : Infinity;
        const sb = Number(b.seat) > 0 ? Number(b.seat) : Infinity;
        return sa - sb || a.name.localeCompare(b.name, 'ar');
      })
    : sortStudents(students);
  const ass = sortAssessments(assessments);
  const rows = computeRows(sts, ass, grades, { passGrade: Number(settings.passGrade) || 50, weights: settings.weights });
  const W = settings.weights || {};
  const wOn = !!W.on && (Number(W.coursework) + Number(W.exam)) > 0;
  const absMap = absenceCounts(attendance, cls?.legacyAbs);

  // ===== ورقة الدرجات =====
  const nAss = ass.length;
  const firstAssCol = withSeat ? 4 : 3;        // C (أو D لو فيه رقم جلوس)
  const lastAssCol = firstAssCol + nAss - 1;
  const sumCol = lastAssCol + 1;
  const avgCol = sumCol + 1;
  const pctCol = avgCol + 1;
  const gradeCol = pctCol + 1;
  const absCol = gradeCol + 1;
  const span = absCol;

  const gRows = [];
  gRows.push(titleRow(`سجل درجات — ${cls.name}`, span));
  gRows.push([{ v: `المادة: ${settings.subject || '—'}${settings.subjectCode ? ' (' + settings.subjectCode + ')' : ''}`, s: STYLE.note }, { v: `المعلم: ${settings.teacher || '—'}`, s: STYLE.note }, { v: `الترم: ${settings.term || '—'}`, s: STYLE.note }]);

  // صف الحد الأقصى لكل عمود (تستخدمه المعادلات)
  const maxRowIdx = gRows.length + 1;          // رقم الصف في الشيت (1-based)
  const maxRow = [{ v: 'الحد الأقصى', s: STYLE.total }, { v: '', s: STYLE.total }];
  if (withSeat) maxRow.push({ v: '', s: STYLE.total });
  for (let i = 0; i < nAss; i++) maxRow.push({ v: ass[i].max, s: STYLE.total });
  maxRow.push({ v: '', s: STYLE.total }, { v: '', s: STYLE.total }, { v: '', s: STYLE.total }, { v: '', s: STYLE.total }, { v: '', s: STYLE.total });
  gRows.push(maxRow);

  const header = [{ v: 'م', s: STYLE.header }, { v: 'اسم الطالب', s: STYLE.header }];
  if (withSeat) header.push({ v: 'رقم الجلوس', s: STYLE.header });
  for (const a of ass) header.push({ v: `${a.title}\n(من ${a.max})`, s: STYLE.header });
  header.push({ v: 'المجموع', s: STYLE.header }, { v: 'المتوسط', s: STYLE.header }, { v: 'النسبة', s: STYLE.header }, { v: 'التقدير', s: STYLE.header }, { v: 'أيام الغياب', s: STYLE.header });
  gRows.push(header);
  const headRowIdx = gRows.length;             // رقم صف الهيدر
  if (wOn){
    const note = [{ v: `النسبة = أعمال السنة ${Number(W.coursework) || 0}% + امتحان الشهر ${Number(W.exam) || 0}%`, s: STYLE.note }];
    for (let i = 1; i < span; i++) note.push({ v: '', s: STYLE.note });
    note.__merge = span;
    gRows.push(note);
  }

  rows.forEach((r, i) => {
    const excelRow = gRows.length + 1;
    const row = [{ v: i + 1, s: STYLE.center }, { v: r.student.name, s: STYLE.text }];
    if (withSeat) row.push({ v: Number(r.student.seat) > 0 ? Number(r.student.seat) : '', s: STYLE.center });
    for (let c = 0; c < nAss; c++) {
      const cell = r.cells[c];
      const isAbs = absent && absent.get && absent.get(r.student.id) && absent.get(r.student.id).has(cell.aid);
      // «غائب» نص في الإكسل: SUM بتتجاهل النص فالمجاميع بتفضل صح
      row.push(isAbs ? { v: 'غائب', s: STYLE.num } : (cell.value === null ? { v: '', s: STYLE.num } : { v: cell.value, s: STYLE.num }));
    }
    const rng = nAss ? `${colName(firstAssCol)}${excelRow}:${colName(lastAssCol)}${excelRow}` : null;
    const maxRng = nAss ? `${colName(firstAssCol)}$${maxRowIdx}:${colName(lastAssCol)}$${maxRowIdx}` : null;
    row.push({ f: nAss ? `SUM(${rng})` : '0', v: r.sum, s: STYLE.total });
    row.push({ f: nAss ? `IF(COUNT(${rng})=0,"",AVERAGE(${rng}))` : '""', v: r.average ?? '', s: STYLE.num });
    let pctFormula = nAss ? `IF(SUM(${maxRng})=0,"",SUM(${rng})/SUM(${maxRng}))` : '""';
    if (wOn && nAss){
      const cwCols = [], exCols = [];
      ass.forEach((a, idx) => (String(a.kind || '') === 'شهري' ? exCols : cwCols).push(firstAssCol + idx));
      const cellsOf = cols => cols.map(c => `${colName(c)}${excelRow}`).join(',');
      const maxesOf = cols => cols.map(c => `${colName(c)}$${maxRowIdx}`).join(',');
      const cwP = `SUM(${cellsOf(cwCols)})/SUM(${maxesOf(cwCols)})`;
      const exP = `SUM(${cellsOf(exCols)})/SUM(${maxesOf(exCols)})`;
      const cwW = (Number(W.coursework) || 0) / 100, exW = (Number(W.exam) || 0) / 100;
      if (cwCols.length && exCols.length){
        pctFormula = `IF(SUM(${maxesOf(cwCols)})=0,${exP},IF(SUM(${maxesOf(exCols)})=0,${cwP},${cwP}*${cwW}+${exP}*${exW}))`;
      } else if (cwCols.length){
        pctFormula = `IF(SUM(${maxesOf(cwCols)})=0,"",${cwP})`;
      } else {
        pctFormula = `IF(SUM(${maxesOf(exCols)})=0,"",${exP})`;
      }
    }
    row.push({ f: pctFormula, v: r.percent ? r.percent / 100 : '', s: STYLE.pct });
    row.push({ f: `IF(${colName(pctCol)}${excelRow}="","",IF(${colName(pctCol)}${excelRow}>=0.9,"ممتاز",IF(${colName(pctCol)}${excelRow}>=0.8,"جيد جدًا",IF(${colName(pctCol)}${excelRow}>=0.65,"جيد",IF(${colName(pctCol)}${excelRow}>=${(Number(settings.passGrade) || 50) / 100},"مقبول","ضعيف")))))`, v: r.grade, s: STYLE.center });
    row.push({ v: absMap.get(r.student.id) || 0, s: STYLE.num });
    gRows.push(row);
  });

  // صف الإحصاء في آخر الجدول بمعادلات
  if (rows.length) {
    const firstStuRow = headRowIdx + (wOn ? 2 : 1);   // لو فيه سطر أوزان تحت الترويسة
    const lastStuRow = gRows.length;
    const stat = [{ v: 'متوسط الفصل', s: STYLE.total }, { v: '', s: STYLE.total }];
    if (withSeat) stat.push({ v: '', s: STYLE.total });
    for (let c = 0; c < nAss; c++) {
      const L = colName(firstAssCol + c);
      stat.push({ f: `IF(COUNT(${L}${firstStuRow}:${L}${lastStuRow})=0,"",AVERAGE(${L}${firstStuRow}:${L}${lastStuRow}))`, s: STYLE.num });
    }
    stat.push({ f: `SUM(${colName(sumCol)}${firstStuRow}:${colName(sumCol)}${lastStuRow})`, s: STYLE.total });
    stat.push({ f: `IF(COUNT(${colName(avgCol)}${firstStuRow}:${colName(avgCol)}${lastStuRow})=0,"",AVERAGE(${colName(avgCol)}${firstStuRow}:${colName(avgCol)}${lastStuRow}))`, s: STYLE.num });
    stat.push({ f: `IF(COUNT(${colName(pctCol)}${firstStuRow}:${colName(pctCol)}${lastStuRow})=0,"",AVERAGE(${colName(pctCol)}${firstStuRow}:${colName(pctCol)}${lastStuRow}))`, s: STYLE.pct });
    stat.push({ v: '', s: STYLE.total });
    stat.push({ f: `SUM(${colName(absCol)}${firstStuRow}:${colName(absCol)}${lastStuRow})`, s: STYLE.total });
    gRows.push(stat);
  }

  const sheet1 = {
    name: 'الدرجات',
    cols: withSeat ? [6, 30, 11, ...ass.map(() => 11), 10, 10, 9, 11, 10] : [6, 30, ...ass.map(() => 11), 10, 10, 9, 11, 10],
    rows: gRows,
    freezeRows: headRowIdx,
    merges: [`A1:${colName(span)}1`]
  };

  // ===== ورقة الغياب =====
  const dates = [...new Set(attendance.map(a => a.date))].sort();
  const abRows = [];
  abRows.push(titleRow(`غياب وحضور — ${cls.name}`, Math.max(3, dates.length + 4)));
  const abHead = [{ v: 'م', s: STYLE.header }, { v: 'اسم الطالب', s: STYLE.header }];
  if (withSeat) abHead.push({ v: 'رقم الجلوس', s: STYLE.header });
  dates.forEach(d => abHead.push({ v: d.slice(5), s: STYLE.header }));
  abHead.push({ v: 'غياب', s: STYLE.header }, { v: 'تأخير', s: STYLE.header }, { v: 'بعذر', s: STYLE.header });
  abRows.push(abHead);

  const attIndex = new Map();
  attendance.forEach(a => attIndex.set(`${a.studentId}|${a.date}`, a.status));

  sts.forEach((st, i) => {
    const excelRow = abRows.length + 1;
    const row = [{ v: i + 1, s: STYLE.center }, { v: st.name, s: STYLE.text }];
    if (withSeat) row.push({ v: Number(st.seat) > 0 ? Number(st.seat) : '', s: STYLE.center });
    dates.forEach(d => {
      const s = attIndex.get(`${st.id}|${d}`);
      row.push({ v: s ? (s === 'present' ? 'ح' : s === 'absent' ? 'غ' : s === 'late' ? 'م' : 'ع') : '', s: STYLE.center });
    });
    if (dates.length) {
      const attStart = withSeat ? 4 : 3;
      const rng = `${colName(attStart)}${excelRow}:${colName(attStart - 1 + dates.length)}${excelRow}`;
      row.push({ f: `COUNTIF(${rng},"غ")`, s: STYLE.total });
      row.push({ f: `COUNTIF(${rng},"م")`, s: STYLE.center });
      row.push({ f: `COUNTIF(${rng},"ع")`, s: STYLE.center });
    } else {
      row.push({ v: 0, s: STYLE.total }, { v: 0, s: STYLE.center }, { v: 0, s: STYLE.center });
    }
    abRows.push(row);
  });
  abRows.push([{ v: 'الرموز: ح = حاضر، غ = غايب، م = متأخر، ع = بعذر', s: STYLE.note }]);

  const sheet2 = {
    name: 'الغياب',
    cols: withSeat ? [6, 30, 11, ...dates.map(() => 7), 8, 8, 8] : [6, 30, ...dates.map(() => 7), 8, 8, 8],
    rows: abRows,
    freezeRows: 2
  };

  // ===== ورقة الملخص =====
  const totalStudents = sts.length;
  const sRows = [];
  sRows.push(titleRow(`ملخص — ${cls.name}`, 4));
  sRows.push([{ v: 'البند', s: STYLE.header }, { v: 'القيمة', s: STYLE.header }, { v: '', s: STYLE.header }, { v: '', s: STYLE.header }]);
  const firstRowNum = headRowIdx + (wOn ? 2 : 1);
  const ref = (col, extra = '') => `الدرجات!${col}${firstRowNum}:${col}${firstRowNum + Math.max(totalStudents, 1) - 1}${extra}`;
  sRows.push([{ v: 'عدد الطلاب', s: STYLE.text }, { v: totalStudents, s: STYLE.center }]);
  sRows.push([{ v: 'عدد أعمدة الدرجات', s: STYLE.text }, { v: nAss, s: STYLE.center }]);
  sRows.push([{ v: 'مجموع درجات الفصل', s: STYLE.text }, { f: `SUM(${ref(colName(sumCol))})`, s: STYLE.center }]);
  sRows.push([{ v: 'متوسط نسبة الفصل', s: STYLE.text }, { f: `IF(COUNT(${ref(colName(pctCol))})=0,"",AVERAGE(${ref(colName(pctCol))}))`, s: STYLE.pct }]);
  sRows.push([{ v: 'أعلى نسبة', s: STYLE.text }, { f: `IF(COUNT(${ref(colName(pctCol))})=0,"",MAX(${ref(colName(pctCol))}))`, s: STYLE.pct }]);
  sRows.push([{ v: 'أقل نسبة', s: STYLE.text }, { f: `IF(COUNT(${ref(colName(pctCol))})=0,"",MIN(${ref(colName(pctCol))}))`, s: STYLE.pct }]);
  sRows.push([{ v: 'إجمالي أيام الغياب', s: STYLE.text }, { f: `SUM(${ref(colName(absCol))})`, s: STYLE.center }]);
  sRows.push([{ v: `نُسخ في ${fileStamp()}`, s: STYLE.note }]);

  const sheet3 = { name: 'ملخص', cols: [26, 14, 14, 14], rows: sRows };

  return buildWorkbook([sheet1, sheet2, sheet3]);
}

function safeName(s){
  return String(s || '').replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, ' ').trim().slice(0, 60);
}

export function exportClassExcel(args){
  import('./telemetry.js?v=197').then(m => m.track('excel_export')).catch(() => {});
  const blob = buildClassWorkbook(args);
  const tag = args.order === 'control' ? 'كنترول-' : '';
  return { blob, filename: `رصد-برو-${tag}درجات-${safeName(args.cls.name)}-${fileStamp()}.xlsx` };
}
