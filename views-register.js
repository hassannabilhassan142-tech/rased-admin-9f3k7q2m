// views-register.js — معاينة السجل + طباعة/PDF + تصدير إكسل، مع منع الطباعة بنقط فاضية
import { loadClass, state } from './store.js';
import { escapeHtml, toast, modal, downloadBlob, fmt } from './util.js';
import { buildRegisterHtml, missingForPrint, printRegister } from './print.js';
import { exportClassExcel } from './export.js';
import { computeRows } from './calc.js';
import { adFor, adHtml, bindAdEvents, trackView } from './ads.js';
import { featureAllowed } from './activation.js';
import { t } from './i18n.js';

export async function renderRegisterView(root, classId){
  const data = await loadClass(classId, { force: true });
  if (!data) { root.innerHTML = '<div class="empty">الفصل مش موجود</div>'; return; }
  const { cls, students, assessments, grades, attendance } = data;
  const canExcel = await featureAllowed('excel');

  const rows = computeRows(students, assessments, grades, { passGrade: Number(state.settings.passGrade) || 50 });
  const invalidCells = [];
  for (const r of rows) {
    r.cells.forEach((c, i) => {
      const m = grades.get(r.student.id);
      if (m && m.has(c.aid)) {
        const v = Number(m.get(c.aid));
        if (!Number.isFinite(v) || v < 0 || v > assessments[i].max) invalidCells.push({ student: r.student.name, col: assessments[i].title });
      }
    });
  }

  root.innerHTML = `
    <div class="appbar">
      <button class="iconbtn" data-nav="#/class/${cls.id}" aria-label="رجوع">›</button>
      <div class="title">${escapeHtml(cls.name)}<div class="sub">${t('reg_screen_sub')}</div></div>
    </div>
    <main>
      <div class="card">
        <div class="row between" style="margin-bottom:10px">
          <div><div class="tiny muted">${t('reg_stat_students')}</div><div style="font-family:var(--font-head);font-size:20px">${students.length}</div></div>
          <div><div class="tiny muted">${t('reg_stat_cols')}</div><div style="font-family:var(--font-head);font-size:20px">${assessments.length}</div></div>
          <div><div class="tiny muted">${t('reg_stat_days')}</div><div style="font-family:var(--font-head);font-size:20px">${new Set(attendance.map(a => a.date)).size}</div></div>
        </div>
        <div class="btnrow">
          <button class="btn primary" id="btn-print">${t('reg_print')}</button>
          ${canExcel ? `<button class="btn gold" id="btn-excel">${t('reg_excel')}</button>` : `<a class="btn ghost" href="#/pay">${t('reg_excel_locked')}</a>`}
          <button class="btn" id="btn-check">${t('reg_check')}</button>
        </div>
      </div>
      <div id="blocker"></div>
      <div id="reg-ad"></div>
      <h3 class="section-title">${t('reg_preview')}</h3>
      <div class="sheet-preview" id="preview"></div>
    </main>`;

  const preview = root.querySelector('#preview');
  (async () => {
    const ad = await adFor('register');
    const holder = root.querySelector('#reg-ad');
    if (ad && holder) { holder.innerHTML = adHtml(ad, { compact: true }); bindAdEvents(holder); trackView(ad.id); }
  })();
  const blocker = root.querySelector('#blocker');
  const missing = missingForPrint(state.settings, cls);

  function paint(){
    if (missing.length) {
      preview.innerHTML = `<p class="small muted" style="padding:16px;text-align:center">${t('reg_incomplete')}</p>`;
      return;
    }
    preview.innerHTML = buildRegisterHtml({ cls, students, assessments, grades, attendance, settings: state.settings });
    const page = preview.querySelector('.reg-page');
    if (page) {
      const scale = Math.min(1, (preview.clientWidth - 24) / 780);
      page.style.transformOrigin = 'top center';
      page.style.transform = `scale(${scale})`;
      page.style.marginBottom = `${-(1 - scale) * page.scrollHeight}px`;
    }
  }
  paint();

  function showMissing(){
    blocker.innerHTML = `<div class="card" style="border-color:var(--warn);background:var(--warn-soft)">
      <h3 style="color:var(--warn);margin-bottom:6px">مش هينفع نطبع قبل ما نكمّل البيانات</h3>
      <p class="small">السجل الرسمي لازم يطلع كامل، مش بنقط فاضية. الناقص: <b>${missing.map(escapeHtml).join(' · ')}</b></p>
      <div class="btnrow" style="margin-top:12px"><a class="btn primary" href="#/settings">افتح الإعدادات</a></div>
    </div>`;
  }

  root.querySelector('#btn-print').addEventListener('click', () => {
    if (missing.length) { showMissing(); toast('كمّل بيانات المدرسة الأول', 'err'); return; }
    if (!students.length) { toast('مفيش طلاب في الفصل', 'err'); return; }
    if (invalidCells.length) {
      modal({
        title: 'فيه درجات غير صحيحة',
        body: `<p class="small">${invalidCells.length} خانة فيها قيمة مرفوضة (سالب أو أكبر من الحد). صلّحها قبل الطباعة:</p>
               <ul class="small" style="margin:10px 0;padding-inline-start:20px">${invalidCells.slice(0, 6).map(c => `<li>${escapeHtml(c.student)} — ${escapeHtml(c.col)}</li>`).join('')}</ul>
               <p class="tiny muted">تقدر تصلّحها من شاشة الرصد.</p>`,
        actions: [{ label: 'تمام', value: true, primary: true }]
      });
      return;
    }
    const html = buildRegisterHtml({ cls, students, assessments, grades, attendance, settings: state.settings });
    printRegister(html);
  });

  root.querySelector('#btn-excel')?.addEventListener('click', () => {
    if (!students.length) { toast('مفيش طلاب في الفصل', 'err'); return; }
    const { blob, filename } = exportClassExcel({ cls, students, assessments, grades, attendance, settings: state.settings });
    downloadBlob(blob, filename);
    toast('ملف الإكسل اتنزّل بمعادلات حقيقية', 'ok');
  });

  root.querySelector('#btn-check').addEventListener('click', () => {
    const entered = rows.reduce((s, r) => s + r.count, 0);
    const total = students.length * assessments.length;
    modal({
      title: t('reg_check'),
      body: `<ul class="small" style="padding-inline-start:20px;line-height:2">
        <li>بيانات المدرسة: ${missing.length ? '<b style="color:var(--err)">ناقصة</b>' : '<b style="color:var(--ok)">كاملة</b>'}</li>
        <li>خانات مرفوضة: ${invalidCells.length ? `<b style="color:var(--err)">${invalidCells.length}</b>` : '<b style="color:var(--ok)">مفيش</b>'}</li>
        <li>درجات مسجلة: ${entered} من ${total}</li>
        <li>طلاب من غير أي درجة: ${rows.filter(r => !r.count).length}</li>
      </ul>`,
      actions: [{ label: 'تمام', value: true, primary: true }]
    });
  });
}
