// views-grade.js — شاشة الرصد: Enter بينقل، رفض الحروف والسالب، تحقق من الحد، رسم افتراضي للصفوف
import { db } from './db.js';
import { state, loadClass, setGrade, setAbsent, setShade } from './store.js';
import { normalizeNumberInput, fmt, escapeHtml, toast, modal, todayISO, fmtDate, promptDialog, confirmDialog, flashSaved as flashSavedChip } from './util.js';
import { speechSupported, listenOnce, parseSpokenEntry, parseSpokenEntries, matchStudents } from './voice.js';
import { validateGrade, gradeLabel, sortStudents, filterByTerm, ALL_TERMS } from './calc.js';
import { icon } from './icons.js';
import { logGradeChange } from './changelog.js';
import { t } from './i18n.js';
import { track } from './telemetry.js';
import { classSwitcherHtml, bindClassSwitcher } from './clsswitch.js';
import { termBarHtml, bindTermBar } from './termbar.js';
import { planFor, weekGroups, buildDefaultColumns } from './defaults.js';

let ROW_H = 52;   // بنقيسه من أول صف بعد الرسم وبنصحّحه لوحده
const blkSel = new Map();   // مجموعة الأسابيع المختارة لكل فصل (1..5 | 'final' | 'all')

/** شريط مجموعات الأسابيع الأربعة — نفس تقسيم سجل الوزارة */
function blockBarHtml(stage, blk){
  const groups = weekGroups(stage);
  if (!groups.length) return '';
  const chip = (val, label) => `<button class="chip-blk${String(blk) === String(val) ? ' on' : ''}" data-blk="${val}">${label}</button>`;
  return `<div class="blkbar" id="blk-bar">${groups.map(g => chip(g.n, `${g.from}-${g.to}`)).join('')}${chip('final', 'النهائي')}${chip('all', 'الكل')}</div>`;
}

/** اسم مختصر لرأس العمود عشان الجدول يفضل مضغوط على الموبايل (الاسم الكامل في التلميح) */
function shortColTitle(title, i){
  const t0 = String(title || '').trim();
  const m = /^الأسبوع\s+(.+)$/.exec(t0);
  if (m) return m[1];
  const m2 = /^اختبار\s+(.+)$/.exec(t0);
  if (m2) return /شهر/.test(m2[1]) ? 'امتحان' : 'اختبار ' + m2[1];
  return t0 || String(i + 1);
}

// طابور الكتابات اللي مااتحفظتش: بنعيد المحاولة عند التنقل وقفل الصفحة (شبكة أمان، مش الأساس)
const pendingWrites = new Map();   // recId -> { store:'grades', row }

async function flushPendingWrites(){
  if (!pendingWrites.size) return { ok: 0, fail: 0 };
  let ok = 0, fail = 0;
  for (const [recId, item] of [...pendingWrites]){
    try {
      if (item.row) await db.putVerified('grades', item.row);
      else await db.del('grades', recId);
      pendingWrites.delete(recId);
      ok++;
    } catch { fail++; }
  }
  return { ok, fail };
}

if (typeof window !== 'undefined' && !window.__rasedFlushHooked){
  window.__rasedFlushHooked = true;
  const retry = () => { flushPendingWrites().catch(() => {}); };
  window.addEventListener('pagehide', retry);
  window.addEventListener('beforeunload', retry);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') retry(); });
  window.addEventListener('hashchange', retry);
}

if (typeof window !== 'undefined' && !window.__rasedDbBlockedHooked){
  window.__rasedDbBlockedHooked = true;
  window.addEventListener('rased-db-blocked', () => {
    // قاعدة البيانات مقفولة من تاب تاني: بنوقف الإدخال بدل ما نسمح بكتابة مش هتتحفظ
    try {
      toast('الكتابة اتوقفت: قاعدة البيانات مفتوحة في تاب تاني للتطبيق. اقفل التاب التاني وارجع للشاشة دي.', 'err', 8000);
      document.querySelectorAll('#grid input').forEach(i => { i.readOnly = true; i.setAttribute('aria-disabled', 'true'); });
      const wrap = document.querySelector('.gridwrap');
      if (wrap && !document.querySelector('#db-blocked-banner')){
        const b = document.createElement('div');
        b.id = 'db-blocked-banner';
        b.className = 'card';
        b.style.cssText = 'margin:0 12px 10px;border:1px solid var(--err);background:var(--err-soft)';
        b.innerHTML = '<p class="small" style="margin:0">الإدخال متوقف مؤقتًا لأن التطبيق مفتوح في تاب تاني. اقفل التاب التاني وافتح الشاشة من جديد — الدرجات اللي قبل كده محفوظة.</p>';
        wrap.parentElement?.insertBefore(b, wrap);
      }
    } catch {}
  });
}

