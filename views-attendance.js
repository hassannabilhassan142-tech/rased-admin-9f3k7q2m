// views-attendance.js — تسجيل الغياب: «كل الفصل حاضر» بضغطة + تحديد الغايبين
import { db } from './db.js?v=176';
import { loadClass, invalidate } from './store.js?v=176';
import { escapeHtml, toast, todayISO, fmtDate, fmtDay, confirmDialog, flashSaved } from './util.js?v=176';
import { ATT_STATUS } from './calc.js?v=176';
import { icon } from './icons.js?v=176';
import { t } from './i18n.js?v=176';
import { classSwitcherHtml, bindClassSwitcher } from './clsswitch.js?v=176';

export async function renderAttendanceView(root, classId){
  const data = await loadClass(classId, { force: true });
  if (!data) { root.innerHTML = '<div class="empty">الفصل مش موجود</div>'; return; }
  const { cls, students } = data;

  const dates = [...new Set(data.attendance.map(a => a.date))].sort().reverse();
  let date = todayISO();   // الغياب بيفتح على النهاردة دايمًا — مش على آخر يوم مسجّل

  root.innerHTML = `
    <div class="appbar">
      <button class="iconbtn" data-nav="#/class/${cls.id}" aria-label="رجوع">›</button>
      <div class="title">${escapeHtml(cls.name)}<div class="sub">${t('att_sub')}</div></div>
    </div>
    <div style="padding:0 12px 6px">${await classSwitcherHtml(cls.id, 'attendance')}</div>
    <main>
      <div class="card">
        <div class="row between" style="margin-bottom:12px">
          <div>
            <div class="tiny muted">${t('att_school_day')}</div>
            <div style="font-family:var(--font-head);font-size:18px" id="date-label">—</div>
          </div>
          <input type="date" id="att-date" class="input" style="width:auto;min-width:160px" value="${date}">
        </div>
        <div class="btnrow">
          <button class="btn primary" id="all-present">${t('att_all_present')}</button>
          <button class="btn" id="save-note">${t('att_summary')}</button>
        </div>
      </div>
      <div id="att-summary" class="card" style="margin-top:12px"></div>
      <div id="att-list" class="list" style="margin-top:12px"></div>
    </main>`;
  bindClassSwitcher(root, cls?.id);

  const listEl = root.querySelector('#att-list');
  const sumEl = root.querySelector('#att-summary');
  const dateLabel = root.querySelector('#date-label');
  const dateInput = root.querySelector('#att-date');

  const statusOf = new Map();   // studentId → status

  async function loadDate(d){
    date = d;
    dateLabel.textContent = `${fmtDay(d)} ${fmtDate(d)}`;
    statusOf.clear();
    const rows = data.attendance.filter(a => a.date === d);
    rows.forEach(r => statusOf.set(r.studentId, r.status));
    draw();
  }

  function counts(){
    const c = { present: 0, absent: 0, late: 0, excused: 0, none: 0 };
    students.forEach(s => { const st = statusOf.get(s.id); if (!st) c.none++; else c[st]++; });
    return c;
  }

  function draw(){
    if (!students.length) {
      listEl.innerHTML = `<div class="empty"><div class="big">${icon('users',34)}</div><p>ضيف طلاب الأول.</p></div>`;
      sumEl.innerHTML = '';
      return;
    }
    listEl.innerHTML = students.map(s => {
      const st = statusOf.get(s.id);
      return `<div class="att-row ${st === 'absent' ? 'absent' : ''}" data-id="${s.id}">
        <div class="name">${escapeHtml(s.name)}</div>
        <div class="seg">
          ${Object.entries(ATT_STATUS).map(([k, v]) => `
            <button data-v="${k}" aria-pressed="${st === k}" title="${t('att_' + k)}" aria-label="${t('att_' + k)} — ${escapeHtml(s.name)}">${t('att_short_' + k)}</button>`).join('')}
        </div>
      </div>`;
    }).join('');
    const c = counts();
    sumEl.innerHTML = `
      <div class="row between" style="gap:6px;flex-wrap:wrap">
        <div><div class="tiny muted">${t('att_present')}</div><div style="font-family:var(--font-head);font-size:20px;color:var(--ok)">${c.present}</div></div>
        <div><div class="tiny muted">${t('att_absent')}</div><div style="font-family:var(--font-head);font-size:20px;color:var(--err)">${c.absent}</div></div>
        <div><div class="tiny muted">${t('att_excused')}</div><div style="font-family:var(--font-head);font-size:20px;color:var(--teal-600)">${c.excused}</div></div>
        <div><div class="tiny muted">${t('att_late')}</div><div style="font-family:var(--font-head);font-size:20px;color:var(--warn)">${c.late}</div></div>
        <div><div class="tiny muted">${t('att_none')}</div><div style="font-family:var(--font-head);font-size:20px">${c.none}</div></div>
      </div>
      <p class="tiny muted" style="margin-top:6px;text-align:center">المجموع: ${c.present + c.absent + c.excused + c.late + c.none} من ${students.length}${c.none ? ' — فيه ' + c.none + ' مش مسجل' : ''}</p>`;
  }

  async function setStatus(sid, status){
    statusOf.set(sid, status);
    const id = `${classId}::${date}::${sid}`;
    await db.put('attendance', { id, classId, date, studentId: sid, status, at: Date.now() });
    invalidate(classId);
    flashSaved();
    draw();
  }

  listEl.addEventListener('click', async e => {
    const btn = e.target.closest('button[data-v]');
    if (!btn) return;
    const row = btn.closest('.att-row');
    const sid = row.dataset.id;
    const v = btn.dataset.v;
    if (statusOf.get(sid) === v) {   // الضغط تاني يلغي التسجيل
      statusOf.delete(sid);
      await db.del('attendance', `${classId}::${date}::${sid}`);
      invalidate(classId);
      flashSaved('اتشال');
      draw();
      return;
    }
    await setStatus(sid, v);
  });

  root.querySelector('#all-present').addEventListener('click', async () => {
    if (!students.length) return;
    const id = `${classId}::${date}`;
    const existing = data.attendance.filter(a => a.date === date);
    if (existing.some(a => a.status === 'absent') ) {
      const ok = await confirmDialog({ title: 'تحويل الكل لحاضر؟', body: 'ده هيمسح تسجيل الغياب في اليوم ده.', ok: 'اعمل الكل حاضر', danger: true });
      if (!ok) return;
    }
    const rows = students.map(s => ({ id: `${classId}::${date}::${s.id}`, classId, date, studentId: s.id, status: 'present', at: Date.now() }));
    await db.bulkPut('attendance', rows);
    import('./telemetry.js?v=176').then(m => m.track('attendance_saved')).catch(() => {});
    rows.forEach(r => statusOf.set(r.studentId, 'present'));
    invalidate(classId);
    flashSaved();
    draw();
    toast(`كل الفصل حاضر — ${students.length} طالب`, 'ok');
  });

  root.querySelector('#save-note').addEventListener('click', () => {
    const c = counts();
    toast(`حاضر ${c.present} · غايب ${c.absent} · متأخر ${c.late} · مش مسجل ${c.none}`);
  });

  dateInput.addEventListener('change', () => loadDate(dateInput.value || todayISO()));

  await loadDate(date);
}
