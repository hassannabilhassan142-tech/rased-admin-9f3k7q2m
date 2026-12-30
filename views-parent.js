// views-parent.js — صفحة ولي الأمر: قراءة فقط من رابط، بدون أي تعديل
import { t } from './i18n.js?v=176';
import { escapeHtml, fmt, fmtDate } from './util.js?v=176';
import { decodeParentPayload } from './card.js?v=176';
import { icon } from './icons.js?v=176';

export function renderParentView(root, payloadStr){
  const data = decodeParentPayload(payloadStr);
  if (!data) {
    root.innerHTML = `<main><div class="empty" style="margin-top:40px"><div class="big">${icon('alert',34)}</div>
      <h3>${t('par_invalid')}</h3><p class="small muted">${t('par_invalid_sub')}</p></div></main>`;
    return;
  }
  const { student, cls, subject, term, school, teacher, cells, sum, average, percent, grade, absences, issued } = data;

  root.innerHTML = `
    <div class="appbar">
      <div class="title">${t('par_title')}<div class="sub">${escapeHtml(school || '')}</div></div>
    </div>
    <main>
      <div class="card" style="border-color:var(--teal-500)">
        <div class="tiny muted">${t('par_student')}</div>
        <h2 style="margin:2px 0 6px">${escapeHtml(student)}</h2>
        <p class="small muted">${escapeHtml(cls)} · ${escapeHtml(subject || '')} · ${escapeHtml(term || '')}</p>
        <div class="row between" style="margin-top:14px">
          <div><div class="tiny muted">${t('card_sum')}</div><div style="font-family:var(--font-head);font-size:22px">${fmt(sum)}</div></div>
          <div><div class="tiny muted">${t('card_avg')}</div><div style="font-family:var(--font-head);font-size:22px">${average === null ? '—' : fmt(average)}</div></div>
          <div><div class="tiny muted">${t('card_pct')}</div><div style="font-family:var(--font-head);font-size:22px;color:var(--gold)">${percent === null ? '—' : fmt(percent) + '%'}</div></div>
          <div><div class="tiny muted">${t('card_grade')}</div><div style="font-family:var(--font-head);font-size:22px;color:var(--teal-700)">${escapeHtml(grade)}</div></div>
        </div>
      </div>

      <h3 class="section-title">${t('card_grades')}</h3>
      <div class="card" style="padding:0;overflow:hidden">
        <table style="width:100%;border-collapse:collapse;font-size:15px">
          <thead><tr style="background:var(--teal-100)">
            <th style="text-align:start;padding:10px 12px;font-size:13px">${t('par_col')}</th>
            <th style="padding:10px;font-size:13px">${t('par_of')}</th>
            <th style="padding:10px;font-size:13px">${t('par_score')}</th>
          </tr></thead>
          <tbody>
            ${(cells || []).map(c => `<tr style="border-top:1px solid var(--line)">
              <td style="padding:10px 12px">${escapeHtml(c.title)}</td>
              <td style="padding:10px;text-align:center">${c.max}</td>
              <td style="padding:10px;text-align:center;font-weight:700;color:${c.value === null ? 'var(--muted)' : 'var(--ink)'}">${c.value === null ? t('card_not_entered') : fmt(c.value)}</td>
            </tr>`).join('')}
          </tbody>
        </table>
      </div>

      <div class="card" style="margin-top:12px">
        <div class="row between">
          <div><div class="tiny muted">${t('card_abs_days')}</div><div style="font-family:var(--font-head);font-size:20px">${absences ?? 0}</div></div>
          <div><div class="tiny muted">${t('card_teacher')}</div><div style="font-weight:600">${escapeHtml(teacher || '—')}</div></div>
        </div>
      </div>

      <p class="tiny muted" style="text-align:center;margin-top:18px">
        ${issued ? t('par_updated') + ' ' + escapeHtml(fmtDate(issued)) + ' · ' : ''}${t('par_view_only')}
      </p>
    </main>`;
}
