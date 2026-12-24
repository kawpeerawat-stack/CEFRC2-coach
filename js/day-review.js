// ประเมินรายวัน (v20) — ฟังก์ชันล้วน: สรุปหลักฐานของวันเป็นภาษาไทย (ในเครื่อง) + เตรียมข้อมูล/กรองผลของ Claude
import { TAG_FIX, LISTEN_STEPS, READ_STEPS, WRITE_STEPS } from './data/daily.js';
import { SPEAK_STEPS } from './data/lessons-speak.js';
import { PHRASE_STEPS, findPhraseLesson } from './data/phrases.js';

const uniq = (a) => [...new Set(a)];
const name = (steps, k) => steps.find((s) => s.key === k)?.th || k;
export const VERDICT = { pass: ['ผ่าน', 'good'], repaired: ['ผ่านหลังซ่อม', 'good'], part: ['ยังไม่ครบ', 'warn'], none: ['ยังไม่ได้ทำ', 'bad'] };

/** คำตัดสินของทักษะหนึ่ง */
export function verdictOf(s, hasWork) {
  if (s.passed) return s.steps.length && s.steps.every((x) => x.retry) ? 'repaired' : 'pass';
  return s.got || hasWork ? 'part' : 'none';
}

/** สรุปหลักฐานหนึ่งทักษะ → { facts:string[], misses:string[], fixes:string[] } (ไม่ใช้ AI) */
export function summarize(id, ev) {
  const facts = []; const misses = []; const fixes = [];
  if (id === 'listen' || id === 'read') {
    const steps = id === 'listen' ? LISTEN_STEPS : READ_STEPS;
    for (const q of ev.quiz) {
      facts.push(`${name(steps, 'quiz')} “${q.title}”${q.attempt > 1 ? ` (ทำครั้งที่ ${q.attempt})` : ''}: ${q.score}/${q.total}`);
      if (q.attempt === 1) q.wrong.forEach((w) => { misses.push(w.stem); if (TAG_FIX[w.tag]) fixes.push(TAG_FIX[w.tag]); });
    }
    for (const p of ev.path) {
      facts.push(`${name(steps, p.step)}: ${p.score}/${p.total}`);
      if (p.misses.length) { misses.push(...p.misses); fixes.push(p.step === 'dictation' ? 'คำที่ฟังไม่ออก: กดฟังประโยคนั้นช้า ๆ แล้วเขียนใหม่ สังเกตเสียงที่หายไปเมื่อพูดต่อกัน' : p.step === 'shadow' ? 'คำที่เครื่องฟังไม่ออก: ฝึกต่อในห้องออกเสียง เน้นเสียงท้ายคำ' : 'คำศัพท์ที่พลาด: ส่งเข้าคลังแล้วทวนพรุ่งนี้'); }
    }
  }
  if (id === 'speak') {
    const by = {};
    ev.lesson.forEach((r) => { by[r.step] = (by[r.step] || 0) + 1; });
    for (const r of ev.lesson.filter((x) => x.step === 'words')) facts.push(`${name(SPEAK_STEPS, 'words')}: ถูกตั้งแต่ครั้งแรก ${r.score}/${r.total}`);
    for (const k of ['repeat', 'own', 'short', 'build']) if (by[k]) facts.push(`${name(SPEAK_STEPS, k)}: ผ่าน ${uniq(ev.lesson.filter((r) => r.step === k).map((r) => r.lessonId + r.item)).length} ข้อ`);
    const talks = ev.lesson.filter((r) => r.step === 'talk');
    talks.forEach((r) => {
      facts.push(`${name(SPEAK_STEPS, 'talk')}: ${r.words} คำ ใช้วลีของบท ${(r.chunks || []).length}`);
      if (r.check && !r.check.isMock) (r.check.items || []).slice(0, 2).forEach((i) => { misses.push(`${i.original} → ${i.natural}`); if (i.thai) fixes.push(i.thai); });
    });
    if (talks.some((r) => !r.check)) fixes.push('พูดจับเวลาแล้วแต่ยังไม่ได้กดตรวจ กด "ตรวจและยกระดับ (AI)" เพื่อดูจุดที่ผิด');
    ev.studio.forEach((s) => facts.push(`พูดเต็มรูปแบบ “${s.title || s.taskId}”${s.result?.total != null ? `: ${s.result.total}/100` : ' (ยังไม่ตรวจ)'}`));
  }
  if (id === 'write') {
    ev.lesson.forEach((r) => {
      facts.push(r.step === 'task' ? `${name(WRITE_STEPS, 'task')}: ${r.words} คำ${r.noAi ? ' (ยังไม่ได้ตรวจ)' : ''}` : `${name(WRITE_STEPS, r.step)}: ${r.score}/${r.total}`);
      if (r.check && !r.check.isMock) (r.check.errors || []).slice(0, 2).forEach((e) => { misses.push(`${e.span} → ${e.fix}`); if (e.why) fixes.push(e.why); });
    });
    ev.short.forEach((s) => {
      const c = s.short?.check;
      facts.push(`เขียนสั้น “${s.title}”${s.version > 1 ? ` ฉบับแก้ ${s.version}` : ''}: ${s.short?.words || 0} คำ ${!c ? '(ยังไม่ได้ตรวจ)' : c.ok ? 'ผ่าน' : 'ยังไม่ผ่าน'}`);
      if (c && !c.isMock) { (c.errors || []).slice(0, 3).forEach((e) => { misses.push(`${e.span} → ${e.fix}`); if (e.why) fixes.push(e.why); }); if (c.overall) fixes.push(c.overall); }
    });
    ev.studio.forEach((s) => facts.push(`เขียนเต็มรูปแบบ “${s.title || s.taskId}”${s.result?.total != null ? `: ${s.result.total}/100` : ' (ยังไม่ตรวจ)'}`));
  }
  for (const r of ev.phrase || []) {
    facts.push(`วลี C1 “${findPhraseLesson(r.lessonId)?.title || r.lessonId}” ${name(PHRASE_STEPS, r.step)}: ${r.step === 'use' ? `${r.words} คำ ใช้ ${(r.used || []).length} โครง` : `${r.score}/${r.total}`}`);
    if (r.check && !r.check.isMock) (r.check.errors || []).slice(0, 2).forEach((e) => { misses.push(`${e.span} → ${e.fix || '(ตัดออก)'}`); if (e.why) fixes.push(e.why); });
  }
  return { facts: uniq(facts), misses: uniq(misses).slice(0, 6), fixes: uniq(fixes).slice(0, 3) };
}