export async function renderGradeView(root, classId){
  const data = await loadClass(classId);
  if (!data) { root.innerHTML = '<div class="empty">الفصل مش موجود</div>'; return; }
  const { cls, students } = data;
  // الأعمدة بتتفلتر على الترم المختار في الإعدادات (والعمود من غير ترم بيظهر في الترمين)
  const stageNow = cls.stage || state.settings.stage;
  const plan = planFor(stageNow);
  const groups = weekGroups(stageNow);
  const allCols = filterByTerm(data.assessments, state.settings.term);
  // فصل على الموديل القديم (مفيش block/comp): بنعرض كل أعمدته زي ما هي، مفيش أي درجة بتختفي
  const isLegacy = allCols.length > 0 && allCols.every(a => !a.block && !a.comp);
  let blk = groups.length && !isLegacy ? (blkSel.get(classId) ?? 1) : 'all';
  const assessments = isLegacy ? allCols
    : !groups.length ? allCols
    : blk === 'all' ? allCols
    : blk === 'final' ? allCols.filter(a => a.kind === 'اختبار' || !a.week)
    : allCols.filter(a => a.block === Number(blk));
  const nCols = assessments.length;

  root.innerHTML = `
    <div class="appbar">
      <button class="iconbtn" data-nav="#/class/${cls.id}" aria-label="رجوع">›</button>
      <div class="title">${escapeHtml(cls.name)}<div class="sub">${t('grade_sub')}</div></div>
      <button class="iconbtn" id="add-col" aria-label="أسبوع جديد">＋</button>
    </div>
    <div id="cls-switch-slot" style="padding:0 12px 6px;display:flex;gap:8px;align-items:center;flex-wrap:wrap">${await classSwitcherHtml(cls.id, 'grade')}${termBarHtml()}</div>
    <main>
      <div class="gradebar">
        <span class="pill" id="prog-pill">—</span>
        <span class="pill" id="blk-max" hidden>—</span>
        <span class="save-dot" id="save-dot">${t('saved')}</span>
        <span class="pill" id="err-pill" hidden style="background:var(--err-soft);color:var(--err)">0 خطأ</span>
        <button class="btn sm ghost" id="mic" aria-label="إدخال بالصوت" style="display:inline-flex;align-items:center;gap:6px">${icon('mic', 18)} ${t('grade_voice')}</button>
        <button class="btn sm ghost" id="paste-grades">${t('grade_paste_excel')}</button>
        <button class="btn sm ghost" id="pad-toggle" aria-pressed="false">لوحة أرقام</button>
        <input id="grade-search" class="input" type="search" autocomplete="off" placeholder="${t('grade_search_ph')}"
               style="flex:1 1 140px;min-width:120px;padding:6px 10px;font-size:13px">
      </div>
      ${isLegacy ? '' : blockBarHtml(stageNow, blk)}
      ${isLegacy && plan.official ? `<div class="card" id="legacy-note" style="margin:0 12px 10px">
        <p class="small" style="margin:0 0 8px">الفصل ده لسه على الموديل القديم (${allCols.length} عمود). كل أعمدته ودرجاته ظاهرة تحت زي ما هي — مفيش حاجة اختفت.</p>
        <button class="btn sm primary" id="convert-legacy">حوّله لموديل سجل الوزارة</button>
        <p class="tiny muted" style="margin:8px 0 0">التحويل بيحافظ على كل درجة: كل عمود قديم بيتحوّل لمكوّن «الدرجة القديمة» جوه أسبوعه، ومفيش أي صف بيتحذف.</p>
      </div>` : ''}
      <div class="gridbox"><div id="grid-holder"></div></div>
      <div class="card" id="class-stats" style="margin-top:14px"></div>
      <p class="tiny muted" id="swipe-hint" style="margin-top:8px">اسحب على الجدول شمال لآخر أعمدة المجموعة (${assessments.length} عمود ظاهر).</p>
      <p class="tiny muted" style="margin-top:6px">الدرجة بتتحفظ لوحدها أول ما تخرج من الخانة. الحروف والسالبة مرفوضة، والدرجة أكبر من الحد بتتعلّم بالأحمر ومش بتتحسب.</p>
    </main>`;

  bindClassSwitcher(root);
  bindTermBar(root, () => renderGradeView(root, classId));
  const holder = root.querySelector('#grid-holder');
  root.querySelector('#convert-legacy')?.addEventListener('click', async () => {
    const go = await confirmDialog({ title: 'تحويل الفصل لموديل الوزارة', body: `هيتحوّل ${allCols.length} عمود لمكانهم جوه مجموعات الأسابيع، وكل درجة بتفضل زي ما هي. مفيش حذف.`, ok: 'حوّل', });
    if (!go) return;
    let n = 0;
    for (const a of allCols){
      const w = Number(a.week) || (n + 1);
      await db.put('assessments', { ...a, comp: a.comp || 'legacy', week: w, block: Math.floor((w - 1) / 4) + 1, short: a.short || 'الدرجة القديمة' });
      n++;
    }
    toast(`اتحوّل ${n} عمود — الدرجات زي ما هي`, 'ok', 3600);
    blkSel.set(classId, 'all');
    renderGradeView(root, classId);
  });
  root.querySelectorAll('#blk-bar .chip-blk').forEach(b => b.addEventListener('click', () => {
    blkSel.set(classId, b.dataset.blk === 'final' || b.dataset.blk === 'all' ? b.dataset.blk : Number(b.dataset.blk));
    renderGradeView(root, classId);
  }));

  // إدخال بالصوت: «اسم الطالب والدرجة» → مراجعة → حفظ
  root.querySelector('#mic')?.addEventListener('click', () => {
    // مفيش سكوت: أي حالة تمنع الإدخال بالصوت لازم تطلع رسالة واضحة
    if (!speechSupported()) { toast('المتصفح ده مش بيدعم الإدخال بالصوت — اكتب الدرجة عادي.', 'err', 4000); return; }
    const micFail = (code) => {
      const c = String(code || '');
      if (c === 'not-allowed' || c === 'service-not-allowed') toast('لازم تسمح للميكروفون من إعدادات المتصفح — وبعدها جرّب تاني.', 'err', 4500);
      else if (c === 'audio-capture') toast('مفيش ميكروفون متاح على الجهاز — اكتب الدرجة عادي.', 'err', 4500);
      else if (c === 'network') toast('الإنترنت مقطوع، والتعرف على الصوت محتاج نت — اكتب الدرجة عادي.', 'err', 4500);
      else toast('مسمعتش بوضوح — جرّب تاني أو اكتب الدرجة عادي.', 'err', 4000);
    };
    toast('اتكلم: اسم الطالب والدرجة — مثال: محمد أحمد خمسة وعشرين');
    try {
      listenOnce({
        onPartial: t => toast('بيسجل: ' + t),
        onResult: t => voiceConfirm(root, cls, students, assessments, t),
        onError: e => micFail(e)
      });
    } catch (err) { micFail(err && err.name); }
  });

  if (!students.length) {
    holder.innerHTML = `<div class="empty"><div class="big">${icon('users',34)}</div><p>مفيش طلاب في الفصل ده لسه.</p>
      <div class="btnrow" style="justify-content:center;margin-top:14px">
        <a class="btn primary" href="#/students/${cls.id}">ضيف طلاب</a></div></div>`;
    root.querySelector('#prog-pill').textContent = '0%';
    root.querySelector('#class-stats').innerHTML = '<p class="muted small">ابدأ بضيف طلاب الفصل، وبعدها ابدأ الرصد.</p>';
    root.querySelector('#add-col').addEventListener('click', () => addAssessment(cls.id, root));
    return;
  }
  if (!nCols) {
    holder.innerHTML = `<div class="empty"><div class="big">${icon('calendar',34)}</div><p>مفيش أعمدة درجات بعد. ضيف أول أسبوع.</p>
      <div class="btnrow" style="justify-content:center;margin-top:14px">
        <button class="btn primary" id="first-col">ضيف أول أسبوع</button></div></div>`;
    root.querySelector('#first-col').addEventListener('click', () => addAssessment(cls.id, root));
    root.querySelector('#add-col').addEventListener('click', () => addAssessment(cls.id, root));
    root.querySelector('#prog-pill').textContent = '0%';
    return;
  }

  // ---------- بناء الجدول ----------
  holder.innerHTML = `
    <div class="gridwrap" id="gridwrap">
      <table class="grid" id="grid">
        <thead>
          <tr>
            <th class="name-col">${t('col_student')}</th>
            ${assessments.map((a, i) => `<th data-col="${i}" title="${escapeHtml(a.title)} — الحد ${a.max}" style="cursor:pointer">${a.week ? `<span class="wkn">أ${a.week}</span>` : ''}${escapeHtml(a.short || shortColTitle(a.title, i))}<br><span style="font-weight:400">من ${a.max}</span></th>`).join('')}

          </tr>
        </thead>
        <tbody id="gbody"></tbody>
      </table>
    </div>`;

  const wrap = holder.querySelector('#gridwrap');
  const tbody = holder.querySelector('#gbody');
  const progPill = root.querySelector('#prog-pill');
  const blkMaxPill = root.querySelector('#blk-max');
  if (blkMaxPill && groups.length){
    const sum = assessments.reduce((s, a) => s + Number(a.max || 0), 0);
    const lbl = blk === 'final' ? 'الاختبارات' : blk === 'all' ? 'الترم كله' : `مجموعة ${blk}`;
    if (sum){ blkMaxPill.hidden = false; blkMaxPill.textContent = `${lbl}: أقصى ${sum}`; }
  }
  const errPill = root.querySelector('#err-pill');
  const statsEl = root.querySelector('#class-stats');

  const rowState = students.map(st => {
    const m = data.grades.get(st.id) || new Map();
    const vals = assessments.map(a => {
      const v = m.has(a.id) ? m.get(a.id) : null;
      return v === null || v === undefined ? null : Number(v);
    });
    const abs = new Set((data.absent && data.absent.get(st.id)) ? [...data.absent.get(st.id)] : []);
    const shade = new Map((data.shades && data.shades.get(st.id)) ? [...data.shades.get(st.id)] : []);
    return { st, vals, invalid: new Set(), abs, shade };
  });

  function rowTotals(rs){
    let sum = 0, count = 0, maxSum = 0;
    rs.vals.forEach((v, i) => {
      const a = assessments[i];
      const ok = v !== null && Number.isFinite(v) && v >= 0 && v <= a.max && !rs.invalid.has(i);
      if (ok) { sum += v; count++; maxSum += a.max; }
    });
    return { sum, count, avg: count ? sum / count : null, percent: maxSum ? (sum / maxSum) * 100 : null };
  }

  let saveTimer = null;
  function flashSaved(){
    try { navigator.vibrate?.(8); } catch {}      // إحساس خفيف عند الحفظ
    const dot = root.querySelector('#save-dot');
    if (!dot) return;
    dot.classList.add('on', 'pulse');
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => dot.classList.remove('on', 'pulse'), 1400);
  }

  function updateProgress(){
    let entered = 0, errors = 0;
    rowState.forEach(rs => { entered += rs.vals.filter(v => v !== null).length; errors += rs.invalid.size; });
    const total = students.length * nCols;
    const pct = total ? Math.round(entered / total * 100) : 0;
    progPill.textContent = `اتسجل ${entered} من ${total} خانة · ${pct}%`;
    progPill.title = `${students.length} طالب × ${nCols} عمود ظاهر = ${total} خانة`;
    errPill.hidden = errors === 0;
    errPill.textContent = `${errors} خطأ`;
    const withData = rowState.filter(rs => rowTotals(rs).count > 0);
    const avgPct = withData.length ? withData.reduce((s, rs) => s + rowTotals(rs).percent, 0) / withData.length : null;
    statsEl.innerHTML = `
      <div class="row between">
        <div><div class="tiny muted">${t('stat_class_avg')}</div><div style="font-family:var(--font-head);font-size:22px;color:var(--teal-700)">${avgPct === null ? '—' : fmt(Math.round(avgPct * 10) / 10) + '%'}</div></div>
        <div><div class="tiny muted">${t('stat_with_data')}</div><div style="font-family:var(--font-head);font-size:22px">${withData.length} من ${students.length}</div></div>
        <div><div class="tiny muted">${t('stat_cols')}</div><div style="font-family:var(--font-head);font-size:22px">${nCols}</div></div>
      </div>`;
  }

  function rowHtml(rs, index){
    const t = rowTotals(rs);
    return `<tr data-row="${index}" style="height:${ROW_H}px">
      <td class="name-col"><div class="nm">${escapeHtml(rs.st.name)}</div>
        <div class="sumline">
          <span class="s-sum" data-sum="${index}">${t.count ? fmt(t.sum) : '—'}</span>
          <span class="dot">·</span>
          <span class="s-avg" data-avg="${index}">${t.avg === null ? '—' : fmt(Math.round(t.avg * 10) / 10)}</span>
          <span class="dot">·</span>
          <span class="s-grade" data-grade="${index}">${t.percent === null ? '—' : escapeHtml(gradeLabel(t.percent, Number(state.settings.passGrade) || 50))}</span>
        </div></td>
      ${rs.vals.map((v, i) => {
        const isAbs = rs.abs && rs.abs.has(i);
        const shade = rs.shade && rs.shade.get(i);
        return `
        <td class="cell ${rs.invalid.has(i) ? 'invalid' : ''} ${isAbs ? 'is-absent' : ''} ${shade ? 'is-shaded' : ''}">
          <input data-r="${index}" data-c="${i}" inputmode="decimal" autocomplete="off" enterkeyhint="next"
                 class="${isAbs ? 'absent-cell' : ''}${shade ? ' shaded-cell' : ''}"
                 title="${shade ? escapeHtml('تظليل: ' + shade) : ''}"
                 value="${isAbs ? 'غائب' : (v === null ? '' : fmt(v))}" aria-label="${escapeHtml(assessments[i].title)} — ${escapeHtml(rs.st.name)}">
          ${shade ? '<span class="shade-mark" aria-hidden="true"></span>' : ''}
        </td>`;
      }).join('')}
    </tr>`;
  }

  // ---------- فلتر بالاسم ----------
  const normName = (x) => String(x || '')
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')   // تشكيل وتطويل
    .replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ').trim().toLowerCase();
  let nameFilter = '';
  const viewIdx = () => {
    const q = normName(nameFilter);
    if (!q) return rowState.map((_, i) => i);
    return rowState.map((_, i) => i).filter(i => normName(rowState[i].st.name).includes(q));
  };

  // ---------- رسم افتراضي (virtual scroll) ----------
  let painting = false;
  function paint(force = false){
    const idx = viewIdx();
    const scrollTop = wrap.scrollTop;
    const viewH = wrap.clientHeight || 500;
    const start = Math.max(0, Math.floor(scrollTop / ROW_H) - 5);
    const end = Math.min(idx.length, Math.ceil((scrollTop + viewH) / ROW_H) + 5);
    if (!force && tbody.dataset.start === String(start) && tbody.dataset.end === String(end) && tbody.dataset.n === String(idx.length)) return;
    // نحفظ الخانة اللي فيها المؤشر عشان مايتلخبطش المستخدم وقت الرسم
    const act = document.activeElement;
    const keep = (act && act.tagName === 'INPUT' && tbody.contains(act))
      ? { r: act.dataset.r, c: act.dataset.c, s: act.selectionStart, e: act.selectionEnd }
      : null;
    painting = true;
    const padTop = start * ROW_H;
    const padBottom = (idx.length - end) * ROW_H;
    let html = '';
    if (padTop) html += `<tr style="height:${padTop}px"><td colspan="${nCols + 1}" style="padding:0;border:0"></td></tr>`;
    for (let i = start; i < end; i++){ const ri = idx[i]; html += rowHtml(rowState[ri], ri); }
    if (!idx.length) html += `<tr><td colspan="${nCols + 1}" style="text-align:center;padding:18px;color:var(--ink2)">${t('grade_search_none')}</td></tr>`;
    if (padBottom) html += `<tr style="height:${padBottom}px"><td colspan="${nCols + 1}" style="padding:0;border:0"></td></tr>`;
    tbody.innerHTML = html;
    tbody.dataset.start = start; tbody.dataset.end = end; tbody.dataset.n = String(idx.length);
    // ارتفاع الصف الحقيقي (الاسم الطويل بيلفّ) — نظبط عليه حسابات السكرول
    const probe = tbody.querySelector('tr[data-row]');
    if (probe){
      const h = Math.round(probe.getBoundingClientRect().height);
      if (h > 20 && Math.abs(h - ROW_H) > 1){ ROW_H = h; painting = false; paint(true); return; }
    }
    if (keep){
      const back = tbody.querySelector(`input[data-r="${keep.r}"][data-c="${keep.c}"]`);
      if (back){ back.focus({ preventScroll: true }); try { back.setSelectionRange(keep.s, keep.e); } catch {} }
    }
    painting = false;
  }

  root.querySelector('#grade-search')?.addEventListener('input', (e) => {
    nameFilter = e.target.value;
    wrap.scrollTop = 0;
    tbody.dataset.start = ''; tbody.dataset.end = ''; tbody.dataset.n = '';
    paint(true);
  });

  wrap.addEventListener('scroll', () => { paint(); }, { passive: true });
  window.addEventListener('resize', () => paint(true));

  function focusCell(r, c){
    const idx = Math.max(0, Math.min(rowState.length - 1, r));
    const col = Math.max(0, Math.min(nCols - 1, c));
    const target = idx * ROW_H;
    if (target < wrap.scrollTop || target + ROW_H > wrap.scrollTop + wrap.clientHeight) {
      wrap.scrollTop = Math.max(0, target - wrap.clientHeight / 2);
    }
    paint();
    requestAnimationFrame(() => {
      const input = tbody.querySelector(`input[data-r="${idx}"][data-c="${col}"]`);
      if (input) { input.focus(); input.select(); }
    });
  }

  function refreshRow(i){
    const rs = rowState[i];
    const t = rowTotals(rs);
    const sum = tbody.querySelector(`[data-sum="${i}"]`);
    const avg = tbody.querySelector(`[data-avg="${i}"]`);
    const gr = tbody.querySelector(`[data-grade="${i}"]`);
    if (sum) sum.textContent = t.count ? fmt(t.sum) : '—';
    if (avg) avg.textContent = t.avg === null ? '—' : fmt(Math.round(t.avg * 10) / 10);
    if (gr) gr.textContent = t.percent === null ? '—' : gradeLabel(t.percent, Number(state.settings.passGrade) || 50);
  }

  // ---------- لوحة أرقام كبيرة للرصد السريع ----------
  function mountPad(){
    const bar = root.querySelector('.gradebar');
    const btn = root.querySelector('#pad-toggle');
    if (!btn) return;
    let on = localStorage.getItem('rased-keypad') === '1';
    document.querySelectorAll('#numpad').forEach(n => n.remove());
    document.querySelectorAll('style[data-numpad]').forEach(n => n.remove());
    document.body.classList.remove('pad-open');
    const pad = document.createElement('div');
    pad.id = 'numpad';
    pad.setAttribute('role', 'group');
    pad.setAttribute('aria-label', 'لوحة الأرقام');
    pad.innerHTML = `
      <div class="np-grid">
        ${[1,2,3,4,5,6,7,8,9].map(n => `<button type="button" class="np-key" data-k="${n}">${n}</button>`).join('')}
        <button type="button" class="np-key np-util" data-k="clear" aria-label="امسح">⌫</button>
        <button type="button" class="np-key" data-k="0">0</button>
        <button type="button" class="np-key np-util" data-k="dot" aria-label="فاصلة عشرية">.</button>
        <button type="button" class="np-key np-util np-abs" data-k="absent" aria-label="غائب">غ</button>
        <button type="button" class="np-key np-util np-shade" data-k="shade" aria-label="سبب التظليل">ظ</button>
      </div>
      <div class="np-side">
        <button type="button" class="np-key np-move" data-k="prev" aria-label="الطالب السابق">▲</button>
        <button type="button" class="np-key np-move" data-k="next" aria-label="الطالب اللي بعده">▼</button>
        <button type="button" class="np-key np-done" data-k="done">تم</button>
      </div>`;
    pad.style.cssText = 'position:fixed;bottom:0;left:0;right:0;z-index:60;display:none;background:var(--surface,#fff);border-top:1px solid #E2EAEC;box-shadow:0 -6px 18px rgba(14,85,102,.12);padding:8px 10px calc(8px + env(safe-area-inset-bottom));';
    pad.style.maxWidth = '520px';
    pad.style.margin = '0 auto';
    document.body.appendChild(pad);

    const apply = (v) => {
      if (on) {
        btn.setAttribute('aria-pressed', 'true'); btn.classList.add('primary');
        pad.style.display = 'flex'; pad.style.gap = '8px'; pad.style.alignItems = 'stretch';
        document.body.classList.add('pad-open');
        // ارتفاع اللوحة الفعلي — عشان التوست يطلع فوقها بالظبط
        requestAnimationFrame(() => {
          document.documentElement.style.setProperty('--pad-h', Math.round(pad.getBoundingClientRect().height) + 'px');
        });
      }
      else { btn.setAttribute('aria-pressed', 'false'); btn.classList.remove('primary'); pad.style.display = 'none'; document.body.classList.remove('pad-open'); }
    };
    let lastCell = null, freshCell = false;   // أول رقم بعد تغيير الخانة بيمسح القديم
    let focusedCell = null;                   // الخانة اللي كان المؤشر عليها قبل ما ندوس على اللوحة
    let focusedRC = '';                       // إحداثياتها لو الصف اتعاد رسمه
    tbody.addEventListener('focusin', e => {
      const i = e.target;
      if (i && i.tagName === 'INPUT' && i.dataset && i.dataset.r !== undefined && tbody.contains(i)) { focusedCell = i; focusedRC = i.dataset.r + ':' + i.dataset.c; }
    });
    const cur = () => {
      const a = document.activeElement;
      if (a && a.tagName === 'INPUT' && a.dataset && a.dataset.r !== undefined && tbody.contains(a)) {
        focusedCell = a; focusedRC = a.dataset.r + ':' + a.dataset.c; return a;
      }
      if (focusedCell && tbody.contains(focusedCell)) return focusedCell;
      // الخانة اتعاد رسمها؟ بنلاقيها بالإحداثيات
      if (focusedRC) {
        const [r0, c0] = focusedRC.split(':');
        const el = tbody.querySelector(`input[data-r="${r0}"][data-c="${c0}"]`);
        if (el) { focusedCell = el; return el; }
      }
      return null;
    };
    const fire = (el, type) => el.dispatchEvent(new Event(type, { bubbles: true }));
    const step = (dir) => {
      const el = cur();
      if (!el) { focusCell(0, 0); return; }
      const r = Number(el.dataset.r), c = Number(el.dataset.c);
      fire(el, 'change');
      lastCell = null;
      if (dir > 0) { if (r + 1 < rowState.length) focusCell(r + 1, c); }
      else if (r - 1 >= 0) focusCell(r - 1, c);
    };
    // منع اللوحة إنها تسحب المؤشر من الخانة
    // الضغط على الخانة المتظللة بيعرض السبب
    tbody.addEventListener('click', e => {
      const i = e.target.closest('input');
      if (!i) return;
      const r = Number(i.dataset.r), c = Number(i.dataset.c);
      const reason = rowState[r] && rowState[r].shade && rowState[r].shade.get(c);
      if (!reason) return;
      toast(`تظليل: ${reason}`, '', 3200);
    });

    pad.addEventListener('pointerdown', e => { if (e.target.closest('.np-key')) e.preventDefault(); });
    async function markAbsent(){
      const el = cur();
      if (!el) { toast('دوس على خانة الدرجة الأول', 'err'); return; }
      const r = Number(el.dataset.r), c = Number(el.dataset.c);
      const rs = rowState[r], a = assessments[c];
      const wasAbs = rs.abs.has(c);
      if (wasAbs) {
        rs.abs.delete(c); rs.vals[c] = null;
        setAbsent(cls.id, rs.st.id, a.id, false);
        setGrade(cls.id, rs.st.id, a.id, null);
        const live0 = tbody.querySelector(`input[data-r="${r}"][data-c="${c}"]`);
        if (live0) { live0.value = ''; live0.classList.remove('absent-cell'); }
        live0 && live0.closest('.cell')?.classList.remove('is-absent');
        await db.del('grades', `${a.id}::${rs.st.id}`);
        toast('اتشال الغياب', 'ok');
      } else {
        rs.abs.add(c); rs.vals[c] = 0;
        setAbsent(cls.id, rs.st.id, a.id, true);
        setGrade(cls.id, rs.st.id, a.id, 0);
        const live1 = tbody.querySelector(`input[data-r="${r}"][data-c="${c}"]`);
        if (live1) { live1.value = 'غائب'; live1.classList.add('absent-cell'); }
        live1 && live1.closest('.cell')?.classList.add('is-absent');
        await db.put('grades', { id: `${a.id}::${rs.st.id}`, aid: a.id, sid: rs.st.id, value: 0, absent: true, at: Date.now() });
        toast(`${rs.st.name}: غائب في «${a.title}»`, 'ok');
      }
      el.closest('.cell')?.classList.toggle('is-absent', rs.abs.has(c));
      refreshRow(r);
      updateProgress();
      flashSaved();
    }

    async function markShade(){
      const el = cur();
      if (!el) { toast('دوس على خانة الدرجة الأول', 'err'); return; }
      const r = Number(el.dataset.r), c = Number(el.dataset.c);
      const rs = rowState[r], a = assessments[c];
      const curReason = rs.shade.get(c) || '';
      const reason = await promptDialog({
        title: 'سبب التظليل',
        label: `${rs.st.name} — ${a.title}`,
        placeholder: 'مثال: غش · تأجيل · إعادة تصحيح',
        value: curReason
      });
      if (reason === null) return;
      const txt = String(reason || '').trim();
      const live = tbody.querySelector(`input[data-r="${r}"][data-c="${c}"]`);
      const cell = live?.closest('.cell');
      if (!txt) {
        rs.shade.delete(c); setShade(cls.id, rs.st.id, a.id, '');
        const rec = await db.get('grades', `${a.id}::${rs.st.id}`).catch(() => null);
        if (rec) await db.put('grades', { ...rec, shade: '' });
        live?.classList.remove('shaded-cell'); live?.removeAttribute('title');
        cell?.classList.remove('is-shaded'); cell?.querySelector('.shade-mark')?.remove();
        toast('اتشال التظليل', 'ok');
        return;
      }
      rs.shade.set(c, txt); setShade(cls.id, rs.st.id, a.id, txt);
      const recId = `${a.id}::${rs.st.id}`;
      const rec = (await db.get('grades', recId).catch(() => null)) || { id: recId, aid: a.id, sid: rs.st.id, value: rs.vals[c] === null ? null : rs.vals[c], at: Date.now() };
      await db.put('grades', { ...rec, shade: txt });
      if (live) {
        live.classList.add('shaded-cell');
        live.title = 'تظليل: ' + txt;
        if (cell && !cell.querySelector('.shade-mark')) {
          const mk = document.createElement('span'); mk.className = 'shade-mark'; mk.setAttribute('aria-hidden', 'true');
          cell.appendChild(mk);
        }
        cell?.classList.add('is-shaded');
      }
      toast(`اتظللت: ${rs.st.name} — ${a.title} (${txt})`, 'ok');
      flashSaved();
    }

    let padSaveT = null, padSaveTag = '';
    function padCommit(el){
      const r = Number(el.dataset.r), c = Number(el.dataset.c), tag = r + ':' + c;
      const val = el.value;
      const cell = el.closest('.cell');
      cell?.classList.add('unsaved'); cell?.setAttribute('data-unsaved', '1');
      if (tag !== padSaveTag){ clearTimeout(padSaveT); padSaveTag = tag; }
      clearTimeout(padSaveT);
      padSaveT = setTimeout(() => { commitCell(r, c, val).catch(() => {}); }, 350);
    }

    pad.addEventListener('click', e => {
      const k = e.target.closest('.np-key');
      if (!k) return;
      const key = k.dataset.k;
      if (key === 'done'){ const el = cur(); if (el) fire(el, 'change'); apply(false); localStorage.setItem('rased-keypad', '0'); return; }
      if (key === 'absent'){ markAbsent(); return; }
      if (key === 'shade'){ markShade(); return; }
      if (key === 'next'){ step(1); return; }
      if (key === 'prev'){ step(-1); return; }
      let el = cur();
      if (!el) { toast('دوس على خانة الدرجة الأول', 'err'); return; }
      const tag = el.dataset.r + ':' + el.dataset.c;
      if (tag !== lastCell){ lastCell = tag; freshCell = true; }
      if (key === 'clear'){
        if (freshCell){ el.value = ''; freshCell = false; }
        else el.value = el.value.slice(0, -1);
      } else if (key === 'dot'){
        if (freshCell){ el.value = ''; freshCell = false; }
        if (!el.value.includes('.')) el.value = (el.value || '') + '.';
      } else {
        if (freshCell){ el.value = ''; freshCell = false; }
        if (el.value.length < 6) el.value = (el.value || '') + key;
      }
      fire(el, 'input');
      try { el.setSelectionRange(el.value.length, el.value.length); } catch {}
      padCommit(el);
    });
    btn.addEventListener('click', () => {
      on = !on;
      localStorage.setItem('rased-keypad', on ? '1' : '0');
      apply(on);
      if (on){ const el = cur(); if (!el) focusCell(0, 0); }
    });
    // لوحة الأرقام بتظهر بس وهي شغالة، وبنسيب مساحة تحت الجدول عشان آخر صف مايتغطاش
    const style = document.createElement('style');
    style.dataset.numpad = '1';
    style.textContent = 'body.pad-open .gridwrap{max-height:calc(100dvh - 430px)}';
    document.head.appendChild(style);
    apply(on);
    return () => { pad.remove(); style.remove(); document.body.classList.remove('pad-open'); };
  }

  // ---------- أحداث الخانات ----------
  // منع الحروف والسالب من أصل الإدخال — الخانة أرقام بس
  tbody.addEventListener('beforeinput', e => {
    const i = e.target.closest('input');
    if (!i) return;
    if (e.inputType === 'insertText' && e.data && /[^0-9.\u0660-\u0669\u06F0-\u06F9]/.test(e.data)){
      e.preventDefault();
      const cw = i.closest('.cell');
      if (cw && !cw.dataset.letterWarned){
        cw.dataset.letterWarned = '1';
        toast('خانات الدرجات أرقام بس', 'err');
        setTimeout(() => { try { cw.removeAttribute('data-letter-warned'); } catch {} }, 2200);
      }
    }
  });
  tbody.addEventListener('keydown', e => {
    const i = e.target.closest('input');
    if (!i) return;
    if (e.key && e.key.length === 1 && !/[0-9.\u0660-\u0669]/.test(e.key) && !e.ctrlKey && !e.metaKey){
      e.preventDefault();
      const cw = i.closest('.cell');
      if (cw && !cw.dataset.letterWarned){
        cw.dataset.letterWarned = '1';
        toast('خانات الدرجات أرقام بس', 'err');
        setTimeout(() => { try { cw.removeAttribute('data-letter-warned'); } catch {} }, 2200);
      }
    }
  }, true);

  // الخانة اللي فيها رقم: أول ما تلمسها القيمة بتتحدد، فأول رقم بيمسحها ويحل محلها
  tbody.addEventListener('focusin', e => {
    const i = e.target.closest('input');
    if (!i) return;
    setTimeout(() => { try { i.select(); } catch {} }, 0);
  });

  tbody.addEventListener('input', e => {
    const input = e.target.closest('input');
    if (!input) return;
    const r = Number(input.dataset.r), c = Number(input.dataset.c);
    const a = assessments[c];
    const raw = input.value;
    const hasLetter = /[\u0600-\u06FFa-zA-Z]/.test(raw);
    const hasMinus = /[-−]/.test(raw);
    if (hasLetter){
      const cw = input.closest('.cell');
      if (cw && !cw.dataset.letterWarned){
        cw.dataset.letterWarned = '1';
        toast('خانات الدرجات أرقام بس', 'err');
        setTimeout(() => { try { cw.removeAttribute('data-letter-warned'); } catch {} }, 2500);
      }
    }
    if (hasMinus){
      // السالب مايتشالش في صمت — بنسيب النص زي ما هو والتقييم بيرفضه برسالة واضحة
      const rs0 = rowState[r];
      rs0.invalid.add(c);
      input.closest('.cell')?.classList.add('invalid');
      input.setAttribute('title', 'الدرجة مش بتقبل سالب');
      if (!input.closest('.cell')?.dataset.warned){
        input.closest('.cell').dataset.warned = '1';
        toast('الدرجة مش بتقبل سالب — اكتب رقم من ٠ لـ' + a.max, 'err');
      }
      updateProgress();
      return;
    }
    const cleaned = normalizeNumberInput(input.value);
    if (cleaned !== input.value) {
      const pos = input.selectionStart ?? cleaned.length;
      input.value = cleaned;
      const np = Math.max(0, pos - (input.value.length - cleaned.length));
      try { input.setSelectionRange(np, np); } catch {}
    }
    const rs = rowState[r];
    const res = validateGrade(input.value, a.max);
    const cell = input.closest('.cell');
    if (!res.ok) {
      rs.invalid.add(c);
      cell.classList.add('invalid');
      input.setAttribute('title', res.reason);
      if (res.reason && !cell.dataset.warned) {
        cell.dataset.warned = '1';
        toast(`${res.reason} — الخانة ${c + 1}`, 'err');
      }
      // القيمة الغلط ما تفضلش في الجدول: بترجع لآخر قيمة صحيحة بعد لحظة
      clearTimeout(input._revertT);
      input._revertT = setTimeout(() => {
        const prev = rs.vals[c];
        input.value = prev === null || prev === undefined ? '' : fmt(prev);
        rs.invalid.delete(c);
        cell.classList.remove('invalid');
        cell.removeAttribute('data-warned');
        updateProgress();
      }, 1100);
    } else {
      rs.invalid.delete(c);
      cell.classList.remove('invalid');
      cell.removeAttribute('data-warned');
      rs.vals[c] = res.empty ? null : res.value;
      refreshRow(r);
      if (!res.empty) flashSaved();
    }
    updateProgress();
  });

  tbody.addEventListener('change', async e => {
    const input = e.target.closest('input');
    if (!input) return;
    const r = Number(input.dataset.r), c = Number(input.dataset.c);
    await commitCell(r, c, input.value);
  });

  async function commitCell(r, c, raw){
    const a = assessments[c];
    const rs = rowState[r];
    const res = validateGrade(raw, a.max);
    if (!res.ok) {
      // مرفوض: بنرجّع آخر قيمة صحيحة، وبنقول السبب بوضوح — مش بنمسح الخانة ولا بنسيبها معلقة
      rs.invalid.delete(c);
      const input = tbody.querySelector(`input[data-r="${r}"][data-c="${c}"]`);
      const cell = input?.closest('.cell');
      const prev = rs.vals[c];
      if (input) input.value = prev === null || prev === undefined ? '' : fmt(prev);
      cell?.classList.remove('invalid');
      cell?.removeAttribute('data-warned');
      toast(`${res.reason || 'قيمة غير صحيحة'} — خانة ${rs.st.name} (${a.title})`, 'err', 3200);
      updateProgress();
      return false;
    }
    // القيمة القديمة من التخزين نفسه (الخانة بتتحدّث في الذاكرة قبل الحفظ)
    const recId = `${a.id}::${rs.st.id}`;
    let prevValue = rs.vals[c];
    try { const rec = await db.get('grades', recId); prevValue = rec && rec.value !== undefined && rec.value !== null ? Number(rec.value) : null; } catch {}
    rs.invalid.delete(c);
    if (rs.abs) rs.abs.delete(c);
    const prevInput = tbody.querySelector(`input[data-r="${r}"][data-c="${c}"]`);
    if (prevInput) { prevInput.classList.remove('absent-cell'); prevInput.closest('.cell')?.classList.remove('is-absent'); }
    rs.vals[c] = res.empty ? null : res.value;
    setAbsent(cls.id, rs.st.id, a.id, false);
    setGrade(cls.id, rs.st.id, a.id, res.empty ? null : res.value);
    logGradeChange({ classId: cls.id, studentId: rs.st.id, studentName: rs.st.name, aid: a.id, columnTitle: a.title, from: prevValue, to: res.empty ? null : res.value }).catch(() => {});
    track('grade_saved');
    const shadeTxt = rs.shade && rs.shade.get(c);
    const cellEl = tbody.querySelector(`.cell input[data-r="${r}"][data-c="${c}"]`)?.closest('.cell');
    try {
      if (res.empty && !shadeTxt) await db.del('grades', recId);
      else await db.putVerified('grades', { id: recId, aid: a.id, sid: rs.st.id, value: res.empty ? null : res.value, ...(shadeTxt ? { shade: shadeTxt } : {}), at: Date.now() });
      cellEl?.classList.remove('unsaved');
      cellEl?.removeAttribute('data-unsaved');
      flashSaved();
    } catch (err) {
      // الحفظ فشل: بنسجّله في الطابور، بنقولها بصراحة، وبنعلّم الخانة
      if (res.empty && !shadeTxt) pendingWrites.set(recId, { row: null });
      else pendingWrites.set(recId, { row: { id: recId, aid: a.id, sid: rs.st.id, value: res.empty ? null : res.value, ...(shadeTxt ? { shade: shadeTxt } : {}), at: Date.now() } });
      cellEl?.classList.add('unsaved');
      cellEl?.setAttribute('data-unsaved', '1');
      toast('الدرجة مش اتحفظت على الجهاز — جرّب تاني (أو اقفل التابات التانية للتطبيق)', 'err', 5000);
      return false;
    }
    const cell = tbody.querySelector(`.cell input[data-r="${r}"][data-c="${c}"]`)?.closest('.cell');
    cell?.classList.remove('invalid');
    refreshRow(r);
    updateProgress();
    return true;
  }

  tbody.addEventListener('keydown', e => {
    const input = e.target.closest('input');
    if (!input) return;
    const r = Number(input.dataset.r), c = Number(input.dataset.c);
    if (e.key === 'Enter') {
      e.preventDefault();
      input.blur();
      if (r + 1 < rowState.length) focusCell(r + 1, c);
      else if (c + 1 < nCols) focusCell(0, c + 1);
      return;
    }
    if (e.key === 'ArrowDown') { e.preventDefault(); focusCell(r + 1, c); return; }
    if (e.key === 'ArrowUp') { e.preventDefault(); focusCell(r - 1, c); return; }
    if (e.key === 'ArrowLeft' && input.selectionStart === input.value.length) { e.preventDefault(); focusCell(r, c + 1); }
    if (e.key === 'ArrowRight' && input.selectionStart === 0) { e.preventDefault(); focusCell(r, c - 1); }
  });

  // الضغط على عنوان عمود = تعديل/حذف العمود
  holder.querySelector('thead').addEventListener('click', async e => {
    const th = e.target.closest('th[data-col]');
    if (!th) return;
    const idx = Number(th.dataset.col);
    const a = assessments[idx];
    const v = await modal({
      title: `${a.title} — من ${a.max}`,
      body: `<p class="small muted">${fmtDate(a.date)} · ${a.kind || 'أسبوعي'}</p>`,
      actions: [
        { label: 'حذف', value: 'del', danger: true },
        { label: 'تعديل', value: 'edit' },
        { label: 'إغلاق', value: null, primary: true }
      ]
    });
    if (v === 'edit') {
      const title = await promptDialog({ title: 'اسم العمود', label: 'مثال: الأسبوع الثالث', value: a.title });
      if (title === null) return;
      const maxStr = await promptDialog({ title: 'الدرجة النهائية للعمود', label: 'الحد الأقصى', value: String(a.max), type: 'number' });
      if (maxStr === null) return;
      const max = Number(normalizeNumberInput(maxStr));
      if (!(max > 0)) { toast('الحد لازم يكون أكبر من صفر', 'err'); return; }
      await db.put('assessments', { ...a, title: title.trim() || a.title, max });
      state.cache.delete(cls.id);
      renderGradeView(root, classId);
    } else if (v === 'del') {
      const ok = await confirmDialog({ title: 'حذف العمود؟', body: `هيتشال «${a.title}» وكل الدرجات اللي فيه. مفيش رجوع بعد التأكيد.`, ok: 'احذف', danger: true });
      if (!ok) return;
      const rows = await db.byIndex('grades', 'aid', a.id);
      await db.bulkDelete('grades', rows.map(g => g.id));
      await db.del('assessments', a.id);
      state.cache.delete(cls.id);
      toast('العمود اتحذف');
      renderGradeView(root, classId);
    }
  });

  root.querySelector('#add-col').addEventListener('click', () => addAssessment(cls.id, root));
  root.querySelector('#paste-grades')?.addEventListener('click', () => openPaste());

  const disposePad = mountPad();
  root.__dispose = disposePad;
  paint(true);
  updateProgress();
}

