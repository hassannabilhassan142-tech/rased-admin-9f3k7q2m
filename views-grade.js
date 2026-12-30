// views-grade.js — شاشة الرصد: Enter بينقل، رفض الحروف والسالب، تحقق من الحد، رسم افتراضي للصفوف
import { db } from './db.js';
import { state, loadClass, setGrade } from './store.js';
import { normalizeNumberInput, fmt, escapeHtml, toast, modal, todayISO, fmtDate, promptDialog, confirmDialog, flashSaved as flashSavedChip } from './util.js';
import { speechSupported, listenOnce, parseSpokenEntry, parseSpokenEntries, matchStudents } from './voice.js';
import { validateGrade, gradeLabel, sortStudents } from './calc.js';
import { icon } from './icons.js';
import { t } from './i18n.js';
import { track } from './telemetry.js';

let ROW_H = 52;   // بنقيسه من أول صف بعد الرسم وبنصحّحه لوحده

export async function renderGradeView(root, classId){
  const data = await loadClass(classId);
  if (!data) { root.innerHTML = '<div class="empty">الفصل مش موجود</div>'; return; }
  const { cls, students, assessments } = data;
  const nCols = assessments.length;

  root.innerHTML = `
    <div class="appbar">
      <button class="iconbtn" data-nav="#/class/${cls.id}" aria-label="رجوع">›</button>
      <div class="title">${escapeHtml(cls.name)}<div class="sub">${t('grade_sub')}</div></div>
      <button class="iconbtn" id="add-col" aria-label="أسبوع جديد">＋</button>
    </div>
    <main>
      <div class="gradebar">
        <span class="pill" id="prog-pill">—</span>
        <span class="save-dot" id="save-dot">${t('saved')}</span>
        <span class="pill" id="err-pill" hidden style="background:var(--err-soft);color:var(--err)">0 خطأ</span>
        <button class="btn sm ghost" id="mic" aria-label="إدخال بالصوت" style="display:inline-flex;align-items:center;gap:6px">${icon('mic', 18)} ${t('grade_voice')}</button>
        <button class="btn sm ghost" id="paste-grades">${t('grade_paste_excel')}</button>
      </div>
      <div id="grid-holder"></div>
      <div class="card" id="class-stats" style="margin-top:14px"></div>
      <p class="tiny muted" style="margin-top:10px">الدرجة بتتحفظ لوحدها أول ما تخرج من الخانة. الحروف والسالبة مرفوضة، والدرجة أكبر من الحد بتتعلّم بالأحمر ومش بتتحسب.</p>
    </main>`;

  const holder = root.querySelector('#grid-holder');

  // إدخال بالصوت: «اسم الطالب والدرجة» → مراجعة → حفظ
  root.querySelector('#mic')?.addEventListener('click', () => {
    if (!speechSupported()) { toast('المتصفح ده مش بيدعم الإدخال بالصوت. اكتب الدرجة عادي.', 'err'); return; }
    toast('اتكلم: اسم الطالب والدرجة — مثال: محمد أحمد خمسة وعشرين');
    listenOnce({
      onPartial: t => toast('بيسجل: ' + t),
      onResult: t => voiceConfirm(root, cls, students, assessments, t),
      onError: e => toast(e === 'not-allowed' ? 'لازم تسمح للميكروفون من إعدادات المتصفح' : 'مسمعتش بوضوح — جرّب تاني', 'err')
    });
  });

  if (!students.length) {
    holder.innerHTML = `<div class="empty"><div class="big">${icon('users',34)}</div><p>مفيش طلاب في الفصل ده لسه.</p>
      <div class="btnrow" style="justify-content:center;margin-top:14px">
        <a class="btn primary" href="#/students/${cls.id}">ضيف طلاب</a></div></div>`;
    root.querySelector('#prog-pill').textContent = '0%';
    root.querySelector('#class-stats').innerHTML = '<p class="muted small">ابدأ بضيف طلاب الفصل، وبعدها ابدأ الرصد.</p>';
    root.querySelector('#add-col').addEventListener('click', () => addAssessment(cls.id));
    return;
  }
  if (!nCols) {
    holder.innerHTML = `<div class="empty"><div class="big">${icon('calendar',34)}</div><p>مفيش أعمدة درجات بعد. ضيف أول أسبوع.</p>
      <div class="btnrow" style="justify-content:center;margin-top:14px">
        <button class="btn primary" id="first-col">ضيف أول أسبوع</button></div></div>`;
    root.querySelector('#first-col').addEventListener('click', () => addAssessment(cls.id));
    root.querySelector('#add-col').addEventListener('click', () => addAssessment(cls.id));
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
            ${assessments.map((a, i) => `<th data-col="${i}" title="${escapeHtml(a.title)} — الحد ${a.max}" style="cursor:pointer">${escapeHtml(a.title)}<br><span style="font-weight:400">من ${a.max}</span></th>`).join('')}
            <th>${t('col_total')}</th><th>${t('col_avg')}</th><th>${t('col_grade')}</th>
          </tr>
        </thead>
        <tbody id="gbody"></tbody>
      </table>
    </div>`;

  const wrap = holder.querySelector('#gridwrap');
  const tbody = holder.querySelector('#gbody');
  const progPill = root.querySelector('#prog-pill');
  const errPill = root.querySelector('#err-pill');
  const statsEl = root.querySelector('#class-stats');

  const rowState = students.map(st => {
    const m = data.grades.get(st.id) || new Map();
    const vals = assessments.map(a => {
      const v = m.has(a.id) ? m.get(a.id) : null;
      return v === null || v === undefined ? null : Number(v);
    });
    return { st, vals, invalid: new Set() };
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
    progPill.textContent = `${entered} ${t('progress_of')} ${total} — ${total ? Math.round(entered / total * 100) : 0}%`;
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
      <td class="name-col">${escapeHtml(rs.st.name)}</td>
      ${rs.vals.map((v, i) => `
        <td class="cell ${rs.invalid.has(i) ? 'invalid' : ''}">
          <input data-r="${index}" data-c="${i}" inputmode="decimal" autocomplete="off" enterkeyhint="next"
                 value="${v === null ? '' : fmt(v)}" aria-label="${escapeHtml(assessments[i].title)} — ${escapeHtml(rs.st.name)}">
        </td>`).join('')}
      <td class="sum" data-sum="${index}">${t.count ? fmt(t.sum) : '—'}</td>
      <td class="avg" data-avg="${index}">${t.avg === null ? '—' : fmt(Math.round(t.avg * 10) / 10)}</td>
      <td class="abs" data-grade="${index}">${t.percent === null ? '—' : escapeHtml(gradeLabel(t.percent, Number(state.settings.passGrade) || 50))}</td>
    </tr>`;
  }

  // ---------- رسم افتراضي (virtual scroll) ----------
  let painting = false;
  function paint(force = false){
    const scrollTop = wrap.scrollTop;
    const viewH = wrap.clientHeight || 500;
    const start = Math.max(0, Math.floor(scrollTop / ROW_H) - 5);
    const end = Math.min(rowState.length, Math.ceil((scrollTop + viewH) / ROW_H) + 5);
    if (!force && tbody.dataset.start === String(start) && tbody.dataset.end === String(end)) return;
    // نحفظ الخانة اللي فيها المؤشر عشان مايتلخبطش المستخدم وقت الرسم
    const act = document.activeElement;
    const keep = (act && act.tagName === 'INPUT' && tbody.contains(act))
      ? { r: act.dataset.r, c: act.dataset.c, s: act.selectionStart, e: act.selectionEnd }
      : null;
    painting = true;
    const padTop = start * ROW_H;
    const padBottom = (rowState.length - end) * ROW_H;
    let html = '';
    if (padTop) html += `<tr style="height:${padTop}px"><td colspan="${nCols + 4}" style="padding:0;border:0"></td></tr>`;
    for (let i = start; i < end; i++) html += rowHtml(rowState[i], i);
    if (padBottom) html += `<tr style="height:${padBottom}px"><td colspan="${nCols + 4}" style="padding:0;border:0"></td></tr>`;
    tbody.innerHTML = html;
    tbody.dataset.start = start; tbody.dataset.end = end;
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

  // ---------- أحداث الخانات ----------
  tbody.addEventListener('input', e => {
    const input = e.target.closest('input');
    if (!input) return;
    const r = Number(input.dataset.r), c = Number(input.dataset.c);
    const a = assessments[c];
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
    rs.invalid.delete(c);
    rs.vals[c] = res.empty ? null : res.value;
    setGrade(cls.id, rs.st.id, a.id, res.empty ? null : res.value);
    track('grade_saved');
    flashSaved();
    if (res.empty) await db.del('grades', `${a.id}::${rs.st.id}`);
    else await db.put('grades', { id: `${a.id}::${rs.st.id}`, aid: a.id, sid: rs.st.id, value: res.value, at: Date.now() });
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

export async function addAssessment(classId, root = document, presetIndex){
  const data = await loadClass(classId);
  const n = (data?.assessments.length || 0) + 1;
  const title = await promptDialog({ title: 'أسبوع جديد', label: 'اسم العمود', value: `الأسبوع ${n}` });
  if (title === null) return;
  const maxStr = await promptDialog({ title: 'الدرجة النهائية', label: 'الحد الأقصى للدرجة في العمود ده', value: '10', type: 'number' });
  if (maxStr === null) return;
  const max = Number(normalizeNumberInput(maxStr));
  if (!(max > 0)) { toast('الحد لازم يكون أكبر من صفر', 'err'); return; }
  const date = todayISO();
  const id = 'as-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
  await db.put('assessments', { id, classId, title: (title || '').trim() || `الأسبوع ${n}`, max, date, kind: 'أسبوعي', createdAt: Date.now() });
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
