// voice.js — إدخال بالصوت: تحويل الكلام لاسم ودرجة، ومطابقة الأسماء
// بيستخدم Web Speech API (مجاني، بدون مفتاح). لو المتصفح مش داعم، الشاشة بتكمل عادي.

export const NUM_WORDS = {
  'صفر':0,'واحد':1,'واحده':1,'اثنان':2,'اتنين':2,'اثنين':2,'تنين':2,
  'ثلاثة':3,'ثلاثه':3,'تلاتة':3,'تلاته':3,'اربعة':4,'اربعه':4,'أربعة':4,
  'خمسة':5,'خمسه':5,'ستة':6,'سته':6,'سبعة':7,'سبعه':7,
  'تمانية':8,'تمانيه':8,'ثمانية':8,'ثمانيه':8,'تسعة':9,'تسعه':9,
  'عشرة':10,'عشره':10,'حداشر':11,'احدعشر':11,'اتناشر':12,'اثناعشر':12,
  'تلاتاشر':13,'ثلاثةعشر':13,'اربعتاشر':14,'أربعتاشر':14,
  'خمستاشر':15,'خمسةعشر':15,'ستاشر':16,'سبعتاشر':17,'تمنتاشر':18,'تسعتاشر':19,
  'عشر':10,'عشرين':20,'ثلاثين':30,'تلاتين':30,'اربعين':40,'أربعين':40,'خمسين':50,
  'ستين':60,'سبعين':70,'تمانين':80,'ثمانين':80,'تسعين':90,
  'مية':100,'ميه':100,'مائة':100,'ميتين':200,'ميتان':200
};

/** رقم من كلمة منطوقة، مع دعم «و» في الأول من غير ما نكسر كلمات زي «واحد» */
function wordValue(w){
  if (!w) return undefined;
  if (NUM_WORDS[w] !== undefined) return NUM_WORDS[w];
  if (w.length > 1 && w.startsWith('و') && NUM_WORDS[w.slice(1)] !== undefined) return NUM_WORDS[w.slice(1)];
  return undefined;
}

const IGNORE = ['درجة','الدرجة','درجه','الدرجه','طالب','الطالب','حط','سجل','خد','عايز','اضف','أضف'];

