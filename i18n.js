// i18n.js — الترجمة عربي/إنجليزي. كل نص في التطبيق بيتجاب من هنا، مفيش نص ثابت في الشاشات.
const LS = 'rased-lang';
const DICT = {
  ar: {
    app_name: 'رصد برو',
    tagline: 'سجل الدرجات والغياب، اطبع السجل، وابعت النتيجة لولي الأمر.',
    tab_home: 'الرئيسية', tab_classes: 'الفصول', tab_grade: 'الرصد', tab_attendance: 'الغياب', tab_more: 'المزيد',
    more_title: 'المزيد', more_language: 'اللغة', language_note: 'اختر لغة التطبيق — البيانات بتفضل زي ما هي.',
    home_start_class: 'ابدأ بفصل جديد', home_classes: 'الفصول', home_no_classes: 'مفيش فصول بعد.',
    back: 'رجوع', saved: 'اتحفظ ✓', retry: 'حاول تاني',
    home_classes_count: 'الفصول', home_today: 'النهاردة', home_open: 'فتح',
    home_backup_title: 'خد نسخة احتياطية', home_backup_btn: 'خد نسخة دلوقتي',
    home_settings: 'الإعدادات', more_about: 'عن رصد برو', more_version: 'الإصدار 2.0',
    home_backup_note: 'لو الموبايل باظ، النسخة هي اللي ترجّع شغلك.',
    trial_title: 'تجربة مجانية', trial_packages: 'شوف الباقات',
    classes_title: 'الفصول', classes_count: 'فصل', classes_new: 'فصل جديد',
    nav_back: 'رجوع', edit: 'تعديل', delete: 'حذف', add: 'ضيف', save: 'احفظ', cancel: 'إلغاء',
    classes_empty: 'ابدأ بضيف أول فصل.', classes_add: 'ضيف فصل',
    new_class_title: 'فصل جديد', new_class_label: 'اسم الفصل', new_class_ph: 'مثال: ٣/١ أو الصف الثالث أ',
    grade_label: 'الصف الدراسي', grade_ph: 'مثال: الثالث الابتدائي',
    grade_sub: 'رصد الدرجات', progress_of: 'من',
    att_sub: 'الغياب والحضور', att_all_present: '✓ كل الفصل حاضر', att_present: 'حاضر', att_absent: 'غايب',
    att_late: 'متأخر', att_none: 'مش مسجل',
    att_date: 'التاريخ',
    att_school_day: 'تاريخ اليوم الدراسي', att_summary: 'ملخص اليوم',
    att_short_present: '✓', att_short_absent: 'غ', att_short_late: 'م', att_short_excused: 'ع',
    gr_fail: 'ضعيف', gr_pass: 'مقبول', gr_good: 'جيد', gr_vgood: 'جيد جدًا', gr_excellent: 'ممتاز',
    reg_printed: 'تاريخ الطباعة', reg_page: 'صفحة', reg_of: 'من', reg_class_avg: 'متوسط الفصل', reg_total_abs: 'إجمالي أيام الغياب',
    reg_stat_students: 'الطلاب', reg_stat_cols: 'أعمدة الدرجات', reg_stat_days: 'أيام مسجلة', reg_check: 'فحص البيانات',
    tier_B: 'أساسي', tier_B_note: 'الرصد وطباعة السجل بس', tier_P: 'برو',
    tier_P_note: 'كل حاجة: الغياب والتحليلات والإكسل والنسخة الاحتياطية والترحيل وكارت الطالب ورابط ولي الأمر والمساعد وإدارة الإعلانات',
    tier_BP5: 'معلمين — ٥ معلمين', tier_BP10: 'معلمين — ١٠ معلمين', tier_S: 'مدرسة',
    act_active_line: 'النسخة {name} مفعّلة',
    msg_title: 'الرسائل', msg_sub: 'كلّم صاحب البرنامج', msg_loading: 'بيحمّل…',
    msg_label: 'اكتب رسالتك', msg_ph: 'مثال: عايز أفعّل البرو، أو عندي سؤال', msg_send: 'ابعت',
    msg_note: 'الرسالة بتوصل لصاحب البرنامج، والرد بيظهر هنا. لو النت قطع هتتبعت لما يرجع.',
    msg_empty: 'مفيش رسائل لسه — اكتب أول رسالة تحت.', msg_sent: 'وصلت',
    msg_offline_list: 'مش قادر أوصل للسيرفر دلوقتي — الرسايل هتظهر أول ما النت يرجع.',
    msg_offline_saved: 'مفيش نت — الرسالة اتحفظت وهتتبعت لوحدها أول ما الشبكة ترجع.',
    msg_failed: 'فشل الاتصال',
    card_register: 'سجل الدرجات', card_sum: 'المجموع', card_avg: 'المتوسط', card_pct: 'النسبة',
    card_grades: 'الدرجات', card_out_of: 'من', card_not_entered: 'لم يُرصد',
    card_grade: 'التقدير', card_abs_days: 'أيام الغياب', card_teacher: 'المعلم',
    card_made_with: 'اتولدت من تطبيق رصد برو', card_file: 'كارت', card_share_title: 'كارت',
    par_invalid: 'الرابط مش صالح', par_invalid_sub: 'اطلب من المعلم يبعتلك الرابط تاني.',
    par_title: 'متابعة الطالب', par_student: 'الطالب', par_col: 'العمود', par_of: 'من', par_score: 'الدرجة',
    par_updated: 'اتحدثت في', par_view_only: 'الصفحة دي للعرض بس — التعديل من عند المعلم.',
    of_word: 'من', cells_word: 'خانة', students_word: 'طالب', columns_word: 'عمود', classes_word: 'فصل', grades_word: 'درجة',
    trial_days_a: 'باقي', trial_days_b: 'يوم — المتاح فيها', trial_grading_only: 'الرصد بس',
    trial_days_c: '(إدخال وحفظ الدرجات). طباعة السجل والغياب والإكسل والنسخة الاحتياطية والتحليلات بيفتحوا بالكود.',
    act_active: 'مفعّل', act_left: 'باقي', act_days: 'يوم', act_trial_line: 'نسخة التجربة — فعّل للتحليلات والكارت',
    codes_converted: 'كود اتحول', codes_dup: 'مكرر', codes_word: 'أكواد:', codes_already: 'كانت متحولة قبل كده',
    export_codes_btn: 'نزّل خريطة الأكواد', imported_word: 'اتستورد:', restored_word: 'اترجعت:', downloaded_word: 'اتنزلت:', del_prefix: 'حذف',
    cd_students: 'الطلاب',
    act_copy: 'النسخة', act_active_word: 'مفعّلة', act_trial_copy: 'نسخة التجربة', act_ends: 'ينتهي في',
    act_preview: 'وضع العرض — كل الميزات مفتوحة للمعاينة', act_days_term: 'يوم في الترم',
    act_term_soon: 'الترم قرب يخلص — جهّز التجديد.', act_code: 'الكود:', act_deact: 'إلغاء التفعيل من الجهاز',
    act_trial_note: 'في نسخة التجربة: الفصول والطلاب والرصد بس. السجل والطباعة مع الأساسي (٥٠ جنيه/ترم)، والباقي مع برو (١٠٠).',
    act_need_code: 'التحليلات وكارت الطالب ورابط ولي الأمر وتقارير المدير محتاجة كود.',
    act_order: 'اطلب', act_device_note: 'لو مسحت التطبيق أو غيّرت الموبايل، رقم الجهاز بيتغير — ساعتها اطلب كود بديل بنفس اسمك ورقمك.',
    act_school_note: 'باقة واحدة للمدرسة كلها: كود لكل معلم + تقارير المدير (نظرة عامة، كل فصل، كل معلم، الغياب المجمّع، طباعة PDF).',
    as_en_only_title: 'المساعد متاح بالعربي دلوقتي',
    as_en_only_body: 'قاعدة أسئلة المساعد مكتوبة بالعربي بالكامل. لما نترجمها هيتفتح بالإنجليزي — عشان كده مش بنوريك شاشة نصها عربي ونصها إنجليزي.',
    as_switch_ar: 'حوّل التطبيق للعربي',
    pay_title: 'الدفع', pay_sub: 'تحويل إنستاباي — وتفعيل في دقايق', pay_prices: 'الأسعار',
    pay_egp_term: 'جنيه/الترم', pay_egp: 'جنيه',
    pay_school_bundles: 'باقات المدرسة — شاملة تقارير المدير', pay_school_upto: 'مدرسة — حتى {n} فصل',
    pay_school_note: 'كود لكل معلم + تقارير المدير مجمّعة',
    pay_over40: 'أكتر من ٤٠ فصل: {p} جنيه للفصل في الترم.',
    pay_trial: 'التجربة المجانية ١٤ يوم بتفتح الرصد بس (إدخال وحفظ الدرجات). طباعة السجل بتبدأ من الباقة الأساسية، والباقي من برو.',
    pay_step1: '١ · حوّل المبلغ', pay_step2: '٢ · ابعت صورة التحويل', pay_step3: '٣ · استلم الكود وفعّله',
    pay_amount_hint: 'اختار باقتك تحت الأول، وبعدين حوّل قيمتها.',
    pay_wallet_label: 'رقم المحفظة وإنستاباي', pay_same_number: 'نفس الرقم تستخدمه للفودافون كاش وللإنستاباي.',
    pay_copy_number: 'انسخ الرقم', pay_instapay_link: 'لينك إنستاباي', pay_copy_link: 'انسخ اللينك',
    pay_open_instapay: 'افتح إنستاباي في تاب جديد',
    pay_unverified: 'بيانات السداد غير معتمدة', pay_unverified_note: 'بيانات الدفع في النسخة دي اتعدّلت. كلّم صاحب البرنامج وهو يبعتلك النسخة الأصلية.',
    pay_bundle_wanted: 'الباقة المطلوبة', pay_school_name: 'اسم المدرسة', pay_school_name_ph: 'مثال: مدرسة النور الابتدائية',
    pay_school_name_hint: 'هيتكتب على تقارير المدير وعلى أكواد المعلمين.',
    pay_buyer_name: 'اسم المشتري', pay_principal_name: 'اسم مدير المدرسة', pay_buyer_ph: 'اسمك بالكامل',
    pay_phone: 'رقم التليفون', pay_classes_n: 'عدد الفصول في المدرسة', pay_classes_ph: 'مثال: 12',
    pay_send_wa: 'ابعت على واتساب', pay_wa_hint: 'اكتب الاسم ورقم الموبايل عشان الزرار يشتغل.',
    pay_step3_body: 'هيوصلك كود الترم على واتساب. افتح «رصد برو» والصقه واضغط تفعيل.',
    pay_have_code: 'عندي كود — فعّل',
    pay_footer: 'الكود صالح لترم واحد، وبينتهي بآخر الترم. البيانات على جهازك ومش بتتأثر بالدفع.',
    pay_selected: 'الباقة المختارة: {name} — حوّل {price} جنيه على إنستاباي أو فودافون كاش.',
    pay_ready: 'الرسالة جاهزة فيها الاسم والرقم والباقة — ابعت صورة التحويل معاها.',
    pay_need_name: 'اكتب {what} الأول (٣ حروف على الأقل).', pay_need_phone: 'رقم الموبايل لازم يبقى مصري: ٠١ + ٩ أرقام.',
    pay_need_school: 'اكتب اسم المدرسة وعدد الفصول.', pay_need_phone_short: 'رقم الموبايل ناقص.',
    demo_w1: 'الأسبوع الأول', demo_w2: 'الأسبوع الثاني', demo_w3: 'الأسبوع الثالث', demo_month: 'اختبار الشهر',
    reg_screen_sub: 'السجل والطباعة', reg_print: 'طباعة / PDF', reg_excel: 'تصدير إكسل', reg_excel_locked: 'الإكسل — ضمن برو',
    reg_preview: 'معاينة السجل', reg_incomplete: 'كمّل بيانات المدرسة والمادة واسم المعلم عشان السجل يطلع كامل.',
    reg_title: 'سجل درجات ومتابعة الغياب', reg_class: 'الصف/الفصل', reg_stage: 'المرحلة', reg_subject: 'المادة',
    reg_teacher: 'اسم المعلم', reg_students: 'عدد الطلاب', reg_cols: 'عدد أعمدة الدرجات',
    reg_no: 'م', reg_name: 'اسم الطالب', reg_of: 'من', reg_total: 'المجموع', reg_avg: 'المتوسط', reg_pct: 'النسبة',
    reg_grade: 'التقدير', reg_absence: 'الغياب', reg_sign_teacher: 'توقيع المعلم', reg_sign_manager: 'مدير المدرسة',
    reg_print_date: 'تاريخ الطباعة', reg_page: 'صفحة', reg_page_of: 'من', reg_class_avg: 'متوسط الفصل', reg_total_abs: 'إجمالي أيام الغياب',
    reg_year: 'العام الدراسي',
    act_title: 'تفعيل النسخة الكاملة', act_trial: 'نسخة التجربة', act_levels: 'المستويات',
    act_school: 'باقات المدرسة', act_device: 'رقم الجهاز', act_copy_device: 'انسخ رقم الجهاز',
    act_have_code: 'عندك كود؟', act_code_label: 'الكود', act_do: 'فعّل', act_no_code: 'مش عندك كود؟ ادفع بإنستاباي',
    act_active_badge: 'مفعّل', grade_paste_excel: 'لصق من إكسل', grade_voice: 'بالصوت',
    col_student: 'اسم الطالب', col_total: 'المجموع', col_avg: 'المتوسط', col_grade: 'التقدير',
    stat_class_avg: 'متوسط الفصل', stat_with_data: 'طلاب فيهم درجات', stat_cols: 'أعمدة',
    students_count: 'طالب', students_new: '＋ طالب جديد', students_voice: 'بالصوت',
    students_paste: 'لصق قايمة أسماء', students_import: 'استيراد ملف',
    students_empty: 'مفيش طلاب لسه. أسهل طريقة: «لصق قايمة أسماء» وحط كل اسم في سطر.',
    seat_label: 'رقم الجلوس', seat_none: 'بدون رقم جلوس', class_missing: 'الفصل مش موجود',
    more_assistant: 'المساعد', more_assistant_sub: 'اسأل عن أي حاجة في التطبيق',
    more_video: 'شرح البرنامج بالفيديو', more_video_sub: 'جولة سريعة — بتشتغل أوفلاين بعد أول تحميل',
    more_backup: 'النسخة الاحتياطية', more_activation: 'رصد برو',
    more_settings: 'الإعدادات وبيانات المدرسة', more_school_empty: 'لسه مش متسجلة',
    more_theme: 'الوضع الليلي', more_theme_on: 'مفتوح', more_theme_off: 'مقفول', more_theme_btn_on: 'قفل', more_theme_btn_off: 'فتح',
    more_messages: 'الرسائل', more_messages_sub: 'كلّم صاحب البرنامج واستلم ردوده', more_new: 'جديد',
    more_manager: 'تقارير المدير', more_manager_sub: 'مستوى المدرسة — باقة المدرسة',
    more_ads: 'إدارة الإعلانات', more_ads_sub: 'محمية برمز — للمعلنين',
    more_footer: 'رصد برو بيشتغل على جهازك بدون إنترنت. بياناتك مش بتطلع من الموبايل إلا لو انت صدّرتها بنفسك.'
  },
  en: {
    gr_fail: 'Fail', gr_pass: 'Pass', gr_good: 'Good', gr_vgood: 'Very good', gr_excellent: 'Excellent',
    reg_printed: 'Printed on', reg_page: 'Page', reg_of: 'of', reg_class_avg: 'Class average', reg_total_abs: 'Total absence days',
    reg_stat_students: 'Students', reg_stat_cols: 'Grade columns', reg_stat_days: 'Days recorded', reg_check: 'Check data',
    tier_B: 'Basic', tier_B_note: 'Grading and register printing only', tier_P: 'Pro',
    tier_P_note: 'Everything: attendance, analytics, Excel, backup, migration, student card, parent link, assistant and ads admin',
    tier_BP5: 'Teachers — 5 teachers', tier_BP10: 'Teachers — 10 teachers', tier_S: 'School',
    act_active_line: '{name} version active',
    msg_title: 'Messages', msg_sub: 'Talk to the app owner', msg_loading: 'Loading…',
    msg_label: 'Write your message', msg_ph: 'e.g. I want to activate Pro, or I have a question', msg_send: 'Send',
    msg_note: 'Your message reaches the app owner and the reply shows here. If the connection drops it is sent when it returns.',
    msg_empty: 'No messages yet — write the first one below.', msg_sent: 'Delivered',
    msg_offline_list: 'Cannot reach the server right now — messages appear as soon as the connection returns.',
    msg_offline_saved: 'No connection — your message is saved and will send itself when the network returns.',
    msg_failed: 'Connection failed',
    card_register: 'Grades register', card_sum: 'Total', card_avg: 'Average', card_pct: 'Percent',
    card_grades: 'Grades', card_out_of: 'out of', card_not_entered: 'Not entered',
    card_grade: 'Grade', card_abs_days: 'Absence days', card_teacher: 'Teacher',
    card_made_with: 'Made with Rased Pro', card_file: 'card', card_share_title: 'Card',
    par_invalid: 'This link is not valid', par_invalid_sub: 'Ask the teacher to send the link again.',
    par_title: 'Student follow-up', par_student: 'Student', par_col: 'Column', par_of: 'out of', par_score: 'Score',
    par_updated: 'Updated', par_view_only: 'This page is for viewing only — changes are made by the teacher.',
    of_word: 'of', cells_word: 'cells', students_word: 'students', columns_word: 'columns', classes_word: 'classes', grades_word: 'grades',
    trial_days_a: 'Remaining', trial_days_b: 'days — open now:', trial_grading_only: 'grading only',
    trial_days_c: '(entering and saving grades). Register printing, attendance, Excel, backup and analytics open with a code.',
    act_active: 'Active', act_left: 'Remaining', act_days: 'days', act_trial_line: 'Trial copy — activate for analytics and the card',
    codes_converted: 'codes converted', codes_dup: 'duplicates', codes_word: 'Codes:', codes_already: 'were already converted',
    export_codes_btn: 'Download the code map', imported_word: 'Imported:', restored_word: 'Restored:', downloaded_word: 'Downloaded:', del_prefix: 'Delete',
    cd_students: 'Students',
    act_copy: 'Version', act_active_word: 'active', act_trial_copy: 'Trial copy', act_ends: 'Ends on',
    act_preview: 'Preview mode — all features are open for preview', act_days_term: 'days left in the term',
    act_term_soon: 'The term is ending soon — prepare the renewal.', act_code: 'Code:', act_deact: 'Deactivate this device',
    act_trial_note: 'In the trial: classes, students and grading only. Register printing comes with Basic (50 EGP/term), and the rest with Pro (100).',
    act_need_code: 'Analytics, the student card, the parent link and manager reports need a code.',
    act_order: 'Order', act_device_note: 'If you delete the app or change the phone, the device number changes — then ask for a replacement code with the same name and number.',
    act_school_note: 'One bundle for the whole school: a code per teacher + manager reports (overview, per class, per teacher, combined absence, PDF printing).',
    as_en_only_title: 'The assistant is available in Arabic for now',
    as_en_only_body: 'The assistant question base is written fully in Arabic. It opens in English once we translate it, so we do not show you a screen that is half Arabic and half English.',
    as_switch_ar: 'Switch the app to Arabic',
    pay_title: 'Payment', pay_sub: 'InstaPay transfer — activated in minutes', pay_prices: 'Prices',
    pay_egp_term: 'EGP/term', pay_egp: 'EGP',
    pay_school_bundles: 'School bundles — includes manager reports', pay_school_upto: 'School — up to {n} classes',
    pay_school_note: 'A code per teacher + combined manager reports',
    pay_over40: 'More than 40 classes: {p} EGP per class per term.',
    pay_trial: 'The 14-day free trial opens grading only (entering and saving grades). Register printing starts with Basic, the rest with Pro.',
    pay_step1: '1 · Transfer the amount', pay_step2: '2 · Send the transfer screenshot', pay_step3: '3 · Get the code and activate',
    pay_amount_hint: 'Pick your bundle below first, then transfer its price.',
    pay_wallet_label: 'Wallet and InstaPay number', pay_same_number: 'The same number works for Vodafone Cash and InstaPay.',
    pay_copy_number: 'Copy number', pay_instapay_link: 'InstaPay link', pay_copy_link: 'Copy link',
    pay_open_instapay: 'Open InstaPay in a new tab',
    pay_unverified: 'Payment details are not verified', pay_unverified_note: 'The payment details in this copy were changed. Contact the app owner for the original copy.',
    pay_bundle_wanted: 'Bundle', pay_school_name: 'School name', pay_school_name_ph: 'e.g. Al-Nour Primary School',
    pay_school_name_hint: 'This appears on manager reports and teacher codes.',
    pay_buyer_name: 'Buyer name', pay_principal_name: 'Principal name', pay_buyer_ph: 'Your full name',
    pay_phone: 'Phone number', pay_classes_n: 'Number of classes in the school', pay_classes_ph: 'e.g. 12',
    pay_send_wa: 'Send on WhatsApp', pay_wa_hint: 'Enter the name and phone number to enable the button.',
    pay_step3_body: 'Your term code arrives on WhatsApp. Open Rased Pro, paste it, and tap activate.',
    pay_have_code: 'I have a code — activate',
    pay_footer: 'The code is valid for one term and ends with it. Your data stays on your device and is not affected by payment.',
    pay_selected: 'Selected bundle: {name} — transfer {price} EGP by InstaPay or Vodafone Cash.',
    pay_ready: 'The message is ready with your name, phone and bundle — send the transfer screenshot with it.',
    pay_need_name: 'Enter {what} first (at least 3 letters).', pay_need_phone: 'The phone number must be Egyptian: 01 + 9 digits.',
    pay_need_school: 'Enter the school name and the number of classes.', pay_need_phone_short: 'Phone number is incomplete.',
    demo_w1: 'Week 1', demo_w2: 'Week 2', demo_w3: 'Week 3', demo_month: 'Monthly test',
    app_name: 'Rased Pro',
    tagline: 'Grades and attendance register, print it, and send results to parents.',
    tab_home: 'Home', tab_classes: 'Classes', tab_grade: 'Grades', tab_attendance: 'Attendance', tab_more: 'More',
    more_title: 'More', more_language: 'Language', language_note: 'Choose the app language — your data stays exactly the same.',
    home_start_class: 'Start a new class', home_classes: 'Classes', home_no_classes: 'No classes yet.',
    back: 'Back', saved: 'Saved ✓', retry: 'Try again',
    home_classes_count: 'Classes', home_today: 'Today', home_open: 'Open',
    home_backup_title: 'Take a backup', home_backup_btn: 'Back up now',
    home_settings: 'Settings', more_about: 'About Rased Pro', more_version: 'Version 2.0',
    home_backup_note: 'If the phone breaks, the backup is what brings your work back.',
    trial_title: 'Free trial', trial_packages: 'See packages',
    classes_title: 'Classes', classes_count: 'classes', classes_new: 'New class',
    nav_back: 'Back', edit: 'Edit', delete: 'Delete', add: 'Add', save: 'Save', cancel: 'Cancel',
    classes_empty: 'Start by adding your first class.', classes_add: 'Add class',
    new_class_title: 'New class', new_class_label: 'Class name', new_class_ph: 'e.g. 3/1 or Grade 3 A',
    grade_label: 'Grade', grade_ph: 'e.g. Grade 3',
    grade_sub: 'Grades entry', progress_of: 'of',
    att_sub: 'Attendance', att_all_present: '✓ All present', att_present: 'Present', att_absent: 'Absent',
    att_late: 'Late', att_none: 'Not recorded',
    att_date: 'Date',
    att_school_day: 'School day', att_summary: 'Day summary',
    att_short_present: '✓', att_short_absent: 'A', att_short_late: 'L', att_short_excused: 'E',
    reg_screen_sub: 'Register & printing', reg_print: 'Print / PDF', reg_excel: 'Export Excel', reg_excel_locked: 'Excel — part of Pro',
    reg_preview: 'Register preview', reg_incomplete: 'Complete the school, subject and teacher details so the register prints in full.',
    reg_title: 'Grades and attendance register', reg_class: 'Class', reg_stage: 'Stage', reg_subject: 'Subject',
    reg_teacher: 'Teacher', reg_students: 'Students', reg_cols: 'Grade columns',
    reg_no: '#', reg_name: 'Student', reg_of: 'out of', reg_total: 'Total', reg_avg: 'Average', reg_pct: '%',
    reg_grade: 'Grade', reg_absence: 'Absence', reg_sign_teacher: 'Teacher signature', reg_sign_manager: 'Principal',
    reg_print_date: 'Printed on', reg_page: 'Page', reg_page_of: 'of', reg_class_avg: 'Class average', reg_total_abs: 'Total absence days',
    reg_year: 'Academic year',
    act_title: 'Activate the full version', act_trial: 'Trial version', act_levels: 'Plans',
    act_school: 'School packages', act_device: 'Device number', act_copy_device: 'Copy device number',
    act_have_code: 'Have a code?', act_code_label: 'Code', act_do: 'Activate', act_no_code: 'No code? Pay with InstaPay',
    act_active_badge: 'Active', grade_paste_excel: 'Paste from Excel', grade_voice: 'By voice',
    col_student: 'Student', col_total: 'Total', col_avg: 'Average', col_grade: 'Grade',
    stat_class_avg: 'Class average', stat_with_data: 'Students with grades', stat_cols: 'Columns',
    students_count: 'students', students_new: '＋ New student', students_voice: 'By voice',
    students_paste: 'Paste a list of names', students_import: 'Import a file',
    students_empty: 'No students yet. Easiest way: "Paste a list of names" and put one name per line.',
    seat_label: 'Seat number', seat_none: 'No seat number', class_missing: 'Class not found',
    more_assistant: 'Assistant', more_assistant_sub: 'Ask anything about the app',
    more_video: 'Video walkthrough', more_video_sub: 'A quick tour — works offline after the first load',
    more_backup: 'Backup', more_activation: 'Rased Pro',
    more_settings: 'Settings & school details', more_school_empty: 'not set yet',
    more_theme: 'Dark mode', more_theme_on: 'On', more_theme_off: 'Off', more_theme_btn_on: 'Turn off', more_theme_btn_off: 'Turn on',
    more_messages: 'Messages', more_messages_sub: 'Talk to the app owner and get replies', more_new: 'New',
    more_manager: 'Manager reports', more_manager_sub: 'School level — school package',
    more_ads: 'Ads admin', more_ads_sub: 'Code protected — for advertisers',
    more_footer: 'Rased Pro runs on your device without internet. Your data never leaves the phone unless you export it yourself.'
  }
};

