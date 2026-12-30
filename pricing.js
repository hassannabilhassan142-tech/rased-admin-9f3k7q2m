// pricing.js — مكان واحد للأسعار والمستويات (غيّر الرقم هنا وبس)
export const PRICES = {
  // الأسعار المعتمدة من صاحب البرنامج: أساسي ٥٠ · برو ١٠٠ للترم. المدرسة «حسب عدد الفصول» من غير رقم.
  B: { code: 'B', name: 'أساسي', price: 50, period: 'الترم', show: true, note: 'الرصد وطباعة السجل والغياب' },
  P: { code: 'P', name: 'برو', price: 100, period: 'الترم', show: true, note: 'التحليلات والإكسل والنسخة الاحتياطية والترحيل وكارت الطالب ورابط ولي الأمر والمساعد وإدارة الإعلانات' },
  S: { code: 'S', name: 'مدرسة', price: null, period: 'حسب عدد الفصول', show: true, note: 'كود لكل معلم + تقارير المدير' },
  // باقات المعلمين: السعر مش معتمد — مش بتتعرض على أي شاشة
  BP5: { code: 'BP5', name: 'معلمين — ٥ معلمين', price: null, period: '', seats: 5, show: false, note: '' },
  BP10: { code: 'BP10', name: 'معلمين — ١٠ معلمين', price: null, period: '', seats: 10, show: false, note: '' }
};

/** المستويات اللي بتتعرض على الشاشات (اللي ليها سعر معتمد أو «حسب عدد الفصول») */
export const VISIBLE_TIERS = Object.values(PRICES).filter(t => t.show);

// خصم أول ٥٠ معلم — الكود والنسبة بيتحددوا من صاحب التطبيق (فاضي = مخفي)
export const FIRST50 = { code: '', pct: 0, note: '' };

export const TIER_RANK = { B: 1, P: 2, S: 3 };

/** أقل مستوى بيفتح كل ميزة. الميزات اللي مش مذكورة = مجانية/أساسي */
export const FEATURE_TIER = {
  register: 'B',
  attendance: 'B',
  averages: 'P',
  excel: 'P',
  backup: 'P',
  migration: 'P',
  analytics: 'P',
  card: 'P',
  parent: 'P',
  assistant: 'P',
  ads: 'P',
  'manager-reports': 'S'
};

/** من غير كود: أول عمود في جدول الرصد بس (الأسبوع الأول) — مفيش تجربة بمدة */
export const FREE_COLUMNS = 1;

/** اللي بيفتح من غير كود: إدارة الفصول والطلاب والرصد (والرصد في الأسبوع الأول بس) */
export const FREE_FEATURES = ['classes', 'students', 'grade'];

export function tierInfo(code){
  return PRICES[code] || null;
}

export function priceLabel(code){
  const t = PRICES[code];
  if (!t) return '';
  if (t.price == null) return t.period || '';
  return `${t.price} جنيه / ${t.period}`;
}

/** باقات المدرسة: مفيش أرقام معتمدة — السعر «حسب عدد الفصول» من صاحب البرنامج */
export const SCHOOL_BUNDLES = [];

/** كل فصل زيادة — مش معروض */
export const SCHOOL_PER_CLASS = 0;

/** سعر باقة مدرسة: مفيش سعر معتمد دلوقتي (بيتحدد مع صاحب البرنامج) */
export function schoolPriceFor(){ return null; }
