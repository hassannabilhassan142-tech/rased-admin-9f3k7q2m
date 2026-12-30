// views-messages.js — شاشة الرسائل: شات بين المستخدم وصاحب البرنامج
import { t } from './i18n.js?v=197';
import { escapeHtml, fmtDate } from './util.js?v=197';
import { icon } from './icons.js?v=197';
import { WORKER_URL, deviceCode } from './api.js?v=197';
import { getSettings } from './db.js?v=197';
import { track } from './telemetry.js?v=197';

const api = async (path, opts) => {
  const res = await fetch(WORKER_URL + path, opts);
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.ok === false) throw new Error(data.error || t('msg_failed'));
  return data;
};

export async function unreadCount(){
  try {
    const s = await getSettings();
    const d = await api('/api/messages?device=' + encodeURIComponent(deviceCode()));
    // ملاحظة: الجلب بيعلم الرسايل مقروءة، فبنحسب غير المقروء قبل التعليم من نسخة الكاش
    const cached = Number(localStorage.getItem('rased-msg-unread') || 0);
    return cached;
  } catch { return Number(localStorage.getItem('rased-msg-unread') || 0); }
}

/** بيحدث نقطة الرسائل الجديدة في شريط التنقل */
export async function refreshUnreadBadge(){
  try {
    const d = await api('/api/messages?device=' + encodeURIComponent(deviceCode()));
    const list = d.messages || [];
    const unread = list.filter(m => m.from_role === 'admin' && !m.read_at).length;
    localStorage.setItem('rased-msg-unread', String(unread));
    const dot = document.getElementById('msg-dot');
    if (dot) dot.hidden = unread === 0;
  } catch {}
}

export async function renderMessagesView(root){
  const s = await getSettings();
  track('screen', { screen: 'messages' });
  root.innerHTML = `
    <div class="appbar">
      <button class="iconbtn" data-nav="#/more" aria-label="${t('back')}">${icon('chevron', 20)}</button>
      <div class="title">${t('msg_title')}<div class="sub">${t('msg_sub')}</div></div>
    </div>
    <main>
      <div class="card" id="msg-list" style="min-height:180px"><p class="small muted">${t('msg_loading')}</p></div>
      <div class="card" style="margin-top:12px">
        <div class="field"><label for="msg-in">${t('msg_label')}</label>
          <textarea id="msg-in" class="input" rows="3" placeholder="${t('msg_ph')}"></textarea></div>
        <button class="btn primary block" id="msg-send">${t('msg_send')}</button>
        <p class="tiny muted" style="margin-top:8px">${t('msg_note')}</p>
      </div>
    </main>`;

  const list = root.querySelector('#msg-list');
  const paint = msgs => {
    if (!msgs.length){ list.innerHTML = `<p class="small muted">${t('msg_empty')}</p>`; return; }
    list.innerHTML = msgs.map(m => {
      const mine = m.from_role === 'user';
      return `<div style="margin:8px 0;display:flex;justify-content:${mine ? 'flex-start' : 'flex-end'}">
        <div style="max-width:80%;background:${mine ? 'var(--teal-100)' : 'var(--gold-soft,#F7EFDD)'};color:var(--ink);border-radius:14px;padding:8px 12px">
          <div class="small">${escapeHtml(m.body)}</div>
          <div class="tiny muted" style="margin-top:4px">${escapeHtml(String(m.created_at).slice(11, 16))}${mine ? ' · ' + t('msg_sent') : ''}</div>
        </div></div>`;
    }).join('');
  };

  const load = async () => {
    try {
      const d = await api('/api/messages?device=' + encodeURIComponent(deviceCode()));
      paint(d.messages || []);
      localStorage.setItem('rased-msg-unread', '0');
    } catch {
      list.innerHTML = `<p class="small muted">${t('msg_offline_list')}</p>`;
    }
  };

  root.querySelector('#msg-send').addEventListener('click', async () => {
    const ta = root.querySelector('#msg-in');
    const body = ta.value.trim();
    if (!body){ ta.focus(); return; }
    ta.value = '';
    try {
      await api('/api/messages', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ device: deviceCode(), body, name: s.leadName || s.teacher || '', phone: s.leadPhone || '' }) });
      track('message_sent');
      await load();
    } catch {
      // أوفلاين: نخزن ونبعت بعدين
      const q = JSON.parse(localStorage.getItem('rased-msg-queue') || '[]');
      q.push({ device: deviceCode(), body, name: s.leadName || '', phone: s.leadPhone || '', at: Date.now() });
      localStorage.setItem('rased-msg-queue', JSON.stringify(q));
      list.innerHTML = `<p class="small muted">${t('msg_offline_saved')}</p>`;
    }
  });

  await load();
  setInterval(load, 30000);
}
