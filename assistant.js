// assistant.js — مساعد داخلي أوفلاين: قاعدة أسئلة/أجوبة + بحث بكلمات مفتاحية ومرادفات مصرية
// فيه hook جاهز لمساعد ذكاء اصطناعي بعدين (من غير أي مكتبة أو مفتاح API دلوقتي)
import { db } from './db.js?v=189';
import { getSettings, saveSettings } from './db.js?v=189';
import { getLang } from './i18n.js?v=189';

export const SUPPORT_PHONE = '201031006464';   // رقم الدعم (قابل للتغيير من الإعدادات)

const FAQ = [
  {
    id: 'add-class', tags: ['فصل', 'فصول', 'كلاس', 'اضيف', 'اضافة', 'جديد', 'فصل جديد', 'class'],
    q: 'إزاي أضيف فصل جديد؟',
    a: 'من تاب «الفصول» → زرار ＋ فوق → اكتب اسم الفصل (مثلاً ٣/١) والصف → تم. بعدها افتح الفصل وضيف الطلاب.',
    qEn: "How do I add a new class?",
    aEn: "From the Classes tab → the ＋ button at the top → type the class name (for example 3/1) and the grade → done. Then open the class and add the students."
  },
  {
    id: 'add-students', tags: ['طلاب', 'طالب', 'تلميذ', 'اسماء', 'لصق', 'قايمة', 'قائمة', 'استيراد', 'اضيف'],
    q: 'إزاي أضيف أسماء الطلاب بسرعة؟',
    a: 'افتح الفصل → «الطلاب» → «لصق قايمة أسماء» → حط كل اسم في سطر → ضيف الأسماء. لو الأسماء في ملف، استخدم «استيراد ملف» (CSV أو TXT).',
    qEn: "How do I add student names quickly?",
    aEn: "Open the class → Students → “Paste a list of names” → put one name per line → add the names. If the names are in a file, use “Import file” (CSV or TXT)."
  },
  {
    id: 'grading', tags: ['ارصد', 'رصد', 'درجات', 'درجة', 'علامات', 'اكتب', 'ادخل', 'تسجيل'],
    q: 'إزاي أرصد الدرجات؟',
    a: 'الفصل → «رصد الدرجات». أول مرة اضغط ＋ فوق عشان تضيف عمود (اسم الأسبوع والدرجة النهائية). اكتب الدرجة واضغط Enter — المؤشر ينزل للطالب اللي بعده لوحده.',
    qEn: "How do I enter grades?",
    aEn: "Class → “Enter grades”. The first time, tap ＋ at the top to add a column (week name and maximum grade). Type the grade and press Enter — the cursor moves to the next student by itself."
  },
  {
    id: 'add-week', tags: ['اسبوع', 'عمود', 'اعمدة', 'شهر', 'امتحان', 'اضيف عمود'],
    q: 'إزاي أضيف أسبوع أو عمود درجات جديد؟',
    a: 'في شاشة الرصد: زرار ＋ فوق يمين → اسم العمود (مثلاً «الأسبوع الرابع») → الدرجة النهائية (مثلاً 10) → تم.',
    qEn: "How do I add a week or a new grade column?",
    aEn: "In the grading screen: the ＋ button at the top → column name (for example “Week 4”) → maximum grade (for example 10) → done."
  },
  {
    id: 'over-max', tags: ['اكبر', 'الحد', 'اكتر', 'احمر', 'مش بتتحسب', 'خطا', 'رفض', 'سالب', 'حروف'],
    q: 'ليه الدرجة بتظهر بالأحمر أو مش بتتحسب؟',
    a: 'لو الدرجة أكبر من الحد الأقصى للعمود، أو سالبة، أو فيها حروف — التطبيق بيرفضها ويوريك رسالة. صلّح الرقم واكتبه في حدود العمود (من صفر للحد). الدرجة المرفوضة مش بتتحسب ومش بتطبع.',
    qEn: "Why does a grade turn red or not count?",
    aEn: "If the grade is above the column maximum, negative, or contains letters, the app rejects it and shows a message. Fix the number and keep it within the column range (zero to the maximum). A rejected grade is not counted and not printed."
  },
  {
    id: 'enter', tags: ['enter', 'انتر', 'نقل', 'مش بينقل', 'خانة', 'تاني', 'رقمين'],
    q: 'Enter مش بينقل للطالب اللي بعده؟',
    a: 'Enter بينقل للصف اللي تحته في نفس العمود، وآخر طالب بينقل لأول طالب في العمود اللي بعده. ولو كتبت رقمين (مثلاً 45) بياخدهم كاملين — مفيش رقم بيتبلع.',
    qEn: "Enter does not move to the next student?",
    aEn: "Enter moves to the row below in the same column, and the last student moves to the first student of the next column. If you type two digits (for example 45) both are taken — no digit is swallowed."
  },
  {
    id: 'attendance', tags: ['غياب', 'غايب', 'حضور', 'حاضر', 'تسجيل غياب', 'كل الفصل'],
    q: 'إزاي أسجل الغياب؟',
    a: 'الفصل → «الغياب» → اختار التاريخ → «كل الفصل حاضر» بضغطة، وبعدها علّم الغايبين بس. كل طالب ليه ٤ حالات: حاضر ✓ / غايب غ / متأخر م / بعذر ع.',
    qEn: "How do I record attendance?",
    aEn: "Class → Attendance → choose the date → “All present” with one tap, then mark only the absent students. Each student has four states: present ✓ / absent A / late L / excused E."
  },
  {
    id: 'print', tags: ['اطبع', 'طباعة', 'طبع', 'ورق', 'pdf', 'سجل', 'برنت', 'print'],
    q: 'إزاي أطبع السجل؟',
    a: 'الفصل → «السجل والطباعة» → راجع المعاينة → «طباعة / PDF». السجل بيطلع A4 رسمي بالمديرية والإدارة والمدرسة والمادة واسم المعلم والتوقيعات.',
    qEn: "How do I print the register?",
    aEn: "Class → “Register & printing” → check the preview → “Print / PDF”. The register comes out as an official A4 sheet with the directorate, the administration, the school, the subject, the teacher name and the signatures."
  },
  {
    id: 'print-blocked', tags: ['مش بيطبع', 'واقف', 'ممنوع', 'بيانات ناقصة', 'نقط', 'مدرسة', 'مادة', 'معلم'],
    q: 'ليه الطباعة واقفة وبتقولي بيانات ناقصة؟',
    a: 'السجل الرسمي لازم يطلع كامل من غير نقط فاضية. التطبيق بيوقف الطباعة ويقولك الناقص (المدرسة، الإدارة، المديرية، المادة، اسم المعلم). كمّلها من «المزيد → الإعدادات» واطبع تاني.',
    qEn: "Why is printing blocked and telling me data is missing?",
    aEn: "The official register must come out complete with no blank dots. The app stops printing and tells you what is missing (school, administration, directorate, subject, teacher name). Fill them in from More → Settings and print again."
  },
  {
    id: 'excel', tags: ['اكسل', 'إكسل', 'excel', 'شيت', 'xlsx', 'تصدير', 'معادلات'],
    q: 'إزاي أصدّر ملف إكسل؟',
    a: 'الفصل → «السجل والطباعة» → «تصدير إكسل». الملف فيه معادلات حقيقية (SUM / AVERAGE / COUNTIF / IF) و٣ ورقات: الدرجات، الغياب، ملخص.',
    qEn: "How do I export an Excel file?",
    aEn: "Class → “Register & printing” → “Export Excel”. The file has real formulas (SUM / AVERAGE / COUNTIF / IF) and three sheets: grades, attendance, summary."
  },
  {
    id: 'backup', tags: ['نسخة', 'احتياطي', 'باك', 'استعادة', 'ارجع', 'ضاعت', 'مسحت', 'backup'],
    q: 'إزاي آخد نسخة احتياطية وأرجعها؟',
    a: '«المزيد → النسخة الاحتياطية» → «نزّل النسخة». الملف اسمه فيه تاريخ اليوم. للاستعادة على أي موبايل: نفس الشاشة → «اختار ملف النسخة». النسخة ضمن باقة «برو» — مش مجانية، وبتفتح بالكود.',
    qEn: "How do I take a backup and restore it?",
    aEn: "More → Backup → “Download the backup”. The file name carries today's date. To restore on any phone: the same screen → “Choose the backup file”. Backup is part of Pro — it is not free, and it opens with the code."
  },
  {
    id: 'lost-data', tags: ['ضاعت', 'مسحت', 'راحت', 'فقدت', 'مفيش بيانات'],
    q: 'ضاعت بياناتي، أعمل إيه؟',
    a: 'لو عندك ملف نسخة احتياطية، افتح «النسخة الاحتياطية» → «استرجاع» واختار الملف. لو مفيش نسخة، البيانات مش بترجع — عشان كده خد نسخة كل أسبوع.',
    qEn: "My data is gone, what do I do?",
    aEn: "If you have a backup file, open Backup → “Restore” and choose the file. Without a backup the data does not come back — that is why you take a backup every week."
  },
  {
    id: 'settings', tags: ['اغير', 'تعديل', 'مدرسة', 'مادة', 'اسم', 'معلم', 'اعدادات'],
    q: 'إزاي أغيّر اسم المدرسة أو المادة أو اسم المعلم؟',
    a: '«المزيد → الإعدادات» → عدّل البيانات → «حفظ الإعدادات». البيانات دي هي اللي بتظهر في السجل المطبوع.',
    qEn: "How do I change the school, subject or teacher name?",
    aEn: "More → Settings → edit the details → “Save settings”. These are the details that appear on the printed register."
  },
  {
    id: 'activation', tags: ['كود', 'تفعيل', 'اشتراك', 'دفع', 'برو', 'pro', 'مش شغال'],
    q: 'الكود مش شغال أو إزاي أفعّل رصد برو؟',
    a: '«المزيد → رصد برو» → الصق الكود → «فعّل». الكود الجديد شكله RSD2-XXXX-XXXX-XX. الأكواد القديمة RSD-XXXX-XXXX بتتقبل وتتحول لكود جديد تلقائيًا. لو الكود مرفوض: اتأكد إنك نسخته كامل، والكود بيتفعّل على جهاز واحد.',
    qEn: "The code does not work, or how do I activate Rased Pro?",
    aEn: "More → Rased Pro → paste the code → “Activate”. A new code looks like RSD2-XXXX-XXXX-XX. Old codes RSD-XXXX-XXXX are accepted and converted to a new code automatically. If the code is rejected: make sure you copied it whole, and a code activates one device."
  },
  {
    id: 'pro', tags: ['سعر', 'كام', 'برو', 'مميزات', 'مدفوع', 'مجاني', '٥٠', '50'],
    q: 'إيه اللي مجاني وإيه اللي مدفوع؟',
    a: 'من غير كود: الفصول والطلاب، والرصد في الأسبوع الأول بس. الأساسي ٥٠ جنيه/ترم بيفتح الرصد كله والسجل والطباعة والغياب. برو ١٠٠ بيضيف التحليلات والإكسل والنسخة الاحتياطية والترحيل وكارت الطالب ورابط ولي الأمر والمساعد وإدارة الإعلانات. مدرسة: كود لكل معلم بسعر خاص.',
    qEn: "What is free and what is paid?",
    aEn: "Without a code: classes, students and grading in the first week only. Basic 50 EGP/term opens the whole grading grid, register printing and attendance. Pro 100 adds analytics, Excel, backup, migration, the student card, the parent link, the assistant and ads admin. School: a code per teacher at a special price."
  },
  {
    id: 'install', tags: ['تثبيت', 'الشاشة الرئيسية', 'افتح', 'ابليكيشن', 'install', 'موبايل'],
    q: 'إزاي أثبّت التطبيق على الموبايل؟',
    a: 'أندرويد (كروم): قائمة المتصفح → «إضافة إلى الشاشة الرئيسية». آيفون (سفاري): زر المشاركة → «إضافة إلى الشاشة الرئيسية». بعد كده بيفتح زي أي تطبيق.',
    qEn: "How do I install the app on the phone?",
    aEn: "Android (Chrome): browser menu → “Add to Home screen”. iPhone (Safari): the share button → “Add to Home screen”. After that it opens like any app."
  },
  {
    id: 'offline', tags: ['نت', 'انترنت', 'اوفلاين', 'offline', 'بدون نت', 'شبكة'],
    q: 'التطبيق بيشتغل من غير إنترنت؟',
    a: 'أيوه. بعد أول فتحة، كل حاجة بتشتغل أوفلاين — الرصد والغياب والطباعة والإكسل. بياناتك محفوظة على جهازك.',
    qEn: "Does the app work without internet?",
    aEn: "Yes. After the first open, everything works offline — grading, attendance, printing and Excel. Your data is stored on your device."
  },
  {
    id: 'edit-student', tags: ['احذف', 'اعدل', 'طالب', 'اسم', 'مسح'],
    q: 'إزاي أعدّل أو أحذف طالب؟',
    a: 'الفصل → «الطلاب» → جانب كل طالب زرار «تعديل» أو «حذف». الحذف بيشيل درجاته وحضوره معاه، ومش بيرجع.',
    qEn: "How do I edit or delete a student?",
    aEn: "Class → Students → next to each student there is an “Edit” or “Delete” button. Deleting removes their grades and attendance with them, and it does not come back."
  },
  {
    id: 'delete-column', tags: ['احذف عمود', 'امسح اسبوع', 'حذف درجات'],
    q: 'إزاي أحذف عمود درجات؟',
    a: 'في شاشة الرصد، اضغط على عنوان العمود نفسه → اختار «حذف». هيتشال العمود وكل الدرجات اللي جواه.',
    qEn: "How do I delete a grade column?",
    aEn: "In the grading screen, tap the column title itself → choose “Delete”. The column and every grade inside it are removed."
  },
  {
    id: 'old-app', tags: ['قديم', 'نقل', 'ترحيل', 'backup', 'Rased', 'تطبيق تاني'],
    q: 'إزاي أنقل بياناتي من التطبيق القديم؟',
    a: '«المزيد → النسخة الاحتياطية» → «استورد نسخة التطبيق القديم» → اختار ملف Rased-backup-*.json. الفصول والطلاب والدرجات والغياب بتتنقل، والاستيراد بيتكرر بأمان من غير تكرار.',
    qEn: "How do I move my data from the old app?",
    aEn: "More → Backup → “Import the old app backup” → choose the Rased-backup-*.json file. Classes, students, grades and attendance come over, and importing again is safe with no duplicates."
  },
  {
    id: 'card', tags: ['كارت', 'واتساب', 'ولي الأمر', 'رابط', 'مشاركة', 'صورة'],
    q: 'إزاي أبعت كارت الطالب أو رابط ولي الأمر؟',
    a: 'الفصل → «كارت الطالب» → اختار الطالب → «مشاركة الكارت» (صورة جاهزة للواتساب) أو «نسخ الرابط» (صفحة عرض لولي الأمر، بدون تعديل).',
    qEn: "How do I send the student card or the parent link?",
    aEn: "Class → Student card → choose the student → “Share the card” (a ready image for WhatsApp) or “Copy link” (a viewing page for the parent, with no editing)."
  },
  {
    id: 'analytics-locked', tags: ['تحليلات', 'مش فاتحة', 'مقفولة', 'مدفوعة'],
    q: 'التحليلات مقفولة، ليه؟',
    a: 'التحليلات محتاجة مستوى «برو» أو أعلى. فعّل من «المزيد → رصد برو». الرصد والغياب والسجل والإكسل والنسخة الاحتياطية شغالين في نسخة التجربة وفي مستوى أساسي.',
    qEn: "Why is analytics locked?",
    aEn: "Analytics needs the Pro level or higher. Activate from More → Rased Pro. Grading, attendance, the register, Excel and backup work in the trial and on the Basic level."
  },
  {
    id: 'dark', tags: ['ليلي', 'دارك', 'dark', 'الوان', 'شكل'],
    q: 'إزاي أشغّل الوضع الليلي؟',
    a: '«المزيد» → زرار الوضع الليلي → فتح/قفل. الاختيار بيتحفظ على الجهاز.',
    qEn: "How do I turn on dark mode?",
    aEn: "More → the dark mode button → on/off. The choice is saved on the device."
  },
  {
    id: 'slow', tags: ['بطيء', 'بيهنج', 'هنج', 'تقيل', 'بطئ', 'slow', 'مش سريع'],
    q: 'التطبيق بطيء أو بيهنج؟',
    a: 'جرّب تقفل التطبيقات التانية وتفتح رصد برو تاني. الشاشة بترسم الصفوف اللي في الشاشة بس، فحتى فصل ٦٠ طالب × ٣٠ أسبوع بيفتح في أقل من ثانية. لو لسه بطيء، كلّم الدعم وقول نوع الموبايل والمتصفح.',
    qEn: "The app is slow or hangs?",
    aEn: "Try closing other apps and opening Rased Pro again. The screen only draws the rows on screen, so even a class of 60 students × 30 weeks opens in under a second. If it is still slow, contact support and say which phone and browser."
  },
  {
    id: 'forgot-code', tags: ['نسيت', 'ضاع', 'مش لاقي', 'فقدت الكود'],
    q: 'نسيت كود التفعيل، أعمل إيه؟',
    a: 'الكود بيتبعت لك من الإدارة أو البائع. لو مش لاقي، كلّم الدعم على واتساب. ولو الكود كان قديم واتحول، هتلاقي التحويل في «النسخة الاحتياطية → سجل التحويلات».',
    qEn: "I forgot the activation code, what do I do?",
    aEn: "The code is sent to you by the administration or the seller. If you cannot find it, message support on WhatsApp. If it was an old code that was converted, you will find the conversion in Backup → Migration log."
  },
  {
    id: 'imported-empty', tags: ['استيراد', 'مش ظاهر', 'فاضي', 'بعد الاستيراد', 'الدرجات مش ظاهرة'],
    q: 'استوردت نسخة قديمة ومش شايف الدرجات؟',
    a: 'بعد الاستيراد افتح «الفصول» — الفصل المستورد بنفس اسمه القديم. كل أسبوع بقى عمود (من ٢٥)، والامتحانات عمودين لوحدهم، والغياب القديم (أيام لكل أسبوع) ظاهر في عمود الغياب في السجل.',
    qEn: "I imported an old backup and cannot see the grades?",
    aEn: "After importing, open Classes — the imported class keeps its old name. Each week became a column (out of 25), the exams are two columns of their own, and the old attendance (days per week) shows in the absence column of the register."
  }

];
const SYNONYMS = {
  'كلاس': 'فصل', 'كلاسات': 'فصول', 'تلاميذ': 'طلاب', 'تلميذ': 'طالب', 'عيل': 'طالب',
  'علامات': 'درجات', 'علامة': 'درجة', 'درجه': 'درجة', 'سجل': 'سجل', 'برنت': 'طباعة',
  'طبع': 'طباعة', 'اكسل': 'اكسل', 'اكسيل': 'اكسل', 'شيت': 'اكسل', 'باك': 'نسخة',
  'باكب': 'نسخة', 'باك اب': 'نسخة', 'ضاعت': 'ضاعت', 'راحت': 'ضاعت', 'مش': 'مش',
  'عايز': 'ازاي', 'ازاى': 'ازاي', 'إزاى': 'ازاي', 'كيف': 'ازاي', 'امتى': 'ازاي',
  'غائب': 'غايب', 'غيبه': 'غياب', 'حضور': 'غياب', 'اكواد': 'كود', 'اشتراك': 'تفعيل',
  'نت': 'انترنت', 'شبكه': 'شبكة', 'موبيل': 'موبايل'
};

