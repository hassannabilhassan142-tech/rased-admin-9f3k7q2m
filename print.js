// print.js — معاينة وطباعة سجل A4 (بدون نقط فاضية، وبدون تقطيع أسماء)
import { computeRows, sortStudents, sortAssessments, absenceCounts } from './calc.js?v=197';
import { escapeHtml, fmt, fmtDate, todayISO } from './util.js?v=197';
import { t, getLang } from './i18n.js?v=197';

/** قيمة نصية معزولة الاتجاه: في الإنجليزي بتتقرا LTR فالأقواس تطلع صح */
const V = (v) => {
  const s = escapeHtml(v === null || v === undefined || String(v).trim() === '' ? '—' : v);
  return getLang() === 'en' ? `<bdi dir="ltr" style="unicode-bidi:isolate">${s}</bdi>` : s;
};

export const REQUIRED_FIELDS = [
  ['directorate', 'المديرية'],
  ['administration', 'الإدارة'],
  ['school', 'المدرسة'],
  ['subject', 'المادة'],
  ['teacher', 'اسم المعلم']
];

/** بيرجع قايمة الحقول الناقصة قبل الطباعة */
export function missingForPrint(settings, cls){
  const missing = REQUIRED_FIELDS.filter(([k]) => !String(settings[k] || '').trim()).map(([, label]) => label);
  if (!String(cls?.name || '').trim()) missing.push('اسم الفصل');
  return missing;
}

/** بيبني صفحات السجل (HTML) — كل صفحة A4 مستقلة */
export function buildRegisterHtml({ cls, students, assessments, grades, attendance, settings, invalidCount = 0, absent = null, shades = null }){
  const sts = sortStudents(students);
  const ass = sortAssessments(assessments);
  const rows = computeRows(sts, ass, grades, { passGrade: Number(settings.passGrade) || 50 });
  const absMap = absenceCounts(attendance, cls?.legacyAbs);
  const totalAbs = rows.reduce((s, r) => s + (absMap.get(r.student.id) || 0), 0);
  const shadeList = shades ? rows.flatMap(r => {
    const m = shades.get(r.student.id);
    if (!m) return [];
    return r.cells.filter(c => m.get(c.aid)).map(c => `${r.student.name} — ${(assessments.find(a => a.id === c.aid) || {}).title || ''} (${m.get(c.aid)})`);
  }) : [];
  const examAbs = absent ? rows.reduce((acc, r) => acc + r.cells.filter(c => absent.get(r.student.id) && absent.get(r.student.id).has(c.aid)).length, 0) : 0;
  const avg = rows.filter(r => r.count).length
    ? rows.filter(r => r.count).reduce((s, r) => s + r.percent, 0) / rows.filter(r => r.count).length
    : null;

  const perPage = ass.length > 14 ? 14 : ass.length > 8 ? 18 : 22;
  const pages = [];
  for (let i = 0; i < Math.max(rows.length, 1); i += perPage) pages.push(rows.slice(i, i + perPage));

  const head = `
    <div class="reg-head">
      <div class="l1">${V(settings.directorate)}</div>
      <div class="l2">${V(settings.administration)} &nbsp;—&nbsp; ${V(settings.school)}</div>
      <div class="title">${t('reg_title')}</div>
      <div class="l2">${V(settings.term)} — ${t('reg_year')} ${V(settings.year)}</div>
    </div>
    <div class="reg-meta">
      <div><b>${t('reg_class')}:</b> ${V(cls?.name)}</div>
      <div><b>${t('reg_stage')}:</b> ${V(settings.stage)}</div>
      <div><b>${t('reg_subject')}:</b> ${V(settings.subject)}${String(settings.subjectCode || '').trim() ? ' — ' + V(settings.subjectCode) : ''}</div>
      <div><b>${t('reg_teacher')}:</b> ${V(settings.teacher)}</div>
      <div><b>${t('reg_students')}:</b> ${rows.length}</div>
      <div><b>${t('reg_cols')}:</b> ${ass.length}</div>
    </div>`;

  const tableHead = `
    <thead><tr>
      <th style="width:34px">${t('reg_no')}</th>
      <th class="nm">${t('reg_name')}</th>
      ${ass.map(a => `<th style="width:${ass.length > 14 ? 30 : 40}px">${escapeHtml(a.title)}<br><span style="font-weight:400">${t('reg_of')} ${a.max}</span></th>`).join('')}
      <th style="width:46px">${t('reg_total')}</th>
      <th style="width:44px">${t('reg_avg')}</th>
      <th style="width:44px">${t('reg_pct')}</th>
      <th style="width:72px">${t('reg_grade')}</th>
      <th style="width:44px">${t('reg_absence')}</th>
    </tr></thead>`;

  const bodyPages = pages.map((pageRows, pi) => {
    const startIndex = pi * perPage;
    return `
    <div class="reg-page">
      ${head}
      <table class="reg">
        ${tableHead}
        <tbody>
          ${pageRows.map((r, i) => `
            <tr>
              <td>${startIndex + i + 1}</td>
              <td class="nm" title="${escapeHtml(r.student.name)}">${escapeHtml(r.student.name)}</td>
              ${r.cells.map(c => {
                const isAbs = absent && absent.get && absent.get(r.student.id) && absent.get(r.student.id).has(c.aid);
                const sh = shades && shades.get && shades.get(r.student.id) && shades.get(r.student.id).get(c.aid);
                const cls = [isAbs ? 'abs-cell' : '', sh ? 'shade-cell' : ''].filter(Boolean).join(' ');
                return `<td${cls ? ` class="${cls}"` : ''}>${isAbs ? 'غائب' : (c.value === null ? '' : fmt(c.value))}</td>`;
              }).join('')}
              <td>${r.count ? fmt(r.sum) : ''}</td>
              <td>${r.average === null ? '' : fmt(r.average)}</td>
              <td>${r.percent === null ? '' : fmt(Math.round(r.percent * 10) / 10) + '%'}</td>
              <td>${r.percent === null ? '' : escapeHtml(r.grade)}</td>
              <td>${absMap.get(r.student.id) || ''}</td>
            </tr>`).join('')}
        </tbody>
      </table>
      <div class="reg-foot">
        <div class="reg-sign">${t('reg_sign_teacher')}</div>
        <div class="reg-sign">${t('reg_sign_manager')}</div>
        <div class="reg-sign">${t('reg_printed')}: ${fmtDate(todayISO())}</div>
      </div>
      <div style="font-size:11px;margin-top:6px;text-align:center">
        ${t('reg_page')} ${pi + 1} ${t('reg_of')} ${pages.length}
        ${pi === pages.length - 1 ? ` — ${t('reg_class_avg')} ${avg === null ? '—' : fmt(Math.round(avg * 10) / 10) + '%'} — ${t('reg_total_abs')} ${totalAbs}${examAbs ? ' — غياب في التقييمات ' + examAbs : ''}` : ''}
        ${pi === pages.length - 1 && shadeList.length ? `<div style="margin-top:4px">تظليل: ${shadeList.map(escapeHtml).join(' · ')}</div>` : ''}
      </div>
    </div>`;
  }).join('');

  return bodyPages;
}

export function printRegister(html){
  import('./telemetry.js?v=197').then(m => m.track('print_register')).catch(() => {});
  const root = document.getElementById('print-root');
  root.innerHTML = html;   // الورق بيطلع طبق الأصل — مفيش أي علامة مائية
  const done = () => { window.removeEventListener('afterprint', done); root.innerHTML = ''; };
  window.addEventListener('afterprint', done);
  setTimeout(() => window.print(), 120);
}
