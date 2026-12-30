// views-analytics.js — تحليلات الفصل برسوم SVG بدون أي مكتبة
import { loadClass, state } from './store.js?v=189';
import { computeRows, absenceCounts, gradeLabel } from './calc.js?v=189';
import { escapeHtml, fmt, toast, modal } from './util.js?v=189';
import { featureAllowed } from './activation.js?v=189';
import { icon } from './icons.js?v=189';
import { getLang } from './i18n.js?v=189';

const BUCKETS = [
  { label: 'ممتاز', min: 90, color: '#17794C' },
  { label: 'جيد جدًا', min: 80, color: '#177E91' },
  { label: 'جيد', min: 65, color: '#B8862B' },
  { label: 'مقبول', min: 50, color: '#A96211' },
  { label: 'ضعيف', min: 0, color: '#AE2A22' }
];

export async function renderAnalyticsView(root, classId){
  const allowed = await featureAllowed('analytics');
  if (!allowed) { renderLocked(root, classId); return; }

  const data = await loadClass(classId, { force: true });
  if (!data) { root.innerHTML = '<div class="empty">الفصل مش موجود</div>'; return; }
  const { cls, students, assessments, grades, attendance } = data;
  const pass = Number(state.settings.passGrade) || 50;
  const rows = computeRows(students, assessments, grades, { passGrade: pass });
  const abs = absenceCounts(attendance, cls?.legacyAbs);
  const withData = rows.filter(r => r.percent !== null);

  // الحدود بتتحرك مع درجة النجاح اللي المعلم حطها (مش ٥٠ ثابتة)
  const buckets = BUCKETS.map(b => ({ ...b, min: b.label === 'مقبول' ? pass : b.min }));
  const counts = buckets.map(b => ({ ...b, n: 0 }));
  withData.forEach(r => {
    const label = gradeLabel(r.percent, pass);
    const b = counts.find(c => c.label === label) || counts[counts.length - 1];
    b.n++;
  });
  const maxN = Math.max(1, ...counts.map(c => c.n));

  // متوسط كل عمود
  const colAvg = assessments.map((a, i) => {
    const vals = rows.map(r => r.cells[i].value).filter(v => v !== null);
    return { a, avg: vals.length ? vals.reduce((s, v) => s + v, 0) / vals.length : null, max: a.max };
  });

  // مقارنة الشهور: متوسط الفصل في كل شهر من تاريخ الأعمدة نفسه
  const monthMap = new Map();
  assessments.forEach((a, i) => {
    const d = String(a.date || '').slice(0, 7);
    if (!/^\d{4}-\d{2}$/.test(d)) return;
    if (!monthMap.has(d)) monthMap.set(d, []);
    monthMap.get(d).push(i);
  });
  const MONTH_AR = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
  const monthLabel = key => {
    const [y, m] = key.split('-');
    const nm = MONTH_AR[Number(m) - 1] || m;
    return `${nm} ${String(y).slice(2)}`;
  };
  const months = [...monthMap.keys()].sort().map(key => {
    const idxs = monthMap.get(key);
    let sum = 0, maxSum = 0;
    rows.forEach(r => idxs.forEach(i => {
      const c = r.cells[i];
      if (c && c.value !== null) { sum += c.value; maxSum += c.max; }
    }));
    return { key, label: monthLabel(key), percent: maxSum ? (sum / maxSum) * 100 : null, n: idxs.length };
  }).filter(m => m.percent !== null);
  const prev = months.length > 1 ? months[months.length - 2] : null;
  const cur = months.length ? months[months.length - 1] : null;
  const delta = cur && prev ? cur.percent - prev.percent : null;
  const maxMonth = Math.max(1, ...months.map(m => m.percent));

  const sorted = [...withData].sort((a, b) => b.percent - a.percent);
  const top = sorted.slice(0, 5);
  const bottom = sorted.slice(-5).reverse();
  const classAvg = withData.length ? withData.reduce((s, r) => s + r.percent, 0) / withData.length : null;

  root.innerHTML = `
    <div class="appbar">
      <button class="iconbtn" data-nav="#/class/${cls.id}" aria-label="رجوع">›</button>
      <div class="title">${escapeHtml(cls.name)}<div class="sub">تحليلات الفصل</div></div>
    </div>
    <main>
      <div class="card">
        <div class="row between">
          <div><div class="tiny muted">متوسط الفصل</div><div style="font-family:var(--font-head);font-size:26px;color:var(--teal-700)">${classAvg === null ? '—' : fmt(Math.round(classAvg * 10) / 10) + '%'}</div></div>
          <div><div class="tiny muted">طلاب فيهم درجات</div><div style="font-family:var(--font-head);font-size:22px">${withData.length} من ${rows.length}</div></div>
          <div><div class="tiny muted">إجمالي الغياب</div><div style="font-family:var(--font-head);font-size:22px">${[...abs.values()].reduce((s, v) => s + v, 0)}</div></div>
        </div>
      </div>

      <h3 class="section-title">توزيع التقديرات</h3>
      <div class="card">
        ${counts.map(c => `
          <div style="margin-bottom:10px">
            <div class="row between tiny"><span>${c.label}</span><span>${c.n} طالب</span></div>
            <div style="height:14px;background:var(--bg);border-radius:99px;overflow:hidden">
              <div style="width:${(c.n / maxN) * 100}%;height:100%;background:${c.color};border-radius:99px;transition:width .3s"></div>
            </div>
          </div>`).join('')}
      </div>

      <h3 class="section-title">مقارنة بالشهور</h3>
      <div class="card">
        ${months.length ? `
          ${delta === null ? '<p class="small muted" style="margin-bottom:10px">محتاج شهرين على الأقل فيهما درجات عشان تبان المقارنة.</p>' : `
          <div class="row between" style="margin-bottom:12px;align-items:flex-end">
            <div><div class="tiny muted">${cur.label}</div>
              <div style="font-family:var(--font-head);font-size:24px;color:var(--teal-700)">${fmt(Math.round(cur.percent * 10) / 10)}%</div></div>
            <div style="text-align:${getLang() === 'en' ? 'right' : 'left'}">
              <div class="tiny muted">مقارنة بـ${prev.label}</div>
              <div style="font-family:var(--font-head);font-size:18px;color:${delta >= 0 ? '#17794C' : '#AE2A22'}">
                ${delta >= 0 ? '▲' : '▼'} ${fmt(Math.abs(Math.round(delta * 10) / 10))} ${getLang() === 'en' ? 'pt' : 'درجة'}
              </div></div>
          </div>`}
          ${months.length < 2 ? '' : `<svg viewBox="0 0 320 120" width="100%" height="130" role="img" aria-label="متوسط الفصل في كل شهر">
            ${months.map((m, i) => {
              const n = months.length, w = 300 / n, x = 10 + i * w;
              const h = (m.percent / maxMonth) * 84;
              const last = i === n - 1;
              return `<g>
                <rect x="${x + 5}" y="${96 - h}" width="${Math.max(8, w - 14)}" height="${h}" rx="4" fill="${last ? '#B8862B' : '#0E5566'}" opacity="${last ? '1' : '.75'}"/>
                <text x="${x + w / 2}" y="${88 - h}" text-anchor="middle" font-size="9" fill="#10242B">${fmt(Math.round(m.percent))}</text>
                <text x="${x + w / 2}" y="${110}" text-anchor="middle" font-size="8.5" fill="#4C6672">${escapeHtml(m.label)}</text>
              </g>`;
            }).join('')}
          </svg>`}` : '<p class="small muted">مفيش تواريخ على الأعمدة، فمفيش مقارنة شهور.</p>'}
      </div>

      <h3 class="section-title">متوسط كل عمود</h3>
      <div class="card">
        ${colAvg.length ? `<svg viewBox="0 0 320 140" width="100%" height="150" role="img" aria-label="متوسط كل أسبوع">
          ${colAvg.map((c, i) => {
            const n = colAvg.length;
            const w = 300 / n;
            const x = 10 + i * w;
            const h = c.avg === null ? 0 : (c.avg / c.max) * 100;
            return `<g>
              <rect x="${x + 4}" y="${110 - h}" width="${Math.max(8, w - 12)}" height="${h}" rx="4" fill="#0E5566" opacity=".85"/>
              <text x="${x + w / 2}" y="${126}" text-anchor="middle" font-size="9" fill="#4C6672">${i + 1} · ${c.max}</text>
              <text x="${x + w / 2}" y="${104 - h}" text-anchor="middle" font-size="8.5" fill="#10242B">${c.avg === null ? '' : fmt(Math.round(c.avg * 10) / 10) + '/' + c.max}</text>
            </g>`;
          }).join('')}
        </svg>
        <p class="tiny muted" style="margin-top:6px">الرقم فوق كل عمود = متوسط الدرجة / النهاية (مثلاً ١٤.١ من ٢٠ في امتحان الشهر). ارتفاع العمود بالنسبة المئوية، عشان الأعمدة اللي نهايتها مختلفة تتقارن بعدل.</p>` : '<p class="small muted">مفيش أعمدة بعد.</p>'}
      </div>

      <h3 class="section-title">أعلى 5 طلاب</h3>
      <div class="list">
        ${top.length ? top.map((r, i) => `<div class="item"><div class="avatar">${i + 1}</div>
          <div class="meta"><div class="t">${escapeHtml(r.student.name)}</div><div class="s">${fmt(Math.round(r.percent * 10) / 10)}% · ${escapeHtml(gradeLabel(r.percent, pass))}</div></div>
          <span class="badge ok">${fmt(Math.round(r.percent * 10) / 10)}%</span></div>`).join('') : '<div class="empty">مفيش درجات كفاية.</div>'}
      </div>

      <h3 class="section-title">محتاجين متابعة</h3>
      <div class="list">
        ${bottom.length ? bottom.map(r => `<div class="item"><div class="avatar">!</div>
          <div class="meta"><div class="t">${escapeHtml(r.student.name)}</div><div class="s">${fmt(Math.round(r.percent * 10) / 10)}% · غياب ${abs.get(r.student.id) || 0} يوم</div></div>
          <span class="badge ${r.percent >= pass ? 'warn' : 'err'}">${escapeHtml(gradeLabel(r.percent, pass))}</span></div>`).join('') : '<div class="empty">مفيش.</div>'}
      </div>
      <p class="tiny muted" style="margin-top:16px;text-align:center">كل الأرقام محسوبة من الدرجات المسجّلة على الجهاز.</p>
    </main>`;
}

function renderLocked(root, classId){
  root.innerHTML = `
    <div class="appbar"><button class="iconbtn" data-nav="#/class/${classId}" aria-label="رجوع">›</button>
      <div class="title">التحليلات</div></div>
    <main>
      <div class="empty" style="padding:40px 20px">
        <div class="big">${icon('chart',34)}</div>
        <h3 style="margin:8px 0">التحليلات ميزة مدفوعة</h3>
        <p class="small muted">التحليلات وكارت الطالب ورابط ولي الأمر والإكسل والنسخة الاحتياطية ضمن «برو» (١٠٠ جنيه/الترم). من غير كود، الرصد في الأسبوع الأول بس، والأساسي (٥٠) بيضيف طباعة السجل والغياب.</p>
        <div class="btnrow" style="justify-content:center;margin-top:16px">
          <a class="btn primary" href="#/activate">فعّل رصد برو</a>
        </div>
      </div>
    </main>`;
}
