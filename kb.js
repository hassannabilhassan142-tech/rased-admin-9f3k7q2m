// kb.js — قاعدة معرفة المساعد: كل موضوع بثلاث طرق شرح + لينك شاشة + دقيقة في الفيديو
import { getLang } from './i18n.js';

export const MODES = [
  { key: 'short', label: 'قصير', labelEn: 'Short' },
  { key: 'steps', label: 'خطوة بخطوة', labelEn: 'Step by step' },
  { key: 'example', label: 'بمثال من الشغل', labelEn: 'With a work example' }
];

/** محتوى الموضوع بلغة الواجهة الحالية */
export function topicText(t){
  if (!t) return null;
  const en = getLang() === 'en' && t.en;
  return {
    title: en ? t.en.title : t.title,
    short: en ? t.en.short : t.short,
    steps: en ? t.en.steps : t.steps,
    example: en ? t.en.example : t.example,
    tags: en ? (t.en.tags || []) : t.tags,
    route: t.route, videoAt: t.videoAt, id: t.id
  };
}

export const TOPICS = [
  {
    id: 'activate', title: 'التسجيل والتفعيل', route: '#/activate', videoAt: 20,
    tags: ['تفعيل', 'كود', 'تسجيل', 'فعل', 'كود التفعيل', 'rsd', 'مفتاح'],
    short: 'البرنامج بيفتح بالكود. الكود بيتبعت لك بعد التحويل، وصالح لترم واحد على جهاز واحد.',
    steps: ['من «المزيد» افتح «رصد برو».', 'انسخ «رقم الجهاز» اللي ظاهر (زرار «انسخ رقم الجهاز»).', 'حوّل المبلغ من صفحة الدفع وابعت صورة التحويل مع رقم الجهاز.', 'لما يوصلك الكود، الصقه في خانة «الكود» واضغط «فعّل».'],
    example: 'أ. محمود اشترى برو: بعت رقم جهازه ودفع ١٠٠ جنيه على إنستاباي، وصله كود زي RSD2-P-00BB-73ES-50-FE، لصقه واتفتح على جهازه هو بس.',
    en: {"title": "Sign-up and activation", "tags": ["activate", "activation", "code", "licence", "license", "key", "rsd", "subscribe"], "short": "The app opens with a code. The code arrives after the transfer and is valid for one term on one device.", "steps": ["Open “Rased Pro” from More.", "Copy the “Device number” shown there (the “Copy device number” button).", "Transfer the amount from the payment page and send the screenshot with the device number.", "When the code arrives, paste it in the “Code” box and tap “Activate”."], "example": "Mr Mahmoud bought Pro: he sent his device number, paid 100 EGP on InstaPay, received a code like RSD2-P-00BB-73ES-50-FE, pasted it, and it opened on his device only."}
  },
  {
    id: 'tiers', title: 'الباقات والتجربة', route: '#/pay', videoAt: 225,
    tags: ['باقة', 'باقات', 'سعر', 'اسعار', 'تجربة', 'مجاني', 'برو', 'اساسي', 'مدرسة', 'كام', 'معلمين'],
    short: 'التجربة ١٤ يوم بتفتح الرصد بس. الأساسي ٥٠ = رصد + طباعة السجل. برو ١٠٠ = كل حاجة ما عدا تقارير المدير. مدرسة = كل حاجة + تقارير المدير.',
    steps: ['افتح «المزيد» → «رصد برو» → «شوف الباقات» أو صفحة الدفع.', 'اختار الباقة (أساسي ٥٠ / برو ١٠٠ / معلمين ٤٥٠ لخمسة / ٩٠٠ لعشرة).', 'حوّل على إنستاباي أو فودافون كاش وابعت صورة التحويل مع اسمك ورقمك.', 'استلم الكود وفعّله.'],
    example: 'معلم عايز يرصد ويطبع السجل بس → الأساسي ٥٠ كفاية. مدرسة عندها ٥ معلمين عايزين غياب وإكسل وتحليلات → باقة المعلمين ٥ مقاعد بـ ٤٥٠.',
    en: {"title": "Plans and the trial", "tags": ["plan", "plans", "price", "prices", "trial", "free", "pro", "basic", "school", "how much", "teachers"], "short": "The 14-day trial opens grading only. Basic 50 = grading + register printing. Pro 100 = everything except manager reports. School = everything + manager reports.", "steps": ["Open More → “Rased Pro” → “See plans”, or the payment page.", "Pick the plan (Basic 50 / Pro 100 / teachers 450 for five / 900 for ten).", "Transfer on InstaPay or Vodafone Cash and send the screenshot with your name and number.", "Receive the code and activate it."], "example": "A teacher who only grades and prints the register → Basic 50 is enough. A school with 5 teachers who need attendance, Excel and analytics → the 5-seat teachers bundle at 450."}
  },
  {
    id: 'grading', title: 'الرصد', route: '#/grade/cl-demo', videoAt: 65,
    tags: ['رصد', 'درجات', 'درجة', 'ارصد', 'علامات', 'عمود', 'اسبوع'],
    short: 'افتح الفصل → «رصد الدرجات» → اكتب الدرجة → Enter ينقلك للطالب اللي بعده.',
    steps: ['الفصل → «رصد الدرجات».', 'أول مرة اضغط ＋ فوق: اسم العمود والدرجة النهائية.', 'اكتب الدرجة واضغط Enter.', 'الدرجة بتتحفظ لوحدها أول ما تخرج من الخانة.'],
    example: 'الأسبوع الأول من ٢٥: كتبت ٢٠ لمحمد وEnter، رحت لسارة على طول. لو كتبت ٣٠ (أكبر من الحد) بتظهر بالأحمر ومش بتتحسب.',
    en: {"title": "Grading", "tags": ["grade", "grades", "marks", "enter", "column", "week", "score"], "short": "Open the class → “Enter grades” → type the grade → Enter moves you to the next student.", "steps": ["Class → “Enter grades”.", "The first time, tap ＋ at the top: column name and maximum grade.", "Type the grade and press Enter.", "The grade saves itself as soon as you leave the cell."], "example": "Week 1 out of 25: I typed 20 for Mohamed and pressed Enter, and moved straight to Sara. If I type 30 (above the maximum) it turns red and is not counted."}
  },
  {
    id: 'paste', title: 'اللصق من إكسل', route: '#/grade/cl-demo', videoAt: 165,
    tags: ['لصق', 'اكسل', 'excel', 'نسخ', 'قايمة درجات', 'paste'],
    short: 'انسخ خانات من إكسل، وفي شاشة الرصد اضغط «لصق من إكسل» — بيلصق صف كامل مرة واحدة.',
    steps: ['في إكسل حدد خانات الدرجات (نفس ترتيب الطلاب).', 'انسخ (Ctrl+C).', 'في شاشة الرصد اضغط «لصق من إكسل».', 'راجع الدرجات اللي اتلصقت — أي قيمة غلط بتتعلّم بالأحمر.'],
    example: 'عندك ٢٠ طالب في إكسل: انسخ عمود الدرجات كله والصقه مرة واحدة بدل ما تكتبه خانة خانة.',
    en: {"title": "Paste from Excel", "tags": ["paste", "excel", "copy", "grades list"], "short": "Copy cells from Excel, then tap “Paste from Excel” in the grading screen — a whole column goes in at once.", "steps": ["In Excel select the grade cells (same order as the students).", "Copy (Ctrl+C).", "In the grading screen tap “Paste from Excel”.", "Check the pasted grades — any wrong value is marked in red."], "example": "You have 20 students in Excel: copy the whole grade column and paste it once instead of typing cell by cell."}
  },
  {
    id: 'voice', title: 'الإدخال بالصوت', route: '#/grade/cl-demo', videoAt: 65,
    tags: ['صوت', 'ميكروفون', 'مايك', 'بالصوت', 'اتكلم'],
    short: 'في شاشة الرصد زرار «بالصوت»: اتكلم «اسم الطالب والدرجة» وراجع قبل الحفظ.',
    steps: ['اضغط «بالصوت».', 'اتكلم: «محمد أحمد خمسة وعشرين».', 'راجع الاسم والدرجة والعمود في شاشة التأكيد.', 'اضغط «احفظ الدرجة».'],
    example: 'قلت «سارة محمود خمسه عشر» — التطبيق لاقى سارة، حط ١٥، وانت أكدت. لو الاسم مش واضح بيعرض أقرب الأسماء تختار منها.',
    en: {"title": "Voice entry", "tags": ["voice", "microphone", "mic", "speak", "talk"], "short": "In the grading screen tap “By voice”: say the student name and the grade, then review before saving.", "steps": ["Open the class → “Enter grades”.", "Tap “By voice”.", "Say “student name and grade”.", "Check the name and the grade, then confirm the save."], "example": "I said “Ahmed twenty, Sara eighteen” — the app found both students, put 20 and 18, and I confirmed."}
  },
  {
    id: 'attendance', title: 'الغياب', route: '#/attendance/cl-demo', videoAt: 85,
    tags: ['غياب', 'حضور', 'غايب', 'حاضر', 'متأخر', 'اذن'],
    short: 'شاشة الغياب: اضغط «كل الفصل حاضر» وبعدها علّم الغايبين بس.',
    steps: ['الفصل → «الغياب والحضور».', 'اختار التاريخ.', 'اضغط «كل الفصل حاضر».', 'اضغط على الطالب الغايب واختار «غايب» أو «متأخر» أو «بعذر».'],
    example: 'فصل ٢٠ طالب وفيهم ٢ غايبين: ضغطت «كل الفصل حاضر» (٢٠ حاضر) وبعدها ضغطت على الاتنين الغايبين → النتيجة ١٨ حاضر و٢ غايب.',
    en: {"title": "Attendance", "tags": ["attendance", "absent", "present", "late", "excuse"], "short": "Attendance screen: tap “All present”, then mark only the absent students.", "steps": ["Class → “Attendance”.", "Choose the date.", "Tap “All present”.", "Tap the absent student and choose “Absent”, “Late” or “Excused”."], "example": "A class of 20 with 2 absent: I tapped “All present” (20 present), then tapped the two absent students → 18 present and 2 absent."}
  },
  {
    id: 'register', title: 'السجل والطباعة', route: '#/register/cl-demo', videoAt: 120,
    tags: ['سجل', 'طباعة', 'طبع', 'ورق', 'pdf', 'A4', 'توقيع'],
    short: '«السجل والطباعة» بيعمل سجل A4 ببيانات المدرسة والمادة والتوقيعات، وتقدر تطبعه أو تحفظه PDF.',
    steps: ['الفصل → «السجل والطباعة».', 'راجع المعاينة (أي خانة ناقصة بتظهر بنقط فاضية).', 'اضغط «طباعة / PDF».', 'من نافذة الطباعة اختار الطابعة أو «حفظ كـ PDF».'],
    example: 'قبل اجتماع أولياء الأمور: طبعت سجل الفصل كامل ورقة A4 فيها الدرجات والغياب وخانة توقيع المعلم.',
    en: {"title": "Register and printing", "tags": ["register", "print", "printing", "paper", "pdf", "a4", "signature"], "short": "“Register & printing” builds an A4 register with the school details, subject and signatures; you can print it or save it as PDF.", "steps": ["Class → “Register & printing”.", "Check the preview (any missing field shows as blank dots).", "Tap “Print / PDF”.", "In the print window choose the printer or “Save as PDF”."], "example": "Before the parents meeting: I printed the class register on one A4 page with the grades, the attendance and a teacher signature line."}
  },
  {
    id: 'excel', title: 'تصدير إكسل', route: '#/register/cl-demo', videoAt: 150,
    tags: ['اكسل', 'excel', 'تصدير', 'xlsx', 'معادلات'],
    short: 'من «السجل والطباعة» → «تصدير إكسل»: ملف فيه معادلات حقيقية (مجموع/متوسط/نسبة/تقدير).',
    steps: ['الفصل → «السجل والطباعة».', 'اضغط «تصدير إكسل» (ضمن باقة برو).', 'الملف بينزل على الموبايل.', 'افتحه في إكسل — المعادلات بتتحسب لوحدها.'],
    example: 'بعت الملف لمدير المدرسة، غيّر درجة طالب في إكسل والمجموع والتقدير اتحدثوا لوحدهم لأنها معادلات مش أرقام ثابتة.',
    en: {"title": "Excel export", "tags": ["excel", "export", "xlsx", "formulas"], "short": "From “Register & printing” → “Export Excel”: a file with real formulas (total, average, percent, grade).", "steps": ["Class → “Register & printing”.", "Tap “Export Excel” (part of Pro).", "The file downloads to the phone.", "Open it in Excel — the formulas calculate themselves."], "example": "I sent the file to the principal, he changed one grade in Excel and the total and grade updated by themselves because they are formulas, not fixed numbers."}
  },
  {
    id: 'backup', title: 'النسخة الاحتياطية والترحيل', route: '#/backup', videoAt: 205,
    tags: ['نسخة', 'احتياطية', 'باك اب', 'استعادة', 'ترحيل', 'نقل', 'قديم'],
    short: '«النسخة الاحتياطية» بتنزّل ملف فيه كل شغلك باسم فيه التاريخ، وبترجعه على أي موبايل. الترحيل بيستورد نسخة التطبيق القديم.',
    steps: ['«المزيد» → «النسخة الاحتياطية».', 'اضغط «نزّل النسخة» واحفظ الملف.', 'على الجهاز الجديد: نفس الشاشة → «اختار ملف النسخة» → استعادة.', 'للترحيل من التطبيق القديم: «استيراد نسخة التطبيق القديم».'],
    example: 'بعد ما غيّرت الموبايل: نزّلت النسخة من القديم، رفعتها على الجهاز الجديد، وكل الفصول والدرجات رجعت زي ما هي.',
    en: {"title": "Backup and migration", "tags": ["backup", "restore", "migration", "move", "old app", "transfer"], "short": "“Backup” downloads one file with all your work, dated, and restores it on any phone. Migration imports the old app backup.", "steps": ["More → “Backup”.", "Tap “Download the backup” and keep the file.", "On the new device: the same screen → “Choose the backup file” → restore.", "To migrate from the old app: “Import the old app backup”."], "example": "After changing phones: I downloaded the backup from the old one, loaded it on the new one, and every class and grade came back as it was."}
  },
  {
    id: 'ads', title: 'الإعلانات', route: '#/ads-admin', 
    tags: ['اعلان', 'اعلانات', 'ads', 'مشاهدة', 'نقرة', 'معلن'],
    short: 'مساحة إعلانات على الرئيسية وشاشة السجل، بتتدار من «إدارة الإعلانات» برمز، وبتقيس المشاهدات والنقرات.',
    steps: ['«المزيد» → «إدارة الإعلانات» (رمز افتراضي 1234 — غيّره).', '«إعلان جديد»: النص والرابط والتواريخ.', 'اختار المكان (الرئيسية أو السجل).', 'شوف عدّاد المشاهدات والنقرات لكل إعلان.'],
    example: 'مكتبة كتب خارجية دفعت مقابل إعلان أسبوع: ضفت الإعلان بتاريخ البداية والنهاية، وبعد الأسبوع وقف لوحده.',
    en: {"title": "Ads", "tags": ["ad", "ads", "views", "clicks", "advertiser"], "short": "An ad space on the home screen and the register screen, managed from “Ads admin” with a PIN, measuring views and clicks.", "steps": ["More → “Ads admin” (default PIN 1234 — change it).", "“New ad”: the text, the link and the dates.", "Choose the place (home or register).", "Watch the views and clicks counter for each ad."], "example": "A bookshop paid for a one-week ad: I added it with a start and end date, and after the week it stopped by itself."}
  },
  {
    id: 'mic-problem', title: 'مشكلة الميكروفون', route: '#/grade/cl-demo', videoAt: 65,
    tags: ['ميكروفون', 'مايك', 'مش بيسمع', 'صوت', 'مش شغال', 'اذن', 'صلاحية'],
    short: 'لو الميكروفون مش بيسمع: اسمح للميكروفون من إعدادات المتصفح، وتأكد إن النت شغال أول مرة (المحرك بيحتاج اتصال).',
    steps: ['من علامة القفل جنب العنوان → «الميكروفون» → «سماح».', 'اقفل التطبيق وافتحه تاني.', 'اضغط «بالصوت» واتكلم في هدوء.', 'لو لسه مش شغال، اكتب الدرجة عادي — الشاشة مش هتتعلق.'],
    example: 'أ. سارة ضغطت «بالصوت» وظهر «لازم تسمح للميكروفون» — سمحت من إعدادات الموقع واشتغل من أول مرة.',
    en: {"title": "Microphone problem", "tags": ["microphone", "mic", "not hearing", "sound", "not working", "permission"], "short": "If the microphone does not hear you: allow the microphone in the browser settings, and make sure there is a connection the first time (the engine needs it).", "steps": ["From the lock icon next to the address → “Microphone” → “Allow”.", "Close the app and open it again.", "Tap “By voice” and speak calmly.", "If it still does not work, type the grade as usual — the screen will not hang."], "example": "Ms Sara tapped “By voice” and saw “You must allow the microphone” — she allowed it in the site settings and it worked first time."}
  },
  {
    id: 'new-device', title: 'الكود على جهاز جديد', route: '#/activate', videoAt: 20,
    tags: ['جهاز جديد', 'موبايل جديد', 'غيرت الموبايل', 'رقم الجهاز', 'كود تاني'],
    short: 'كل كود بيفتح جهاز واحد. لو غيّرت الموبايل أو مسحت التطبيق، رقم الجهاز بيتغير ومحتاج كود بديل بنفس اسمك ورقمك.',
    steps: ['افتح التطبيق الجديد → «رصد برو» → انسخ «رقم الجهاز» الجديد.', 'ابعته لصاحب التطبيق على واتساب مع اسمك ورقمك.', 'استلم الكود البديل وفعّله.', 'بياناتك القديمة ترجع بالنسخة الاحتياطية.'],
    example: 'موبايل أ. محمود اتكسر: على الجديد طلع رقم جهاز مختلف، بعتهوله ووصله كود بديل، ورجّع بياناته من النسخة الاحتياطية.',
    en: {"title": "The code on a new device", "tags": ["new device", "new phone", "changed phone", "device number", "another code"], "short": "Every code opens one device. If you change the phone or delete the app the device number changes, and you need a replacement code with the same name and number.", "steps": ["Open the new app → “Rased Pro” → copy the new “Device number”.", "Send it to the app owner on WhatsApp with your name and number.", "Receive the replacement code and activate it.", "Your old data comes back with the backup."], "example": "Mr Mahmoud’s phone broke: the new one showed a different device number, he sent it and got a replacement code, then restored his data from the backup."}
  },
  {
    id: 'bundles', title: 'باقات المعلمين', route: '#/pay', videoAt: 225,
    tags: ['معلمين', 'باقة معلمين', 'مقاعد', 'مدرسة', '٤٥٠', '900', '450'],
    short: 'باقة ٥ معلمين = ٤٥٠ جنيه، و١٠ معلمين = ٩٠٠ جنيه، وكل معلم بياخد نسخة برو كاملة على جهازه. اطلبها من صاحب التطبيق على واتساب.',
    steps: ['صاحب المدرسة يكلّم صاحب التطبيق على واتساب ويطلب باقة معلمين.', 'يبعت أسماء المعلمين وأرقامهم مع صورة التحويل.', 'بعد التفعيل، كل معلم بيدخل رقمه في التطبيق ويتفعّل جهازه.', 'أول جهاز بس هو اللي بيتفعّل لكل معلم.'],
    example: 'مدرسة فيها ٥ معلمين: دفعت ٤٥٠، وبعتت الأسماء والأرقام، وكل معلم فعّل جهازه لوحده بنفس رقمه.',
    en: {"title": "Teachers bundles", "tags": ["teachers", "bundle", "seats", "school", "450", "900"], "short": "A 5-teacher bundle is 450 EGP and a 10-teacher bundle is 900 EGP, and each teacher gets a full Pro copy on their own device. Order it from the app owner on WhatsApp.", "steps": ["The school owner messages the app owner on WhatsApp and asks for a teachers bundle.", "They send the teachers names and numbers with the transfer screenshot.", "After activation each teacher enters their number in the app and activates their device.", "Only the first device is activated per teacher."], "example": "A school with 5 teachers: paid 450, sent the names and numbers, and each teacher activated their own device with their own number."}
  }
];