// مفاتيح مستوردة تلقائيًا من النسخة التانية
Object.assign(DICT.ar, {
  dup_col_ok: "ضيفه برضه",
  dup_col_title: "عمود مكرر",
  glog_cleared: "اتمسحت",
  glog_loading: "جارٍ التحميل…",
  glog_none: "مفيش تعديلات مسجّلة",
  glog_sub: "آخر ٢٠ تعديل على درجات الفصل — مين الدرجة اتغيرت وإمتى",
  glog_title: "سجل تعديلات الدرجات",
  grade_search_none: "مفيش طالب بالاسم ده",
  grade_search_ph: "ابحث باسم الطالب",
  reg_excel_control: "تصدير بترتيب الكنترول",
  reg_excel_control_noseat: "اتنزّل بترتيب الكنترول — {n} طالب من غير رقم جلوس اتحطوا في الآخر",
  reg_excel_control_ok: "اتنزّل بترتيب الكنترول وبأرقام الجلوس",
  rep_abs_dates: "تواريخ الغياب",
  rep_abs_days: "أيام الغياب",
  rep_all_btn: "تقارير الشهر للفصل",
  rep_avg: "المتوسط",
  rep_col: "عمود الدرجة",
  rep_max: "من",
  rep_month: "الشهر",
  rep_month_title: "تقرير شهري لولي الأمر",
  rep_no_cols: "مفيش درجات مسجّلة في الشهر ده",
  rep_none: "مفيش",
  rep_note: "ملاحظة المعلم",
  rep_num: "م",
  rep_page_of: "صفحة",
  rep_parent: "توقيع ولي الأمر",
  rep_pct: "النسبة",
  rep_seat: "رقم الجلوس",
  rep_student: "اسم الطالب",
  rep_total: "المجموع",
  rep_value: "الدرجة"
});
Object.assign(DICT.en, {
  dup_col_ok: "Add it anyway",
  dup_col_title: "Duplicate column",
  glog_cleared: "cleared",
  glog_loading: "Loading…",
  glog_none: "No changes recorded",
  glog_sub: "Last 20 changes in this class — what changed and when",
  glog_title: "Grade change log",
  grade_search_none: "No student with that name",
  grade_search_ph: "Search by student name",
  reg_excel_control: "Export in control order",
  reg_excel_control_noseat: "Exported in control order — {n} students without a seat number went last",
  reg_excel_control_ok: "Exported in control order with seat numbers",
  rep_abs_dates: "Absence dates",
  rep_abs_days: "Absence days",
  rep_all_btn: "Class monthly reports",
  rep_avg: "Average",
  rep_col: "Grade column",
  rep_max: "Out of",
  rep_month: "Month",
  rep_month_title: "Monthly report for the parent",
  rep_no_cols: "No marks recorded this month",
  rep_none: "None",
  rep_note: "Teacher note",
  rep_num: "#",
  rep_page_of: "Page",
  rep_parent: "Parent signature",
  rep_pct: "%",
  rep_seat: "Seat number",
  rep_student: "Student",
  rep_total: "Total",
  rep_value: "Mark"
});




