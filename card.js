// card.js — كارت الطالب (صورة تتشارك على واتساب) + رابط ولي الأمر
import { t, getLang } from './i18n.js?v=197';
import { fmt, fmtDate, todayISO } from './util.js?v=197';
import { gradeLabel } from './calc.js?v=197';

/** بيبني صورة كارت الطالب 1080×1350 ويرجّع Blob */
export async function buildStudentCard({ student, cls, rows, assessments, absences, settings }){
  const W = 1080, H = 1350;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');

  // خلفية متدرجة تيل
  const grad = g.createLinearGradient(0, 0, W, H);
  grad.addColorStop(0, '#12707F');
  grad.addColorStop(1, '#0A3F4C');
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H);

  // بطاقة بيضاء
  const pad = 56;
  g.fillStyle = '#FFFFFF';
  roundRect(g, pad, 180, W - pad * 2, H - 300, 44);
  g.fill();

  // ترويسة
  g.fillStyle = '#FFFFFF';
  g.textAlign = 'right';
  g.font = '700 46px "Noto Kufi Arabic", "Noto Sans Arabic", sans-serif';
  g.fillText('رصد برو', W - pad, 110);
  g.font = '400 26px "Noto Sans Arabic", sans-serif';
  g.fillStyle = 'rgba(255,255,255,.85)';
  g.fillText(settings.school || t('card_register'), W - pad, 148);

  // اسم الطالب
  g.textAlign = 'right';
  g.fillStyle = '#10242B';
  g.font = '700 44px "Noto Kufi Arabic", sans-serif';
  wrapText(g, student.name, W - pad * 2 - 40, 260, W - pad * 2 - 40, 56);
  g.font = '400 28px "Noto Sans Arabic", sans-serif';
  g.fillStyle = '#4C6672';
  g.fillText(`${cls.name} · ${settings.subject || ''} · ${settings.term || ''}`, W - pad - 20, 330);

  // الأرقام الكبيرة
  const boxY = 380;
  const boxW = (W - pad * 2 - 40 - 40) / 3;
  const stats = [
    { label: t('card_sum'), value: fmt(rows.sum) },
    { label: t('card_avg'), value: rows.average === null ? '—' : fmt(Math.round(rows.average * 10) / 10) },
    { label: t('card_pct'), value: rows.percent === null ? '—' : fmt(Math.round(rows.percent * 10) / 10) + '%' }
  ];
  stats.forEach((s, i) => {
    const x = W - pad - 20 - (i + 1) * boxW - i * 20;
    g.fillStyle = i === 2 ? '#FBF2DF' : '#E7F1F3';
    roundRect(g, x, boxY, boxW, 140, 26);
    g.fill();
    g.fillStyle = i === 2 ? '#B8862B' : '#0E5566';
    g.font = '700 42px "Noto Kufi Arabic", sans-serif';
    g.textAlign = 'center';
    g.fillText(s.value, x + boxW / 2, boxY + 66);
    g.fillStyle = '#4C6672';
    g.font = '400 24px "Noto Sans Arabic", sans-serif';
    g.fillText(s.label, x + boxW / 2, boxY + 108);
  });

  // جدول الأسابيع
  let y = boxY + 200;
  g.textAlign = 'right';
  g.fillStyle = '#10242B';
  g.font = '700 30px "Noto Kufi Arabic", sans-serif';
  g.fillText(t('card_grades'), W - pad - 20, y);
  y += 24;
  g.strokeStyle = '#DEE7EA';
  g.lineWidth = 2;
  g.beginPath(); g.moveTo(pad + 20, y); g.lineTo(W - pad - 20, y); g.stroke();

  const maxRows = Math.min(assessments.length, 7);
  for (let i = 0; i < maxRows; i++) {
    const a = assessments[i];
    const cell = rows.cells[i];
    y += 62;
    g.textAlign = 'right';
    g.fillStyle = '#4C6672';
    g.font = '400 28px "Noto Sans Arabic", sans-serif';
    g.fillText(`${a.title} (${t('card_out_of')} ${a.max})`, W - pad - 20, y);
    g.textAlign = 'left';
    g.fillStyle = cell.value === null ? '#7B8A91' : '#0E5566';
    g.font = '700 32px "Noto Kufi Arabic", sans-serif';
    g.fillText(cell.value === null ? t('card_not_entered') : fmt(cell.value), pad + 40, y);
  }

  // التقدير والغياب
  y += 80;
  g.textAlign = 'right';
  g.fillStyle = '#10242B';
  g.font = '700 30px "Noto Kufi Arabic", sans-serif';
  g.fillText(`${t('card_grade')}: ${gradeLabel(rows.percent, Number(settings.passGrade) || 50)}`, W - pad - 20, y);
  g.font = '400 28px "Noto Sans Arabic", sans-serif';
  g.fillStyle = '#4C6672';
  g.fillText(`${t('card_abs_days')}: ${absences}`, W - pad - 20, y + 46);
  g.fillText(`${t('card_teacher')}: ${settings.teacher || '—'}`, W - pad - 20, y + 92);

  // تذييل
  g.textAlign = 'center';
  g.fillStyle = 'rgba(255,255,255,.8)';
  g.font = '400 24px "Noto Sans Arabic", sans-serif';
  g.fillText(`${t('card_made_with')} · ${fmtDate(todayISO())}`, W / 2, H - 60);

  return await new Promise(res => c.toBlob(res, 'image/png'));
}

