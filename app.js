export const BUILD = '204';
// app.js — الهيكل، التوجيه، الرئيسية، الفصول، الإعدادات، النسخ الاحتياطي، أول تشغيل
import { t, getLang, setLang, applyDir, installTranslator, translateTree } from './i18n.js';
import { db, getSettings, saveSettings, hasData, wipeAll } from './db.js';
import { state, initStore, reloadClasses, loadClass, getClass, invalidate, classProgress, lightProgress } from './store.js';
import { escapeHtml, toast, modal, confirmDialog, promptDialog, todayISO, fmtDate, downloadBlob, pickFile, fileStamp, readTextFile } from './util.js';
import { renderGradeView, addAssessment } from './views-grade.js';
import { renderStudentsView } from './views-students.js';
import { renderAttendanceView } from './views-attendance.js';
import { renderRegisterView } from './views-register.js';
import { renderAnalyticsView } from './views-analytics.js';
import { renderSheetView } from './views-sheet.js';
import { renderActivationView } from './views-activation.js';
import { renderParentView } from './views-parent.js';
import { getActivation } from './activation.js';
import { importOldBackup, importLegacyCodesCsv, codesCsv, listLog } from './importer.js';
import { renderAssistantView } from './views-assistant.js';
import { renderAdsAdmin } from './views-ads.js';
import { renderPayView } from './views-pay.js';
import { renderVideoView } from './views-video.js';
import { renderManagerView } from './views-manager.js';
import { renderMessagesView, refreshUnreadBadge } from './views-messages.js';
import { track, setContext, startTelemetry } from './telemetry.js';
import { renderAdminView } from './views-admin.js';
import { adFor, adHtml, bindAdEvents, trackView } from './ads.js';
import { icon } from './icons.js';
import { featureAllowed, ensureTrialStarted, accessInfo, setDemoMode } from './activation.js';
import { lockedHtml } from './gate.js';
import { makeBackup, restoreBackup, backupStatus } from './backup.js';
import { STAGES } from './seed.js';
import { planFor, planText, buildDefaultColumns, rebuildColumnsForStage } from './defaults.js';

const app = document.getElementById('app');

// ---------------- التوجيه ----------------
const ICONS = {
  home: '<path d="M3 10.5 12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
  classes: '<path d="M4 5a2 2 0 0 1 2-2h5v18H6a2 2 0 0 1-2-2z"/><path d="M20 5a2 2 0 0 0-2-2h-5v18h5a2 2 0 0 0 2-2z"/>',
  grade: '<path d="M4 20h4L19 9a2.5 2.5 0 0 0-3.5-3.5L4 16z"/><path d="M14 7l3 3"/>',
  attendance: '<path d="M20 6 9 17l-5-5"/>',
  more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>'
};
const svg = (d, size = 22) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

const TABS = [
  { hash: '#/home', icon: ICONS.home, label: 'الرئيسية' },
  { hash: '#/classes', icon: ICONS.classes, label: 'الفصول' },
  { hash: '#/grade', icon: ICONS.grade, label: 'الرصد' },
  { hash: '#/attendance', icon: ICONS.attendance, label: 'الغياب' },
  { hash: '#/more', icon: ICONS.more, label: 'المزيد' }
];

function shell(activeHash, content){
  return `
    ${content}
    <nav class="tabbar" aria-label="التنقل الرئيسي">
      ${TABS.map(t => `<button data-nav="${t.hash}" aria-current="${activeHash.startsWith(t.hash)}">
        <span class="ico">${svg(t.icon)}</span><span>${t.label}</span></button>`).join('')}
    </nav>`;
}

export function navigate(hash){
  if (location.hash === hash) route();
  else location.hash = hash;
}

async function route(){
  const hash = location.hash || '#/home';
  const [, segRaw, a, b] = hash.split('/');
  const seg = String(segRaw || '').split('?')[0];      // #/video?t=120 → video
  try { track('screen', { screen: seg }); } catch {}
  window.scrollTo(0, 0);
  try {
    if (seg === 'home') return renderHome();
    if (seg === 'classes') return renderClasses();
    if (seg === 'class' && a) return renderClassDetail(a);
    if (seg === 'students' && a) return wrap(async () => renderStudentsView(app, a));
    if (seg === 'grade' && a) return guard('grade', '#/classes', async () => renderGradeView(app, a));
    if (seg === 'attendance' && a) return guard('attendance', '#/classes', async () => renderAttendanceView(app, a));
    if (seg === 'register' && a) return guard('register', '#/class/' + a, async () => renderRegisterView(app, a));
    if (seg === 'analytics' && a) return guard('analytics', '#/class/' + a, async () => renderAnalyticsView(app, a));
    if (seg === 'sheet' && a) return guard('card', '#/class/' + a, async () => renderSheetView(app, a));
    if (seg === 'activate') return wrap(async () => renderActivationView(app));
    if (seg === 'pay') return wrap(async () => renderPayView(app));
    if (seg === 'video') return wrap(async () => renderVideoView(app));
    if (seg === 'manager') return guard('manager-reports', '#/more', async () => renderManagerView(app));
    if (seg === 'admin') return wrap(async () => renderAdminView(app));
    if (seg === 'assistant') return guard('assistant', '#/more', async () => renderAssistantView(app));
    if (seg === 'ads-admin') return guard('ads', '#/more', async () => renderAdsAdmin(app));
    if (seg === 'parent' && a) return wrap(async () => renderParentView(app, a));
    if (seg === 'messages') return wrap(async () => renderMessagesView(app));
    if (seg === 'more') return renderMore();
    if (seg === 'settings') return renderSettings();
    if (seg === 'backup') return guard('backup', '#/more', async () => renderBackup());
    if (seg === 'about') return renderAbout();
    // مسارات التابات اللي محتاجة اختيار فصل
    if (seg === 'grade' || seg === 'attendance') return pickClassThen(seg);
    return renderHome();
  } catch (err) {
    console.error(err);
    app.innerHTML = `<main><div class="empty"><div class="big">${icon('alert',34)}</div><p>حصل خطأ غير متوقع.</p>
      <p class="tiny muted">${escapeHtml(err?.message || '')}</p>
      <div class="btnrow" style="justify-content:center;margin-top:14px"><button class="btn primary" data-nav="#/home">الرئيسية</button></div></div></main>`;
  }
}

