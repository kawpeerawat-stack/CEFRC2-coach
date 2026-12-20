// สำรอง/กู้คืนข้อมูลทั้งหมดเป็น JSON ไฟล์เดียว
import { STORES, DB_VERSION, getAll, get, replaceAll, setSetting } from './db.js';
import { download } from './ui.js';
import { todayISO } from './dates.js';
import { DEVICE_KEYS } from './sync-engine.js';

const APP = 'c2-coach';
const FORMAT = 1;

export async function exportData() {
  const stores = {};
  for (const name of STORES) stores[name] = await getAll(name);
  // ไม่ส่งออกค่าที่ผูกกับเครื่อง (API key, token ซิงก์ ฯลฯ) เพื่อความปลอดภัย
  stores.settings = stores.settings.filter((r) => !DEVICE_KEYS.includes(r.key));
  return { app: APP, format: FORMAT, dbVersion: DB_VERSION, exportedAt: new Date().toISOString(), stores };
}

export async function downloadBackup() {
  await setSetting('lastBackupAt', new Date().toISOString());
  const data = await exportData();
  download(`c2-coach-backup-${todayISO()}.json`, JSON.stringify(data, null, 2));
  return data;
}

export function validateBackup(obj) {
  if (!obj || obj.app !== APP || typeof obj.stores !== 'object') throw new Error('ไฟล์นี้ไม่ใช่ไฟล์สำรองของ C2 Coach');
  if (obj.format > FORMAT || obj.dbVersion > DB_VERSION) throw new Error('ไฟล์สำรองมาจากแอปเวอร์ชันใหม่กว่า กรุณาอัปเดตแอปก่อน');
  for (const name of Object.keys(obj.stores)) {
    if (!Array.isArray(obj.stores[name])) throw new Error(`ข้อมูลส่วน "${name}" ผิดรูปแบบ`);
  }
  return true;
}

/** แทนที่ข้อมูลทั้งหมดด้วยไฟล์สำรอง (คง API key / ค่าซิงก์ของเครื่องนี้ไว้) */
export async function importData(obj) {
  validateBackup(obj);
  const keep = [];
  for (const k of DEVICE_KEYS) { const row = await get('settings', k); if (row) keep.push(row); }
  const data = {};
  for (const name of STORES) data[name] = obj.stores[name] || [];
  data.settings = data.settings.filter((r) => !DEVICE_KEYS.includes(r.key)).concat(keep);
  // ถือว่าข้อมูลในไฟล์คือฉบับที่ผู้ใช้ต้องการ: ประทับเวลาใหม่ เพื่อให้ชนะฉบับเก่าที่ค้างในที่เก็บซิงก์
  const now = new Date().toISOString();
  for (const name of STORES) if (name !== 'settings') for (const row of data[name]) row._u = now;
  await replaceAll(data);
  const counts = Object.fromEntries(STORES.map((n) => [n, data[n].length]));
  window.dispatchEvent(new Event('c2:config'));
  window.dispatchEvent(new Event('c2:dirty'));
  return counts;
}

export async function wipeAll() {
  await replaceAll({});
  window.dispatchEvent(new Event('c2:config'));
}