/** لصق درجات من إكسل: عمود واحد بالترتيب، أو جدول كامل (اسم + درجات) */
async function openPaste(){
  const data = state.cache.get(location.hash.split('/')[2]);
  if (!data) return;
  const { cls, students, assessments } = data;
  let colIdx = assessments.length - 1;

  let text = '';
  await modal({
    title: 'لصق درجات من إكسل',
    body: `<p class="small muted" style="margin-bottom:10px">من إكسل: اختار الخلايا وانسخ (Ctrl+C) والصق هنا. عمود واحد بالترتيب = أسهل طريقة.</p>
      <div class="field"><label for="paste-col">العمود اللي هينزل فيه اللصق (لو اللصق عمود واحد)</label>
        <select id="paste-col" class="input">${assessments.map((a, i) => `<option value="${i}" ${i === colIdx ? 'selected' : ''}>${escapeHtml(a.title)} (من ${a.max})</option>`).join('')}</select></div>
      <div class="field"><label for="paste-ta">الدرجات</label>
        <textarea id="paste-ta" class="input" placeholder="7&#10;8&#10;9&#10;..." dir="ltr" style="text-align:left;min-height:140px"></textarea></div>
      <p class="tiny muted">لو لصقت جدول كامل (كل سطر فيه اسم الطالب وبعده الدرجات)، هيتملى كل الأعمدة بالترتيب.</p>`,
    actions: [{ label: 'إلغاء', value: null }, { label: 'طبّق اللصق', value: 'ok', primary: true }],
    onMount(back){
      const ta = back.querySelector('#paste-ta');
      ta.addEventListener('input', () => { text = ta.value; });
      const sel = back.querySelector('#paste-col');
      sel.addEventListener('change', () => { colIdx = Number(sel.value); });
      setTimeout(() => ta.focus(), 80);
    }
  });

  const lines = String(text).split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  if (!lines.length) { toast('مفيش بيانات في اللصق', 'err'); return; }

  const splitLine = l => l.split(/\t|,|;/).map(x => x.trim()).filter(x => x !== '');
  const firstParts = splitLine(lines[0]);
  const isGrid = lines.length > 1 && firstParts.length > 1 && /[\u0600-\u06FF]/.test(firstParts[0]);

  let applied = 0, rejected = 0;
  const put = async (r, c, raw) => {
    const a = assessments[c];
    const rs = students[r];
    if (!a || !rs) return;
    const res = validateGrade(raw, a.max);
    if (!res.ok) { rejected++; return; }
    setGrade(cls.id, rs.id, a.id, res.empty ? null : res.value);
    if (res.empty) await db.del('grades', `${a.id}::${rs.id}`);
    else await db.put('grades', { id: `${a.id}::${rs.id}`, aid: a.id, sid: rs.id, value: res.value, at: Date.now() });
    applied++;
  };

  if (isGrid) {
    for (let i = 0; i < Math.min(lines.length, students.length); i++) {
      const parts = splitLine(lines[i]);
      const nums = parts.filter(p => /^[\d.]+$/.test(normalizeNumberInput(p)));
      for (let c = 0; c < Math.min(nums.length, assessments.length); c++) await put(i, c, nums[c]);
    }
  } else {
    const nums = lines.map(l => splitLine(l)[0]).filter(Boolean);
    for (let i = 0; i < Math.min(nums.length, students.length); i++) await put(i, colIdx, nums[i]);
  }

  toast(`اتلصقت ${applied} درجة${rejected ? ` — ${rejected} مرفوضة` : ''}`, applied ? 'ok' : 'err', 3200);
  state.cache.delete(cls.id);
  renderGradeView(document.getElementById('app'), cls.id);
}