async function guard(feature, back, fn){
  const ok = await featureAllowed(feature);
  if (!ok) {
    app.innerHTML = await lockedHtml(feature, { back });
    bindNav();
    return;
  }
  await fn();
}

async function wrap(fn){
  app.innerHTML = `<main><div class="empty">جارٍ التحميل…</div></main>`;
  await fn();
  bindNav();
}

function bindNav(){
  app.querySelectorAll('[data-nav]').forEach(el => {
    if (el.dataset.bound) return;
    el.dataset.bound = '1';
    el.addEventListener('click', e => { e.preventDefault(); navigate(el.dataset.nav); });
  });
}

// ---------------- الرئيسية ----------------
async function renderHome(){
  const s = state.settings;
  const classes = await reloadClasses();
  const bkp = backupStatus(s);
  const today = todayISO();

  // التالي: أول فصل فيه أعمدة ناقصة، أو أول فصل
  let nextCard = '';
  if (!classes.length) {
    nextCard = `<div class="card" style="background:var(--teal-100);border-color:var(--teal-500)">
      <h3>ابدأ بفصل جديد</h3><p class="small">ضيف فصل، وحط أسماء الطلاب (لصق قايمة أسرع حاجة).</p>
      <div class="btnrow" style="margin-top:12px"><button class="btn primary" data-nav="#/classes">ضيف فصل</button></div></div>`;
  } else {
    let best = null;
    for (const c of classes.slice(0, 8)) {
      const prog = await lightProgress(c.id);
      if (!best || prog.pct < best.pct) best = { cls: c, prog };
      if (prog.pct < 100) { best = { cls: c, prog }; break; }
    }
    nextCard = `<div class="card" style="border-color:var(--teal-500)">
      <div class="row between">
        <div class="grow">
          <div class="tiny muted">التالي</div>
          <h3 style="margin:2px 0 4px">${escapeHtml(best.cls.name)}</h3>
          <p class="small muted">${best.prog.entered} من ${best.prog.total} خانة — ${best.prog.pct}%</p>
        </div>
        <div style="font-family:var(--font-head);font-size:26px;color:var(--teal-700)">${best.prog.pct}%</div>
      </div>
      <div class="btnrow" style="margin-top:12px">
        <button class="btn primary" data-nav="#/grade/${best.cls.id}">ابدأ الرصد</button>
        <button class="btn" data-nav="#/attendance/${best.cls.id}">الغياب</button>
      </div></div>`;
  }

  const bkpBanner = bkp.needs ? `<div class="card" style="border-color:var(--warn);background:var(--warn-soft)">
      <div class="row between"><div class="grow"><h3 style="color:var(--warn)">خد نسخة احتياطية</h3>
      <p class="small">${escapeHtml(bkp.text)}. لو الموبايل باظ، النسخة هي اللي ترجّع شغلك.</p></div></div>
      <div class="btnrow" style="margin-top:10px"><button class="btn primary" id="home-backup">خد نسخة دلوقتي</button></div></div>` : '';

  app.innerHTML = shell('#/home', `
    <div class="appbar">
      <div class="title">${escapeHtml(s.teacher || 'رصد برو')}<div class="sub">${escapeHtml(s.school || 'سجل الدرجات والغياب')}</div></div>
      <button class="iconbtn" data-nav="#/settings" aria-label="الإعدادات">${icon('settings',20)}</button>
    </div>
    <main>
      <div class="row" style="gap:10px;margin-bottom:14px">
        <div class="card grow" style="text-align:center;padding:14px">
          <div class="tiny muted">الفصول</div><div style="font-family:var(--font-head);font-size:22px">${classes.length}</div></div>
        <div class="card grow" style="text-align:center;padding:14px">
          <div class="tiny muted">النهاردة</div><div style="font-size:14px;font-weight:600">${fmtDate(today)}</div></div>
      </div>
      ${await trialBanner()}
      ${bkpBanner}
      <div id="home-ad"></div>
      <div style="margin-top:12px">${nextCard}</div>
      <h3 class="section-title">الفصول</h3>
      <div class="list">
        ${classes.length ? classes.map(c => `<div class="item" data-nav="#/class/${c.id}">
          <div class="avatar">${escapeHtml((c.name || '?').trim().slice(0, 3))}</div>
          <div class="meta"><div class="t">${escapeHtml(c.name)}</div><div class="s">${escapeHtml(c.stage || s.stage)} ${c.grade ? '· ' + escapeHtml(c.grade) : ''}</div></div>
          <span class="badge info">فتح</span></div>`).join('')
        : `<div class="empty"><div class="big">${icon('book',34)}</div><p>مفيش فصول بعد.</p></div>`}
      </div>
    </main>`);
  bindNav();
  (async () => {
    const ad = await adFor('home');
    const holder = app.querySelector('#home-ad');
    if (ad && holder) { holder.innerHTML = adHtml(ad); bindAdEvents(holder); trackView(ad.id); }
  })();
  app.querySelector('#home-backup')?.addEventListener('click', async () => {
    const name = await makeBackup();
    toast(`اتنزلت: ${name}`, 'ok', 3600);
    renderHome();
  });
}

async function trialBanner(){
  const info = await accessInfo();
  if (info.active) return '';
  if (!info.trial.active) {
    return `<div class="card" style="border-color:var(--err);background:var(--err-soft);margin-bottom:12px">
      <h3 style="color:var(--err);margin-bottom:4px">التجربة خلصت</h3>
      <p class="small">الرصد مقفول لحد ما تفعّل بكود. بياناتك كلها موجودة.</p>
      <div class="btnrow" style="margin-top:10px"><a class="btn primary" href="#/activate">فعّل رصد برو</a></div>
    </div>`;
  }
  return `<div class="card" style="border-color:var(--gold);background:var(--gold-soft);margin-bottom:12px">
    <div class="row between">
      <div class="grow"><h3 style="color:var(--gold);margin-bottom:2px">تجربة مجانية</h3>
        <p class="small">باقي <b>${info.trial.daysLeft}</b> يوم — المتاح فيها <b>الرصد بس</b> (إدخال وحفظ الدرجات). طباعة السجل والغياب والإكسل والنسخة الاحتياطية والتحليلات بيفتحوا بالكود.</p></div>
    </div>
    <div class="btnrow" style="margin-top:10px"><a class="btn" href="#/activate">شوف الباقات</a></div>
  </div>`;
}

