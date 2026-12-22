// รายการชื่อเฉพาะไทยที่ผู้ใช้เพิ่มเอง (v18) — เก็บในค่าตั้ง thaiNames ซิงก์ข้ามเครื่อง
import { getSetting, setSetting } from './db.js';
import { tokenize } from './drill-engine.js';

export const MAX_NAMES = 200;
const keyOf = (s) => tokenize(s).join(' ');

export async function loadNames() {
  const v = await getSetting('thaiNames', []);
  return Array.isArray(v) ? v.filter((x) => typeof x === 'string' && x.trim()) : [];
}

/** เพิ่มชื่อ (ข้ามที่ซ้ำ/ยาวเกิน 5 คำ) คืนรายการล่าสุด */
export async function addNames(list) {
  const cur = await loadNames();
  const have = new Set(cur.map(keyOf));
  const out = [...cur];
  for (const raw of list) {
    const name = String(raw || '').trim().replace(/\s+/g, ' ').slice(0, 60);
    const k = keyOf(name);
    if (!k || k.split(' ').length > 5 || have.has(k) || out.length >= MAX_NAMES) continue;
    have.add(k); out.push(name);
  }
  if (out.length !== cur.length) await setSetting('thaiNames', out);
  return out;
}

export async function removeName(name) {
  const out = (await loadNames()).filter((n) => n !== name);
  await setSetting('thaiNames', out);
  return out;
}
