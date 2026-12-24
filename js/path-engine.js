// ตรรกะ "วันนี้ต้องผ่านครบ 4 ทักษะ" (v20) — ฟังก์ชันล้วน ทดสอบด้วย Node ได้
// ผ่านเมื่อไร คำนวณจากข้อมูลการฝึกจริงทุกครั้ง (ไม่มีปุ่มติ๊กเอง) data = { attempts, c1log, submissions }
import { LISTENING_ITEMS } from './data/listening.js';
import { READING_ITEMS } from './data/reading.js';
import { WRITE_LESSONS } from './data/lessons-write.js';
import { SPEAK_LESSONS, SPEAK_STEPS } from './data/lessons-speak.js';
import { SHORT_PROMPTS, TYPE_TH } from './data/shortwrite.js';
import { SKILL4, LISTEN_STEPS, READ_STEPS, WRITE_STEPS, SPEAK_MIN, SHORT_PER_LESSON, QUIZ_FIRST, QUIZ_RETRY, RETRY_RULE_FROM } from './data/daily.js';
import { stepScore, talksPassed, speakPosition } from './lessons-engine.js';
import { phrasePasses } from './phrase-engine.js';
import { toISO, addDays } from './dates.js';

export const dayOf = (iso) => (/^\d{4}-\d\d-\d\d$/.test(iso || '') ? iso : toISO(new Date(iso)));
const byTime = (a, b) => String(a.createdAt).localeCompare(String(b.createdAt));

/* ───────── เส้นทาง ───────── */
const itemPath = (items, steps, skill, base) => items.flatMap((it) => steps.map((s) => ({
  key: `${skill}:${it.id}:${s.key}`, skill, itemId: it.id, step: s.key, no: s.no, of: steps.length, level: it.level, title: it.title, en: true, th: s.th, min: s.key === 'quiz' && skill === 'read' ? it.minutes + 5 : s.min, rule: s.rule,
  href: `#${base}/${it.id}${s.key === 'quiz' ? '' : '/' + s.key}`,
})));
function writePath() {
  const out = []; const shorts = [...SHORT_PROMPTS];
  const short = (p) => ({ key: `write:${p.id}:short`, skill: 'write', itemId: p.id, step: 'short', no: 1, of: 1, level: p.tier === 1 ? 'B1' : 'B2', title: `${TYPE_TH[p.type]} ถึง ${p.to}`, th: `เขียนสั้น ${p.min}–${p.max} คำ`, min: 15,
    rule: 'เขียนอยู่ในช่วงจำนวนคำ และผลตรวจ "ผ่าน" (ครบ 3 ประเด็น น้ำเสียงเหมาะ) ถ้ายังไม่ผ่านให้แก้แล้วส่งใหม่', href: `#/short/write/${p.id}` });
  for (const l of WRITE_LESSONS) {
    WRITE_STEPS.forEach((s) => out.push({ key: `write:${l.id}:${s.key}`, skill: 'write', itemId: l.id, step: s.key, no: s.no, of: WRITE_STEPS.length, level: 'C1', title: `บทเขียน ${l.no} ${l.title}`, th: s.th, min: s.min, rule: s.rule, href: `#/lessons/w/${l.id}/${s.no}` }));
    shorts.splice(0, SHORT_PER_LESSON).forEach((p) => out.push(short(p)));
  }
  shorts.forEach((p) => out.push(short(p)));
  return out;
}
const speakPath = () => SPEAK_LESSONS.flatMap((l) => SPEAK_STEPS.map((s, i) => ({ key: `speak:${l.id}:${s.key}`, skill: 'speak', itemId: l.id, step: s.key, no: i + 1, of: SPEAK_STEPS.length, level: l.level, title: `บทพูด ${l.no} ${l.title}`, th: s.th, min: SPEAK_MIN[s.key], rule: s.rule, href: `#/lessons/s/${l.id}/${i + 1}` })));

let cache = null;
export function paths() {
  if (!cache) cache = { listen: itemPath(LISTENING_ITEMS, LISTEN_STEPS, 'listen', '/listening'), speak: speakPath(), read: itemPath(READING_ITEMS, READ_STEPS, 'read', '/reading'), write: writePath() };
  return cache;
}

/* ───────── ผ่านเมื่อไร ───────── */
/** ผลแบบฝึกปรนัยของหนึ่งบท: ครั้งแรก ≥ 70% หรือทำใหม่ ≥ 90% · คืน { at, first, best, retry } หรือ null ถ้ายังไม่ผ่าน */
export function quizPass(attempts) {
  const list = attempts.filter((a) => a.total > 0).sort(byTime);
  for (let i = 0; i < list.length; i++) {
    const r = list[i].score / list[i].total;
    if (r >= (i === 0 || list[i].createdAt < RETRY_RULE_FROM ? QUIZ_FIRST : QUIZ_RETRY)) return { at: list[i].createdAt, first: list[0].score / list[0].total, row: list[i], retry: i > 0 };
  }
  return null;
}
export const shortOk = (s) => { const c = s.short?.check; return c ? !!(c.ok || c.isMock) : s.short?.noAi === true; };

