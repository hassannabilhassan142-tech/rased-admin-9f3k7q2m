// report.js — تقرير شهري لكل طالب (A4، صفحة لكل طالب، من نفس مسار الطباعة/PDF)
import { computeRows, sortAssessments, absenceCounts } from './calc.js?v=197';
import { escapeHtml, fmt, fmtDate } from './util.js?v=197';
import { t, getLang } from './i18n.js?v=197';

const V = (v) => {
  const s = escapeHtml(v === null || v === undefined || String(v).trim() === '' ? '—' : v);
  return getLang() === 'en' ? `<bdi dir="ltr" style="unicode-bidi:isolate">${s}</bdi>` : s;
};

export function monthKey(iso){ return String(iso || '').slice(0, 7); }

/** الشهور اللي فيها بيانات، الأحدث الأول */
export function monthOptions(assessments, attendance){
  const set = new Set();
  (assessments || []).forEach(a => a.date && set.add(monthKey(a.date)));
  (attendance || []).forEach(a => a.date && set.add(monthKey(a.date)));
  return [...set].sort().reverse();
}

export function monthLabel(key){
  const [y, m] = String(key || '').split('-');
  const d = new Date(Number(y), Number(m) - 1, 1);
  if (Number.isNaN(d.getTime())) return key || '';
  return d.toLocaleDateString(getLang() === 'en' ? 'en-GB' : 'ar-EG', { month: 'long', year: 'numeric' });
}

/**
 * بيبني صفحات التقرير الشهري.
 * students: الطلاب المطلوب تقريرهم (واحد أو الفصل كله)
 */
export function buildMonthlyReportHtml({ cls, students, assessments, grades, attendance, settings, month, notes }){
  const ass = sortAssessments(assessments || []).filter(a => monthKey(a.date) === month);
  const rows = computeRows(students, ass, grades, { passGrade: Number(settings.passGrade) || 50 });
  const absMap = absenceCounts(attendance || [], cls?.legacyAbs);
  const absDates = new Map();
  for (const a of attendance || []){
    if (monthKey(a.date) !== month || a.status !== 'absent') continue;
    if (!absDates.has(a.studentId)) absDates.set(a.studentId, []);
    absDates.get(a.studentId).push(a.date);
  }
  const noteFor = (sid) => (notes && (notes.get ? notes.get(sid) : notes[sid])) || '';

  return rows.map(r => {
    const st = r.student;
    const dates = (absDates.get(st.id) || []).sort();
    const abs = absMap.get(st.id) || 0;
    return `
    <div class="reg-page">
      <div class="reg-head">
        <div class="l1">${V(settings.directorate)}</div>
        <div class="l2">${V(settings.administration)} &nbsp;—&nbsp; ${V(settings.school)}</div>
        <div class="title">${t('rep_month_title')}</div>
        <div class="l2">${escapeHtml(monthLabel(month))} — ${t('reg_year')} ${V(settings.year)}</div>
      </div>
      <div class="reg-meta">
        <div><b>${t('rep_student')}:</b> ${V(st.name)}</div>
        <div><b>${t('rep_seat')}:</b> ${V(Number(st.seat) > 0 ? st.seat : '')}</div>
        <div><b>${t('reg_class')}:</b> ${V(cls?.name)}</div>
        <div><b>${t('reg_subject')}:</b> ${V(settings.subject)}</div>
        <div><b>${t('reg_teacher')}:</b> ${V(settings.teacher)}</div>
        <div><b>${t('rep_month')}:</b> ${escapeHtml(monthLabel(month))}</div>
      </div>
      <table class="reg">
        <thead><tr>
          <th style="width:38px">${t('rep_num')}</th>
          <th>${t('rep_col')}</th>
          <th style="width:70px">${t('rep_max')}</th>
          <th style="width:70px">${t('rep_value')}</th>
          <th style="width:70px">${t('rep_pct')}</th>
        </tr></thead>
        <tbody>
          ${ass.length ? r.cells.map((c, i) => {
            const p = c.value === null ? null : Math.round((c.value / c.max) * 1000) / 10;
            return `<tr><td>${i + 1}</td><td class="nm">${V(ass[i].title)}</td><td>${ass[i].max}</td>
              <td>${c.value === null ? '—' : fmt(c.value)}</td><td>${p === null ? '—' : p + '%'}</td></tr>`;
          }).join('') : `<tr><td colspan="5">${t('rep_no_cols')}</td></tr>`}
        </tbody>
      </table>
      <div class="reg-meta" style="border-top:0">
        <div><b>${t('rep_total')}:</b> ${r.count ? fmt(r.sum) : '—'}</div>
        <div><b>${t('rep_avg')}:</b> ${r.average === null ? '—' : fmt(Math.round(r.average * 100) / 100)}</div>
        <div><b>${t('rep_pct')}:</b> ${r.percent === null ? '—' : fmt(Math.round(r.percent * 10) / 10) + '%'}</div>
        <div><b>${t('reg_grade')}:</b> ${escapeHtml(r.percent === null ? '—' : r.grade)}</div>
        <div><b>${t('rep_abs_days')}:</b> ${abs}</div>
        <div><b>${t('rep_abs_dates')}:</b> ${dates.length ? dates.map(d => escapeHtml(fmtDate(d))).join(' · ') : t('rep_none')}</div>
      </div>
      <div style="margin-top:12px;font-size:12.5px">
        <b>${t('rep_note')}:</b> ${noteFor(st.id) ? escapeHtml(noteFor(st.id)) : '—'}
      </div>
      <div class="reg-foot">
        <div class="reg-sign">${t('reg_sign_teacher')}</div>
        <div class="reg-sign">${t('rep_parent')}</div>
        <div class="reg-sign">${t('reg_printed')}: ${fmtDate(new Date().toISOString().slice(0, 10))}</div>
      </div>
      <div style="font-size:11px;margin-top:6px;text-align:center">${t('rep_page_of')} 1 / 1</div>
    </div>`;
  }).join('');
}
