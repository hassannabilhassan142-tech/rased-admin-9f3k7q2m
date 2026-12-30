// views-video.js — شرح البرنامج بالفيديو (بيتحمل مرة واحدة وبعدها بيلعب أوفلاين)
import { escapeHtml } from './util.js?v=197';
import { icon } from './icons.js?v=197';
import { getSettings, saveSettings } from './db.js?v=197';
import { modal } from './util.js?v=197';

export const VIDEO_SRC = 'video/explain.mp4';
export const VIDEO_POSTER = 'video/explain-poster.jpg';

export async function renderVideoView(root){
  root.innerHTML = `
    <div class="appbar">
      <button class="iconbtn" data-nav="#/more" aria-label="رجوع">${icon('chevron', 20)}</button>
      <div class="title">شرح البرنامج بالفيديو<div class="sub">جولة سريعة في الرصد والطباعة</div></div>
    </div>
    <main>
      <div class="card" style="padding:0;overflow:hidden">
        <video id="vid" controls playsinline preload="metadata" poster="${VIDEO_POSTER}"
               style="width:100%;display:block;background:#000;aspect-ratio:9/16">
          <source src="${VIDEO_SRC}" type="video/mp4">
        </video>
      </div>
      <div id="vid-fallback" hidden class="card" style="margin-top:12px;border-color:var(--gold);background:var(--gold-soft)">
        <div class="row" style="gap:10px;align-items:flex-start">
          <div style="color:var(--gold)">${icon('info', 24)}</div>
          <div class="grow">
            <b>الفيديو لسه مش متاح على الجهاز ده</b>
            <p class="small" style="margin-top:6px">لو النت شغال، هيتحمّل أول ما تفتح الشاشة تاني. باقي التطبيق شغال عادي.</p>
          </div>
        </div>
      </div>
      <p class="tiny muted" style="margin-top:12px;text-align:center">الفيديو بيتحمّل مرة واحدة، وبعدها بيلعب بدون إنترنت.</p>
    </main>`;

  const v = root.querySelector('#vid');
  const fb = root.querySelector('#vid-fallback');
  const showFallback = () => { if (fb) fb.hidden = false; };
  v.addEventListener('error', showFallback);
  v.querySelector('source')?.addEventListener('error', showFallback);
  // دقيقة محددة من المساعد: #/video?t=120
  const startAt = Number((location.hash.split('t=')[1] || '').split('&')[0]) || 0;
  if (startAt > 0){
    const doSeek = () => {
      if (!v.duration || !isFinite(v.duration)) return false;
      try { v.currentTime = Math.min(startAt, Math.max(0, v.duration - 1)); v.play().catch(() => {}); return true; } catch { return false; }
    };
    if (!doSeek()){
      const timer = setInterval(() => { if (doSeek()) clearInterval(timer); }, 300);
      setTimeout(() => clearInterval(timer), 10000);
    }
  }
  // أول تشغيل: نحمّل الفيديو كامل عشان يفضل شغال أوفلاين بعد كده
  v.addEventListener('play', () => { fetch(VIDEO_SRC).catch(() => {}); }, { once: true });
  try {
    const res = await fetch(VIDEO_SRC, { method: 'HEAD', cache: 'no-store' });
    if (!res.ok) showFallback();
  } catch { /* أوفلاين: نسيبه للمتصفح */ }
}

/** برومبت أول تشغيل — مرة واحدة، وقابل للإغلاق */
export async function maybeShowVideoPrompt(){
  const s = await getSettings();
  if (s.videoPromptSeen) return;
  const res = await modal({
    title: 'عايز تشوف البرنامج بيشتغل؟',
    body: `<p class="small muted">فيديو قصير بيوريك الرصد والطباعة في دقيقة — تقدر تشوفه في أي وقت من «المزيد».</p>`,
    actions: [{ label: 'بعدين', value: null }, { label: 'شوف الفيديو', value: 'go', primary: true }]
  });
  await saveSettings({ videoPromptSeen: true });
  if (res === 'go') location.hash = '#/video';
}
