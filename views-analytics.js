// views-analytics.js — تحليلات الفصل برسوم SVG بدون أي مكتبة
import { loadClass, state } from './store.js';
import { computeRows, absenceCounts, gradeLabel } from './calc.js';
import { escapeHtml, fmt, toast, modal } from './util.js';
import { featureAllowed } from './activation.js';
import { icon } from './icons.js';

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
              <text x="${x + w / 2}" y="${126}" text-anchor="middle" font-size="9" fill="#4C6672">${i + 1}</text>
              <text x="${x + w / 2}" y="${104 - h}" text-anchor="middle" font-size="9" fill="#10242B">${c.avg === null ? '' : fmt(Math.round(c.avg * 10) / 10)}</text>
            </g>`;
          }).join('')}
        </svg>` : '<p class="small muted">مفيش أعمدة بعد.</p>'}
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
        <p class="small muted">التحليلات وكارت الطالب ورابط ولي الأمر والغياب والإكسل والنسخة الاحتياطية ضمن «رصد برو» (١٠٠ جنيه/الترم). التجربة ١٤ يوم بتفتح الرصد بس، والأساسي (٥٠) بيضيف طباعة السجل.</p>
        <div class="btnrow" style="justify-content:center;margin-top:16px">
          <a class="btn primary" href="#/activate">فعّل رصد برو</a>
        </div>
      </div>
    </main>`;
}