// ---------------- الفصول ----------------
async function renderClasses(){
  const classes = await reloadClasses();
  app.innerHTML = shell('#/classes', `
    <div class="appbar"><div class="title">الفصول<div class="sub">${classes.length} فصل</div></div>
      <button class="iconbtn" id="add-class" aria-label="فصل جديد">＋</button></div>
    <main>
      <div class="list">
        ${classes.length ? classes.map(c => `<div class="item">
          <div class="avatar">${escapeHtml((c.name || '?').trim().slice(0, 3))}</div>
          <div class="meta" data-nav="#/class/${c.id}"><div class="t">${escapeHtml(c.name)}</div>
            <div class="s">${escapeHtml(c.grade || '')} ${c.subject ? '· ' + escapeHtml(c.subject) : ''}</div></div>
          <button class="btn sm ghost" data-edit="${c.id}">تعديل</button>
          <button class="btn sm danger" data-del="${c.id}">حذف</button>
        </div>`).join('') : `<div class="empty"><div class="big">${icon('book',34)}</div><p>ابدأ بضيف أول فصل.</p>
          <div class="btnrow" style="justify-content:center;margin-top:14px"><button class="btn primary" id="add-class-2">ضيف فصل</button></div></div>`}
      </div>
    </main>`);
  bindNav();
  const add = () => addClassFlow();
  app.querySelector('#add-class')?.addEventListener('click', add);
  app.querySelector('#add-class-2')?.addEventListener('click', add);
  app.querySelectorAll('[data-edit]').forEach(b => b.addEventListener('click', () => editClassFlow(b.dataset.edit)));
  app.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', () => deleteClassFlow(b.dataset.del)));
}

async function addClassFlow(){
  const name = await promptDialog({ title: 'فصل جديد', label: 'اسم الفصل', placeholder: 'مثال: ٣/١ أو الصف الثالث أ' });
  if (!name || !name.trim()) return;
  const grade = await promptDialog({ title: 'الصف', label: 'الصف الدراسي', placeholder: 'مثال: الثالث الابتدائي', value: '' });
  const id = 'cl-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
  const stageNew = state.settings.stage;
  await db.put('classes', { id, name: name.trim(), grade: (grade || '').trim(), stage: stageNew, year: state.settings.year, createdAt: Date.now() });
  // أعمدة سجل الوزارة بتتعمل لوحدها مع الفصل
  const cols = buildDefaultColumns({ classId: id, stage: stageNew, term: state.settings.term, year: state.settings.year });
  await db.bulkPut('assessments', cols);
  track('class_added');
  await reloadClasses();
  invalidate(id);
  toast(`الفصل اتضاف و${cols.length} عمود اتعملوا لوحدهم (${stageNew})`, 'ok', 3600);
  navigate('#/class/' + id);
}

async function editClassFlow(id){
  const c = getClass(id);
  if (!c) return;
  let backEl = null;
  const res = await modal({
    title: 'تعديل الفصل',
    body: `<div class="field"><label for="ec-name">اسم الفصل</label><input id="ec-name" class="input" value="${escapeHtml(c.name)}" autocomplete="off"></div>
      <div class="field"><label for="ec-stage">المرحلة</label>
        <select id="ec-stage" class="input">${STAGES.map(st => `<option value="${st}" ${(c.stage || state.settings.stage) === st ? 'selected' : ''}>${st}</option>`).join('')}</select>
        <p class="tiny muted" style="margin-top:4px">تغيير المرحلة بيعيد بناء الأعمدة على خطة المرحلة الجديدة.</p></div>`,
    actions: [{ label: 'إلغاء', value: null }, { label: 'حفظ', value: 'ok', primary: true }],
    onMount(back){ backEl = back; setTimeout(() => back.querySelector('#ec-name')?.focus(), 60); }
  });
  if (res !== 'ok') return;
  const nameEl = backEl?.querySelector('#ec-name');
  const stageEl = backEl?.querySelector('#ec-stage');
  const newName = String(nameEl ? nameEl.value : c.name).trim() || c.name;
  const newStage = String(stageEl ? stageEl.value : (c.stage || state.settings.stage));
  if (newStage !== (c.stage || '')){
    const old = await db.byIndex('assessments', 'classId', id).catch(() => []);
    let grades = 0;
    for (const a of old){ try { grades += (await db.byIndex('grades', 'aid', a.id)).length; } catch {} }
    const go = await confirmDialog({
      title: 'تغيير المرحلة هيعيد بناء الأعمدة',
      body: `هتبني أعمدة «${newStage}» من جديد: ${planText(newStage)}.${grades ? ` فيه ${grades} درجة مسجلة — الأعمدة اللي ليها نفس الاسم هتفضل بدرجاتها والباقي هيتحذف.` : ' مفيش درجات مسجلة.'} تكمل؟`,
      ok: 'كمّل وابنِ الأعمدة', danger: true
    });
    if (!go) return;
    const r = await rebuildColumnsForStage({ ...c, stage: newStage }, newStage, state.settings.term);
    toast(`اتبنى ${r.total} عمود (${r.kept} محفوظ${r.gradesRemoved ? ' · ' + r.gradesRemoved + ' درجة اتشالت' : ''})`, 'ok', 4200);
  }
  await db.put('classes', { ...c, name: newName, stage: newStage });
  await reloadClasses();
  invalidate(id);
  toast('اتعدل: ' + newName, 'ok');
  renderClasses();
}

