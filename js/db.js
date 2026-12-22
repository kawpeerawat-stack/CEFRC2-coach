// IndexedDB wrapper พร้อม migration แบบมีเวอร์ชัน
// เพิ่ม migration ใหม่: ต่อท้ายอาร์เรย์ MIGRATIONS เท่านั้น ห้ามแก้ของเดิม (DB_VERSION = จำนวน migration)
import { stampOf, SYNC_SETTINGS, TOMB_KEY } from './sync-engine.js';
const DB_NAME = 'c2-coach';

const MIGRATIONS = [
  // v1 — โครงสร้างเริ่มต้น
  (db) => {
    db.createObjectStore('settings', { keyPath: 'key' });
    db.createObjectStore('sessions', { keyPath: 'id' }).createIndex('date', 'date');
    const sub = db.createObjectStore('submissions', { keyPath: 'id' });
    sub.createIndex('module', 'module');
    sub.createIndex('taskId', 'taskId');
    db.createObjectStore('vault', { keyPath: 'id' }).createIndex('due', 'due');
    db.createObjectStore('errors', { keyPath: 'id' }).createIndex('category', 'category');
    db.createObjectStore('cando', { keyPath: 'id' });
    db.createObjectStore('checkpoints', { keyPath: 'id' }).createIndex('date', 'date');
    db.createObjectStore('attempts', { keyPath: 'id' }).createIndex('module', 'module');
  },
  // v2 — ประโยคฝึกพูด/พิมพ์ตามจนผ่าน (โมดูล drill)
  (db) => {
    db.createObjectStore('drills', { keyPath: 'id' }).createIndex('due', 'due');
  },
  // v3 — ประวัติการฝึก Frame Lab (โมดูล frames)
  (db) => {
    db.createObjectStore('framelog', { keyPath: 'id' }).createIndex('at', 'at');
  },
  // v4 — คำที่ออกเสียงยาก (โมดูล pron) ตารางทบทวนแบบ SM-2
  (db) => {
    db.createObjectStore('pronwords', { keyPath: 'id' }).createIndex('due', 'due');
  },
  // v5 — บันทึกการฝึกกลวิธีเขียนระดับ C1 (โมดูล c1): ยกระดับย่อหน้า / ลองเอง / ฝึกกับเรื่องใหม่ / ตรวจพบว่าใช้เอง
  (db) => {
    db.createObjectStore('c1log', { keyPath: 'id' }).createIndex('kind', 'kind');
  },
  // v6 — ตัวอย่าง: (db, tx) => { tx.objectStore('vault').createIndex('level', 'level'); },
];

export const DB_VERSION = MIGRATIONS.length;
export const STORES = ['settings', 'sessions', 'submissions', 'vault', 'errors', 'cando', 'checkpoints', 'attempts', 'drills', 'framelog', 'pronwords', 'c1log'];

let dbPromise;
export function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (!('indexedDB' in globalThis)) return reject(new Error('เบราว์เซอร์นี้ไม่รองรับ IndexedDB'));
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      for (let v = e.oldVersion; v < DB_VERSION; v++) MIGRATIONS[v](req.result, req.transaction);
    };
    req.onsuccess = () => {
      const db = req.result;
      db.onversionchange = () => db.close();
      resolve(db);
    };
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error('ฐานข้อมูลถูกเปิดค้างในแท็บอื่น กรุณาปิดแท็บอื่นแล้วลองใหม่'));
  });
  return dbPromise;
}

async function run(stores, mode, fn) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(stores, mode);
    let out;
    try { out = fn(tx); } catch (err) { reject(err); return; }
    tx.oncomplete = () => resolve(out instanceof IDBRequest ? out.result : out);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('transaction aborted'));
  });
}

const nowISO = () => new Date().toISOString();
const PROGRESS = new Set(['attempts', 'c1log', 'submissions']);   // ข้อมูลที่ใช้ตัดสินว่าวันนี้ผ่านทักษะไหนแล้ว
/** แจ้งระบบซิงก์ว่ามีข้อมูลเปลี่ยน (ไม่ทำอะไรถ้าไม่ได้เปิดซิงก์) */
const dirty = () => { try { globalThis.dispatchEvent?.(new Event('c2:dirty')); } catch { /* ไม่มี window (ตอนทดสอบ) */ } };
/** ประทับเวลาแก้ไขล่าสุด (_u) ให้ทุกแถวที่เขียน — ใช้ตัดสินว่าฉบับไหนใหม่กว่าตอนซิงก์ข้ามเครื่อง */
const stamp = (store, v) => { if (store !== 'settings' && v && typeof v === 'object') v._u = nowISO(); return v; };
const syncRelevant = (store, v) => store !== 'settings' || SYNC_SETTINGS.includes(v?.key);

