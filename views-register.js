// views-register.js — معاينة السجل + طباعة/PDF + تصدير إكسل، مع منع الطباعة بنقط فاضية
import { loadClass, state } from './store.js?v=176';
import { escapeHtml, toast, modal, downloadBlob, fmt } from './util.js?v=176';
import { buildRegisterHtml, missingForPrint, printRegister } from './print.js?v=176';
import { buildOfficialRegisterHtml, REGISTER_CSS } from './register-official.js?v=176';
import { planFor } from './defaults.js?v=176';
import { exportClassExcel } from './export.js?v=176';
import { buildMonthlyReportHtml, monthOptions, monthLabel } from './report.js?v=176';
import { computeRows, filterByTerm, ALL_TERMS } from './calc.js?v=176';
import { gradeChanges } from './changelog.js?v=176';
import { adFor, adHtml, bindAdEvents, trackView } from './ads.js?v=176';
import { featureAllowed } from './activation.js?v=176';
import { t, getLang } from './i18n.js?v=176';
import { termBarHtml, bindTermBar } from './termbar.js?v=176';

export async function renderRegisterView(root, classId){
  const data = await loadClass(classId, { force: true });
  if (!data) { root.innerHTML = '<div class="empty">الفصل مش موجود</div>'; return; }
  const { cls, students, grades, attendance } = data;
  const assessments = filterByTerm(data.assessments, state.settings.term);
  const canExcel = await featureAllowed('excel');

  // سجل الوزارة الرسمي (١٢ صفحة) للابتدائي/الإعدادي — والموديل القديم للثانوي
  function registerHtml(){
    const official = planFor(cls.stage || state.settings.stage).official
      ? buildOfficialRegisterHtml({ cls, students, assessments, grades, attendance, settings: state.settings })
      : null;
    if (official) return `<style>${REGISTER_CSS}</style>${official}`;
    return buildRegisterHtml({ cls, students, assessments, grades, attendance, settings: state.settings, absent: data.absent, shades: data.shades });
  }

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

  const months = monthOptions(assessments, attendance);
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
          ${canExcel ? `<button class="btn" id="btn-excel-control">${t('reg_excel_control')}</button>` : ''}
          ${months.length ? `<select id="rep-month" class="input" style="width:auto">${months.map(m => `<option value="${m}">${escapeHtml(monthLabel(m))}</option>`).join('')}</select>
          <button class="btn" id="btn-month-report">${t('rep_all_btn')}</button>` : ''}
          <button class="btn" id="btn-check">${t('reg_check')}</button>
        </div>
        <div class="row between" style="margin-top:10px;align-items:center">
          ${termBarHtml()}
          <span class="tiny muted" id="term-cols">${assessments.length} عمود في ${escapeHtml(String(state.settings.term || ''))}</span>
        </div>
      </div>
      ${planFor(cls.stage || state.settings.stage).official ? `<p class="tiny muted" style="margin-top:8px">سجل الوزارة: ${planFor(cls.stage || state.settings.stage).perTerm} أسبوع · حد الأسبوع ${planFor(cls.stage || state.settings.stage).weekMax} · الاختبارات ${planFor(cls.stage || state.settings.stage).exams[0].max} + ${planFor(cls.stage || state.settings.stage).exams[1].max} · الدرجة النهائية بتتكتب بالإيد (السجل الرسمي مش بيحدد معادلة لها).</p>` : ''}
      <div id="blocker"></div>
      <div id="reg-ad"></div>
      <h3 class="section-title">${t('reg_preview')}</h3>
      <div class="sheet-preview" id="preview"></div>

      <div class="card" style="margin-top:12px">
        <h3 style="margin-bottom:8px">${t('glog_title')}</h3>
        <p class="tiny muted" style="margin-bottom:8px">${t('glog_sub')}</p>
        <div id="glog" class="list"><p class="small muted">${t('glog_loading')}</p></div>
      </div>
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
    preview.innerHTML = registerHtml();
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

  bindTermBar(root, () => renderRegisterView(root, classId));

  root.querySelector('#btn-print').addEventListener('click', () => {
    if (missing.length) { showMissing(); toast('كمّل بيانات المدرسة الأول', 'err'); return; }
    if (!students.length) { toast('مفيش طلاب في الفصل', 'err'); return; }
    if (invalidCells.length) {
      modal({
        title: 'فيه درجات غير صحيحة',
        body: `<p class="small">${invalidCells.length} خانة فيها قيمة مرفوضة (سالب أو أكبر من الحد) — متعلمة بالأحمر في شاشة الرصد. مش بتتحسب في المجموع، والسجل بيطلع بالباقي:</p>
               <ul class="small" style="margin:10px 0;padding-inline-start:20px">${invalidCells.slice(0, 6).map(c => `<li>${escapeHtml(c.student)} — ${escapeHtml(c.col)}</li>`).join('')}</ul>
               <p class="tiny muted">تقدر تصلّحها من شاشة الرصد بعدين.</p>`,
        actions: [{ label: 'صلّح الأول', value: false }, { label: 'اطبع برضه', value: true, primary: true }]
      }).then(go => {
        if (!go) return;
        printRegister(registerHtml());
      });
      return;
    }
    printRegister(registerHtml());
  });

  root.querySelector('#btn-excel')?.addEventListener('click', () => {
    if (!students.length) { toast('مفيش طلاب في الفصل', 'err'); return; }
    try {
      toast('جاري التصدير…');
      const { blob, filename } = exportClassExcel({ cls, students, assessments, grades, attendance, settings: state.settings, absent: data.absent, shades: data.shades });
      downloadBlob(blob, filename);
      toast('الإكسل اتنزّل — فيه معادلات حقيقية', 'ok');
    } catch (err) { toast('التصدير ماحصلش: ' + (err && err.message ? err.message : 'خطأ غير معروف'), 'err', 5000); }
  });

  gradeChanges(classId, 20).then(list => {
    const box = root.querySelector('#glog');
    if (!box) return;
    box.innerHTML = list.length ? list.map(e => `<div class="item" style="padding:8px 10px">
        <div class="meta"><div class="t" style="font-size:14px">${escapeHtml(e.studentName)} — ${escapeHtml(e.columnTitle)}</div>
          <div class="s">${e.from === null ? '—' : e.from} → ${e.to === null ? t('glog_cleared') : e.to}</div></div>
        <span class="tiny muted">${new Date(e.at).toLocaleString(getLang() === 'en' ? 'en-GB' : 'ar-EG', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</span>
      </div>`).join('') : `<p class="small muted">${t('glog_none')}</p>`;
  }).catch(() => {});
  root.querySelector('#btn-month-report')?.addEventListener('click', async () => {
    const month = root.querySelector('#rep-month')?.value || months[0];
    if (!month) { toast('مفيش شهور فيها بيانات', 'err'); return; }
    const { latestNotes } = await import('./notes.js?v=176');
    const notes = await latestNotes(classId);
    const html = buildMonthlyReportHtml({ cls, students, assessments, grades, attendance, settings: state.settings, month, notes });
    printRegister(html);
  });

  root.querySelector('#btn-excel-control')?.addEventListener('click', () => {
    if (!students.length) { toast('مفيش طلاب في الفصل', 'err'); return; }
    const noSeat = students.filter(s => !(Number(s.seat) > 0)).length;
    try {
      toast('جاري التصدير…');
      const { blob, filename } = exportClassExcel({ cls, students, assessments, grades, attendance, settings: state.settings, order: 'control' });
      downloadBlob(blob, filename);
      toast(noSeat ? t('reg_excel_control_noseat').replace('{n}', noSeat) : t('reg_excel_control_ok'), noSeat ? 'warn' : 'ok', 3600);
    } catch (err) { toast('التصدير ماحصلش: ' + (err && err.message ? err.message : 'خطأ غير معروف'), 'err', 5000); }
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