async function deleteClassFlow(id){
  const c = getClass(id);
  if (!c) return;
  const ok = await confirmDialog({ title: `حذف ${c.name}؟`, body: 'هيتشال الفصل وكل طلابه ودرجاتهم وحضورهم. مفيش رجوع.', ok: 'احذف', danger: true });
  if (!ok) return;
  const students = await db.byIndex('students', 'classId', id);
  const assessments = await db.byIndex('assessments', 'classId', id);
  const att = await db.byIndex('attendance', 'classId', id);
  const gradeKeys = [];
  for (const a of assessments) {
    const gs = await db.byIndex('grades', 'aid', a.id);
    gradeKeys.push(...gs.map(g => g.id));
  }
  for (const s of students) {
    const gs = await db.byIndex('grades', 'sid', s.id);
    gradeKeys.push(...gs.map(g => g.id));
  }
  await db.bulkDelete('grades', [...new Set(gradeKeys)]);
  await db.bulkDelete('attendance', att.map(a => a.id));
  await db.bulkDelete('students', students.map(s => s.id));
  await db.bulkDelete('assessments', assessments.map(a => a.id));
  await db.del('classes', id);
  invalidate(id);
  await reloadClasses();
  toast('الفصل اتحذف');
  renderClasses();
}

// ---------------- شاشة الفصل ----------------
async function renderClassDetail(id){
  const data = await loadClass(id, { force: true });
  if (!data) { app.innerHTML = '<main><div class="empty">الفصل مش موجود</div></main>'; return; }
  const { cls, students, assessments } = data;
  const prog = classProgress(data);
  app.innerHTML = shell('#/classes', `
    <div class="appbar">
      <button class="iconbtn" data-nav="#/classes" aria-label="رجوع">›</button>
      <div class="title">${escapeHtml(cls.name)}<div class="sub">${students.length} طالب · ${assessments.length} عمود</div></div>
    </div>
    <main>
      <div class="card">
        <div class="row between"><div><div class="tiny muted">تقدم الرصد</div>
          <div style="font-family:var(--font-head);font-size:24px">${prog.pct}%</div>
          <div class="tiny muted">${prog.entered} من ${prog.total} خانة</div></div>
          <div style="width:110px;height:8px;background:var(--line);border-radius:99px;overflow:hidden">
            <div style="width:${prog.pct}%;height:100%;background:var(--teal-700)"></div></div></div>
        <div class="btnrow" style="margin-top:14px">
          <button class="btn primary" data-nav="#/grade/${cls.id}">رصد الدرجات</button>
          <button class="btn" data-nav="#/attendance/${cls.id}">الغياب</button>
        </div>
      </div>
      <div class="btnrow" style="margin-top:12px">
        <button class="btn" data-nav="#/students/${cls.id}">الطلاب (${students.length})</button>
        <button class="btn" data-nav="#/register/${cls.id}">السجل والطباعة</button>
      </div>
      <div class="btnrow" style="margin-top:10px">
        <button class="btn" data-nav="#/analytics/${cls.id}">التحليلات</button>
        <button class="btn" data-nav="#/sheet/${cls.id}">كارت الطالب</button>
      </div>
      <h3 class="section-title">أعمدة الدرجات</h3>
      <div class="list">
        ${assessments.length ? assessments.map((a, i) => `<div class="item">
          <div class="avatar">${i + 1}</div>
          <div class="meta"><div class="t">${escapeHtml(a.title)}</div>
            <div class="s">من ${a.max} · ${fmtDate(a.date)}</div></div>
          <button class="btn sm ghost" data-nav="#/grade/${cls.id}">رصد</button>
        </div>`).join('') : `<div class="empty"><p>مفيش أعمدة بعد.</p>
          <div class="btnrow" style="justify-content:center;margin-top:12px"><button class="btn primary" id="first-col">ضيف أول أسبوع</button></div></div>`}
      </div>
    </main>`);
  bindNav();
  app.querySelector('#first-col')?.addEventListener('click', () => addAssessment(cls.id));
}

// ---------------- اختيار فصل ----------------
async function pickClassThen(kind){
  const classes = await reloadClasses();
  const tab = kind === 'grade' ? '#/grade' : '#/attendance';
  app.innerHTML = shell(tab, `
    <div class="appbar"><div class="title">${kind === 'grade' ? 'رصد الدرجات' : 'تسجيل الغياب'}<div class="sub">اختار الفصل</div></div></div>
    <main><div class="list">
      ${classes.length ? classes.map(c => `<div class="item" data-nav="#/${kind}/${c.id}">
        <div class="avatar">${escapeHtml((c.name || '?').trim().slice(0, 3))}</div>
        <div class="meta"><div class="t">${escapeHtml(c.name)}</div><div class="s">${escapeHtml(c.grade || '')}</div></div>
        <span class="badge info">فتح</span></div>`).join('')
      : `<div class="empty"><div class="big">${icon('book',34)}</div><p>ضيف فصل الأول.</p>
         <div class="btnrow" style="justify-content:center;margin-top:14px"><button class="btn primary" data-nav="#/classes">الفصول</button></div></div>`}
    </div></main>`);
  bindNav();
}

