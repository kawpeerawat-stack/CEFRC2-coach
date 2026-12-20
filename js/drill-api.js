// เพิ่มประโยคเข้าชุดฝึก "พูด/พิมพ์ตามจนผ่าน" (ใช้จากโมดูล drill, ประโยคของฉัน และ Speaking Studio)
import { getAll, put, del } from './db.js';
import { uid } from './ui.js';
import { todayISO } from './dates.js';
import { newDrill, tokenize } from './drill-engine.js';

const keyOf = (text) => tokenize(text).join(' ');

/**
 * เพิ่มหลายประโยค ข้ามประโยคที่ซ้ำ (เทียบหลังตัดเครื่องหมาย/ตัวพิมพ์/คำย่อ) และประโยคสั้นเกินหรือยาวเกินไป
 * items: [{ text, original?, thai?, cue?, watch?, source? }]
 * @returns {{ added: number, duplicate: number, rejected: number, drills: object[] }}
 */
export async function addDrills(items, defaults = {}) {
  const existing = new Set((await getAll('drills')).map((d) => keyOf(d.text)));
  const today = todayISO();
  let duplicate = 0; let rejected = 0;
  const drills = [];
  for (const it of items || []) {
    const text = String(it?.text || '').trim();
    const k = keyOf(text);
    const words = tokenize(text).length;
    if (words < 3 || words > 40) { rejected += 1; continue; }
    if (existing.has(k)) { duplicate += 1; continue; }
    existing.add(k);
    const d = newDrill({ id: uid(), ...defaults, ...it, text }, today);
    await put('drills', d);
    drills.push(d);
  }
  return { added: drills.length, duplicate, rejected, drills };
}

export const allDrills = () => getAll('drills');
export const saveDrill = (d) => put('drills', d);
export const removeDrill = (id) => del('drills', id);