/** في الموديل الرسمي: بيضيف أسبوع كامل بمكوّناته (مش عمود واحد) */
export async function addOfficialWeek(classId){
  const data = await loadClass(classId);
  if (!data) return;
  const cls = data.cls;
  const plan = planFor(cls.stage || state.settings.stage);
  const term = state.settings.term;
  const inTerm = (data.assessments || []).filter(a => a.week && (term === ALL_TERMS || a.term === term));
  const weeks = new Set(inTerm.map(a => Number(a.week)));
  let next = 1;
  while (weeks.has(next) && next <= plan.perTerm) next++;
  if (next > plan.perTerm){ toast(`كل أسابيع الترم (${plan.perTerm}) اتضافت خلاص`, 'ok', 3400); return; }
  const rows = buildDefaultColumns({ classId, stage: cls.stage, term: term === ALL_TERMS ? 'الترم الأول' : term, year: cls.year })
    .filter(r => r.week === next);
  await db.bulkPut('assessments', rows);
  state.cache.delete(classId);
  toast(`اتضاف أسبوع ${next}: ${rows.map(r => r.short || r.title).join(' · ')}`, 'ok', 4200);
  blkSel.set(classId, Math.floor((next - 1) / 4) + 1);
  if (location.hash.startsWith('#/grade/')) renderGradeView(document.getElementById('app'), classId);
}