function roundRect(g, x, y, w, h, r){
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function wrapText(g, text, x, y, maxWidth, lineHeight){
  const words = String(text).split(/\s+/);
  let line = '';
  let curY = y;
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (g.measureText(test).width > maxWidth && line) {
      g.fillText(line, x, curY);
      line = w;
      curY += lineHeight;
    } else line = test;
  }
  if (line) g.fillText(line, x, curY);
}

export async function shareCard(blob, studentName){
  const file = new File([blob], `${t('card_file')}-${studentName}.png`, { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: `${t('card_share_title')} ${studentName}` });
      return 'shared';
    } catch (e) {
      if (e.name === 'AbortError') return 'cancelled';
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = file.name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return 'downloaded';
}

// ---------- رابط ولي الأمر ----------
export function encodeParentPayload(data){
  const json = JSON.stringify(data);
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  bytes.forEach(b => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodeParentPayload(str){
  try {
    const b64 = str.replace(/-/g, '+').replace(/_/g, '/');
    const bin = atob(b64);
    const bytes = Uint8Array.from(bin, ch => ch.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch { return null; }
}

/** رسالة واتساب جاهزة لولي الأمر: النتيجة + الغياب + ملاحظة (لو موجودة) */
export function parentMessage({ student, cls, rows, absences, settings, note }){
  const lines = [];
  const nm = student.name;
  const avg = rows.average === null ? '—' : (Math.round(rows.average * 10) / 10);
  const pct = rows.percent === null ? '—' : (Math.round(rows.percent * 10) / 10) + '%';
  if (getLang() === 'en'){
    lines.push(`Report for ${nm} — ${cls?.name || ''}`);
    if (settings?.school) lines.push(settings.school);
    lines.push(`Average: ${avg} · Percent: ${pct} · Grade: ${rows.grade || '—'}`);
    lines.push(`Absences: ${absences}`);
    if (note) lines.push(`Note: ${note}`);
    lines.push('— Rased Pro');
  } else {
    lines.push(`تقرير ${nm} — ${cls?.name || ''}`);
    if (settings?.school) lines.push(settings.school);
    lines.push(`المتوسط: ${avg} · النسبة: ${pct} · التقدير: ${rows.grade || '—'}`);
    lines.push(`الغياب: ${absences}`);
    if (note) lines.push(`ملاحظة: ${note}`);
    lines.push('— رصد برو');
  }
  return lines.join('\n');
}

export function parentLink(data){
  const payload = encodeParentPayload(data);
  return `${location.origin}${location.pathname}#/parent/${payload}`;
}
