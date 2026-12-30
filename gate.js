// gate.js — شاشة «مقفول» واضحة: بتقول إيه المتاح في الباقة، ومش طريق مسدود
import { accessInfo } from './activation.js';
import { PRICES, priceLabel, TRIAL_DAYS, FEATURE_TIER } from './pricing.js';
import { icon } from './icons.js';

const FEATURE_TEXT = {
  attendance: { title: 'الغياب والحضور', what: 'تسجيل غياب الفصل بضغطة واحدة، وتقرير أيام الغياب لكل طالب.' },
  register: { title: 'السجل والطباعة', what: 'سجل A4 رسمي ببيانات المدرسة والمادة والتوقيعات، وطباعة/PDF.' },
  excel: { title: 'تصدير إكسل', what: 'ملف إكسل بمعادلات حقيقية (مجموع/متوسط/نسبة/تقدير) و٣ ورقات.' },
  backup: { title: 'النسخة الاحتياطية', what: 'نسخة كاملة من شغلك ترجعها على أي موبايل، واستيراد نسخ التطبيق القديم.' },
  analytics: { title: 'التحليلات', what: 'توزيع التقديرات، متوسط كل أسبوع، وأعلى وأضعف الطلاب.' },
  card: { title: 'كارت الطالب', what: 'صورة جاهزة لكل طالب تتبعت على واتساب، ورابط متابعة لولي الأمر.' },
  assistant: { title: 'المساعد', what: 'مساعد جوه التطبيق يجاوب على أسئلة الاستخدام.' },
  ads: { title: 'إدارة الإعلانات', what: 'مساحة إعلانات محلية بعدادات مشاهدات ونقرات.' },
  'manager-reports': { title: 'تقارير المدير', what: 'تقارير مجمّعة للمدرسة (مستوى مدرسة).' }
};

/** HTML شاشة مقفولة */
export async function lockedHtml(feature, { back = '#/home' } = {}){
  const info = await accessInfo();
  const f = FEATURE_TEXT[feature] || { title: 'ميزة', what: '' };
  const trialEnded = !info.active && !info.trial.active;
  const trialLeft = !info.active && info.trial.active;
  const need = FEATURE_TIER[feature] || 'B';          // أقل باقة بتفتح الميزة دي
  const needInfo = PRICES[need] || PRICES.B;
  const activeCopy = `الباقة الحالية (${escape((PRICES[info.tier] || PRICES.B).name)}) مش بتشمل ${escape(f.title)}. بتفتح مع <b>${escape(needInfo.name)} — ${escape(priceLabel(need))}</b>.`;
  const trialCopy = need === 'B'
    ? `طباعة السجل مش ضمن التجربة المجانية. بتفتح مع <b>الباقة الأساسية — ${escape(priceLabel('B'))}</b> (رصد + طباعة السجل). باقي ${info.trial.daysLeft} يوم في تجربتك.`
    : `في التجربة المتاح <b>الرصد بس</b> (إدخال وحفظ الدرجات). ${escape(f.title)} بتفتح مع <b>${escape(needInfo.name)} — ${escape(priceLabel(need))}</b>. باقي ${info.trial.daysLeft} يوم في تجربتك.`;

  return `
    <div class="appbar">
      <button class="iconbtn" data-nav="${back}" aria-label="رجوع">${icon('chevron', 20)}</button>
      <div class="title">${f.title}<div class="sub">${trialEnded ? 'التجربة خلصت' : 'مقفولة بكود التفعيل'}</div></div>
    </div>
    <main>
      <div class="card" style="border-color:var(--gold);background:var(--gold-soft)">
        <div class="row" style="gap:12px;align-items:flex-start">
          <div style="color:var(--gold)">${icon('key', 28)}</div>
          <div class="grow">
            <h3 style="margin-bottom:4px">${escape(f.title)} مقفولة</h3>
            <p class="small">${escape(f.what)}</p>
            <p class="small" style="margin-top:8px">
              ${info.active
                ? activeCopy
                : (trialEnded
                    ? `التجربة المجانية (${TRIAL_DAYS} يوم) خلصت. فعّل بكود عشان تكمّل شغلك — بياناتك كلها موجودة ومش هتتأثر.`
                    : trialCopy)}
            </p>
          </div>
        </div>
      </div>

      <h3 class="section-title">الباقات</h3>
      <div class="card" style="border-color:var(--teal-500);margin-bottom:10px">
        <div class="row between"><h3 style="margin:0">${escape(needInfo.name)} — ${escape(priceLabel(need))}</h3><span class="badge info">دي اللي بتفتح ${escape(f.title)}</span></div>
        <p class="small" style="margin-top:6px">${escape(needInfo.note)}</p>
      </div>
      <div class="list">
        ${Object.values(PRICES).map(t => `
          <div class="item" style="${info.active && info.tier === t.code ? 'border-color:var(--ok)' : ''}">
            <div class="avatar" style="font-size:14px">${escape(t.name)}</div>
            <div class="meta">
              <div class="t">${escape(t.name)} — ${escape(priceLabel(t.code))}</div>
              <div class="s">${escape(t.note)}</div>
            </div>
            ${info.active && info.tier === t.code ? '<span class="badge ok">مفعّل</span>' : ''}
          </div>`).join('')}
      </div>

      <div class="btnrow" style="margin-top:16px">
        <a class="btn primary block" href="#/activate">عندي كود — فعّل</a>
        <a class="btn block" href="#/pay" style="margin-top:10px">ادفع بإنستاباي</a>
      </div>
      <p class="tiny muted" style="text-align:center;margin-top:12px">مش عارف تجيب كود؟ كلّم الدعم من شاشة «المساعد».</p>
    </main>`;
}

function escape(s){
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