// ---------------- المزيد ----------------
async function renderMore(){
  const s = state.settings;
  const bkp = backupStatus(s);
  app.innerHTML = shell('#/more', `
    <div class="appbar"><div class="title">المزيد</div></div>
    <main>
      <div class="list">
        <div class="item" data-nav="#/assistant"><div class="avatar">${icon('assistant',20)}</div>
          <div class="meta"><div class="t">المساعد</div><div class="s">اسأل عن أي حاجة في التطبيق</div></div></div>
        <div class="item" data-nav="#/video"><div class="avatar">${icon('play',20)}</div>
          <div class="meta"><div class="t">شرح البرنامج بالفيديو</div><div class="s">جولة سريعة — بتشتغل أوفلاين بعد أول تحميل</div></div></div>
        <div class="item" data-nav="#/backup"><div class="avatar">${icon('backup',20)}</div>
          <div class="meta"><div class="t">النسخة الاحتياطية</div><div class="s">${escapeHtml(bkp.text)}</div></div></div>
        <div class="item" data-nav="#/activate"><div class="avatar">${icon('key',20)}</div>
          <div class="meta"><div class="t">رصد برو</div><div class="s" id="act-line">جارٍ الفحص…</div></div></div>
        <div class="item" data-nav="#/settings"><div class="avatar">${icon('settings',20)}</div>
          <div class="meta"><div class="t">الإعدادات وبيانات المدرسة</div><div class="s">${escapeHtml(s.school || 'لسه مش متسجلة')}</div></div></div>
        <div class="item" id="theme-row"><div class="avatar">${icon('moon',20)}</div>
          <div class="meta"><div class="t">الوضع الليلي</div><div class="s">${document.documentElement.dataset.theme === 'dark' ? 'مفتوح' : 'مقفول'}</div></div>
          <button class="btn sm" id="theme-toggle">${document.documentElement.dataset.theme === 'dark' ? 'قفل' : 'فتح'}</button></div>
        <div class="item" data-nav="#/manager"><div class="avatar">${icon('chart',20)}</div>
          <div class="meta"><div class="t">تقارير المدير</div><div class="s">مستوى المدرسة — باقة المدرسة</div></div></div>
        <div class="item" data-nav="#/admin"><div class="avatar">${icon('key',20)}</div>
          <div class="meta"><div class="t">الإدارة</div><div class="s">الطلبات والباقات وتوليد الأكواد</div></div></div>
        <div class="item" data-nav="#/ads-admin"><div class="avatar">${icon('megaphone',20)}</div>
          <div class="meta"><div class="t">إدارة الإعلانات</div><div class="s">محمية برمز — للمعلنين</div></div></div>
        <div class="item" data-nav="#/about"><div class="avatar">${icon('info',20)}</div>
          <div class="meta"><div class="t">عن رصد برو</div><div class="s">الإصدار 2.0 · بناء ${BUILD}</div></div></div>
      </div>
      <p class="tiny muted" style="margin-top:18px;text-align:center">رصد برو بيشتغل على جهازك بدون إنترنت. بياناتك مش بتطلع من الموبايل إلا لو انت صدّرتها بنفسك.</p>
    </main>`);
  bindNav();
  getActivation().then(a => {
    const el = app.querySelector('#act-line');
    if (el) el.textContent = a.active ? `مفعّل · ${a.termLabel || ''} · باقي ${a.daysLeft ?? 0} يوم` : 'نسخة التجربة — فعّل للتحليلات والكارت';
  });
  app.querySelector('#theme-toggle')?.addEventListener('click', async () => {
    const dark = document.documentElement.dataset.theme !== 'dark';
    applyTheme(dark ? 'dark' : 'light');
    await saveSettings({ theme: dark ? 'dark' : 'light' });
    renderMore();
  });
}

