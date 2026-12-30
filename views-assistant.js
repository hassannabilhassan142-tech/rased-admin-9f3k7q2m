// views-assistant.js — المساعد: بحث عربي مرن + اقتراحات أثناء الكتابة + ثلاث طرق شرح
import { TOPICS, MODES, searchTopics, normAr, topicText } from './kb.js?v=197';
import { searchFaq, quickQuestions, faqText, whatsappLink, logMiss } from './assistant.js?v=197';
import { escapeHtml, toast } from './util.js?v=197';
import { getSettings } from './db.js?v=197';
import { icon } from './icons.js?v=197';
import { getLang, t as t_ } from './i18n.js?v=197';

export async function renderAssistantView(root){
  const s = await getSettings();
  const phone = s.supportPhone || undefined;
  let mode = 'short';

  root.innerHTML = `
    <div class="appbar">
      <button class="iconbtn" data-nav="#/more" aria-label="${t_('back')}">${icon('chevron', 20)}</button>
      <div class="title">${t_('more_assistant')}<div class="sub">${t_('as_sub_line')}</div></div>
    </div>
    <main>
      <div class="card">
        <div class="field" style="margin-bottom:8px">
          <label for="ask-in">${t_('as_label')}</label>
          <input id="ask-in" class="input" placeholder="${t_('as_ph')}" autocomplete="off">
        </div>
        <div id="suggest" class="list" style="margin-top:6px"></div>
      </div>

      <div class="chips" id="quick" style="margin-top:12px">
        ${quickQuestions().map(q => `<button class="chip" data-q="${escapeHtml(q)}">${escapeHtml(q)}</button>`).join('')}
      </div>

      <h3 class="section-title">${t_('as_topics')}</h3>
      <div class="list" id="topics">
        ${TOPICS.map(x => topicText(x)).map(v => `<div class="item" data-topic="${v.id}">
          <div class="avatar">${icon('book', 18)}</div>
          <div class="meta"><div class="t">${escapeHtml(v.title)}</div><div class="s">${escapeHtml(v.short.slice(0, 60))}…</div></div>
        </div>`).join('')}
      </div>

      <div id="answers" style="margin-top:14px"></div>
    </main>`;

  const input = root.querySelector('#ask-in');
  const answers = root.querySelector('#answers');
  const suggest = root.querySelector('#suggest');

  const modeLabel = (m) => getLang() === 'en' ? (m.labelEn || m.label) : m.label;

  function paintTopic(topic){
    if (!topic){ answers.innerHTML = ''; return; }
    const t = topicText(topic);
    const m = MODES.find(x => x.key === mode) || MODES[0];
    const body = m.key === 'steps'
      ? `<ol class="small" style="padding-inline-start:20px;line-height:2;margin-top:8px">${t.steps.map(x => `<li>${escapeHtml(x)}</li>`).join('')}</ol>`
      : `<p class="small" style="margin-top:8px">${escapeHtml(m.key === 'example' ? t.example : t.short)}</p>`;
    answers.innerHTML = `
      <div class="card" style="border-color:var(--teal-500)">
        <div class="row between" style="align-items:flex-start">
          <h3 style="margin:0">${escapeHtml(t.title)}</h3>
          <span class="badge info">${escapeHtml(modeLabel(m))}</span>
        </div>
        ${body}
        <div class="chips" style="margin-top:12px">
          ${MODES.map(x => `<button class="chip" data-mode="${x.key}" aria-pressed="${x.key === mode}">${escapeHtml(modeLabel(x))}</button>`).join('')}
        </div>
        <div class="btnrow" style="margin-top:12px">
          <button class="btn" id="other-mode">${t_('as_other_way')}</button>
          ${t.route ? `<a class="btn ghost" href="${t.route}">${t_('as_open_screen')}</a>` : ''}
          ${t.videoAt != null ? `<a class="btn ghost" href="#/video?t=${t.videoAt}">${t_('as_watch_video')} ${Math.floor(t.videoAt / 60)}:${String(t.videoAt % 60).padStart(2, '0')}</a>` : ''}
        </div>
      </div>`;
    answers.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => { mode = b.dataset.mode; paintTopic(t); }));
    answers.querySelector('#other-mode').addEventListener('click', () => {
      const i = MODES.findIndex(x => x.key === mode);
      mode = MODES[(i + 1) % MODES.length].key;
      paintTopic(t);
      toast(modeLabel(MODES.find(x => x.key === mode)));
    });
    answers.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function runSearch(query){
    const hits = searchTopics(query);
    if (hits.length && hits[0].score >= 4){ paintTopic(hits[0].topic); return; }   // لازم تطابق واضح
    const faq = searchFaq(query) || [];
    if (faq.length){
      answers.innerHTML = faq.map(item => { const f = faqText(item); return `<div class="card" style="margin-bottom:10px"><h3 style="margin-bottom:6px">${escapeHtml(f.q)}</h3><p class="small">${escapeHtml(f.a)}</p></div>`; }).join('');
      return;
    }
    answers.innerHTML = `
      <div class="card" style="border-color:var(--warn);background:var(--warn-soft)">
        <h3 style="color:var(--warn)">${t_('as_no_answer')}</h3>
        <p class="small" style="margin:6px 0 12px">${t_('as_no_answer_p')}</p>
        <a class="btn primary block" href="${whatsappLink(query, phone)}" target="_blank" rel="noopener">${t_('as_support')}</a>
      </div>`;
    logMiss(query);
  }

  input.addEventListener('input', () => {
    const q = input.value.trim();
    if (!q){ suggest.innerHTML = ''; return; }
    const hits = searchTopics(q).slice(0, 4);
    suggest.innerHTML = hits.map(h => `<div class="item" data-topic="${h.topic.id}" style="padding:8px 10px">
        <div class="meta"><div class="t">${escapeHtml(topicText(h.topic).title)}</div></div></div>`).join('');
  });

  input.addEventListener('keydown', e => { if (e.key === 'Enter') runSearch(input.value); });

  root.addEventListener('click', e => {
    const t = e.target.closest('[data-topic]');
    if (t){ const topic = TOPICS.find(x => x.id === t.dataset.topic); if (topic){ mode = 'short'; paintTopic(topic); } return; }
    const q = e.target.closest('[data-q]');
    if (q){ input.value = q.dataset.q; runSearch(q.dataset.q); }
  });
}