const cut = (s, n) => { const t = String(s || '').trim(); return t.length > n ? t.slice(0, n) + '…' : t; };
/** ข้อมูลที่ส่งให้ Claude: เฉพาะสิ่งที่ทำในวันนั้น */
export function reviewInput(status, ev, prevFocus = '') {
  const skills = {};
  for (const s of status.skills) {
    const sum = summarize(s.id, ev[s.id]);
    const texts = s.id === 'speak' ? [...ev.speak.lesson.filter((r) => r.text).slice(-6).map((r) => ({ step: r.step, said: cut(r.text, 700) })), ...ev.speak.studio.slice(-1).map((x) => ({ step: 'studio', said: cut(x.text, 1500) }))]
      : s.id === 'write' ? [...ev.write.lesson.filter((r) => r.step === 'task').map((r) => ({ step: 'task', wrote: cut(r.text, 700) })), ...ev.write.short.slice(-2).map((x) => ({ step: 'short', wrote: cut(x.text, 700) })), ...ev.write.studio.slice(-1).map((x) => ({ step: 'studio', wrote: cut(x.text, 1500) }))] : [];
    for (const r of (ev[s.id].phrase || []).filter((x) => x.step === 'use')) texts.push(s.id === 'speak' ? { step: 'phrase', said: cut(r.text, 700) } : { step: 'phrase', wrote: cut(r.text, 700) });
    skills[s.id] = { passed: s.passed, facts: sum.facts, misses: sum.misses, ...(texts.length ? { texts } : {}) };
  }
  return { day: status.day, passed: `${status.passed}/4`, yesterdayFocus: prevFocus, skills };
}

const flat = (s) => String(s || '').toLowerCase().replace(/[‘’`]/g, "'").replace(/[^\p{L}\p{N}' ]+/gu, ' ').replace(/\s+/g, ' ').trim();
/** กรองผล: เก็บเฉพาะทักษะที่มีหลักฐาน และตัดคำยกที่ไม่มีอยู่จริง */
export function sanitizeReview(raw, input) {
  const hay = flat(JSON.stringify(input));
  const str = (x, n) => cut(x, n);
  const skills = {};
  for (const [id, v] of Object.entries(input.skills)) {
    const r = raw?.skills?.[id];
    if (!r || !v.facts.length) continue;
    const quote = str(r.quote, 200);
    const out = { good: str(r.good, 300), problem: str(r.problem, 400), quote: quote && hay.includes(flat(quote)) ? quote : '', fix: str(r.fix, 400) };
    if (out.good || out.problem || out.fix) skills[id] = out;
  }
  const focus = str(raw?.focus, 300); const overall = str(raw?.overall, 500);
  return Object.keys(skills).length || overall ? { skills, focus, overall } : null;
}
