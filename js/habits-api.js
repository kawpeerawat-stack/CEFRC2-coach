// ไวยากรณ์ของฉัน (v22): ส่วนที่แตะฐานข้อมูล — จุดเน้นประจำสัปดาห์ และเก็บข้อผิดจากผลตรวจเข้าคลัง
import { getAll, get, put, del, getSetting, setSetting } from './db.js';
import { addError } from './vault-api.js';
import { todayISO, addDays, toISO } from './dates.js';
import { findHabit, HABIT_CATEGORY } from './data/habits.js';
import { pickFocus, weekOf, sentenceOf, redoStart, isolate, around, tidy, fitItem, holds, MAX_CLAUSE, REDO_DAYS } from './habits-engine.js';
import { keepFromTalk, oldTalkErrors, loopFields, MAX_PER_TALK } from './review-engine.js';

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
    const fit = fitItem({ sentence: line(iso.sentence), fixed: line(iso.fixed), wrong: e.span, fix: e.fix });      // v29: ไม่เกิน 15 คำต่อข้อ
    const { entry } = await addError({ category: HABIT_CATEGORY[e.type] || 'other', wrong: e.span, correct: e.fix || '(ตัดออก)', note: e.why || '', sourceId },
      { habit: e.type, skill, sentence: fit.sentence, fix: e.fix, fixed: fit.fixed, parked: !!fit.parked, ...(e.th ? { th: e.th } : {}), ...(e.twin ? { twin: e.twin } : {}), ...redoStart(e.type, todayISO()) });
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

/**
 * ข้อฝึกที่ทำพลาด → กลับมาให้ทำใหม่ (v28) · id คงที่ต่อข้อ พลาดซ้ำ = นับเพิ่ม ไม่เกิดข้อซ้ำ
 * @param o { ex, habit, prompt, answer, right, why, skill, self } self = แก้จนถูกเองได้ → เริ่มรอบ 2 (อีก 3 วัน) · ดูเฉลย = พรุ่งนี้
 */
export async function storeExercise({ ex, habit = 'phrase', prompt, answer = '', right, why = '', skill = 'write', self = false }) {
  const today = todayISO(); const id = ['ex', ex.src, ex.lesson, ex.step, ex.i].filter((x) => x !== undefined && x !== '').join(':'); const old = await get('errors', id);
  const box = self ? 1 : 0;
  await put('errors', { createdAt: new Date().toISOString(), sourceId: null, ...(old || {}), id, category: HABIT_CATEGORY[habit] || 'other', wrong: String(answer || prompt).trim().slice(0, 400) || '-', correct: right, note: why, count: (old?.count || 0) + 1,
    resolved: false, lastSeen: today, habit, skill, sentence: prompt || right, fixed: right, ex, box, due: addDays(today, REDO_DAYS[box]), again: false, fails: old?.fails || 0 });
}

/** ข้อผิดจากผลตรวจเต็มรูปแบบ (เขียน/พูด) → เก็บและวนซ้ำอัตโนมัติ · คืนจำนวนที่วนได้ */
export async function storeRated(errors, text, sourceId, skill) {
  let n = 0; const today = todayISO();
  for (const e of (errors || []).filter((x) => x.category !== 'stress')) {
    if (skill === 'speak' && n >= MAX_PER_TALK) break;
    const f = loopFields(e, text); if (!f) continue;
    await addError({ ...e, sourceId }, { ...f, skill, ...redoStart(f.habit, today) }); n += 1;
  }
  return n;
}

const ADOPT_PER_DAY = 3; const ADOPT_MAX = 30;
/** ข้อที่เคยเก็บลงคลังแต่ไม่มีประโยคให้แก้ใหม่ (ผลตรวจเก่า ประโยคของฉัน เก็บเอง) → เข้าคิว วันละ 3 ข้อ ใหม่สุดก่อน */
export async function adoptErrors(today = todayISO()) {
  const all = await getAll('errors'); const loose = all.filter((e) => !e.resolved && !e.sentence && !e.ex).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))); if (!loose.length) return 0;
  const subs = new Map((await getAll('submissions')).map((s) => [s.id, s])); let n = 0;
  for (const e of loose) {
    if (n >= ADOPT_MAX) break; const sub = e.sourceId && subs.get(e.sourceId);
    if (e.sourceId && !sub) continue;                       // จากข้อสอบไวยากรณ์/อ่าน มีรอบทบทวนของตัวเอง ไม่ใช่งานเขียนหรือพูด
    const f = loopFields(e, sub?.text || ''); if (!f) continue;
    await put('errors', { ...e, ...f, skill: sub?.module === 'speaking' ? 'speak' : 'write', box: 0, due: addDays(today, Math.floor(n / ADOPT_PER_DAY)) }); n += 1;
  }
  return n;
}

/**
 * จัดคิวทบทวน (v29): ประโยคเกิน 15 คำตัดเหลือท่อนที่มีจุดผิด · ตัดไม่ได้ หรือไม่แน่ใจว่าเป็นข้อผิดจริง = พักไว้ ไม่ลบ
 *  ไม่แน่ใจ = ข้อที่เดามาจากผลตรวจบทพูดเก่า (talk:…) ชนิด "แปลตรงจากไทย" และคำที่ว่าผิดมาจากเครื่องถอดเสียง ผู้เรียนไม่ได้พิมพ์เอง
 * ทำซ้ำได้ไม่เปลี่ยนผล สองเครื่องจึงได้คิวเดียวกัน
 */
export async function cleanQueue() {
  const all = (await getAll('errors')).filter((e) => !e.resolved && !e.parked && e.sentence && !e.ex); let rows = null; let n = 0;
  for (const e of all) {
    let next = fitItem(e);
    if (!next.parked && e.habit === 'phrase' && String(e.id).startsWith('talk:')) { rows ||= new Map((await getAll('c1log')).map((r) => [r.id, r])); const asr = rows.get(e.sourceId)?.asr; if (asr && holds(asr, e.wrong)) next = { ...next, parked: true }; }
    if (next !== e) { await put('errors', next); n += 1; }
  }
  return n;
}
/** เตรียมคิวก่อนเปิดด่านหรือหน้าแก้ประโยค */
export async function readyQueue(today = todayISO()) { await importOldTalks(today); await adoptErrors(today); return cleanQueue(); }