export const getAll = (store) => run(store, 'readonly', (tx) => tx.objectStore(store).getAll());
export const get = (store, key) => run(store, 'readonly', (tx) => tx.objectStore(store).get(key));
export const put = async (store, value) => {
  stamp(store, value);
  const out = await run(store, 'readwrite', (tx) => { tx.objectStore(store).put(value); return value; });
  if (syncRelevant(store, value)) dirty();
  if (PROGRESS.has(store)) { try { globalThis.dispatchEvent?.(new Event('c2:progress')); } catch { /* ตอนทดสอบ */ } }
  return out;
};
/** ลบแถว และจดว่าลบเมื่อไร (tombstone) เพื่อให้เครื่องอื่นลบตามตอนซิงก์ */
export const del = async (store, key) => {
  await run(store === 'settings' ? [store] : [store, 'settings'], 'readwrite', (tx) => {
    tx.objectStore(store).delete(key);
    if (store === 'settings') return;
    const os = tx.objectStore('settings');
    const rq = os.get(TOMB_KEY);
    rq.onsuccess = () => {
      const tombs = rq.result?.value || {};
      if (!tombs[store]) tombs[store] = {};
      tombs[store][key] = nowISO();
      os.put({ key: TOMB_KEY, value: tombs });
    };
  });
  if (store !== 'settings') dirty();
};
export const bulkPut = async (store, values) => {
  values.forEach((v) => stamp(store, v));
  await run(store, 'readwrite', (tx) => { const os = tx.objectStore(store); values.forEach((v) => os.put(v)); });
  if (values.length && syncRelevant(store, values[0])) dirty();
};

/**
 * เขียนผลการซิงก์ลงเครื่องแบบไม่ประทับเวลาใหม่ และไม่ปลุกระบบซิงก์ซ้ำ
 * ถ้าผู้ใช้เพิ่งแก้แถวนั้นระหว่างซิงก์ (เวลาใหม่กว่า) จะข้าม ไม่ทับ — รอบหน้าค่อยผสานอีกครั้ง
 * changes = { stores: { [store]: { put: row[], del: {id, upTo}[] } }, settings: row[], tombstones: { [store]: { id: ts } } }
 */
export const applySync = (changes) => run(['settings', ...STORES.filter((n) => n !== 'settings')], 'readwrite', (tx) => {
  for (const [store, c] of Object.entries(changes.stores || {})) {
    const os = tx.objectStore(store);
    for (const row of c.put || []) {
      const rq = os.get(row.id);
      rq.onsuccess = () => { if (!rq.result || stampOf(rq.result) <= stampOf(row)) os.put(row); };
    }
    for (const { id, upTo } of c.del || []) {
      const rq = os.get(id);
      rq.onsuccess = () => { if (rq.result && stampOf(rq.result) <= upTo) os.delete(id); };
    }
  }
  const so = tx.objectStore('settings');
  for (const row of changes.settings || []) {
    const rq = so.get(row.key);
    rq.onsuccess = () => { if (!rq.result || stampOf(rq.result) <= stampOf(row)) so.put(row); };
  }
  if (changes.tombstones) {
    const rq = so.get(TOMB_KEY);
    rq.onsuccess = () => {
      const cur = rq.result?.value || {};
      for (const [store, m] of Object.entries(changes.tombstones)) {
        if (!cur[store]) cur[store] = {};
        for (const [id, ts] of Object.entries(m)) if (!cur[store][id] || ts > cur[store][id]) cur[store][id] = ts;
      }
      so.put({ key: TOMB_KEY, value: cur });
    };
  }
});

/** แทนที่ข้อมูลทุก store ใน transaction เดียว (ใช้ตอน import / ล้างข้อมูล) */
export const replaceAll = (data) => run(STORES, 'readwrite', (tx) => {
  for (const name of STORES) {
    const os = tx.objectStore(name);
    os.clear();
    for (const row of data[name] || []) os.put(row);
  }
});

export async function getSetting(key, fallback) {
  const row = await get('settings', key);
  return row === undefined ? fallback : row.value;
}
/** auto=true: ค่าที่แอปตั้งให้เอง (ไม่ใช่ผู้ใช้ตั้ง) — ไม่ประทับเวลา เพื่อให้ค่าที่ผู้ใช้ตั้งไว้ในอีกเครื่องชนะเสมอ */
export const setSetting = (key, value, { auto = false } = {}) => put('settings', auto ? { key, value } : { key, value, _u: nowISO() });