export async function addAssessment(classId, root = document, presetIndex){
  // الموديل الرسمي (ابتدائي/إعدادي): الأسبوع بيتضاف بمكوّناته، مش عمود واحد
  const d0 = await loadClass(classId).catch(() => null);
  if (d0 && planFor(d0.cls.stage || state.settings.stage).official) return addOfficialWeek(classId);
  const data = await loadClass(classId);
  const n = (data?.assessments.length || 0) + 1;
  const draft = { title: `الأسبوع ${n}`, max: '10', kind: 'أسبوعي', date: todayISO() };
  const res = await modal({
    title: 'عمود جديد',
    body: `<div class="field"><label for="ac-title">اسم العمود</label><input id="ac-title" class="input" value="${escapeHtml(draft.title)}"></div>
      <div class="field"><label for="ac-max">الدرجة النهائية</label><input id="ac-max" class="input" type="number" min="1" inputmode="numeric" value="${draft.max}"></div>
      <div class="field"><label for="ac-kind">نوع التقييم</label>
        <select id="ac-kind" class="input">
          <option value="أسبوعي">أسبوعي (أعمال السنة)</option>
          <option value="شهري">امتحان شهر</option>
        </select></div>
      <div class="field"><label for="ac-date">التاريخ</label><input id="ac-date" class="input" type="date" value="${draft.date}"></div>
      <p class="tiny muted">النوع بيتحدد بيه الوزن: أعمال السنة وامتحان الشهر بيتحسبوا بالأوزان اللي في الإعدادات.</p>`,
    actions: [{ label: t('cancel'), value: null }, { label: 'ضيف العمود', value: 'ok', primary: true }],
    onMount(back){
      const ti = back.querySelector('#ac-title'), mx = back.querySelector('#ac-max'),
            kd = back.querySelector('#ac-kind'), dt = back.querySelector('#ac-date');
      ti?.addEventListener('input', () => { draft.title = ti.value; });
      mx?.addEventListener('input', () => { draft.max = mx.value; });
      kd?.addEventListener('change', () => { draft.kind = kd.value; });
      dt?.addEventListener('change', () => { draft.date = dt.value; });
      setTimeout(() => { ti?.focus(); ti?.select(); }, 80);
    }
  });
  if (res !== 'ok') return;
  const max = Number(normalizeNumberInput(draft.max));
  if (!(max > 0)) { toast('الحد لازم يكون أكبر من صفر', 'err'); return; }
  const cleanTitle = String(draft.title || '').trim() || `الأسبوع ${n}`;
  const date = draft.date || todayISO();
  // تنبيه التقييم المكرر: نفس الاسم أو نفس التاريخ الموجود قبل كده
  const dupTitle = (data?.assessments || []).find(a => a.title && a.title.trim() === cleanTitle);
  const dupDate = (data?.assessments || []).find(a => a.date === date);
  if (dupTitle || dupDate){
    const why = dupTitle ? `فيه عمود اسمه «${dupTitle.title}» بنفس الاسم بالفعل` : `فيه عمود بتاريخ ${fmtDate(date)} بالفعل («${dupDate.title}»)`;
    const ok = await confirmDialog({
      title: t('dup_col_title'),
      body: `${why}. لو ضفت التاني، الطالب هيبقى متقيّم مرتين في نفس الأسبوع. تحب تكمل؟`,
      ok: t('dup_col_ok'), cancel: t('cancel')
    });
    if (!ok) return;
  }
  const id = 'as-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
  const termNow = String(state.settings.term || '').trim();
  await db.put('assessments', { id, classId, title: cleanTitle, max, date, kind: draft.kind || 'أسبوعي', term: termNow && termNow !== ALL_TERMS ? termNow : 'الترم الأول', createdAt: Date.now() });
  state.cache.delete(classId);
  if (location.hash.startsWith('#/grade/')) renderGradeView(document.getElementById('app'), classId);
  else window.dispatchEvent(new HashChangeEvent('hashchange'));
}

