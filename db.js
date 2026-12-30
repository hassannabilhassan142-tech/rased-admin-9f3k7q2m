// db.js — تخزين محلي على الجهاز (IndexedDB) بدون أي مكتبات
const DB_NAME = 'rased';
const DB_VERSION = 4;
export const STORES = ['settings', 'classes', 'students', 'assessments', 'grades', 'attendance', 'notes', 'log', 'codes', 'archives'];

let dbPromise = null;

/** فتح القاعدة بأمان: لو النسخة المحفوظة على الجهاز أحدث من نسخة الكود، بنفتح بأعلى نسخة مش بنرمي خطأ */
async function currentVersion(){
  try {
    if (indexedDB.databases){
      const list = await indexedDB.databases();
      const mine = list.find(d => d.name === DB_NAME);
      if (mine && mine.version) return Number(mine.version) || 0;
    }
  } catch {}
  return 0;
}

const OPEN_TIMEOUT_MS = 8000;

function openWith(version){
  return new Promise((resolve, reject) => {
    const req = version ? indexedDB.open(DB_NAME, version) : indexedDB.open(DB_NAME);
    let settled = false;
    // لو تبويب تاني ماسك القاعدة ومنع رفع النسخة، مانسيبش التطبيق معلّق للأبد
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      try { req.result && req.result.close && req.result.close(); } catch {}
      reject(new Error('DB_OPEN_TIMEOUT'));
    }, OPEN_TIMEOUT_MS);
    const done = fn => v => { if (settled) return; settled = true; clearTimeout(timer); fn(v); };
    req.onblocked = () => {
      // بلّغ المستخدم فورًا بدل ما الكتابة تفضل معلّقة من غير ما يعرف
      try { window.dispatchEvent(new CustomEvent('rased-db-blocked')); } catch {}
    };
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('settings')) db.createObjectStore('settings', { keyPath: 'k' });
      if (!db.objectStoreNames.contains('classes')) db.createObjectStore('classes', { keyPath: 'id' });
      if (!db.objectStoreNames.contains('students')) {
        const s = db.createObjectStore('students', { keyPath: 'id' });
        s.createIndex('classId', 'classId');
      }
      if (!db.objectStoreNames.contains('assessments')) {
        const s = db.createObjectStore('assessments', { keyPath: 'id' });
        s.createIndex('classId', 'classId');
      }
      if (!db.objectStoreNames.contains('grades')) {
        const s = db.createObjectStore('grades', { keyPath: 'id' });
        s.createIndex('aid', 'aid');
        s.createIndex('sid', 'sid');
      }
      if (!db.objectStoreNames.contains('attendance')) {
        const s = db.createObjectStore('attendance', { keyPath: 'id' });
        s.createIndex('classId', 'classId');
      }
      if (!db.objectStoreNames.contains('log')) {
        const s = db.createObjectStore('log', { keyPath: 'id' });
        s.createIndex('type', 'type');
      }
      if (!db.objectStoreNames.contains('notes')) {
        const s = db.createObjectStore('notes', { keyPath: 'id' });
        s.createIndex('classId', 'classId');
        s.createIndex('studentId', 'studentId');
      }
      if (!db.objectStoreNames.contains('codes')) db.createObjectStore('codes', { keyPath: 'old' });
      if (!db.objectStoreNames.contains('archives')) db.createObjectStore('archives', { keyPath: 'id' });
    };
    req.onsuccess = done(() => {
      const dbh = req.result;
      // أي تبويب تاني يفتح نسخة أعلى: نقفل الاتصال هنا عشان مانمنعوش
      dbh.onversionchange = () => { try { dbh.close(); } catch {} dbPromise = null; };
      resolve(dbh);
    });
    req.onerror = done(() => reject(req.error));
  });
}

function openDB(){
  if (dbPromise) return dbPromise;
  dbPromise = (async () => {
    const existing = await currentVersion();
    const want = Math.max(DB_VERSION, existing || 0);
    let db;
    try {
      db = await openWith(want);
    } catch (err) {
      // أي تعارض نسخ: نفتح بالنسخة الموجودة نفسها بدل ما نقفل التطبيق
      db = await openWith(0);
    }
    // لو فيه مخزن ناقص (جهاز جاي من نسخة أقدم/أحدث)، نرفع النسخة درجة واحدة ونضيفه
    const missing = STORES.filter(n => !db.objectStoreNames.contains(n));
    if (missing.length){
      const next = db.version + 1;
      db.close();
      db = await openWith(next);
    }
    return db;
  })();
  return dbPromise;
}

