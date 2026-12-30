// clsswitch.js — تبديل سريع بين الفصول والمواد من فوق في شاشات الفصل
import { db } from './db.js?v=176';
import { escapeHtml } from './util.js?v=176';

export async function classSwitcherHtml(currentId, seg){
  const classes = await db.all('classes');
  if (classes.length < 2) return '';
  return `<select class="input cls-switch" data-seg="${seg}" aria-label="تبديل الفصل" style="max-width:150px;padding:6px 8px;font-size:12.5px">
    ${classes.map(c => `<option value="${c.id}" ${c.id === currentId ? 'selected' : ''}>${escapeHtml(c.name)}${c.subject ? ' · ' + escapeHtml(c.subject) : ''}</option>`).join('')}
  </select>`;
}

export function bindClassSwitcher(rootEl, currentId){
  rootEl.querySelectorAll('.cls-switch').forEach(sel => {
    // الفصل المفتوح بيتعلّم على طول — لو القايمة اترسمت قبل ما الفصل يدخل في اللستة
    if (currentId && [...sel.options].some(o => o.value === currentId)) sel.value = currentId;
    if (sel.__bound) return;
    sel.__bound = true;
    sel.addEventListener('change', () => { location.hash = `#/${sel.dataset.seg || 'grade'}/${sel.value}`; });
  });
}
