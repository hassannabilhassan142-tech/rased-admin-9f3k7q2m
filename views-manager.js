// views-manager.js — تقارير المدير (باقة المدرسة S): نظرة عامة على المدرسة + كل فصل + كل معلم + الغياب المجمع + طباعة
import { t, getLang } from './i18n.js';
import { db } from './db.js';
import { state, reloadClasses } from './store.js';
import { computeRows, absenceCounts, gradeLabel } from './calc.js';
import { escapeHtml, toast, fmt, todayISO, fmtDate } from './util.js';
import { printRegister } from './print.js';
import { icon } from './icons.js';

async function collect(){
  const [classes, students, assessments, grades, attendance] = await Promise.all([
    db.all('classes'), db.all('students'), db.all('assessments'), db.all('grades'), db.all('attendance')
  ]);
  const byClass = new Map();
  for (const c of classes){
    const st = students.filter(s => s.classId === c.id);
    const as = assessments.filter(a => a.classId === c.id);
    const g = grades.filter(x => as.some(a => a.id === x.aid));
    const at = attendance.filter(x => x.classId === c.id);
    const rows = computeRows(st, as, g, { passGrade: Number(state.settings.passGrade) || 50 });
    const sums = rows.filter(r => r.count > 0).map(r => r.percent);
    const avg = sums.length ? sums.reduce((a, b) => a + b, 0) / sums.length : 0;
    const sorted = rows.filter(r => r.count > 0).sort((a, b) => b.percent - a.percent);
    const expected = st.length * as.length;
    const entered = g.length;
    const days = [...new Set(at.map(x => x.date))];
    const abs = absenceCounts(at, []);
    let absentTotal = 0;
    for (const n of abs.values()) absentTotal += Number(n) || 0;
    const recorded = at.filter(x => x.status).length;
    const present = at.filter(x => x.status === 'present').length;
    byClass.set(c.id, {
      cls: c, students: st, assessments: as, grades: g, attendance: at,
      avg, best: sorted[0] || null, worst: sorted[sorted.length - 1] || null,
      completion: expected ? Math.round((entered / expected) * 100) : 0,
      days: days.length, absentTotal,
      attendancePct: recorded ? Math.round((present / recorded) * 100) : null,
      lastGradeAt: g.reduce((m, x) => Math.max(m, x.at || 0), 0)
    });
  }
  return { classes, students, byClass };
}