/** Map: key ของขั้น → { at, day, retry } */
export function passes(data) {
  const out = new Map();
  const set = (key, at, retry = false) => { if (at && !out.has(key)) out.set(key, { at, day: dayOf(at), retry }); };
  const group = (rows, f) => { const m = new Map(); for (const r of rows) { const k = f(r); if (!m.has(k)) m.set(k, []); m.get(k).push(r); } return m; };
  for (const [mod, skill] of [['listening', 'listen'], ['reading', 'read']]) {
    for (const [id, rows] of group((data.attempts || []).filter((a) => a.module === mod), (a) => a.itemId)) { const q = quizPass(rows); if (q) set(`${skill}:${id}:quiz`, q.at, q.retry); }
  }
  const log = [...(data.c1log || [])].sort(byTime);
  const tried = new Set();
  for (const r of log.filter((x) => x.kind === 'path')) { const k = `${r.skill}:${r.itemId}:${r.step}`; if (r.ok) set(k, r.createdAt, tried.has(k)); tried.add(k); }
  const lesson = log.filter((r) => r.kind === 'lesson');
  for (const r of lesson.filter((x) => x.track === 'write')) {
    const s = WRITE_STEPS.find((x) => x.key === r.step); if (!s) continue;
    if (s.key === 'task' || (r.score || 0) >= s.need) set(`write:${r.lessonId}:${r.step}`, r.createdAt);
  }
  for (const [id, rows] of group(lesson.filter((r) => r.track === 'speak'), (r) => r.lessonId)) {
    const l = SPEAK_LESSONS.find((x) => x.id === id); if (!l) continue;
    const seen = [];
    for (const r of rows) {
      seen.push(r);
      const s = SPEAK_STEPS.find((x) => x.key === r.step);
      if (!s || out.has(`speak:${id}:${s.key}`)) continue;
      if ((s.key === 'talk' ? talksPassed(seen, l) : stepScore(seen, l, s)) >= s.need) {
        set(`speak:${id}:${s.key}`, r.createdAt);
        if (s.key === 'talk') SPEAK_STEPS.forEach((x) => set(`speak:${id}:${x.key}`, r.createdAt));   // ผ่านพูดจับเวลา = ผ่านทั้งบท (ตรงกับแผนที่บทเรียน)
      }
    }
  }
  for (const s of [...(data.submissions || [])].sort(byTime)) if (s.module === 'short' && shortOk(s)) set(`write:${s.taskId}:short`, s.short?.check?.at || s.createdAt, s.version > 1);
  return out;
}

/** ขั้นถัดไปของทักษะ (null = จบคลังแล้ว) */
export function nextStep(skill, data, done = passes(data)) {
  if (skill === 'speak') {
    const pos = speakPosition(data.c1log || [], SPEAK_LESSONS, SPEAK_STEPS);
    return pos.lesson ? paths().speak.find((p) => p.key === `speak:${pos.lesson.id}:${pos.step.key}`) : null;
  }
  return paths()[skill].find((p) => !done.has(p.key)) || null;
}

/** งานเต็มรูปแบบที่ทำในวันนั้นและประเมินจริงแล้ว นับแทนบทเรียนได้ */
function bigWork(skill, data, day) {
  const mod = { speak: 'speaking', write: 'writing' }[skill];
  if (mod) return (data.submissions || []).filter((s) => s.module === mod && dayOf(s.createdAt) === day && s.result && !s.result.isMock);
  return [];
}
/** ทำซ้ำบทเดิมหลังจบคลังแล้ว: ครั้งนั้น ≥ 90% */
function repeats(skill, data, day) {
  const mod = { listen: 'listening', read: 'reading' }[skill];
  if (!mod) return 0;
  return (data.attempts || []).filter((a) => a.module === mod && dayOf(a.createdAt) === day && a.total && a.score / a.total >= QUIZ_RETRY).length;
}

/**
 * สถานะของวันหนึ่ง
 * @returns {{ day, skills: { id, th, icon, need, got, passed, steps:object[], big:number }[], passed:number, full:boolean }}
 */
