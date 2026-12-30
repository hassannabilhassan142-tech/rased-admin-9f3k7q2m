// termbar.js — اختيار الترم (أول/تاني/الاتنين) — بيحكم أعمدة الرصد والسجل والإكسل
import { state } from './store.js?v=197';
import { saveSettings } from './db.js?v=197';
import { ALL_TERMS } from './calc.js?v=197';

export const TERMS = ['الترم الأول', 'الترم الثاني', ALL_TERMS];

export function termBarHtml(){
  const cur = String(state.settings.term || 'الترم الأول');
  return `<label class="tiny muted" style="display:inline-flex;align-items:center;gap:6px;margin-inline-start:4px">
    الترم:
    <select class="input term-pick" style="width:auto;padding:6px 8px;font-size:12.5px">
      ${TERMS.map(t => `<option value="${t}" ${t === cur ? 'selected' : ''}>${t}</option>`).join('')}
    </select></label>`;
}

export function bindTermBar(rootEl, rerender){
  rootEl.querySelectorAll('.term-pick').forEach(sel => {
    sel.addEventListener('change', async () => {
      await saveSettings({ term: sel.value });
      state.settings = { ...state.settings, term: sel.value };
      rerender?.();
    });
  });
}