// ---------------- الإعدادات ----------------
async function renderSettings(){
  const s = state.settings;
  app.innerHTML = shell('#/more', `
    <div class="appbar"><button class="iconbtn" data-nav="#/more" aria-label="رجوع">›</button>
      <div class="title">الإعدادات</div></div>
    <main>
      <div class="card">
        <h3 style="margin-bottom:12px">بيانات تظهر في السجل المطبوع</h3>
        <div class="field"><label for="f-teacher">اسم المعلم</label><input id="f-teacher" class="input" value="${escapeHtml(s.teacher)}"></div>
        <div class="field"><label for="f-school">المدرسة</label><input id="f-school" class="input" value="${escapeHtml(s.school)}"></div>
        <div class="field"><label for="f-admin">الإدارة التعليمية</label><input id="f-admin" class="input" value="${escapeHtml(s.administration)}"></div>
        <div class="field"><label for="f-dir">المديرية</label><input id="f-dir" class="input" value="${escapeHtml(s.directorate)}"></div>
        <div class="field"><label for="f-subject">المادة</label><input id="f-subject" class="input" value="${escapeHtml(s.subject)}"></div>
        <div class="field"><label for="f-stage">المرحلة</label>
          <select id="f-stage" class="input">${STAGES.map(st => `<option value="${st}" ${s.stage === st ? 'selected' : ''}>${st}</option>`).join('')}</select></div>
        <div class="field"><label for="f-year">العام الدراسي</label><input id="f-year" class="input" value="${escapeHtml(s.year)}"></div>
        <div class="field"><label for="f-term">الترم</label>
          <select id="f-term" class="input">${['الترم الأول', 'الترم الثاني'].map(t => `<option ${s.term === t ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
        <div class="field"><label for="f-pass">درجة النجاح (%)</label><input id="f-pass" class="input" type="number" min="1" max="100" value="${s.passGrade}"></div>
        <button class="btn primary block" id="save-settings">حفظ الإعدادات</button>
      </div>
      <div class="card" style="margin-top:12px">
        <h3 style="margin-bottom:8px">منطقة الخطر</h3>
        <p class="small muted" style="margin-bottom:10px">مسح كل البيانات بيمسح الفصول والطلاب والدرجات من الجهاز. خد نسخة احتياطية الأول.</p>
        <button class="btn danger block" id="wipe">مسح كل البيانات</button>
      </div>
    </main>`);
  bindNav();
  app.querySelector('#save-settings').addEventListener('click', async () => {
    const patch = {
      teacher: app.querySelector('#f-teacher').value.trim(),
      school: app.querySelector('#f-school').value.trim(),
      administration: app.querySelector('#f-admin').value.trim(),
      directorate: app.querySelector('#f-dir').value.trim(),
      subject: app.querySelector('#f-subject').value.trim(),
      stage: app.querySelector('#f-stage').value,
      year: app.querySelector('#f-year').value.trim(),
      term: app.querySelector('#f-term').value,
      passGrade: Number(app.querySelector('#f-pass').value) || 50
    };
    state.settings = await saveSettings(patch);
    toast('اتحفظ', 'ok');
    navigate('#/more');
  });
  app.querySelector('#wipe').addEventListener('click', async () => {
    const ok = await confirmDialog({ title: 'مسح كل البيانات؟', body: 'ده مش هيتشال بالغلط. مش هينفع نرجّع حاجة من غير نسخة احتياطية.', ok: 'امسح الكل', danger: true });
    if (!ok) return;
    await wipeAll();
    state.cache.clear();
    await saveSettings({ onboarded: true, teacher: '', school: '', administration: '', directorate: '', subject: '' });
    state.settings = await getSettings();
    await reloadClasses();
    toast('اتمسح');
    navigate('#/home');
  });
}

// ---------------- النسخ الاحتياطي ----------------
async function renderBackup(){
  const s = state.settings;
  const bkp = backupStatus(s);
  app.innerHTML = shell('#/more', `
    <div class="appbar"><button class="iconbtn" data-nav="#/more" aria-label="رجوع">›</button>
      <div class="title">النسخة الاحتياطية</div></div>
    <main>
      <div class="card">
        <h3>خد نسخة</h3>
        <p class="small muted" style="margin:6px 0 12px">ملف واحد فيه كل فصولك ودرجاتك وغيابك. ابعته لنفسك على واتساب أو درايف، وارجعه على أي موبايل.</p>
        <p class="tiny muted" style="margin-bottom:12px">${escapeHtml(bkp.text)}</p>
        <button class="btn primary block" id="do-backup">نزّل النسخة</button>
      </div>
      <div class="card">
        <h3>استرجع من نسخة</h3>
        <p class="small muted" style="margin:6px 0 12px">اختار ملف النسخة اللي نزّلته قبل كده. الاسترجاع بيستبدل البيانات اللي على الجهاز.</p>
        <button class="btn block" id="do-restore">اختار ملف النسخة</button>
      </div>
      <div class="card">
        <h3>استيراد من التطبيق القديم</h3>
        <p class="small muted" style="margin:6px 0 12px">اختار ملف <b>Rased-backup-*.json</b> اللي نزّلته من التطبيق القديم. الفصول والطلاب والدرجات والغياب بيتنقلوا زي ما هم، والاستيراد بيتكرر بأمان من غير تكرار.</p>
        <button class="btn block" id="import-old">استورد نسخة التطبيق القديم</button>
        <button class="btn ghost block" id="import-codes" style="margin-top:10px">استورد قايمة أكواد قديمة (CSV)</button>
      </div>
      <div class="card">
        <h3>سجل التحويلات</h3>
        <div id="log-list" class="list" style="margin-top:10px"><p class="small muted">جارٍ التحميل…</p></div>
      </div>
      <p class="tiny muted" style="text-align:center;margin-top:14px">النسخة الاحتياطية والترحيل من التطبيق القديم ضمن باقة «برو» — بتفتح بكود التفعيل.</p>
    </main>`);
  bindNav();
  listLog().then(logs => {
    const el = app.querySelector('#log-list');
    if (!el) return;
    if (!logs.length) { el.innerHTML = '<p class="small muted">مفيش تحويلات لسه.</p>'; return; }
    el.innerHTML = logs.slice(0, 8).map(l => `<div class="item"><div class="avatar">↺</div>
      <div class="meta"><div class="t">${l.type === 'old-backup' ? 'نسخة التطبيق القديم' : 'قايمة أكواد قديمة'}</div>
      <div class="s">${new Date(l.at).toLocaleString('ar-EG')} · ${l.type === 'old-backup'
        ? `${l.stats.classes} فصل · ${l.stats.students} طالب · ${l.stats.grades} درجة`
        : `${l.stats.created} كود اتحول · ${l.stats.already} مكرر`}</div></div></div>`).join('')
      + (logs.some(l => l.type === 'legacy-codes') ? '<button class="btn ghost block" id="export-codes" style="margin-top:10px">نزّل خريطة الأكواد (CSV)</button>' : '');
    el.querySelector('#export-codes')?.addEventListener('click', async () => {
      const csv = await codesCsv();
      downloadBlob(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }), `رصد-برو-اكواد-${fileStamp()}.csv`);
      toast('خريطة الأكواد اتنزلت', 'ok');
    });
  });

  app.querySelector('#do-backup').addEventListener('click', async () => {
    const name = await makeBackup();
    state.settings = await getSettings();
    toast(`اتنزلت: ${name}`, 'ok', 3600);
    renderBackup();
  });
  app.querySelector('#import-old').addEventListener('click', async () => {
    const file = await pickFile({ accept: '.json,application/json' });
    if (!file) return;
    try {
      const text = await readTextFile(file);
      const data = JSON.parse(text);
      const stats = await importOldBackup(data);
      state.cache.clear();
      await reloadClasses();
      toast(`اتستورد: ${stats.classes} فصل · ${stats.students} طالب · ${stats.grades} درجة`, 'ok', 4200);
      renderBackup();
    } catch (e) {
      toast(e.message || 'الملف مش صالح', 'err', 4000);
    }
  });

  app.querySelector('#import-codes').addEventListener('click', async () => {
    const file = await pickFile({ accept: '.csv,.txt,text/csv,text/plain' });
    if (!file) return;
    try {
      const text = await readTextFile(file);
      const res = await importLegacyCodesCsv(text);
      toast(`أكواد: ${res.created} اتحولت · ${res.already} كانت متحولة قبل كده`, 'ok', 4200);
      renderBackup();
    } catch (e) {
      toast(e.message || 'الملف مش صالح', 'err', 4000);
    }
  });

  app.querySelector('#do-restore').addEventListener('click', async () => {
    const file = await pickFile({ accept: '.json,application/json' });
    if (!file) return;
    const ok = await confirmDialog({ title: 'استرجاع نسخة؟', body: 'البيانات الحالية على الجهاز هتتستبدل باللي في الملف.', ok: 'استرجع', danger: true });
    if (!ok) return;
    try {
      const res = await restoreBackup(file);
      state.cache.clear();
      state.settings = await getSettings();
      await reloadClasses();
      toast(`اترجعت: ${res.classes} فصل و${res.students} طالب`, 'ok', 3600);
      navigate('#/home');
    } catch (e) {
      toast(e.message || 'الملف مش صالح', 'err', 3600);
    }
  });
}

async function renderAbout(){
  app.innerHTML = shell('#/more', `
    <div class="appbar"><button class="iconbtn" data-nav="#/more" aria-label="رجوع">›</button>
      <div class="title">عن رصد برو</div></div>
    <main>
      <div class="card">
        <h3>رصد برو 2.0</h3>
        <p class="small muted" style="margin-top:8px">سجل درجات وغياب للمرحلة الابتدائية والإعدادية. يشتغل على جهازك بدون إنترنت، يطبع سجل A4، ويصدّر إكسل بمعادلات حقيقية.</p>
        <ul class="small" style="margin-top:12px;padding-inline-start:20px;line-height:2">
          <li>البيانات محفوظة على جهازك (IndexedDB) ومش بتطلع لأي مكان.</li>
          <li>التجربة المجانية ١٤ يوم بتفتح الرصد بس. الأساسي (٥٠ جنيه/الترم) بيضيف طباعة السجل، وبرو (١٠٠) بيفتح الغياب والإكسل والنسخة الاحتياطية والتحليلات والكارت والمساعد.</li>
          <li>البيانات على جهازك، والتطبيق بيشتغل بدون إنترنت بعد أول تحميل.</li>
          <li>اسم المعلم ورقمه بيتستخدموا للتواصل وتفعيل الاشتراك بس — ومفيش أي بيانات طلاب (أسماء أو درجات) بتتبعت لأي سيرفر.</li>
        </ul>
      </div>
    </main>`);
  bindNav();
}

// ---------------- أول تشغيل ----------------
async function renderOnboarding(){
  const s = state.settings;
  document.getElementById('boot')?.remove();
  app.hidden = false;
  app.innerHTML = `
    <div class="appbar"><div class="title">أهلاً بيك في رصد برو<div class="sub">دقيقتين ونبدأ</div></div></div>
    <main>
      <div class="card">
        <h3>عندك نسخة احتياطية من قبل؟</h3>
        <p class="small muted" style="margin:6px 0 12px">لو كنت شغال على موبايل تاني، استرجع ملف النسخة وهتلاقي كل حاجة زي ما هي.</p>
        <button class="btn block" id="ob-restore">استرجع من نسخة</button>
      </div>
      <div class="card">
        <h3>بياناتك</h3>
        <div class="field"><label for="ob-teacher">اسمك (المعلم)</label><input id="ob-teacher" class="input" value="${escapeHtml(s.teacher)}" placeholder="مثال: حسن نabil"></div>
        <div class="field"><label for="ob-school">المدرسة</label><input id="ob-school" class="input" value="${escapeHtml(s.school)}" placeholder="اسم المدرسة"></div>
        <div class="field"><label for="ob-admin">الإدارة التعليمية</label><input id="ob-admin" class="input" value="${escapeHtml(s.administration)}"></div>
        <div class="field"><label for="ob-dir">المديرية</label><input id="ob-dir" class="input" value="${escapeHtml(s.directorate)}"></div>
        <div class="field"><label for="ob-subject">المادة</label><input id="ob-subject" class="input" value="${escapeHtml(s.subject)}" placeholder="مثال: رياضيات"></div>
        <div class="field"><label for="ob-stage">المرحلة</label>
          <select id="ob-stage" class="input">${STAGES.map(st => `<option ${s.stage === st ? 'selected' : ''}>${st}</option>`).join('')}</select></div>
        <div class="field"><label for="ob-class">أول فصل</label><input id="ob-class" class="input" placeholder="مثال: ٣/١"></div>
        <div class="field"><label for="ob-names">أسماء الطلاب (كل اسم في سطر)</label>
          <textarea id="ob-names" class="input" placeholder="محمد أحمد&#10;سارة محمود"></textarea></div>
        <button class="btn primary block" id="ob-start">ابدأ</button>
      </div>
      <p class="tiny muted" style="text-align:center;margin-top:14px">كل ده بيتحفظ على جهازك بس.</p>
    </main>`;
  app.querySelector('#ob-restore').addEventListener('click', async () => {
    const file = await pickFile({ accept: '.json,application/json' });
    if (!file) return;
    try {
      const res = await restoreBackup(file);
      state.cache.clear();
      state.settings = await getSettings();
      await reloadClasses();
      toast(`اترجعت: ${res.classes} فصل و${res.students} طالب`, 'ok', 3600);
      startShell();
      navigate('#/home');
    } catch (e) { toast(e.message || 'الملف مش صالح', 'err', 3600); }
  });
  app.querySelector('#ob-start').addEventListener('click', async () => {
    const val = id => app.querySelector(id).value.trim();
    const teacher = val('#ob-teacher');
    if (!teacher) { toast('اكتب اسمك الأول', 'err'); app.querySelector('#ob-teacher').focus(); return; }
    state.settings = await saveSettings({
      teacher, school: val('#ob-school'), administration: val('#ob-admin'), directorate: val('#ob-dir'),
      subject: val('#ob-subject'), stage: app.querySelector('#ob-stage').value, onboarded: true, createdAt: new Date().toISOString()
    });
    const className = val('#ob-class');
    if (className) {
      const id = 'cl-' + Date.now().toString(36);
      await db.put('classes', { id, name: className, grade: '', stage: state.settings.stage, createdAt: Date.now() });
      const names = val('#ob-names').split(/\r?\n/).map(x => x.trim()).filter(Boolean);
      if (names.length) {
        await db.bulkPut('students', names.map((name, i) => ({ id: 'st-' + Date.now().toString(36) + '-' + i, classId: id, name, order: i, createdAt: Date.now() })));
      }
      await reloadClasses();
      startShell();
      navigate('#/class/' + id);
      return;
    }
    startShell();
    navigate('#/home');
  });
}

// ---------------- الثيم وPWA ----------------
export function applyTheme(mode){
  const dark = mode === 'dark' || (mode === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0A3F4C' : '#0E5566');
}

function startShell(){
  app.hidden = false;
  document.getElementById('boot')?.remove();
}

// ---------------- الإقلاع ----------------
async function boot(){
  applyDir();                      // لغة الواجهة واتجاهها قبل أي رسم
  installTranslator();
  await initStore();
  await ensureTrialStarted();
  // وضع العرض التجريبي: ?demo=1 بيحمّل بيانات تجريبية على جهاز جديد
  const params = new URLSearchParams(location.search);
  if (params.get('demo') === '1') setDemoMode();
  // نسخة الأدمن: صاحب التطبيق داخل بالفعل بمفتاح البائع، مش محتاج شاشة الترحيب
  if (localStorage.getItem('rased-admin-mode') === '1' && !state.settings.onboarded){
    await saveSettings({ onboarded: true, teacher: 'صاحب التطبيق', school: 'رصد برو', subject: 'رياضيات', stage: 'ابتدائي', year: '2026/2027', term: 'الترم الأول' });
    state.settings = await getSettings();
  }
  if (params.get('demo') === '1' && !state.settings.onboarded) {
    const { seedDemoData, seedSchoolDemo } = await import('./seed.js');
    await saveSettings({ onboarded: true, teacher: 'أ. حسن نبيل', school: 'مدرسة النور الابتدائية', administration: 'إدارة وسط القاهرة', directorate: 'مديرية التربية والتعليم بالقاهرة', subject: 'رياضيات', stage: 'ابتدائي', year: '2026/2027', term: 'الترم الأول' });
    state.settings = await getSettings();
    await seedDemoData(db, state.settings);
    await seedSchoolDemo(db, state.settings);
    await reloadClasses();
  }
  applyTheme(state.settings.theme);
  startTelemetry();
  (async () => {
    const a = state.activation || {};
    const classes = await db.all('classes').catch(() => []);
    const students = await db.all('students').catch(() => []);
    const grades = await db.all('grades').catch(() => []);
    setContext({
      name: state.settings.leadName || state.settings.teacher || '',
      phone: state.settings.leadPhone || '',
      tier: a.tier || 'trial',
      subEnd: a.expires || '',
      daysLeft: Number.isFinite(a.daysLeft) ? a.daysLeft : null,
      classes: classes.length, students: students.length, grades: grades.length
    });
    track('app_open');
    refreshUnreadBadge().catch(() => {});
  })().catch(() => {});
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (state.settings.theme === 'auto') applyTheme('auto');
  });
  window.addEventListener('hashchange', route);
  // نسخة الأدمن: مفيش برومبت فيديو للمعلم — دي شاشة صاحب البرنامج
  const parentLink = location.hash.startsWith('#/parent/');
  // نسخة الأدمن: صاحب التطبيق مش محتاج شاشة الاسم والرقم
  if (!parentLink && !state.settings.leadName && localStorage.getItem('rased-admin-mode') !== '1' && params.get('demo') !== '1') {
    document.getElementById('boot')?.remove();
    app.hidden = false;
    const { renderWelcomeFlow } = await import('./views-welcome.js');
    renderWelcomeFlow(app, {
      onFinish: async (lead) => {
        await saveSettings({ leadName: lead.name, leadPhone: lead.phone, teacher: state.settings.teacher || lead.name });
        state.settings = await getSettings();
        if (!state.settings.onboarded){ renderOnboarding(); return; }
        startShell();
        await route();
      }
    });
    return;
  }
  if (!state.settings.onboarded && !parentLink) {
    renderOnboarding();
    return;
  }
  if (!parentLink) startShell();
  else { document.getElementById('boot')?.remove(); app.hidden = false; }
  await route();
  // تسجيل عامل الخدمة للعمل أوفلاين
  if ('serviceWorker' in navigator) {
    try {
      const reg = await navigator.serviceWorker.register('sw.js');
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing;
        nw?.addEventListener('statechange', () => {
          if (nw.state === 'installed' && navigator.serviceWorker.controller) showUpdateBanner();
        });
      });
    } catch (e) { console.warn('SW', e); }
  }
}

function showUpdateBanner(){
  const el = document.createElement('div');
  el.className = 'card';
  el.style.cssText = 'position:fixed;inset-inline:16px;bottom:calc(80px + env(safe-area-inset-bottom));z-index:70;border-color:var(--teal-500);box-shadow:var(--shadow)';
  el.innerHTML = `<div class="row between"><div class="small">فيه نسخة جديدة من رصد برو جاهزة.</div>
    <button class="btn sm primary" id="do-update">تحديث</button></div>`;
  document.body.appendChild(el);
  el.querySelector('#do-update').addEventListener('click', async () => {
    const reg = await navigator.serviceWorker.getRegistration();
    reg?.waiting?.postMessage({ type: 'SKIP_WAITING' });
    setTimeout(() => location.reload(), 300);
  });
}

boot().catch(err => {
  console.error(err);
  document.getElementById('boot').innerHTML = `<p style="color:#fff;padding:24px;text-align:center">حصل خطأ في التشغيل: ${escapeHtml(err?.message || '')}</p>`;
});

/* ---------- سحب للتحديث ---------- */
(function pullToRefresh(){
  if (!('ontouchstart' in window)) return;
  const bar = document.createElement('div');
  bar.className = 'ptr';
  bar.innerHTML = '<span class="ptr-ico" aria-hidden="true">↓</span><span id="ptr-txt">اسحب للتحديث</span>';
  document.body.appendChild(bar);
  const txt = bar.querySelector('#ptr-txt');
  const TH = 72;
  let startY = 0, dy = 0, pulling = false, busy = false;
  addEventListener('touchstart', e => {
    if (busy || e.touches.length !== 1) return;
    if (window.scrollY > 0 || document.getElementById('modal-root')?.children.length) return;
    startY = e.touches[0].clientY; dy = 0; pulling = true;
  }, { passive: true });
  addEventListener('touchmove', e => {
    if (!pulling) return;
    dy = e.touches[0].clientY - startY;
    if (dy <= 0 || window.scrollY > 0) { bar.classList.remove('on'); if (dy <= 0) pulling = false; return; }
    bar.classList.add('on');
    txt.textContent = dy >= TH ? 'سيب عشان تحدّث' : 'اسحب للتحديث';
  }, { passive: true });
  addEventListener('touchend', async () => {
    if (!pulling) return;
    pulling = false;
    if (dy < TH) { bar.classList.remove('on'); dy = 0; return; }
    busy = true;
    txt.textContent = 'بيحدّث…';
    bar.classList.add('busy');
    try {
      const reg = await navigator.serviceWorker?.getRegistration();
      if (reg?.waiting) {
        reg.waiting.postMessage({ type: 'SKIP_WAITING' });
        await new Promise(r => setTimeout(r, 500));
      } else if (reg) {
        await reg.update().catch(() => {});
      }
    } catch {}
    location.reload();
  });
})();
