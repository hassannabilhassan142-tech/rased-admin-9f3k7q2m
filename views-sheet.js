// views-sheet.js — كارت الطالب على واتساب + رابط ولي الأمر
import { loadClass, state } from './store.js?v=197';
import { computeRows, absenceCounts, sortAssessments } from './calc.js?v=197';
import { escapeHtml, toast, modal, fmt, todayISO } from './util.js?v=197';
import { buildStudentCard, shareCard, parentLink, parentMessage } from './card.js?v=197';
import { featureAllowed } from './activation.js?v=197';
import { icon } from './icons.js?v=197';
import { buildMonthlyReportHtml, monthOptions } from './report.js?v=197';
import { printRegister } from './print.js?v=197';
import { t } from './i18n.js?v=197';

export async function renderSheetView(root, classId){
  const allowed = await featureAllowed('card');
  if (!allowed) {
    root.innerHTML = `<div class="appbar"><button class="iconbtn" data-nav="#/class/${classId}" aria-label="رجوع">›</button>
      <div class="title">كارت الطالب</div></div>
      <main><div class="empty" style="padding:40px 20px"><div class="big">${icon('card',34)}</div>
      <h3 style="margin:8px 0">كارت الطالب ضمن رصد برو</h3>
      <p class="small muted">صورة جاهزة لكل طالب تتبعت على واتساب، ورابط متابعة لولي الأمر.</p>
      <div class="btnrow" style="justify-content:center;margin-top:16px"><a class="btn primary" href="#/activate">فعّل رصد برو</a></div>
      </div></main>`;
    return;
  }

  const data = await loadClass(classId, { force: true });
  if (!data) { root.innerHTML = '<div class="empty">الفصل مش موجود</div>'; return; }
  const { cls, students, assessments, grades, attendance } = data;

  root.innerHTML = `
    <div class="appbar"><button class="iconbtn" data-nav="#/class/${cls.id}" aria-label="رجوع">›</button>
      <div class="title">${escapeHtml(cls.name)}<div class="sub">كارت الطالب ورابط ولي الأمر</div></div></div>
    <main>
      <p class="small muted" style="margin-bottom:12px">اختار طالب: هيتولّد كارت بصورة جاهزة للمشاركة على واتساب، ورابط مختصر لولي الأمر.</p>
      <div class="list" id="sheet-list">
        ${students.length ? students.map(s => `<div class="item" data-id="${s.id}">
          <div class="avatar">${escapeHtml(s.name.slice(0, 2))}</div>
          <div class="meta"><div class="t">${escapeHtml(s.name)}</div><div class="s">اضغط لعرض الكارت</div></div>
          <span class="badge info">كارت</span></div>`).join('') : '<div class="empty">مفيش طلاب.</div>'}
      </div>
    </main>`;

  root.querySelector('#sheet-list').addEventListener('click', async e => {
    const item = e.target.closest('.item');
    if (!item) return;
    const st = students.find(s => s.id === item.dataset.id);
    if (st) await openStudentCard(st);
  });

  async function openStudentCard(student){
    const ass = sortAssessments(assessments);
    const rowsAll = computeRows([student], ass, grades, { passGrade: Number(state.settings.passGrade) || 50 });
    const rows = rowsAll[0];
    const abs = absenceCounts(attendance, cls?.legacyAbs).get(student.id) || 0;

    const payload = {
      student: student.name,
      cls: cls.name,
      subject: state.settings.subject,
      term: state.settings.term,
      school: state.settings.school,
      teacher: state.settings.teacher,
      cells: rows.cells.map((c, i) => ({ title: ass[i].title, max: c.max, value: c.value })),
      sum: rows.sum,
      average: rows.average === null ? null : Math.round(rows.average * 10) / 10,
      percent: rows.percent === null ? null : Math.round(rows.percent * 10) / 10,
      grade: rows.grade,
      absences: abs,
      issued: todayISO()
    };
    const link = parentLink(payload);

    const blob = await buildStudentCard({ student, cls, rows, assessments: ass, absences: abs, settings: state.settings });
    const url = URL.createObjectURL(blob);

    await modal({
      title: 'كارت ' + student.name,
      body: `<img src="${url}" alt="كارت ${escapeHtml(student.name)}" style="width:100%;border-radius:18px;border:1px solid var(--line)">
        <div class="field" style="margin-top:14px">
          <label>رابط ولي الأمر</label>
          <input class="input" id="parent-link" dir="ltr" readonly value="${escapeHtml(link)}" style="font-size:13px">
          <span class="hint">الرابط ده بيوري درجات الطالب للعرض بس — مفيش تعديل.</span>
        </div>`,
      actions: [
        { label: t('act_copy_short'), value: 'link' },
        { label: t('act_report_short'), value: 'report' },
        { label: t('act_wa_short'), value: 'wa' },
        { label: t('act_share_short'), value: 'share', primary: true }
      ],
      onMount(back, close){
        back.querySelector('.actions .btn:first-child').addEventListener('click', async () => {
          try { await navigator.clipboard.writeText(link); toast('الرابط اتنسخ', 'ok'); }
          catch { toast('انسخ الرابط من الخانة'); }
        }, { capture: true });
        back.querySelectorAll('.actions .btn')[1]?.addEventListener('click', async () => {
          const months = monthOptions(assessments, attendance);
          if (!months.length) { toast('مفيش شهور فيها بيانات', 'err'); return; }
          const { latestNotes } = await import('./notes.js?v=197');
          const notes = await latestNotes(cls.id);
          const html = buildMonthlyReportHtml({ cls, students: [student], assessments, grades, attendance, settings: state.settings, month: months[0], notes });
          printRegister(html);
        });
        back.querySelectorAll('.actions .btn')[2]?.addEventListener('click', () => {
          const msg = parentMessage({ student, cls, rows, absences: abs, settings: state.settings, note: '' });
          const url = 'https://wa.me/?text=' + encodeURIComponent(msg);
          window.open(url, '_blank', 'noopener');
        });
        back.querySelector('.actions .btn:last-child').addEventListener('click', async () => {
          const r = await shareCard(blob, student.name);
          if (r === 'downloaded') toast('الكارت اتنزّل — ابعته على واتساب', 'ok');
          close('shared');
        }, { capture: true });
      }
    });
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
}