export function normalizeArabic(s){
  return String(s == null ? '' : s)
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[٠-٩]/g, d => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[ـ]/g, '')
    .replace(/[،,؛;]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** رقم منطوق أو مكتوب → number، أو null لو مفيش رقم */
export function parseSpokenNumber(text){
  const t = normalizeArabic(text);
  const digits = t.match(/\d+(?:[.,]\d+)?/);
  if (digits) return Number(digits[0].replace(',', '.'));
  const words = t.split(' ').filter(Boolean);
  let total = 0, found = false;
  for (const w of words){
    const v = wordValue(w);
    if (v === undefined) continue;
    found = true;
    if (v === 100 && total > 0 && total < 10) total *= 100;   // مية بعد رقم صغير
    else total += v;
  }
  return found ? total : null;
}

function cleanName(s){
  return normalizeArabic(s)
    .split(' ')
    .filter(w => w && !IGNORE.includes(w))
    .join(' ')
    .trim();
}

/** «محمد أحمد خمسة وعشرين» → { name, score, raw } */
export function parseSpokenEntry(text){
  const raw = String(text == null ? '' : text).trim();
  const norm = normalizeArabic(raw);
  const nums = [...norm.matchAll(/\d+/g)];
  if (nums.length){
    const last = nums[nums.length - 1];
    const score = Number(last[0]);
    const namePart = (norm.slice(0, last.index) + ' ' + norm.slice(last.index + last[0].length)).trim();
    return { raw, name: cleanName(namePart), score };
  }
  const words = norm.split(' ').filter(Boolean);
  for (let i = words.length - 1; i >= 0; i--){
    if (wordValue(words[i]) === undefined) continue;
    let j = i, acc = 0;
    while (j >= 0){
      const v = wordValue(words[j]);
      if (v === undefined) break;
      acc += v; j--;
    }
    return { raw, name: cleanName(words.slice(0, j + 1).join(' ')), score: acc };
  }
  return { raw, name: cleanName(norm), score: null };
}

/** جملة فيها أكتر من طالب: «أحمد عشرين، سارة ثمانية عشر» */
export function parseSpokenEntries(text){
  const raw = String(text == null ? '' : text).trim();
  if (!raw) return [];
  const tokens = normalizeArabic(raw).split(' ').filter(Boolean);
  const out = [];
  let nameParts = [];

  const isNumTok = t => /^\d+$/.test(t) || wordValue(t) !== undefined;

  for (let i = 0; i < tokens.length; i++){
    const t = tokens[i];
    if (t === 'و' || t === 'وـ') continue;
    if (!isNumTok(t)){
      // «ومنى» جوه جملة فيها أكتر من طالب: الواو رابطة مش أول الاسم
      const clean = (t.length > 2 && t.startsWith('و') && wordValue(t) === undefined && !/^و+$/.test(t)) ? t.slice(1) : t;
      nameParts.push(clean); continue;
    }

    // بداية مجموعة أرقام: اجمعها (خمسة وعشرين = 25، مية = 100)
    let total = 0, j = i, consumed = 0;
    while (j < tokens.length){
      const tok = tokens[j];
      if (tok === 'و' && j + 1 < tokens.length && isNumTok(tokens[j + 1])){ j++; continue; }
      if (/^\d+$/.test(tok)){ total = total === 0 ? Number(tok) : total + Number(tok); j++; consumed++; continue; }
      const v = wordValue(tok);
      if (v === undefined) break;
      if (v === 100 && total > 0 && total < 10) total *= 100;
      else total += v;
      j++; consumed++;
    }
    if (!consumed) { nameParts.push(t); continue; }

    // «عشرين من عشرين» — «من» هنا رابطة مش اسم، والرقم اللي بعدها هو الحد الأقصى
    if (j < tokens.length && ['من', 'علي', 'على'].includes(tokens[j]) && j + 1 < tokens.length && isNumTok(tokens[j + 1])){
      j += 2;
    }

    const nm = cleanName(nameParts.join(' '));
    if (nm) out.push({ raw: nm, name: nm, score: total });
    nameParts = [];
    i = j - 1;
  }
  return out;
}

/** أقرب الطلاب للاسم المنطوق — اقتراحات مش تخمين */
export function matchStudents(query, students, limit = 5){
  const q = cleanName(query);
  if (!q || !Array.isArray(students)) return [];
  const stripW = t => (t.length > 2 && t.startsWith('و')) ? t.slice(1) : t;
  const qTok = q.split(' ').filter(Boolean).map(stripW);
  return students
    .map(s => {
      const n = cleanName(s.name);
      const nTok = n.split(' ').filter(Boolean).map(stripW);
      let score = 0;
      for (const t of qTok){
        if (nTok.includes(t)) score += 3;
        else if (nTok.some(x => x.startsWith(t) || t.startsWith(x))) score += 2;
        else if (n.includes(t)) score += 1;
      }
      if (n === q) score += 6;
      return { id: s.id, name: s.name, _score: score };
    })
    .filter(x => x._score > 0)
    .sort((a, b) => b._score - a._score)
    .slice(0, limit);
}

export function speechSupported(){
  return typeof window !== 'undefined' && !!(window.SpeechRecognition || window.webkitSpeechRecognition);
}

/** استماع لمرة واحدة. بيرجّع كائن بيتقفل بـ stop() أو null لو مش مدعوم */
export function listenOnce({ lang = 'ar-EG', onPartial, onResult, onError, timeoutMs = 12000 } = {}){
  if (!speechSupported()){ onError?.('unsupported'); return null; }
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const rec = new SR();
  rec.lang = lang; rec.interimResults = true; rec.maxAlternatives = 3; rec.continuous = false;
  let done = false;
  rec.onresult = e => {
    let finalTxt = '';
    for (const res of e.results){
      if (res.isFinal) finalTxt += res[0].transcript;
      else onPartial?.(res[0].transcript);
    }
    if (finalTxt && !done){ done = true; try { rec.stop(); } catch {} onResult?.(finalTxt.trim()); }
  };
  rec.onerror = ev => { if (!done){ done = true; onError?.(ev.error || 'error'); } };
  rec.onend = () => { if (!done){ done = true; onError?.('no-speech'); } };
  try { rec.start(); } catch { onError?.('start-failed'); return null; }
  setTimeout(() => { if (!done){ done = true; try { rec.stop(); } catch {} onError?.('timeout'); } }, timeoutMs);
  return rec;
}