/** تطبيع عربي: همزات، تاء مربوطة، تشكيل، تطويل */
export function normAr(s){
  return String(s || '')
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[^\w\u0600-\u06FF ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

const STOP = ['how','do','i','the','a','to','is','my','in','of','what','why','does','can','and','it','for','on','ازاي', 'إزاي', 'ايه', 'إيه', 'فين', 'ليه', 'من', 'في', 'على', 'عن', 'اعمل', 'أعمل', 'هو', 'هي', 'ال'];

export function searchTopics(query){
  const q = normAr(query);
  if (!q) return [];
  const words = q.split(' ').filter(w => w && !STOP.includes(w) && w.length >= 3);   // كلمات قصيرة بتعمل تطابق غلط
  if (!words.length) return [];
  return TOPICS.map(t => {
    const v = topicText(t);
    // بنطابق بأي لغة يكتب بيها المستخدم، والشرح بيرجع بلغة الواجهة
    const titleWords = [...normAr(t.title).split(' '), ...normAr(t.en?.title || '').split(' ')].filter(Boolean);
    const tagWords = [...t.tags, ...(t.en?.tags || [])].flatMap(x => normAr(x).split(' ')).filter(Boolean);
    const shortWords = [...normAr(t.short).split(' '), ...normAr(t.en?.short || '').split(' ')].filter(Boolean);
    let score = 0;
    for (const w of words){
      if (titleWords.includes(w)) score += 5;                    // نفس الكلمة بالظبط
      else if (titleWords.some(x => x.startsWith(w) && w.length >= 4)) score += 2;
      if (tagWords.includes(w)) score += 3;
      if (shortWords.includes(w)) score += 1;
    }
    return { topic: t, score };
  }).filter(x => x.score > 0).sort((a, b) => b.score - a.score).slice(0, 6);
}

export function topicById(id){ return TOPICS.find(t => t.id === id) || null; }