export const LANGS = [{ code: 'ar', label: 'عربي', dir: 'rtl' }, { code: 'en', label: 'English', dir: 'ltr' }];
let lang = 'ar';

export function getLang(){
  try { const v = localStorage.getItem(LS); if (v === 'en' || v === 'ar') lang = v; } catch {}
  return lang;
}
export function applyDir(){
  const l = getLang();
  const dir = l === 'en' ? 'ltr' : 'rtl';
  document.documentElement.lang = l;
  document.documentElement.dir = dir;
  document.documentElement.dataset.lang = l;
}
export function setLang(code){
  lang = code === 'en' ? 'en' : 'ar';
  try { localStorage.setItem(LS, lang); } catch {}
  applyDir();
  return lang;
}
// جدول عبارات الواجهة: بيترجم نص الشاشة كامل في وضع الإنجليزي (بيانات المستخدم بتفضل زي ما هي)
const PHRASES = [["التنقل الرئيسي","Main navigation"],["حصل خطأ غير متوقع","Something went wrong"],["جارٍ التحميل","Loading"],["ابدأ بفصل جديد","Start a new class"],["ضيف فصل، وحط أسماء الطلاب (لصق قايمة أسرع حاجة)","Add a class and enter the student names (pasting a list is fastest)."],["ضيف فصل","Add class"],["ابدأ الرصد","Start grading"],["سجل الدرجات والغياب","Grades and attendance register"],["النسخة الاحتياطية بتفتح مع برو — فعّل كودك الأول","Backup opens with Pro — activate your code first"],["اتنزلت:","Downloaded:"],["التجربة خلصت","Trial ended"],["الرصد مقفول لحد ما تفعّل بكود. بياناتك كلها موجودة","Grading is locked until you activate with a code. All your data is still here."],["فعّل رصد برو","Activate Rased Pro"],["الفصل اتضاف","Class added"],["تعديل الفصل","Edit class"],["اسم الفصل","Class name"],["اتعدل","Updated"],["هيتشال الفصل وكل طلابه ودرجاتهم وحضورهم. مفيش رجوع","The class and all its students, grades and attendance will be removed. This cannot be undone."],["احذف","Delete"],["الفصل اتحذف","Class deleted"],["الفصل مش موجود","Class not found"],["رجوع","Back"],["تقدم الرصد","Grading progress"],["رصد الدرجات","Enter grades"],["السجل والطباعة","Register & printing"],["التحليلات","Analytics"],["كارت الطالب","Student card"],["أعمدة الدرجات","Grade columns"],["مفيش أعمدة بعد","No columns yet"],["ضيف أول أسبوع","Add the first week"],["تسجيل الغياب","Record attendance"],["اختار الفصل","Choose a class"],["ضيف فصل الأول","Add a class first"],["جارٍ الفحص","Checking"],["نسخة التجربة","Trial copy"],["فعّل للتحليلات والكارت","Activate for analytics and the card"],["الإعدادات","Settings"],["بيانات تظهر في السجل المطبوع","Details shown on the printed register"],["اسم المعلم","Teacher name"],["المدرسة","School"],["الإدارة التعليمية","Education administration"],["المديرية","Directorate"],["المادة","Subject"],["المرحلة","Stage"],["العام الدراسي","Academic year"],["الترم الأول","Term 1"],["الترم الثاني","Term 2"],["درجة النجاح (%)","Pass mark (%)"],["حفظ الإعدادات","Save settings"],["منطقة الخطر","Danger zone"],["مسح كل البيانات بيمسح الفصول والطلاب والدرجات من الجهاز. خد نسخة احتياطية الأول","Wiping removes classes, students and grades from this device. Take a backup first"],["مسح كل البيانات","Wipe all data"],["اتحفظ","Saved"],["ده مش هيتشال بالغلط. مش هينفع نرجّع حاجة من غير نسخة احتياطية","This cannot be undone without a backup."],["امسح الكل","Wipe everything"],["اتمسح","Wiped"],["النسخة الاحتياطية","Backup"],["خد نسخة","Take a backup"],["ملف واحد فيه كل فصولك ودرجاتك وغيابك. ابعته لنفسك على واتساب أو درايف، وارجعه على أي موبايل","One file with all your classes, grades and attendance. Send it to yourself on WhatsApp or Drive and restore it on any phone"],["نزّل النسخة","Download the backup"],["استرجع من نسخة","Restore from a backup"],["اختار ملف النسخة اللي نزّلته قبل كده. الاسترجاع بيستبدل البيانات اللي على الجهاز","Choose the backup file you downloaded before. Restoring replaces the data on this device"],["اختار ملف النسخة","Choose the backup file"],["استيراد من التطبيق القديم","Import from the old app"],["اللي نزّلته من التطبيق القديم. الفصول والطلاب والدرجات والغياب بيتنقلوا زي ما هم، والاستيراد بيتكرر بأمان من غير تكرار","from the old app. Classes, students, grades and attendance come over as they are, and importing again is safe with no duplicates."],["استورد نسخة التطبيق القديم","Import the old app backup"],["استورد قايمة أكواد قديمة (","Import an old codes list ("],["سجل التحويلات","Migration log"],["النسخة الاحتياطية والترحيل من التطبيق القديم ضمن باقة «برو»","Backup and migration from the old app are part of Pro"],["بتفتح بكود التفعيل","they open with your activation code"],["مفيش تحويلات لسه","No migrations yet"],["نسخة التطبيق القديم","Old app backup"],["قايمة أكواد قديمة","Old codes list"],["كود اتحول","codes converted"],["مكرر","duplicates"],["نزّل خريطة الأكواد (","Download the code map ("],["رصد-برو-اكواد-","rased-pro-codes-"],["خريطة الأكواد اتنزلت","Code map downloaded"],["اتستورد:","Imported:"],["الملف مش صالح","The file is not valid"],["أكواد:","Codes:"],["اتحولت","converted"],["كانت متحولة قبل كده","were already converted"],["استرجاع نسخة؟","Restore a backup?"],["البيانات الحالية على الجهاز هتتستبدل باللي في الملف","The current data on this device will be replaced by the file."],["استرجع","Restore"],["اترجعت:","Restored:"],["عن رصد برو","About Rased Pro"],["سجل درجات وغياب للمرحلة الابتدائية والإعدادية. يشتغل على جهازك بدون إنترنت، يطبع سجل","Grades and attendance register for primary and preparatory school. Works offline on your device, prints an official register"],["ويصدّر إكسل بمعادلات حقيقية","and exports Excel with real formulas"],["البيانات محفوظة على جهازك (","Your data is stored on your device ("],["ومش بتطلع لأي مكان","and never leaves it"],["التجربة المجانية ١٤ يوم بتفتح الرصد بس. الأساسي (٥٠ جنيه","The 14-day free trial opens grading only. Basic (50 EGP"],["الترم) بيضيف طباعة السجل، وبرو (١٠٠) بيفتح الغياب والإكسل والنسخة الاحتياطية والتحليلات والكارت والمساعد","per term) adds register printing, and Pro (100) opens attendance, Excel, backup, analytics, the student card and the assistant"],["البيانات على جهازك، والتطبيق بيشتغل بدون إنترنت بعد أول تحميل","Your data stays on your device and the app works offline after the first load"],["اسم المعلم ورقمه بيتستخدموا للتواصل وتفعيل الاشتراك بس","The teacher name and phone are used only for contact and activation"],["ومفيش أي بيانات طلاب (أسماء أو درجات) بتتبعت لأي سيرفر","and no student data (names or grades) is sent to any server"],["كل الحقوق محفوظة. النسخة مرخّصة لجهاز واحد لصاحب الترخيص، والنسخ أو إعادة النشر أو البيع من غير إذن مكتوب مخالف","All rights reserved. Licensed to one device for the licence holder; copying, redistribution or resale without written permission is a violation."],["حصلت مشكلة مؤقتة","A temporary problem"],["بياناتك محفوظة على جهازك. اضغط «حاول تاني» وهنرجعك لنفس الشاشة","Your data is safe on your device. Tap “Try again” and we will bring you back to the same screen."],["حاول تاني","Try again"],["أهلاً بيك في رصد برو","Welcome to Rased Pro"],["دقيقتين ونبدأ","Two minutes and we start"],["عندك نسخة احتياطية من قبل؟","Do you have a backup already?"],["لو كنت شغال على موبايل تاني، استرجع ملف النسخة وهتلاقي كل حاجة زي ما هي","If you were working on another phone, restore the backup file and everything comes back as it was."],["بياناتك","Your details"],["اسمك (المعلم)","Your name (teacher)"],["مثال: أحمد محمود","e.g. Ahmed Mahmoud"],["اسم المدرسة","School name"],["مثال: رياضيات","e.g. Mathematics"],["أول فصل","First class"],["أسماء الطلاب (كل اسم في سطر)","Student names (one per line)"],["كل ده بيتحفظ على جهازك بس","All of this is saved on your device only"],["اكتب اسمك الأول","Enter your name first"],["الاشتراك موقوف مؤقتًا","Subscription paused"],["الاشتراك ملغي","Subscription cancelled"],["الاشتراك انتهى","Subscription ended"],["كل بياناتك على الجهاز زي ما هي. كلّم صاحب البرنامج على واتساب وهرجع يفعّلك على طول","All your data stays on the device. Message the app owner on WhatsApp and they will reactivate you right away."],["كلّم صاحب البرنامج","Message the app owner"],["جرّب تاني","Try again"],["فيه نسخة جديدة من رصد برو جاهزة","A new version of Rased Pro is ready"],["تحديث","Update"],["حصل خطأ في التشغيل:","Startup error:"],["اسحب للتحديث","Pull to refresh"],["سيب عشان تحدّث","Release to refresh"],["بيحدّث","Refreshing"],["طالب","students"],["عمود","columns"],["فتح","Open"],["الفصول","Classes"],["المساعد","Assistant"]];