/* أكثر من طالب في نفس الجملة: صف لكل طالب، ومراجعة قبل الحفظ */
async function voiceConfirmMany(root, cls, students, assessments, transcript, entries){
  if (!assessments.length){ toast('ضيف عمود درجات الأول', 'err'); return; }
  const cols = assessments.slice().reverse();
  const rows = entries.map(e => {
    const best = matchStudents(e.name, students, 1)[0] || null;
    return { name: e.name, score: e.score, sid: best ? best.id : '', aid: cols[0].id };
  });
  const body = `
    <p class="small muted">سمعت: «${escapeHtml(transcript)}»</p>
    <div class="field"><label for="vm-col">العمود</label>
      <select id="vm-col" class="input">${cols.map(a => `<option value="${a.id}">${escapeHtml(a.title)} (من ${a.max})</option>`).join('')}</select></div>
    ${rows.map((r, i) => `<div class="field" data-row="${i}" style="border-top:1px solid var(--line);padding-top:8px">
        <label>${escapeHtml(r.name)} ${r.sid ? '' : '— مش لاقي طالب مطابق'}</label>
        <select class="input vm-student" data-i="${i}" style="${r.sid ? '' : 'border-color:var(--err)'}">
          <option value="">— اختار الطالب —</option>
          ${students.map(s => `<option value="${s.id}" ${s.id === r.sid ? 'selected' : ''}>${escapeHtml(s.name)}</option>`).join('')}
        </select>
        <input class="input vm-score" data-i="${i}" inputmode="numeric" value="${r.score}" style="margin-top:6px">
      </div>`).join('')}
    <p class="tiny muted">أي صف من غير طالب مش هيتحفظ.</p>`;
  const res = await modal({
    title: `تأكيد ${rows.length} درجات بالصوت`,
    body,
    actions: [{ label: 'إلغاء', value: null }, { label: 'احفظ الكل', value: 'ok', primary: true }],
    onMount(back){
      const colSel = back.querySelector('#vm-col');
      colSel?.addEventListener('change', () => rows.forEach(r => { r.aid = colSel.value; }));
      back.querySelectorAll('.vm-student').forEach(el => el.addEventListener('change', () => { rows[+el.dataset.i].sid = el.value; }));
      back.querySelectorAll('.vm-score').forEach(el => el.addEventListener('input', () => { rows[+el.dataset.i].score = el.value; }));
    }
  });
  if (res !== 'ok') return;
  const saves = [];
  for (const r of rows){
    if (!r.sid) continue;
    const num = normalizeNumberInput(String(r.score ?? ''));
    const col = assessments.find(a => a.id === r.aid);
    if (num === null || num === undefined || !isFinite(num) || num < 0){ toast(`درجة ${r.name} مش صحيحة`, 'err'); return; }
    if (col && num > col.max){ toast(`${r.name}: الدرجة أكبر من الحد (${col.max})`, 'err'); return; }
    saves.push({ id: `${r.aid}::${r.sid}`, aid: r.aid, sid: r.sid, value: num, at: Date.now() });
  }
  if (!saves.length){ toast('مفيش صف عليه طالب', 'err'); return; }
  await db.bulkPut('grades', saves);
  flashSavedChip();
  toast(`اتحفظ ${saves.length} درجة`, 'ok');
  await renderGradeView(root, cls.id);
}

