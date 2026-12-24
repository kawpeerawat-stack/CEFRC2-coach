// ไวยากรณ์ของฉัน (v22): ส่วนที่แตะฐานข้อมูล — จุดเน้นประจำสัปดาห์ และเก็บข้อผิดจากผลตรวจเข้าคลัง
import { getAll, getSetting, setSetting } from './db.js';
import { addError } from './vault-api.js';
import { todayISO } from './dates.js';
import { findHabit, HABIT_CATEGORY } from './data/habits.js';
import { pickFocus, weekOf, sentenceOf, applyFix, redoStart } from './habits-engine.js';

export const loadWriting = async () => ({ submissions: await getAll('submissions'), c1log: await getAll('c1log') });

/** จุดเน้นของสัปดาห์นี้ (คงเดิมทั้งสัปดาห์ เลือกใหม่ทุกวันจันทร์) → { week, ids, from: 'work' | 'default' | 'manual' } */
export async function currentFocus(data) {
  const today = todayISO(); const week = weekOf(today);
  const saved = await getSetting('habitFocus', null);
  const valid = saved?.week === week && Array.isArray(saved.ids) && saved.ids.length && saved.ids.every(findHabit);
  if (valid && saved.from !== 'default') return saved;
  // ค่าเริ่มต้น: เปลี่ยนเป็นข้อมูลจริงได้ทันทีที่มีงานเขียนพอ
  const next = { week, ...pickFocus(data || await loadWriting(), today) };
  if (!valid || next.from !== 'default') await setSetting('habitFocus', next, { auto: true });
  return next;
}
export const setFocus = (ids) => setSetting('habitFocus', { week: weekOf(todayISO()), ids: ids.slice(0, 2), from: 'manual' });

/** เก็บข้อผิดจากผลตรวจจริงเข้าคลัง พร้อมประโยคเต็มและตารางแก้ใหม่ */
export async function storeErrors(errors, text, sourceId = null) {
  let n = 0;
  for (const e of errors) {
    if (!e.type) continue;
    const sentence = sentenceOf(text, e.span);
    await addError({ category: HABIT_CATEGORY[e.type] || 'other', wrong: e.span, correct: e.fix || '(ตัดออก)', note: e.why || '', sourceId },
      { habit: e.type, sentence, fix: e.fix, fixed: applyFix(sentence, e.span, e.fix), ...redoStart(e.type, todayISO()) });
    n += 1;
  }
  return n;
}