export function dayStatus(data, day, done = passes(data)) {
  const all = paths();
  // บทวลี C1 (v23) ใช้แทนทักษะเขียนหรือพูดของวันได้ นับเมื่อผ่านขั้นนั้นครั้งแรก
  const phrase = phrasePasses(data.c1log).filter((p) => dayOf(p.at) === day).map((p) => ({ key: p.key, skill: p.skill, itemId: p.lesson.id, step: p.step.key, th: `วลี C1: ${p.step.th}`, title: `บทวลี ${p.lesson.no} ${p.lesson.title}`, at: p.at, day, retry: false }));
  const skills = SKILL4.map((s) => {
    const steps = [...all[s.id].filter((p) => done.get(p.key)?.day === day).map((p) => ({ ...p, ...done.get(p.key) })), ...phrase.filter((p) => p.skill === s.id)];
    const big = bigWork(s.id, data, day).length;
    const finished = !all[s.id].some((p) => !done.has(p.key));
    const got = Math.min(s.need, steps.length + big * s.need + (finished && !steps.length ? repeats(s.id, data, day) * s.need : 0));
    return { ...s, got, passed: got >= s.need, steps, big };
  });
  const passed = skills.filter((s) => s.passed).length;
  return { day, skills, passed, full: passed === SKILL4.length };
}

/** ภาพรวมหน้า "วันนี้": สถานะวันนี้ ลำดับที่ควรทำ (ทักษะที่ค้างเมื่อวานขึ้นก่อน) ขั้นถัดไป ย้อนหลัง และจำนวนวันที่ครบติดกัน */
export function overview(data, today, { start = today, restDays = [], days = 14 } = {}) {
  const done = passes(data);
  const now = dayStatus(data, today, done);
  const rest = new Set(restDays);
  const yest = addDays(today, -1);
  const y = yest >= start && !rest.has(yest) ? dayStatus(data, yest, done) : null;
  const carry = y ? y.skills.filter((s) => !s.passed).map((s) => s.id) : [];
  const order = [...SKILL4.map((s) => s.id)].sort((a, b) => (carry.includes(b) ? 1 : 0) - (carry.includes(a) ? 1 : 0));
  const all = paths();
  const skills = order.map((id) => {
    const s = now.skills.find((x) => x.id === id);
    return { ...s, carry: carry.includes(id), next: nextStep(id, data, done), pathDone: all[id].filter((p) => done.has(p.key)).length, pathTotal: all[id].length };
  });
  const history = Array.from({ length: days }, (_, i) => { const d = addDays(today, i - days + 1); return { ...(d === today ? now : dayStatus(data, d, done)), rest: rest.has(d), before: d < start }; });
  let streak = 0;
  for (let d = now.full || rest.has(today) ? today : yest, n = 0; n < 1000; d = addDays(d, -1), n++) { if (rest.has(d)) continue; if (!dayStatus(data, d, done).full) break; streak += 1; }
  const pending = skills.filter((s) => !s.passed);
  return { ...now, rest: rest.has(today), skills, pending, next: pending[0] || null, history, streak };
}
/** ใช้วันพักได้หรือไม่: ไม่เกิน 1 วันใน 7 วัน */
export const canRest = (restDays, today) => !restDays.some((d) => d > addDays(today, -7) && d <= today);

/* ───────── หลักฐานของวัน (ใช้ประเมินรายวัน) ───────── */
export function dayEvidence(data, day) {
  const on = (r) => dayOf(r.createdAt) === day;
  const quiz = (mod, items) => (data.attempts || []).filter((a) => a.module === mod && on(a)).sort(byTime).map((a) => {
    const it = items.find((x) => x.id === a.itemId);
    const n = (data.attempts || []).filter((x) => x.module === mod && x.itemId === a.itemId && x.createdAt <= a.createdAt).length;
    return { title: it?.title || a.itemId, level: a.level, score: a.score, total: a.total, attempt: n, wrong: (it?.questions || []).filter((q, i) => a.answers?.[i] !== q.answer).map((q) => ({ tag: q.tag, stem: q.stem })) };
  });
  const log = (data.c1log || []).filter(on).sort(byTime);
  const path = (skill) => log.filter((r) => r.kind === 'path' && r.skill === skill).map((r) => ({ step: r.step, itemId: r.itemId, score: r.score, total: r.total, ok: r.ok, misses: r.misses || [] }));
  const subs = (mod) => (data.submissions || []).filter((s) => s.module === mod && on(s)).sort(byTime);
  return {
    listen: { quiz: quiz('listening', LISTENING_ITEMS), path: path('listen') },
    read: { quiz: quiz('reading', READING_ITEMS), path: path('read') },
    speak: { lesson: log.filter((r) => r.kind === 'lesson' && r.track === 'speak' && r.step !== 'skip'), phrase: log.filter((r) => r.kind === 'lesson' && r.track === 'phrase' && r.skill === 'speak'), studio: subs('speaking') },
    write: { lesson: log.filter((r) => r.kind === 'lesson' && r.track === 'write'), phrase: log.filter((r) => r.kind === 'lesson' && r.track === 'phrase' && r.skill !== 'speak'), short: subs('short'), studio: subs('writing') },
  };
}
export const hasEvidence = (ev) => Object.values(ev).some((x) => Object.values(x).some((l) => l.length > 0));