/* مراجعة الإدخال الصوتي: مفيش حاجة بتتحفظ قبل التأكيد */
async function voiceConfirm(root, cls, students, assessments, transcript){
  if (!students.length){ toast('مفيش طلاب في الفصل ده', 'err'); return; }
  if (!assessments.length){ toast('ضيف عمود درجات الأول', 'err'); return; }
  const multi = parseSpokenEntries(transcript);
  if (multi.length > 1){ return voiceConfirmMany(root, cls, students, assessments, transcript, multi); }
  const parsed = parseSpokenEntry(transcript);
  const suggestions = matchStudents(parsed.name || transcript, students, 5);
  const picked = suggestions[0] || null;
  const cols = assessments.slice().reverse();
  const draft = { sid: picked ? picked.id : '', aid: cols[0].id, score: parsed.score };   // مفيش اختيار تلقائي لأول طالب
  const body = `
    <p class="small muted">سمعت: «${escapeHtml(transcript)}»</p>
    ${parsed.score === null ? '<p class="small" style="color:var(--err)">مش لاقي درجة في الكلام — اكتبها تحت.</p>' : ''}
    <div class="field"><label for="v-student">الطالب</label>
      <select id="v-student" class="input">
        <option value="">— اختار الطالب —</option>
        ${students.map(x => `<option value="${x.id}" ${draft.sid === x.id ? 'selected' : ''}>${escapeHtml(x.name)}</option>`).join('')}
      </select>
      ${suggestions.length > 1 ? `<span class="hint">أقرب أسماء: ${suggestions.map(x => escapeHtml(x.name)).join(' · ')}</span>` : ''}
    </div>
    <div class="field"><label for="v-score">الدرجة</label>
      <input id="v-score" class="input" inputmode="numeric" value="${parsed.score === null ? '' : parsed.score}"></div>
    <div class="field"><label for="v-col">العمود</label>
      <select id="v-col" class="input">${cols.map(a => `<option value="${a.id}">${escapeHtml(a.title)} (من ${a.max})</option>`).join('')}</select></div>
    <p class="tiny muted">راجع الاسم والدرجة قبل الحفظ.</p>`;
  const res = await modal({
    title: 'تأكيد الإدخال بالصوت',
    body,
    actions: [{ label: 'إلغاء', value: null }, { label: 'احفظ الدرجة', value: 'ok', primary: true }],
    onMount(back){
      const sSel = back.querySelector('#v-student'), sSc = back.querySelector('#v-score'), sCol = back.querySelector('#v-col');
      sSel?.addEventListener('change', () => { draft.sid = sSel.value; });
      sSc?.addEventListener('input', () => { draft.score = sSc.value; });
      sCol?.addEventListener('change', () => { draft.aid = sCol.value; });
    }
  });
  if (res !== 'ok') return;
  if (!draft.sid){ toast('اختار الطالب الأول', 'err'); return; }
  const rawScore = String(draft.score ?? '').trim();
  if (!rawScore){ toast('اكتب الدرجة الأول', 'err'); return; }          // الفاضي مش صفر
  const num = normalizeNumberInput(rawScore);
  const col = assessments.find(a => a.id === draft.aid);
  if (num === '' || num === null || num === undefined || !isFinite(Number(num)) || Number(num) < 0){ toast('الدرجة مش صحيحة — اكتب رقم موجب', 'err'); return; }
  draft.score = Number(num);
  if (col && num > col.max){ toast(`الدرجة أكبر من الحد (${col.max})`, 'err'); return; }
  await db.put('grades', { id: `${draft.aid}::${draft.sid}`, aid: draft.aid, sid: draft.sid, value: num, at: Date.now() });
  flashSavedChip();
  await renderGradeView(root, cls.id);
}
