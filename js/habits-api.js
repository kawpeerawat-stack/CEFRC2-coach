// ไวยากรณ์ของฉัน (v22): ส่วนที่แตะฐานข้อมูล — จุดเน้นประจำสัปดาห์ และเก็บข้อผิดจากผลตรวจเข้าคลัง
import { getAll, get, put, del, getSetting, setSetting } from './db.js';
import { addError } from './vault-api.js';
import { todayISO, addDays, toISO } from './dates.js';
import { findHabit, HABIT_CATEGORY } from './data/habits.js';
import { pickFocus, weekOf, sentenceOf, redoStart, isolate, around, tidy, MAX_CLAUSE } from './habits-engine.js';
import { keepFromTalk, oldTalkErrors } from './review-engine.js';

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

/**
 * เก็บข้อผิดจากผลตรวจจริงเข้าคลัง พร้อมประโยค (แก้จุดอื่นให้แล้ว เหลือจุดผิดเดียว) และตารางแก้ใหม่
 * skill 'speak' = เก็บเฉพาะไวยากรณ์และการเลือกคำ (ตัวสะกดเป็นของเครื่องถอดเสียง) ไม่เกิน 4 จุดต่อครั้ง
 * @returns {{ id, i }[]} id ในคลัง และลำดับใน errors
 */
export async function storeErrors(errors, text, sourceId = null, { skill = 'write' } = {}) {
  const pick = skill === 'speak' ? keepFromTalk(errors) : errors.map((e, i) => (e.type ? i : -1)).filter((i) => i >= 0); const out = [];
  for (const i of pick) {
    const e = errors[i]; let base = e.clause || sentenceOf(text, e.span);
    if (base.split(/\s+/).length > MAX_CLAUSE) base = around(base, e.span);
    const iso = isolate(base, e, errors); const line = skill === 'speak' ? tidy : (x) => x;
    const { entry } = await addError({ category: HABIT_CATEGORY[e.type] || 'other', wrong: e.span, correct: e.fix || '(ตัดออก)', note: e.why || '', sourceId },
      { habit: e.type, skill, sentence: line(iso.sentence), fix: e.fix, fixed: line(iso.fixed), ...(e.th ? { th: e.th } : {}), ...(e.twin ? { twin: e.twin } : {}), ...redoStart(e.type, todayISO()) });
    out.push({ id: entry.id, i });
  }
  return out;
}
/** "เครื่องฟังผิด ไม่ต้องเก็บ": ถอนข้อผิดออกจากคลัง (เคยผิดมาก่อนแล้ว = ลดจำนวนครั้ง) */
export async function dropError(id) {
  const e = await get('errors', id); if (!e) return;
  if ((e.count || 1) > 1) await put('errors', { ...e, count: e.count - 1 }); else await del('errors', id);
}

const OLD_DAYS = 14; const OLD_MAX = 9;
/** ผลตรวจบทพูดก่อน v25 ที่ไม่เคยเก็บ (14 วันล่าสุด รวมไม่เกิน 9 ข้อ) · id คงที่ ทำซ้ำสองเครื่องไม่เกิดข้อซ้ำ */
export async function importOldTalks(today = todayISO()) {
  const from = addDays(today, -OLD_DAYS); const day = (r) => toISO(new Date(r.createdAt));
  const rows = (await getAll('c1log')).filter((r) => r.kind === 'lesson' && r.track === 'speak' && r.step === 'talk' && r.check && !r.check.isMock && !r.check.kept && (r.check.items || []).length && day(r) >= from)
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  let n = 0;
  for (const r of rows) {
    const list = n < OLD_MAX ? oldTalkErrors(r.check.items, r.text).slice(0, OLD_MAX - n) : []; const kept = []; const next = addDays(day(r), 1);
    for (const [k, e] of list.entries()) {
      const id = `talk:${r.id}:${k}`;
      if (!(await get('errors', id))) await put('errors', { id, category: HABIT_CATEGORY[e.type] || 'other', wrong: e.span, correct: e.fix || '(ตัดออก)', note: e.why, count: 1, resolved: false, sourceId: r.id, lastSeen: day(r), createdAt: r.createdAt,
        habit: e.type, skill: 'speak', sentence: e.sentence, fix: e.fix, fixed: e.fixed, box: 0, due: next > today ? next : today });
      kept.push({ id, i: -1, span: e.span, fix: e.fix, type: e.type }); n += 1;
    }
    r.check.kept = kept; await put('c1log', r);
  }
  return n;
}