function tx(store, mode = 'readonly'){
  return openDB().then(db => db.transaction(store, mode).objectStore(store));
}

function wrap(request){
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export const db = {
  async all(store){ return wrap((await tx(store)).getAll()); },
  async get(store, key){ return wrap((await tx(store)).get(key)); },
  async put(store, value){ return wrap((await tx(store, 'readwrite')).put(value)); },
  /** كتابة متحقَّقة: بترجع بعد ما تتأكد إن الصف موجود فعلًا في القاعدة */
  async putVerified(store, value){
    await this.put(store, value);
    const back = await this.get(store, value.id);
    if (!back) throw new Error('WRITE_NOT_PERSISTED');
    return back;
  },
  async del(store, key){ return wrap((await tx(store, 'readwrite')).delete(key)); },
  async clear(store){ return wrap((await tx(store, 'readwrite')).clear()); },
  async byIndex(store, index, value){
    return wrap((await tx(store)).index(index).getAll(value));
  },
  async countByIndex(store, index, value){
    return wrap((await tx(store)).index(index).count(value));
  },
  async bulkPut(store, items){
    if (!items.length) return;
    const dbh = await openDB();
    return new Promise((resolve, reject) => {
      const t = dbh.transaction(store, 'readwrite');
      const s = t.objectStore(store);
      items.forEach(it => s.put(it));
      t.oncomplete = () => resolve(true);
      t.onerror = () => reject(t.error);
    });
  },
  async bulkDelete(store, keys){
    if (!keys.length) return;
    const dbh = await openDB();
    return new Promise((resolve, reject) => {
      const t = dbh.transaction(store, 'readwrite');
      const s = t.objectStore(store);
      keys.forEach(k => s.delete(k));
      t.oncomplete = () => resolve(true);
      t.onerror = () => reject(t.error);
    });
  }
};

// ---------- إعدادات التطبيق ----------
export const DEFAULT_SETTINGS = {
  k: 'app',
  teacher: '', phone: '', school: '', administration: '', directorate: '',
  subject: '', subjectCode: '', stage: 'ابتدائي', year: '2026/2027', term: 'الترم الأول',
  passGrade: 50,
  weights: { on: false, coursework: 60, exam: 40 },
  theme: 'auto',
  uiTheme: 'paper',      // شكل الشاشة: paper | notebook | classic
  uiFont: 'cairo',       // الخط: cairo | tajawal | system
  uiSize: 'm',           // الحجم: s | m | l | xl
  onboarded: false,
  lastBackupAt: '',
  weeklyReminder: true,
  backupMode: 'remind',
  createdAt: ''
};

export async function getSettings(){
  const s = await db.get('settings', 'app');
  return { ...DEFAULT_SETTINGS, ...(s || {}) };
}

export async function saveSettings(patch){
  const cur = await getSettings();
  const next = { ...cur, ...patch, k: 'app' };
  await db.put('settings', next);
  return next;
}

export async function hasData(){
  const [c, s] = await Promise.all([db.all('classes'), db.all('students')]);
  return c.length > 0 || s.length > 0;
}

export async function wipeAll(){
  for (const store of ['classes', 'students', 'assessments', 'grades', 'attendance', 'notes']) {
    await db.clear(store);
  }
}

export async function exportAll(){
  const [settings, classes, students, assessments, grades, attendance, notes] = await Promise.all([
    getSettings(), db.all('classes'), db.all('students'), db.all('assessments'), db.all('grades'), db.all('attendance'), db.all('notes')
  ]);
  return { app: 'rased', version: 3, exportedAt: new Date().toISOString(), settings, classes, students, assessments, grades, attendance, notes };
}

export async function importAll(data, { replace = true } = {}){
  if (!data || data.app !== 'rased') throw new Error('الملف مش نسخة احتياطية من رصد');
  if (replace) await wipeAll();
  const { settings, classes = [], students = [], assessments = [], grades = [], attendance = [], notes = [] } = data;
  if (settings) {
    const { k, ...rest } = settings;
    await saveSettings(rest);
  }
  await db.bulkPut('classes', classes);
  await db.bulkPut('students', students);
  await db.bulkPut('assessments', assessments);
  await db.bulkPut('grades', grades);
  await db.bulkPut('attendance', attendance);
  if (notes.length) await db.bulkPut('notes', notes);
  return { classes: classes.length, students: students.length, grades: grades.length };
}