const PHRASES2 = [["ممتاز", "Excellent"], ["جيد جدًا", "Very good"], ["جيد", "Good"], ["مقبول", "Pass"], ["ضعيف", "Fail"], ["تحليلات الفصل", "Class analytics"], ["متوسط الفصل", "Class average"], ["طلاب فيهم درجات", "Students with grades"], ["إجمالي الغياب", "Total absence"], ["توزيع التقديرات", "Grade distribution"], ["متوسط كل عمود", "Average per column"], ["متوسط كل أسبوع", "Average per week"], ["مفيش درجات كفاية", "Not enough grades"], ["محتاجين متابعة", "Need follow-up"], ["مفيش", "None"], ["كل الأرقام محسوبة من الدرجات المسجّلة على الجهاز", "All figures are computed from the grades recorded on this device"], ["التحليلات ميزة مدفوعة", "Analytics is a paid feature"], ["التحليلات وكارت الطالب ورابط ولي الأمر والغياب والإكسل والنسخة الاحتياطية ضمن «رصد برو» (١٠٠ جنيه", "Analytics, the student card, the parent link, attendance, Excel and backup are part of Pro (100 EGP"], ["الترم). التجربة ١٤ يوم بتفتح الرصد بس، والأساسي (٥٠) بيضيف طباعة السجل", "per term). The 14-day trial opens grading only, and Basic (50) adds register printing"], ["كارت الطالب ضمن رصد برو", "The student card is part of Pro"], ["صورة جاهزة لكل طالب تتبعت على واتساب، ورابط متابعة لولي الأمر", "A ready image per student to send on WhatsApp, plus a follow-up link for the parent"], ["كارت الطالب ورابط ولي الأمر", "Student card and parent link"], ["اختار طالب: هيتولّد كارت بصورة جاهزة للمشاركة على واتساب، ورابط مختصر لولي الأمر", "Choose a student: a shareable card image and a short parent link are generated"], ["اضغط لعرض الكارت", "Tap to view the card"], ["مفيش طلاب", "No students"], ["رابط ولي الأمر", "Parent link"], ["الرابط ده بيوري درجات الطالب للعرض بس", "This link shows the student's grades for viewing only"], ["مفيش تعديل", "No editing"], ["نسخ الرابط", "Copy link"], ["مشاركة الكارت", "Share the card"], ["الرابط اتنسخ", "Link copied"], ["انسخ الرابط من الخانة", "Copy the link from the field"], ["الكارت اتنزّل", "Card downloaded"], ["ابعته على واتساب", "Send it on WhatsApp"], ["النسخة", "Copy"], ["أساسي", "Basic"], ["مفعّلة", "Active"], ["ينتهي في", "Ends on"], ["وضع العرض", "Preview mode"], ["كل الميزات مفتوحة للمعاينة", "All features are open for preview"], ["يوم في الترم", "days left in the term"], ["الترم قرب يخلص", "The term is ending soon"], ["جهّز التجديد", "Prepare the renewal"], ["إلغاء التفعيل من الجهاز", "Deactivate this device"], ["في نسخة التجربة: الفصول والطلاب والرصد بس. السجل والطباعة مع الأساسي (٥٠ جنيه", "In the trial: classes, students and grading only. Register printing comes with Basic (50 EGP"], ["ترم)، والباقي مع برو (١٠٠)", "per term), and the rest with Pro (100)"], ["التحليلات وكارت الطالب ورابط ولي الأمر وتقارير المدير محتاجة كود", "Analytics, the student card, the parent link and manager reports need a code"], ["باقة واحدة للمدرسة كلها: كود لكل معلم", "One bundle for the whole school: a code per teacher"], ["تقارير المدير (نظرة عامة، كل فصل، كل معلم، الغياب المجمّع، طباعة", "Manager reports (overview, per class, per teacher, combined absence, printing"], ["شاملة تقارير المدير", "includes manager reports"], ["أكتر من ٤٠ فصل:", "More than 40 classes:"], ["جنيه للفصل في الترم", "EGP per class per term"], ["الكود بيرتبط بالجهاز ده. ابعت الرقم ده مع صورة التحويل عشان يوصلك كود شغال عليه", "The code is bound to this device. Send this number with the transfer screenshot so your code works on it"], ["لو مسحت التطبيق أو غيّرت الموبايل، رقم الجهاز بيتغير", "If you delete the app or change the phone, the device number changes"], ["ساعتها اطلب كود بديل بنفس اسمك ورقمك", "then ask for a replacement code with the same name and number"], ["الأكواد القديمة (", "Old codes ("], ["بتتقبل وتتحول لكود جديد تلقائيًا", "are accepted and converted to a new code automatically"], ["حقك محفوظ", "Your rights are preserved"], ["رقم الجهاز اتنسخ", "Device number copied"], ["رقم الجهاز:", "Device number:"], ["تم التفعيل", "Activated"], ["الكود القديم اتحول لكود جديد", "The old code was converted to a new one"], ["رصد برو اتفعّل", "Rased Pro activated"], ["الكود مش صح", "The code is not correct"], ["إلغاء التفعيل؟", "Deactivate?"], ["البيانات هتفضل زي ما هي، بس مزايا رصد برو هتقفل", "Your data stays as it is, but Pro features will close"], ["ألغِ التفعيل", "Deactivate"], ["اتلغى التفعيل", "Deactivated"], ["شرح البرنامج بالفيديو", "Video walkthrough"], ["جولة سريعة في الرصد والطباعة", "A quick tour of grading and printing"], ["الفيديو لسه مش متاح على الجهاز ده", "The video is not available on this device yet"], ["لو النت شغال، هيتحمّل أول ما تفتح الشاشة تاني. باقي التطبيق شغال عادي", "With a connection it downloads the next time you open the screen. The rest of the app keeps working"], ["الفيديو بيتحمّل مرة واحدة، وبعدها بيلعب بدون إنترنت", "The video downloads once and then plays offline"], ["أوفلاين: نسيبه للمتصفح", "Offline: leave it to the browser"], ["برومبت أول تشغيل", "First-run prompt"], ["مرة واحدة، وقابل للإغلاق", "Once, and it can be closed"], ["عايز تشوف البرنامج بيشتغل؟", "Want to see the app working?"], ["فيديو قصير بيوريك الرصد والطباعة في دقيقة", "A short video showing grading and printing in a minute"], ["تقدر تشوفه في أي وقت من «المزيد»", "You can watch it any time from More"], ["بعدين", "Later"], ["شوف الفيديو", "Watch the video"], ["ابتدائي", "Primary"], ["إعدادي", "Preparatory"], ["لسه مأخدتش نسخة احتياطية", "No backup taken yet"]];
PHRASES.push(...PHRASES2);
const PHRASES3 = [["رصد برو", "Rased Pro"],  ["جنيه", "EGP"], ["الترم", "term"], ["رصد", "Enter"], ["أعلى", "Top"], ["أضعف", "Weakest"], ["طلاب", "students"], ["خانة", "cells"], ["الكود:", "Code:"], ["كود لكل معلم", "a code per teacher"], ["تقارير المدير", "Manager reports"], ["الرصد وطباعة السجل بس", "Grading and register printing only"], ["كل حاجة: الغياب والتحليلات والإكسل والنسخة الاحتياطية والترحيل وكارت الطالب ورابط ولي الأمر والمساعد وإدارة الإعلانات", "Everything: attendance, analytics, Excel, backup, migration, student card, parent link, assistant and ads admin"], ["اسأل وأنا أجاوب", "Ask and I answer"], ["بيشتغل بدون إنترنت", "works offline"], ["اكتب سؤالك", "Write your question"], ["المواضيع", "Topics"], ["اشرحلي بطريقة تانية", "Explain it another way"], ["افتح الشاشة", "Open the screen"], ["شوف الفيديو عند الدقيقة", "Watch the video at"], ["مالقيتش إجابة للسؤال ده", "No answer for that question"], ["جرّب كلمات تانية، أو كلّم الدعم على واتساب وهنرد عليك.", "Try other words, or message support on WhatsApp and we will reply."], ["كلّم الدعم على واتساب", "Message support on WhatsApp"], ["مثال: إزاي أطبع السجل؟", "e.g. How do I print the register?"], ["نظرة عامة", "Overview"], ["المعلمون", "Teachers"], ["متوسط المدرسة", "School average"], ["إجمالي أيام الغياب على مستوى المدرسة:", "Total absence days across the school:"], ["متوسط", "Average"], ["اكتمال الرصد", "Grading completeness"], ["غياب", "Absence"], ["حضور", "Present"], ["أيام مسجلة", "Days recorded"], ["اكتمال الدرجات", "Grades completeness"], ["آخر رصد", "Last graded"], ["لسه", "Not yet"], ["طباعة", "Print"], ["حدّث الأرقام", "Refresh the figures"], ["التقرير بيتحسب من الدرجات والغياب المسجلين على الجهاز. أي فصل لسه مااترصدش بيظهر بـ ٠٪ واكتمال ٠٪", "The report is computed from the grades and attendance recorded on this device. Any class not graded yet shows 0% and 0% completeness"], ["تقرير المدرسة", "School report"], ["العام", "Year"], ["تاريخ التقرير:", "Report date:"], ["الفصل", "Class"], ["المعلم", "Teacher"], ["أعلى طالب", "Top student"], ["الحضور", "Present"], ["متوسط المدرسة:", "School average:"], ["إجمالي الغياب:", "Total absence:"], ["عدد المعلمين:", "Number of teachers:"], ["توقيع المدير:", "Principal signature:"], ["الختم", "Stamp"], ["أسبوع جديد", "New week"], ["خطأ", "Error"], ["إدخال بالصوت", "Voice entry"], ["الدرجة بتتحفظ لوحدها أول ما تخرج من الخانة. الحروف والسالبة مرفوضة، والدرجة أكبر من الحد بتتعلّم بالأحمر ومش بتتحسب", "A grade saves itself as soon as you leave the cell. Letters and negatives are rejected, and a grade above the maximum is marked in red and not counted"], ["المتصفح ده مش بيدعم الإدخال بالصوت. اكتب الدرجة عادي", "This browser does not support voice entry. Type the grade instead"], ["اتكلم: اسم الطالب والدرجة", "Speak: student name and grade"], ["مثال: محمد أحمد خمسة وعشرين", "e.g. Mohamed Ahmed twenty five"], ["بيسجل:", "Listening:"], ["لازم تسمح للميكروفون من إعدادات المتصفح", "You must allow the microphone in the browser settings"], ["مسمعتش بوضوح", "I did not hear that clearly"], ["مفيش طلاب في الفصل ده لسه", "No students in this class yet"], ["ضيف طلاب", "Add students"], ["ابدأ بضيف طلاب الفصل، وبعدها ابدأ الرصد", "Add the class students first, then start grading"], ["مفيش أعمدة درجات بعد. ضيف أول أسبوع", "No grade columns yet. Add the first week"], ["الحد", "Max"], ["الخانة", "Cell"], ["قيمة غير صحيحة", "Invalid value"], ["أسبوعي", "Weekly"], ["تعديل", "Edit"], ["إغلاق", "Close"], ["اسم العمود", "Column name"], ["مثال: الأسبوع الثالث", "e.g. Week 3"], ["الدرجة النهائية للعمود", "Final grade for the column"], ["الحد الأقصى", "Maximum"], ["الحد لازم يكون أكبر من صفر", "The maximum must be greater than zero"], ["حذف العمود؟", "Delete the column?"], ["وكل الدرجات اللي فيه. مفيش رجوع بعد التأكيد", "and all its grades. This cannot be undone."], ["العمود اتحذف", "Column deleted"], ["درجات)", "grades)"], ["لصق درجات من إكسل", "Paste grades from Excel"], ["أسهل طريقة", "Easiest way"], ["العمود اللي هينزل فيه اللصق (لو اللصق عمود واحد)", "The column the paste goes into (for a single-column paste)"], ["الدرجات", "Grades"], ["لو لصقت جدول كامل (كل سطر فيه اسم الطالب وبعده الدرجات)، هيتملى كل الأعمدة بالترتيب", "If you paste a full table (each line has the student name then the grades), every column is filled in order"], ["إلغاء", "Cancel"], ["طبّق اللصق", "Apply the paste"], ["مفيش بيانات في اللصق", "No data in the paste"], ["اتلصقت", "Pasted"], ["درجة", "grade"], ["مرفوضة", "rejected"], ["الأسبوع", "Week"], ["الدرجة النهائية", "Final grade"], ["الحد الأقصى للدرجة في العمود ده", "The maximum grade for this column"], ["أكثر من طالب في نفس الجملة: صف لكل طالب، ومراجعة قبل الحفظ", "More than one student in a sentence: a row per student, reviewed before saving"], ["ضيف عمود درجات الأول", "Add a grade column first"], ["سمعت:", "Heard:"], ["العمود", "Column"], ["مش لاقي طالب مطابق", "No matching student found"], ["اختار الطالب", "Choose the student"], ["أي صف من غير طالب مش هيتحفظ", "Any row without a student is not saved"], ["تأكيد", "Confirm"], ["درجات بالصوت", "Grades by voice"], ["احفظ الكل", "Save all"], ["مش صحيحة", "is not valid"], ["مفيش صف عليه طالب", "No row has a student"], ["مراجعة الإدخال الصوتي: مفيش حاجة بتتحفظ قبل التأكيد", "Voice entry review: nothing is saved before you confirm"], ["مفيش طلاب في الفصل ده", "No students in this class"], ["مش لاقي درجة في الكلام", "No grade found in the speech"], ["اكتبها تحت", "type it below"], ["الطالب", "Student"], ["أقرب أسماء:", "Closest names:"], ["الدرجة", "Grade"], ["راجع الاسم والدرجة قبل الحفظ", "Check the name and the grade before saving"], ["تأكيد الإدخال بالصوت", "Confirm the voice entry"], ["احفظ الدرجة", "Save the grade"], ["اختار الطالب الأول", "Choose the student first"], ["اكتب الدرجة الأول", "Enter the grade first"], ["الدرجة مش صحيحة", "The grade is not valid"], ["اكتب رقم موجب", "Enter a positive number"]];
PHRASES.push(...PHRASES3);
const PHRASES4 = [["من", "of"], ["الطلاب", "Students"], ["معلمين", "teachers"], ["مقاعد برو كاملة", "full Pro seats"], ["كل معلم على جهازه", "each teacher on their own device"], ["معلم", "teacher"], ["مقاعد", "seats"], ["كاملة", "full"]];
PHRASES.push(...PHRASES4);
const PHRASES5 = [["اختار ملف", "Choose the"], ["اطلب", "Order"], ["حتى", "up to"]];
PHRASES.push(...PHRASES5);
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const PHRASES6 = [["الغياب", "Attendance"], ["التالي", "Next"], ["المدرسة", "School"], ["الفصل", "Class"]];
PHRASES.push(...PHRASES6);
const PHRASES7 = [["كارت", "Card"], ["اضغط لعرض الكارت", "Tap to view the card"], ["مشاركة", "Share"], ["نسخ", "Copy"]];
PHRASES.push(...PHRASES7);
const PHRASES_ADMIN = [["رجوع", "Back"], ["الإدارة", "Admin"], ["طلبات", "Orders"], ["باقات", "Bundles"], ["أكواد", "Codes"], ["الطلبات", "Orders"], ["الباقات", "Bundles"], ["العملاء المحتملون", "Leads"], ["النشاط المباشر", "Live activity"], ["المحادثات", "Chats"], ["توليد الأكواد", "Generate codes"], ["الأمان", "Security"], ["مفيش مفتاح بائع محفوظ. اقفل التطبيق وادخل تاني من البوّابة", "No seller key saved. Close the app and sign in again from the gate"], ["بيحمّل", "Loading"], ["مفيش طلبات لسه", "No orders yet"], ["مفعّل", "Active"], ["مدفوع", "Paid"], ["جديد", "New"], ["جهاز", "Device"], ["فودافون كاش", "Vodafone Cash"], ["إنستاباي", "InstaPay"], ["فعّل", "Activate"], ["مفيش باقات لسه", "No bundles yet"], ["مفعّلة", "Active"], ["جديدة", "New"], ["مقاعد", "Seats"], ["مستخدم", "User"], ["مفعّل على", "Activated on"], ["لسه ماستلمش", "Not received yet"], ["فعّل الباقة", "Activate the bundle"], ["تفعيل ناجح", "Activation succeeded"], ["محاولة تفعيل فاشلة", "Failed activation attempt"], ["تجاوز حد المعدل", "Rate limit exceeded"], ["مفتاح بائع غلط", "Wrong seller key"], ["توليد كود", "Code generated"], ["فشل تحقق الروبوت", "Bot check failed"], ["تصدير نسخة", "Export a copy"], ["مش قادر أجيب السجل", "Cannot load the log"], ["جرّب تاني", "Try again"], ["آخر ٧ أيام", "Last 7 days"], ["مفيش أحداث لسه", "No events yet"], ["السجل بيسجل: التفعيل الناجح والفاشل، محاولات الكود الغلط، تجاوز حد المعدل، توليد الأكواد، والتصدير", "The log records: successful and failed activations, wrong code attempts, rate limiting, code generation and exports"], ["نسخة احتياطية مشفّرة", "Encrypted backup"], ["بتنزّل كل بيانات السيرفر ملف واحد مشفّر (", "Downloads all the server data as one encrypted file ("], ["بكلمة سر بتكتبها إنت. من غير الكلمة دي الملف مش بيتفتح", "with a password you type. Without that password the file does not open"], ["نزّل نسخة مشفّرة", "Download an encrypted copy"], ["الأحداث", "Events"], ["مفيش أحداث", "No events"], ["كلمة سر التشفير (٨ حروف على الأقل)", "Encryption password (at least 8 characters)"], ["احتفظ بيها، من غيرها الملف مش بيتفتح:", "Keep it — without it the file does not open:"], ["محتاج كلمة سر ٨ حروف على الأقل", "A password of at least 8 characters is required"], ["بيجهّز النسخة", "Preparing the copy"], ["نزلت النسخة المشفّرة", "Encrypted copy downloaded"], ["التصدير فشل", "Export failed"], ["مفيش عملاء محتملين لسه", "No leads yet"], ["أهلاً", "Hello"], ["معاك رصد برو. تحب أشرحلك الباقات؟", "You are talking to Rased Pro. Would you like me to explain the plans?"], ["الباقة اللي اختارها:", "Plan they chose:"], ["كلّمه على واتساب", "Message them on WhatsApp"], ["تجربة", "Trial"], ["أساسي", "Basic"], ["برو", "Pro"], ["مدرسة", "School"], ["موقوف مؤقتًا", "Paused"], ["ملغي", "Cancelled"], ["باقي", "Remaining"], ["يوم", "days"], ["منتهي", "Expired"], ["الآن", "now"], ["من", "ago"], ["دقيقة", "minutes"], ["ساعة", "hours"], ["الأحدث نشاطًا", "Most recently active"], ["نشطين ٢٤ ساعة", "Active in 24h"], ["وقفوا", "Stopped"], ["فتحوا الدفع ومشتروش", "Opened payment but did not buy"], ["قرب ينتهي", "Ending soon"], ["حدّث", "Refresh"], ["بيتحدّث لوحده كل ٢٠ ثانية", "Updates by itself every 20 seconds"], ["بدون اسم", "No name"], ["فصول", "classes"], ["طلاب", "students"], ["درجات", "grades"], ["فتح الدفع", "Opened payment"], ["آخر ظهور", "Last seen"], ["آخر شاشة", "Last screen"], ["ينتهي", "Ends"], ["إيقاف", "Pause"], ["تشغيل", "Resume"], ["تجديد", "Renew"], ["تغيير الباقة", "Change plan"], ["كود جديد", "New code"], ["إلغاء", "Cancel"], ["الكود:", "Code:"], ["الخط الزمني", "Timeline"], ["مفيش بيانات في الفلتر ده", "No data in this filter"], ["مدة التجديد: اكتب", "Renewal length: type"], ["ترم) أو", "term) or"], ["أو", "or"], ["الباقة:", "Plan:"], ["أساسي) أو", "Basic) or"], ["برو) أو", "Pro) or"], ["وصلت", "Delivered"], ["مفيش رسايل في المحادثة دي", "No messages in this chat"], ["ردك", "Your reply"], ["ابعت", "Send"], ["المستوى", "Level"], ["اسم المعلم", "Teacher name"],   ["من شاشة التفعيل عنده", "from the activation screen on their device"], ["ولّد كود", "Generate a code"], ["بدون رقم جهاز", "Without a device number"], ["مفيش نتائج", "No results"], ["من غير رقم الجهاز الكود هيفتح أي جهاز", "Without a device number the code opens any device"], ["اتفعّل", "Activated"], ["جهاز", "Device"]];
PHRASES.push(...PHRASES_ADMIN);
const PHRASES_ADMIN2 = [["محادثات", "Chats"], ["أول ما حد يبعتلك رسالة هتظهر هنا.", "As soon as someone messages you it appears here."], ["حسب عدد", "By count"],    ["صاحب التطبيق", "App owner"]];
PHRASES.push(...PHRASES_ADMIN2);
const PHRASES_ADMIN3 = [["دوّر بالاسم أو الرقم أو الجهاز", "Search by name, number or device"], ["رقمه", "Phone number"], ["رقم جهازه", "Device number"], ["من شاشة التفعيل عنده", "from the activation screen on their device"]];
PHRASES.push(...PHRASES_ADMIN3);
const PHRASES_ADMIN4 = [["المزيد", "More"], ["الرصد", "Grades"], ["الرئيسية", "Home"], ["الطلاب", "Students"], ["الفصول", "Classes"], ["اسأل عن أي حاجة في التطبيق", "Ask anything about the app"], ["جولة سريعة", "A quick tour"], ["بتشتغل أوفلاين بعد أول تحميل", "works offline after the first load"], ["الوضع الليلي", "Dark mode"], ["مقفول", "Locked"], ["وبيانات", "and details"], ["الإعدادات", "Settings"], ["النسخة الاحتياطية", "Backup"], ["عن رصد برو", "About Rased Pro"]];
PHRASES.push(...PHRASES_ADMIN4);
const PHRASES_ADMIN5 = [["النهاردة", "Today"], ["احتياطية", "backup"], ["لو الموبايل باظ،", "If the phone breaks,"], ["هي اللي ترجّع شغلك.", "it is what brings your work back."], ["دلوقتي", "now"], ["بعد.", "later."], ["ابدأ بضيف", "Start by adding"], ["مستوى", "Level"], ["باقة", "plan"], ["والباقات وتوليد الأكواد", "and bundles and code generation"], ["إدارة الإعلانات", "Ads admin"], ["محمية برمز", "PIN protected"], ["للمعلنين", "for advertisers"], ["الإصدار", "Version"], ["فصل", "class"], ["خد نسخة", "Take a backup"], ["لسه مأخدتش نسخة احتياطية", "No backup taken yet"], ["خد نسخة دلوقتي", "Back up now"]];
PHRASES.push(...PHRASES_ADMIN5);
const PHRASES_ADMIN6 = [["رصد برو بيشتغل على جهازك بدون إنترنت. بياناتك مش بتطلع من الموبايل إلا لو انت صدّرتها بنفسك.", "Rased Pro works on your device without internet. Your data does not leave the phone unless you export it yourself."], ["البيانات محفوظة على جهازك (IndexedDB) ومش بتطلع لأي مكان.", "Your data is stored on your device (IndexedDB) and never leaves it."]];
PHRASES.push(...PHRASES_ADMIN6);
const AR_RE = /[\u0600-\u06FF]/;
let _phrases = null;
function phraseList(){ if(!_phrases){ _phrases = PHRASES.slice().sort((a,b)=>b[0].length-a[0].length); } return _phrases; }
const AR_LETTER = /[\u0621-\u064A\u0660-\u0669\u0671-\u06D3]/;
function replaceWhole(out, a, b){
  let idx = out.indexOf(a), guard = 0;
  while(idx !== -1 && guard < 40){
    const before = idx > 0 ? out[idx-1] : '';
    const after = idx + a.length < out.length ? out[idx + a.length] : '';
    if(!AR_LETTER.test(before) && !AR_LETTER.test(after)){
      out = out.slice(0, idx) + b + out.slice(idx + a.length);
      idx = out.indexOf(a, idx + b.length);
    } else {
      idx = out.indexOf(a, idx + 1);
    }
    guard++;
  }
  return out;
}
export function trText(s){
  if(getLang() !== 'en' || !s || !AR_RE.test(s)) return s;
  let out = s;
  for(const [a,b] of phraseList()){ if(out.indexOf(a) !== -1) out = replaceWhole(out, a, b); }
  if(/[٠-٩]/.test(out)) out = out.replace(/[٠-٩]/g, d => String(AR_DIGITS.indexOf(d)));
  return out;
}
export function translateTree(root){
  if(getLang() !== 'en' || !root) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while(walker.nextNode()) nodes.push(walker.currentNode);
  for(const n of nodes){ const v = n.nodeValue; if(!v || !AR_RE.test(v)) continue; const nv = trText(v); if(nv !== v) n.nodeValue = nv; }
  const els = root.querySelectorAll ? root.querySelectorAll('[placeholder],[title],[aria-label]') : [];
  els.forEach(el => { ['placeholder','title','aria-label'].forEach(a => { const v = el.getAttribute(a); if(v && AR_RE.test(v)){ const nv = trText(v); if(nv !== v) el.setAttribute(a, nv); } }); });
}
let _mo = null;
export function installTranslator(containerId='app'){
  if(_mo){ _mo.disconnect(); _mo = null; }
  if(getLang() !== 'en') return;
  const root = document.getElementById(containerId) || document.body;
  translateTree(root);
  let timer = null;
  _mo = new MutationObserver(() => { clearTimeout(timer); timer = setTimeout(() => { translateTree(document.getElementById(containerId) || document.body); translateTree(document.body); }, 50); });
  _mo.observe(document.body, { childList: true, subtree: true, characterData: true });
}

export function t(key, fallback){
  const d = DICT[lang] || {};
  return d[key] ?? DICT.ar[key] ?? fallback ?? key;
}