export async function renderManagerView(root){
  await reloadClasses();
  const { classes, students, byClass } = await collect();
  const teacherOf = c => c.teacher || state.settings.teacher || '—';
  const teachers = new Map();
  for (const c of classes){
    const d = byClass.get(c.id);
    const key = teacherOf(c);
    const cur = teachers.get(key) || { name: key, classes: [], students: 0, completion: [], last: 0 };
    cur.classes.push(c.name);
    cur.students += d.students.length;
    cur.completion.push(d.completion);
    cur.last = Math.max(cur.last, d.lastGradeAt);
    teachers.set(key, cur);
  }
  const allAvg = [...byClass.values()].filter(d => d.students.length).map(d => d.avg);
  const schoolAvg = allAvg.length ? allAvg.reduce((a, b) => a + b, 0) / allAvg.length : 0;
  const totalAbsent = [...byClass.values()].reduce((s, d) => s + d.absentTotal, 0);

  root.innerHTML = `
    <div class="appbar">
      <button class="iconbtn" data-nav="#/more" aria-label="رجوع">${icon('chevron', 20)}</button>
      <div class="title">${t('more_manager')}<div class="sub" dir="${getLang() === 'en' ? 'ltr' : 'rtl'}">${getLang() === 'en' ? `${escapeHtml(fmtDate(todayISO()))} · ${escapeHtml(state.settings.school || t('set_school'))}` : `${escapeHtml(state.settings.school || t('set_school'))} · ${escapeHtml(fmtDate(todayISO()))}`}</div></div>
    </div>
    <main>
      <div class="card">
        <h3 style="margin-bottom:10px">نظرة عامة</h3>
        <div class="row between" style="text-align:center">
          <div><div class="tiny muted">الفصول</div><div style="font-family:var(--font-head);font-size:22px">${classes.length}</div></div>
          <div><div class="tiny muted">الطلاب</div><div style="font-family:var(--font-head);font-size:22px">${students.length}</div></div>
          <div><div class="tiny muted">المعلمون</div><div style="font-family:var(--font-head);font-size:22px">${teachers.size}</div></div>
          <div><div class="tiny muted">متوسط المدرسة</div><div style="font-family:var(--font-head);font-size:22px;color:var(--teal-700)">${fmt(Math.round(schoolAvg * 10) / 10)}%</div></div>
        </div>
        <p class="tiny muted" style="margin-top:10px">إجمالي أيام الغياب على مستوى المدرسة: <b>${totalAbsent}</b></p>
      </div>

      <h3 class="section-title">الفصول</h3>
      <div class="list">
        ${classes.map(c => {
          const d = byClass.get(c.id);
          return `<div class="item" style="align-items:flex-start">
            <div class="avatar">${icon('book', 18)}</div>
            <div class="meta">
              <div class="t">${escapeHtml(c.name)} <span class="tiny muted">· ${escapeHtml(teacherOf(c))}</span></div>
              <div class="s">متوسط ${fmt(Math.round(d.avg * 10) / 10)}% · ${d.students.length} طالب · اكتمال الرصد ${d.completion}%</div>
              <div class="s">أعلى: ${d.best ? escapeHtml(d.best.student?.name || '—') + ' (' + fmt(Math.round(d.best.percent)) + '%)' : '—'} · أضعف: ${d.worst ? escapeHtml(d.worst.student?.name || '—') + ' (' + fmt(Math.round(d.worst.percent)) + '%)' : '—'}</div>
              <div class="s">غياب ${d.absentTotal} · حضور ${d.attendancePct === null ? '—' : d.attendancePct + '%'} · أيام مسجلة ${d.days}</div>
            </div>
          </div>`;
        }).join('')}
      </div>

      <h3 class="section-title">المعلمون</h3>
      <div class="list">
        ${[...teachers.values()].map(t => `<div class="item" style="align-items:flex-start">
          <div class="avatar">${icon('users', 18)}</div>
          <div class="meta">
            <div class="t">${escapeHtml(t.name)}</div>
            <div class="s">${escapeHtml(t.classes.join(' · '))} · ${t.students} طالب</div>
            <div class="s">اكتمال الدرجات ${Math.round(t.completion.reduce((a, b) => a + b, 0) / t.completion.length)}% · آخر رصد ${t.last ? escapeHtml(fmtDate(new Date(t.last).toISOString().slice(0, 10))) : 'لسه'}</div>
          </div>
        </div>`).join('')}
      </div>

      <div class="btnrow" style="margin-top:16px">
        <button class="btn primary" id="mgr-print">طباعة / PDF</button>
        <button class="btn" id="mgr-refresh">حدّث الأرقام</button>
      </div>
      <p class="tiny muted" style="margin-top:10px">التقرير بيتحسب من الدرجات والغياب المسجلين على الجهاز. أي فصل لسه مااترصدش بيظهر بـ ٠٪ واكتمال ٠٪.</p>
    </main>`;

  root.querySelector('#mgr-refresh').addEventListener('click', () => renderManagerView(root));
  root.querySelector('#mgr-print').addEventListener('click', () => {
    const html = buildSchoolReport({ classes, byClass, teachers: [...teachers.values()], schoolAvg, totalAbsent, settings: state.settings, teacherOf });
    printRegister(html);
  });
}

export function buildSchoolReport({ classes, byClass, teachers, schoolAvg, totalAbsent, settings, teacherOf }){
  const rows = classes.map(c => {
    const d = byClass.get(c.id);
    return `<tr>
      <td>${escapeHtml(c.name)}</td>
      <td>${escapeHtml(teacherOf(c))}</td>
      <td>${d.students.length}</td>
      <td>${fmt(Math.round(d.avg * 10) / 10)}%</td>
      <td>${d.best ? escapeHtml(d.best.student?.name || d.best.name) : '—'}</td>
      <td>${d.absentTotal}</td>
      <td>${d.attendancePct === null ? '—' : d.attendancePct + '%'}</td>
      <td>${d.completion}%</td>
    </tr>`;
  }).join('');
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
    <style>
      body{font-family:system-ui,Tahoma,sans-serif;padding:24px;color:#16242A}
      h1{font-size:20px;margin:0 0 4px} .meta{color:#5A6B72;font-size:13px;margin-bottom:16px}
      table{width:100%;border-collapse:collapse;font-size:13px}
      th,td{border:1px solid #CBD8DC;padding:6px 8px;text-align:center}
      th{background:#E6F1F3}
      .sum{margin-top:14px;font-size:13px}
      .sig{margin-top:36px;display:flex;justify-content:space-between;font-size:13px}
    </style></head><body>
    <h1>تقرير المدرسة — ${escapeHtml(settings.school || '')}</h1>
    <div class="meta">${escapeHtml(settings.administration || '')} · ${escapeHtml(settings.directorate || '')} · العام ${escapeHtml(settings.year || '')} · تاريخ التقرير: ${escapeHtml(fmtDate(todayISO()))}</div>
    <table>
      <thead><tr><th>الفصل</th><th>المعلم</th><th>الطلاب</th><th>المتوسط</th><th>أعلى طالب</th><th>الغياب</th><th>الحضور</th><th>اكتمال الرصد</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <div class="sum">متوسط المدرسة: <b>${fmt(Math.round(schoolAvg * 10) / 10)}%</b> · إجمالي الغياب: <b>${totalAbsent}</b> · عدد المعلمين: <b>${teachers.length}</b></div>
    <div class="sig"><div>توقيع المدير: ................</div><div>الختم</div></div>
    </body></html>`;
}