function norm(s){
  return String(s || '')
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[^\w\u0600-\u06FF\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function tokens(q){
  const base = norm(q).split(' ').filter(t => t.length > 1);
  return base.map(t => SYNONYMS[t] || t);
}

/** بحث بسيط: أعلى 3 نتائج بالنتيجة */
export function searchFaq(query){
  const tks = tokens(query);
  if (!tks.length) return [];
  const scored = FAQ.map(item => {
    // المطابقة بأي لغة، والجواب بلغة الواجهة
    const hayQ = norm((item.q || '') + ' ' + (item.qEn || ''));
    const hayA = norm((item.a || '') + ' ' + (item.aEn || ''));
    const hayT = item.tags.map(norm);
    let score = 0;
    for (const t of tks) {
      if (hayT.some(x => x === t)) score += 4;
      else if (hayT.some(x => x.includes(t) || t.includes(x))) score += 2;
      if (hayQ.includes(t)) score += 3;
      else if (hayA.includes(t)) score += 1;
    }
    return { item, score };
  }).filter(r => r.score >= 3).sort((a, b) => b.score - a.score);   // حد أدنى: مفيش تخمين على كلمة عابرة
  return scored.slice(0, 3).map(r => r.item);
}

export const QUICK_QUESTIONS = [
  'إزاي أرصد الدرجات؟',
  'إزاي أطبع السجل؟',
  'إزاي آخد نسخة احتياطية؟',
  'الكود مش شغال',
  'إزاي أصدّر إكسل؟',
  'إزاي أسجل الغياب؟'
];

const QUICK_QUESTIONS_EN = [
  'How do I enter grades?',
  'How do I print the register?',
  'How do I take a backup?',
  'The code does not work',
  'How do I export Excel?',
  'How do I record attendance?'
];

export function quickQuestions(){ return getLang() === 'en' ? QUICK_QUESTIONS_EN : QUICK_QUESTIONS; }

/** سؤال/جواب بلغة الواجهة الحالية */
export function faqText(item){
  const en = getLang() === 'en';
  return { q: en && item.qEn ? item.qEn : item.q, a: en && item.aEn ? item.aEn : item.a };
}

export function whatsappLink(question, phone = SUPPORT_PHONE){
  const text = encodeURIComponent(getLang() === 'en' ? `Hello, I have a question about Rased Pro:\n${question || ''}` : `مرحبًا، عندي سؤال عن رصد برو:\n${question || ''}`);
  return `https://wa.me/${phone}?text=${text}`;
}

/** تسجيل سؤال من غير إجابة — من غير أي بيانات شخصية */
export async function logMiss(question){
  try {
    await db.put('log', {
      id: 'miss-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6),
      type: 'assistant-miss',
      at: new Date().toISOString(),
      question: String(question || '').slice(0, 300)
    });
  } catch {}
}

/**
 * Hook لمساعد ذكاء اصطناعي (متقفل دلوقتي).
 * لتشغيله بعدين: الإعدادات → aiHook = { enabled: true, endpoint: 'https://.../ask' }
 * الـendpoint يستقبل { question, context } ويرجّع { answer }.
 */
export async function askAi(question){
  const s = await getSettings();
  const hook = s.aiHook || {};
  if (!hook.enabled || !hook.endpoint) return null;
  try {
    const res = await fetch(hook.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, context: { app: 'rased-pro', version: 2 } })
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data?.answer || null;
  } catch {
    return null;
  }
}

export async function setAiHook(patch){
  const s = await getSettings();
  await saveSettings({ aiHook: { ...(s.aiHook || {}), ...patch } });
}
