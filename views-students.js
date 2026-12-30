// views-students.js — إدارة طلاب الفصل: إضافة، تعديل، حذف، لصق قايمة، استيراد ملف
import { db } from './db.js?v=189';
import { state, loadClass, invalidate } from './store.js?v=189';
import { escapeHtml, toast, modal, confirmDialog, promptDialog, pickFile, readTextFile, sortArabic, flashSaved } from './util.js?v=189';

const digits = v => String(v || '').replace(/\D/g, '');
import { speechSupported, listenOnce, parseSpokenEntry } from './voice.js?v=189';
import { icon } from './icons.js?v=189';
import { t, getLang } from './i18n.js?v=189';

function parseNames(text){
  return String(text || '')
    .split(/\r?\n/)
    .flatMap(l => l.split(/[،,;؛]+/))                        // الفاصلة العربية والإنجليزية والفاصلة المنقوطة
    .map(l => l.replace(/^\s*\d+\s*[).\-–]\s*/, '').trim())   // يشيل ترقيم في أول السطر
    .filter(Boolean);
}

export async function renderStudentsView(root, classId){
  const data = await loadClass(classId, { force: true });
  if (!data) { root.innerHTML = `<div class="empty">${t('class_missing')}</div>`; return; }
  const { cls, students } = data;

  root.innerHTML = `
    <div class="appbar">
      <button class="iconbtn" data-nav="#/class/${cls.id}" aria-label="رجوع">›</button>
      <div class="title">${escapeHtml(cls.name)}<div class="sub">${students.length} ${t('students_count')}</div></div>
    </div>
    <main>
      <div class="btnrow" style="margin-bottom:14px">
        <button class="btn primary" id="add-one">${t('students_new')}</button>
        <button class="btn" id="stu-mic" aria-label="${t('students_voice')}">${icon('mic', 18)} ${t('students_voice')}</button>
        <button class="btn" id="paste-list">${t('students_paste')}</button>
        <button class="btn" id="import-file">${t('students_import')}</button>
        <button class="btn" id="import-photo">أسماء من صورة كشف (كتابة يدوية)</button>
        <button class="btn ghost" id="copy-class">${t('copy_class_btn')}</button>
      </div>
      <div id="stu-list" class="list"></div>
    </main>`;

  const list = root.querySelector('#stu-list');
  const draw = () => {
    if (!students.length) {
      list.innerHTML = `<div class="empty"><div class="big">${icon('users',34)}</div><p>${t('students_empty')}</p></div>`;
      return;
    }
    list.innerHTML = students.map((s, i) => `
      <div class="item stu-item" data-id="${s.id}">
        <div class="avatar">${i + 1}</div>
        <div class="meta stu-meta"><div class="t stu-name" title="${escapeHtml(s.name)}">${escapeHtml(s.name)}</div>
          <div class="s">${s.seat ? t('seat_label') + ' ' + escapeHtml(String(s.seat)) : t('seat_none')}</div></div>
        <div class="stu-acts">
          <button class="iconbtn sm" data-act="note" aria-label="${t('note_btn')}" title="${t('note_btn')}">${icon('note',18)}</button>
          <button class="iconbtn sm" data-act="edit" aria-label="${t('edit')}" title="${t('edit')}">${icon('pencil',18)}</button>
          <button class="iconbtn sm danger" data-act="del" aria-label="${t('delete')}" title="${t('delete')}">${icon('trash',18)}</button>
        </div>
      </div>`).join('');
  };
  draw();

  root.querySelector('#copy-class')?.addEventListener('click', async () => {
    const { db } = await import('./db.js?v=189');
    const all = await db.all('classes');
    const others = all.filter(c => c.id !== classId);
    if (!others.length) { toast(t('copy_class_none'), 'err'); return; }
    let pick = others[0].id;
    const res = await modal({
      title: t('copy_class_title'),
      body: `<p class="small muted" style="margin-bottom:10px">${t('copy_class_sub')}</p>
        <div class="field"><label for="cc-pick">${t('copy_class_from')}</label>
          <select id="cc-pick" class="input">${others.map(c => `<option value="${c.id}">${escapeHtml(c.name)}</option>`).join('')}</select></div>`,
      actions: [{ label: t('cancel'), value: null }, { label: t('copy_class_ok'), value: 'ok', primary: true }],
      onMount(back){ back.querySelector('#cc-pick')?.addEventListener('change', e => { pick = e.target.value; }); }
    });
    if (res !== 'ok') return;
    const src = await db.byIndex('students', 'classId', pick);
    if (!src.length) { toast(t('copy_class_empty'), 'err'); return; }
    const have = new Set(students.map(s => String(s.name || '').trim()));
    let added = 0, skipped = 0;
    let order = students.length;
    for (const st of src){
      const nm = String(st.name || '').trim();
      if (!nm) continue;
      if (have.has(nm)) { skipped++; continue; }
      await db.put('students', { id: 'st-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6), classId, name: nm, order: order++, seat: st.seat ?? null, createdAt: Date.now() });
      added++;
    }
    invalidate(classId);
    toast(t('copy_class_done').replace('{n}', added).replace('{m}', skipped), 'ok', 3600);
    await refresh(root, classId);
  });

  root.querySelector('#stu-mic')?.addEventListener('click', () => {
    if (!speechSupported()) { toast('المتصفح ده مش بيدعم الإدخال بالصوت. اكتب الاسم عادي.', 'err'); return; }
    toast('اتكلم: اسم الطالب');
    listenOnce({
      onPartial: t => toast('بيسجل: ' + t),
      onResult: async t => {
        const parsed = parseSpokenEntry(t);
        let draftName = (parsed.name || t || '').trim();
        if (!draftName) { toast('مسمعتش اسم واضح', 'err'); return; }
        const res = await modal({
          title: 'تأكيد الاسم',
          body: `<p class="small muted">سمعت: «${escapeHtml(t)}»</p>
                 <div class="field"><label for="v-name">اسم الطالب</label><input id="v-name" class="input" value="${escapeHtml(draftName)}"></div>`,
          actions: [{ label: 'إلغاء', value: null }, { label: 'ضيف الطالب', value: 'ok', primary: true }],
          onMount(back){ const el = back.querySelector('#v-name'); el?.addEventListener('input', () => { draftName = el.value; }); }
        });
        if (res !== 'ok') return;
        const nm = String(draftName || '').trim();
        if (!nm) { toast('الاسم فاضي', 'err'); return; }
        await addStudents(classId, [nm], students.length);
        toast('اتضاف: ' + nm, 'ok');
        await refresh(root, classId);
      },
      onError: e => toast(e === 'not-allowed' ? 'لازم تسمح للميكروفون من إعدادات المتصفح' : 'مسمعتش بوضوح — جرّب تاني', 'err')
    });
  });

  root.querySelector('#add-one').addEventListener('click', async () => {
    const name = await promptDialog({ title: 'طالب جديد', label: 'اسم الطالب', placeholder: 'الاسم بالكامل' });
    if (!name || !name.trim()) return;
    const nm = name.trim();
    const norm = v => String(v || '').replace(/\s+/g, ' ').trim();
    const dup = students.find(s2 => norm(s2.name) === norm(nm));
    if (dup) {
      const go = await modal({
        title: 'الاسم موجود قبل كده',
        body: `<p class="small">فيه طالب في الفصل اسمه <b>${escapeHtml(dup.name)}</b>. متأكد إنك عايز تضيف <b>${escapeHtml(nm)}</b> تاني؟</p>`,
        actions: [{ label: 'راجع الاسم', value: false }, { label: 'ضيفه برضه', value: true, primary: true }]
      });
      if (!go) return;
    }
    await addStudents(classId, [nm], students.length);
    await refresh(root, classId);
  });

  root.querySelector('#paste-list').addEventListener('click', async () => {
    let text = '';
    const res = await modal({
      title: 'لصق قايمة أسماء',
      body: `<p class="small muted" style="margin-bottom:10px">حط كل اسم في سطر لوحده. أي ترقيم في أول السطر بيتشال لوحده.</p>
             <textarea id="paste-ta" class="input" placeholder="محمد أحمد&#10;سارة محمود&#10;..."></textarea>`,
      actions: [{ label: 'إلغاء', value: null }, { label: 'ضيف الأسماء', value: 'ok', primary: true }],
      onMount(back){ const ta = back.querySelector('#paste-ta'); ta.addEventListener('input', () => { text = ta.value; }); setTimeout(() => ta.focus(), 80); }
    });
    if (res !== 'ok') return;
    let names = parseNames(text);
    if (!names.length) { toast('مفيش أسماء في النص', 'err'); return; }
    // منع التكرار: أي اسم موجود بالفعل في الفصل مايتضافش تاني
    const existing = new Set(students.map(st => String(st.name || '').trim()));
    const before = names.length;
    names = names.filter(n => !existing.has(n));
    const dupes = before - names.length;
    if (!names.length){ toast('كل الأسماء دي موجودة في الفصل بالفعل', 'err', 3200); return; }
    await addStudents(classId, names, students.length);
    toast(dupes ? `اتضاف ${names.length} طالب — و${dupes} اسم مكرر اتخطى` : `اتضاف ${names.length} طالب`, 'ok', 3200);
    await refresh(root, classId);
  });

  root.querySelector('#import-file').addEventListener('click', async () => {
    const file = await pickFile({ accept: '.txt,.csv,.xlsx,.xls,text/plain,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    if (!file) return;
    const isXlsx = /\.xlsx$/i.test(file.name);
    if (/\.xls$/i.test(file.name)) { toast('افتح الملف القديم ده في إكسل واحفظه بصيغة xlsx أو CSV، وبعدين استورده.', 'err', 4200); return; }
    let names = [], seats = [];
    if (isXlsx){
      try {
        const { parseXlsx, namesFromRows } = await import('./xlsximp.js?v=189');
        const rows = await parseXlsx(await file.arrayBuffer());
        const got = namesFromRows(rows);
        names = got.names; seats = got.seats;
      } catch (err){
        console.error(err);
        toast('مقدرتش أقرا الملف — اتأكد إنه Excel فعلي بصيغة xlsx', 'err', 3600);
        return;
      }
    } else {
      const text = await readTextFile(file);
      // CSV: أول عمود هو الاسم، والتاني (لو موجود) رقم الجلوس
      const lines = text.split(/\r?\n/).filter(l => l.trim());
      for (const line of lines) {
        const parts = line.split(/[,\t;]/).map(p => p.trim().replace(/^"|"$/g, ''));
        const nm = parts.find(p => p && !/^\d+$/.test(p));
        if (!nm || /^(الاسم|name|اسم الطالب)$/i.test(nm)) continue;
        const seat = parts.find(p => /^\d+$/.test(p));
        names.push(nm);
        seats.push(seat ? Number(seat) : null);
      }
    }
    if (!names.length) { toast('ملفيش أسماء واضحة في الملف', 'err'); return; }
    // مراجعة قبل الإضافة: المعلم يشوف الأسماء وأرقام الجلوس ويشيل اللي مش طالب
    const kept = await reviewImport(names, seats);
    if (!kept) return;
    await addStudents(classId, kept.names, students.length, kept.seats);
    toast(`اتضاف ${kept.names.length} طالب من الملف${kept.seats.some(x => x) ? ' مع أرقام الجلوس' : ''}`, 'ok');
    await refresh(root, classId);
  });

  root.querySelector('#import-photo')?.addEventListener('click', () => photoEntry(classId, students, root));

  list.addEventListener('click', async e => {
    const btn = e.target.closest('button[data-act]');
    if (!btn) return;
    const item = btn.closest('.item');
    const id = item.dataset.id;
    const st = students.find(s => s.id === id);
    if (!st) return;
    if (btn.dataset.act === 'edit') {
      let nm = st.name || '', seat = st.seat ?? '';
      const res = await modal({
        title: 'تعديل الطالب',
        body: `<div class="field"><label for="e-name">اسم الطالب</label><input id="e-name" class="input" value="${escapeHtml(nm)}"></div>
               <div class="field"><label for="e-seat">رقم الجلوس (اختياري)</label><input id="e-seat" class="input" inputmode="numeric" value="${escapeHtml(String(seat))}"></div>`,
        actions: [{ label: 'إلغاء', value: null }, { label: 'احفظ', value: 'ok', primary: true }],
        onMount(back){
          const a = back.querySelector('#e-name'), b2 = back.querySelector('#e-seat');
          a?.addEventListener('input', () => { nm = a.value; });
          b2?.addEventListener('input', () => { seat = b2.value; });
        }
      });
      if (res !== 'ok') return;
      if (!String(nm).trim()) { toast('الاسم فاضي', 'err'); return; }
      await db.put('students', { ...st, name: String(nm).trim(), seat: String(seat).trim() === '' ? null : Number(digits(seat)) });
      flashSaved();
      await refresh(root, classId);
    }
    if (btn.dataset.act === 'note') {
      const { notesFor, addNote, deleteNote } = await import('./notes.js?v=189');
      const list0 = await notesFor(id);
      const QUICK = [t('note_q_good'), t('note_q_talk'), t('note_q_absent'), t('note_q_homework')];
      let text = '';
      const res = await modal({
        title: t('note_title') + ' — ' + st.name,
        body: `<div class="field"><label for="n-text">${t('note_label')}</label>
                 <textarea id="n-text" class="input" rows="3" placeholder="${escapeHtml(t('note_ph'))}"></textarea>
                 <div class="btnrow" style="margin-top:8px">${QUICK.map(q => `<button class="btn sm" type="button" data-q="${escapeHtml(q)}">${escapeHtml(q)}</button>`).join('')}</div>
               </div>
               <div class="list" style="margin-top:10px">${list0.length ? list0.slice(0, 6).map(n => `<div class="item" style="padding:8px 10px">
                 <div class="meta"><div class="s">${escapeHtml(n.text)}</div><div class="tiny muted">${new Date(n.at).toLocaleDateString(getLang() === 'en' ? 'en-GB' : 'ar-EG')}</div></div>
                 <button class="btn sm danger" type="button" data-del="${n.id}">${t('delete')}</button></div>`).join('') : `<p class="small muted">${t('note_none')}</p>`}</div>`,
        actions: [{ label: t('cancel'), value: null }, { label: t('save'), value: 'ok', primary: true }],
        onMount(back){
          const ta = back.querySelector('#n-text');
          ta?.addEventListener('input', () => { text = ta.value; });
          back.querySelectorAll('[data-q]').forEach(b => b.addEventListener('click', () => { ta.value = b.dataset.q; text = b.dataset.q; ta.focus(); }));
          back.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', async () => { await deleteNote(b.dataset.del); b.closest('.item')?.remove(); }));
        }
      });
      if (res !== 'ok') return;
      if (!String(text).trim()) { toast(t('note_empty'), 'err'); return; }
      await addNote({ classId, studentId: id, text });
      toast(t('note_saved'), 'ok');
      return;
    }
    if (btn.dataset.act === 'del') {
      const ok = await confirmDialog({ title: `حذف ${st.name}؟`, body: 'هيتشال الطالب وكل درجاته وحضوره. مفيش رجوع.', ok: 'احذف', danger: true });
      if (!ok) return;
      const grades = await db.byIndex('grades', 'sid', st.id);
      await db.bulkDelete('grades', grades.map(g => g.id));
      const att = (await db.byIndex('attendance', 'classId', classId)).filter(a => a.studentId === st.id);
      await db.bulkDelete('attendance', att.map(a => a.id));
      await db.del('students', st.id);
      flashSaved();
      toast('الطالب اتحذف');
      await refresh(root, classId);
    }
  });
}

async function addStudents(classId, names, startOrder, seats){
  const rows = names.map((name, i) => ({
    id: 'st-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7),
    classId, name, order: startOrder + i, createdAt: Date.now(),
    seat: seats && seats[i] != null ? Number(seats[i]) : null
  }));
  await db.bulkPut('students', rows);
  invalidate(classId);
  flashSaved();
}

async function refresh(root, classId){
  invalidate(classId);
  await renderStudentsView(root, classId);
}

/** مراجعة أسماء الملف قبل الإضافة: المعلم يشيل/يعدّل قبل ما يتسجل أي حاجة */
async function reviewImport(names, seats){
  const rows = names.map((n, i) => ({ n, s: seats[i] ?? '', on: true }));
  let box = null;   // بنمسك النافذة نفسها: بعد ما تتقفل بتتشال من الصفحة، فالقراءة لازم من جواها
  const res = await modal({
    title: 'مراجعة أسماء الملف',
    body: `<p class="small muted" style="margin-bottom:10px">لاقينا ${rows.length} اسم. شيل علامة أي سطر مش طالب، وعدّل الاسم لو محتاج.</p>
      <div id="ri-list" style="max-height:46vh;overflow:auto">
        ${rows.map((r, i) => `<div class="ri" data-i="${i}" style="display:flex;gap:8px;align-items:center;padding:6px 0;border-bottom:1px solid var(--line,#E2EAEC)">
          <input type="checkbox" class="ri-on" ${r.on ? 'checked' : ''} aria-label="اختيار" style="width:22px;height:22px;flex:0 0 auto">
          <input class="input ri-name" value="${escapeHtml(r.n)}" style="flex:1;min-width:0">
          <input class="input ri-seat" inputmode="numeric" value="${escapeHtml(String(r.s))}" placeholder="جلوس" style="width:74px;flex:0 0 auto">
        </div>`).join('')}
      </div>`,
    actions: [{ label: t('cancel'), value: null }, { label: 'ضيف المحدد', value: 'ok', primary: true }],
    onMount(back){ box = back; }
  });
  if (res !== 'ok') return null;
  const out = { names: [], seats: [] };
  const scope = box || document;
  scope.querySelectorAll('.ri').forEach(el => {
    if (!el.querySelector('.ri-on').checked) return;
    const nm = el.querySelector('.ri-name').value.trim();
    if (!nm) return;
    const sv = el.querySelector('.ri-seat').value.replace(/[^\d]/g, '');
    out.names.push(nm);
    out.seats.push(sv ? Number(sv) : null);
  });
  if (!out.names.length){ toast('مفيش أسماء اتاختارت — علّم على الأسماء اللي عايز تضيفها وجرّب تاني', 'err', 4500); return null; }
  return out;
}

/** إدخال من صورة كشف: الصورة كبيرة قدام المعلم وهو بيكتب الأسماء — مفيش قراءة آلية للصورة */
async function photoEntry(classId, students, root){
  const file = await pickFile({ accept: 'image/*' });
  if (!file) return;
  const url = URL.createObjectURL(file);
  const added = [];
  let draft = '', seat = '';
  const body = `
    <p class="small muted" style="margin-bottom:8px">الصورة قدامك — اكتب الاسم ورقم الجلوس واضغط «ضيف». اللي بتضيفه بيظهر تحت.</p>
    <img src="${url}" alt="كشف الطلاب" style="width:100%;border-radius:12px;border:1px solid #E2EAEC;margin-bottom:10px">
    <div style="display:flex;gap:8px">
      <input id="ph-name" class="input" placeholder="اسم الطالب" style="flex:1;min-width:0">
      <input id="ph-seat" class="input" inputmode="numeric" placeholder="جلوس" style="width:78px;flex:0 0 auto">
      <button class="btn primary" id="ph-add" type="button" style="flex:0 0 auto">ضيف</button>
    </div>
    <div id="ph-list" class="list" style="margin-top:10px"></div>`;
  const res = await modal({
    title: 'إدخال من صورة الكشف',
    body,
    actions: [{ label: t('cancel'), value: null }, { label: 'خلصت', value: 'ok', primary: true }],
    onMount(back){
      const nm = back.querySelector('#ph-name'), st = back.querySelector('#ph-seat');
      const listEl = back.querySelector('#ph-list');
      const drawList = () => { listEl.innerHTML = added.length ? added.map((a, i) => `<div class="item" style="padding:6px 10px"><div class="meta"><div class="t">${escapeHtml(a.name)}</div>${a.seat ? `<div class="s">جلوس ${a.seat}</div>` : ''}</div></div>`).join('') : `<p class="small muted">لسه مفيش أسماء.</p>`; };
      const commit = () => {
        const n = nm.value.trim();
        if (!n) { nm.focus(); return; }
        if (added.some(a => a.name === n) || students.some(s => String(s.name || '').trim() === n)) { toast('الاسم ده موجود بالفعل', 'err'); return; }
        const sv = st.value.replace(/[^\d]/g, '');
        added.push({ name: n, seat: sv ? Number(sv) : null });
        nm.value = ''; st.value = '';
        drawList(); nm.focus();
      };
      back.querySelector('#ph-add')?.addEventListener('click', commit);
      nm?.addEventListener('keydown', e => { if (e.key === 'Enter'){ e.preventDefault(); commit(); } });
      st?.addEventListener('keydown', e => { if (e.key === 'Enter'){ e.preventDefault(); commit(); } });
      drawList();
      setTimeout(() => nm?.focus(), 120);
    }
  });
  URL.revokeObjectURL(url);
  if (added.length){
    await addStudents(classId, added.map(a => a.name), students.length, added.map(a => a.seat));
    toast(`اتضاف ${added.length} طالب من الصورة`, 'ok');
    await refresh(root, classId);
  }
  return res;
}
