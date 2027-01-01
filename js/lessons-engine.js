// ตัวช่วยของบทเรียนเขียน/พูด (v17) — ฟังก์ชันล้วน ทดสอบได้ด้วย node
// ตรวจข้อฝึกเขียนในเครื่อง (ไม่ใช้ AI) · รูปกริยา · วลีที่ใช้ตอนพูด · สถานะบท · กรองผล AI (บันได ถูกต้อง → เป็นธรรมชาติ → C1)
import { sanitizeErrors, flagText } from './habits-engine.js';
import { spellNumbers } from './numbers.js';
import { checkTense } from './tense-check.js';
import { checkFrame, spellNotes } from './verb-frame.js';

/* ───────── คำและรูปคำ ───────── */
export const normText = (s) => String(s || '').toLowerCase().replace(/[‘’`´]/g, "'").replace(/[“”]/g, '"');
/** แยกคำ: ตัวพิมพ์เล็ก ตัด 's / s' แสดงความเป็นเจ้าของ เก็บ ' ในคำย่อ (i'm, don't) และ - ในคำประสม */
export function tokens(s) {
  return (normText(s).match(/[a-z0-9]+(?:['-][a-z0-9]+)*'?/g) || [])
    .map((t) => t.replace(/'s$/, '').replace(/s'$/, 's').replace(/'$/, ''))
    .filter(Boolean);
}
export const wordCount = (s) => tokens(s).length;
/** ตัด s พหูพจน์แบบง่าย (ใช้เทียบคำสำคัญที่ต้องคงไว้) */
export const stem = (w) => (w.length > 3 && /[^s]s$/.test(w) ? w.slice(0, -1) : w);

const IRREG = {
  rise: ['rose', 'risen', 'rising'], fall: ['fell', 'fallen', 'falling'], cut: ['cutting'], lead: ['led', 'leading'], drop: ['dropped', 'dropping'],
  put: ['putting'], make: ['made', 'making'], get: ['got', 'gotten', 'getting'], take: ['took', 'taken', 'taking'], give: ['gave', 'given', 'giving'],
  analyse: ['analyze', 'analyzes', 'analyzed', 'analyzing'], plan: ['planned', 'planning'], stop: ['stopped', 'stopping'],
  do: ['did', 'done', 'doing'], pay: ['paid', 'paying'], be: ['is', 'are', 'was', 'were', 'am', 'been', 'being'],
};
const NO_REGULAR_PAST = new Set(['rise', 'fall', 'cut', 'lead', 'drop', 'put', 'make', 'get', 'take', 'give', 'plan', 'stop', 'do', 'pay', 'be']);

/** รูปทั้งหมดของกริยา/วลีกริยา: เติมที่คำแรก (lead to → leads to, led to, leading to) */
export function forms(phrase) {
  const [head, ...rest] = normText(phrase).trim().split(/\s+/);
  const tail = rest.length ? ' ' + rest.join(' ') : '';
  const out = new Set([head]);
  const cons = (c) => /[^aeiou]/.test(c);
  // -s
  if (/(s|sh|ch|x|z|o)$/.test(head)) out.add(head + 'es');
  else if (head.endsWith('y') && cons(head[head.length - 2])) out.add(head.slice(0, -1) + 'ies');
  else out.add(head + 's');
  if (!NO_REGULAR_PAST.has(head)) {
    // -ed
    if (head.endsWith('e')) out.add(head + 'd');
    else if (head.endsWith('y') && cons(head[head.length - 2])) out.add(head.slice(0, -1) + 'ied');
    else out.add(head + 'ed');
    // -ing
    if (head.endsWith('ie')) out.add(head.slice(0, -2) + 'ying');
    else if (head.endsWith('e') && !head.endsWith('ee')) out.add(head.slice(0, -1) + 'ing');
    else out.add(head + 'ing');
  }
  (IRREG[head] || []).forEach((f) => out.add(f));
  return [...out].map((f) => f + tail);
}

/** ข้อความมีวลีนี้ (เทียบเป็นลำดับคำ) */
export function hasPhrase(raw, phrase) {
  const text = /\d/.test(raw) ? spellNumbers(raw, phrase, { strict: true }) : raw;      // "1 of the main reasons" = one of … (v26)
  const t = tokens(text); const p = tokens(phrase);
  if (!p.length) return false;
  for (let i = 0; i + p.length <= t.length; i++) if (p.every((w, j) => t[i + j] === w)) return true;
  return false;
}
/** ใช้คำนี้ในรูปใดรูปหนึ่งหรือไม่ — คืนรูปที่พบ หรือ '' */
export const usedForm = (text, lemma) => forms(lemma).find((f) => hasPhrase(text, f)) || '';

/* วลีของบท 5–12 (v21) ไม่ใช่กริยาคำเดียว: คำขยายแทรกได้ (make a real effort) คำนามเป็นพหูพจน์ได้ (rises in) และรับรูปย่อ (I'd, there's) */
const ARTICLES = new Set(['a', 'an', 'the']);
const expand = (s) => normText(s).replace(/\b(there|it|that)'s\b/g, '$1 is').replace(/\bi'd\b/g, 'i would').replace(/\bi'm\b/g, 'i am');
/** หาวลีแบบยืดหยุ่น: ไม่สน a/an/the และ s ท้ายคำ แทรกคำอื่นระหว่างคำของวลีได้ไม่เกิน gap คำ — คืนข้อความที่พบ หรือ '' */
export function loosePhrase(text, phrase, gap = 0) {
  const all = tokens(expand(text));
  const t = all.map((w, i) => ({ w: stem(w), i })).filter((x) => !ARTICLES.has(x.w));
  const p = tokens(expand(phrase)).filter((w) => !ARTICLES.has(w)).map(stem);
  if (!p.length) return '';
  for (let s = 0; s < t.length; s++) {
    if (t[s].w !== p[0]) continue;
    let at = s; let k = 1;
    for (; k < p.length; k++) {
      let j = at + 1;
      while (j < t.length && j <= at + 1 + gap && t[j].w !== p[k]) j += 1;
      if (j >= t.length || j > at + 1 + gap) break;
      at = j;
    }
    if (k === p.length) return all.slice(t[s].i, t[at].i + 1).join(' ');
  }
  return '';
}
/**
 * ใช้คำของบทนี้หรือไม่ — คืนข้อความที่พบ หรือ ''
 * lesson.match ไม่มี = กริยา (บท 1–4) · { gap } = กริยาผันรูป + คำแทรกได้ · { fixed: true } = คำนาม/วลี ไม่ผันแบบกริยา
 */
export function usedWord(text, lemma, lesson) {
  const m = lesson?.match;
  if (!m) return usedForm(text, lemma);
  for (const f of m.fixed ? [lemma] : forms(lemma)) { const hit = loosePhrase(text, f, m.gap || 0); if (hit) return hit; }
  return '';
}

/** คำใบ้ตัวอักษรแรก: examine → "e _ _ _ _ _ _ (7 ตัวอักษร)" · lead to → "l _ _ _  t _" */
export function letterHint(phrase) {
  const ws = String(phrase).trim().split(/\s+/);
  const shape = ws.map((w) => [w[0], ...Array(w.length - 1).fill('_')].join(' ')).join('   ');
  return ws.length === 1 ? `${shape} (${ws[0].length} ตัวอักษร)` : shape;
}

/** ข้อผิดที่พบบ่อย: despite / in spite of + ประโยคเต็ม (Despite the hotel was old, …) — ต้องตามด้วยคำนามหรือ -ing */
export function despiteClause(text) {
  const m = normText(text).match(/\b(?:despite|in spite of)\b([^,.;!?]*)/);
  return !!m && /\b(is|are|was|were|has|have|had|do|does|did|can|could|will|would)\b/.test(m[1]) && !/\b(fact that|what|who|which|that)\b/.test(m[1]);
}

/* ───────── ตรวจข้อฝึกเขียน (ในเครื่อง) ───────── */
/**
 * @returns { ok, used, other, avoidLeft[], missing[], msgs[] }
 *   used = รูปคำเป้าหมาย/คำที่ยอมรับที่พบ · other = คำอื่นของบทที่ใช้แทน (ไม่ผ่าน แต่บอกให้รู้)
 */
export function checkWrite(item, answer, lesson) {
  const a = String(answer || '').trim();
  const msgs = [];
  if (wordCount(a) < 3) return { ok: false, used: '', other: '', avoidLeft: [], missing: [], msgs: ['เขียนประโยคให้ครบก่อน'] };
  const targets = [item.word, ...(item.alt || [])];
  let used = ''; let lemma = '';
  for (const t of targets) { used = usedWord(a, t, lesson); if (used) { lemma = t; break; } }
  let other = '';
  if (!used) {
    other = (lesson?.words || []).map((w) => w.c1).filter((w) => !targets.includes(w)).find((w) => usedWord(a, w, lesson)) || '';
    msgs.push(other ? `ใช้ "${other}" ได้ถูกรูปแบบ แต่ข้อนี้ความหมายตรงกับคำอื่นในคลังมากกว่า` : 'ยังไม่ได้ใช้คำจากคลังคำของบทนี้');
  }
  const avoidLeft = (item.avoid || []).filter((p) => hasPhrase(a, p));
  if (avoidLeft.length) msgs.push(`ยังมีคำแบบเดิมอยู่: ${avoidLeft.map((x) => `"${x}"`).join(', ')}${used && item.swap ? ` — ต้องเปลี่ยนทั้งก้อน “${item.swap[0]}” ไม่ใช่กริยาตัวเดียว` : ''}`);
  const have = new Set(tokens(a).map(stem));
  const missing = (item.keep || []).filter((k) => !tokens(k).every((w) => have.has(stem(w))));
  const allowMissing = Math.floor((item.keep || []).length / 3);
  if (missing.length > allowMissing) msgs.push(`ความหมายอาจเปลี่ยน — ขาดคำสำคัญ: ${missing.join(', ')}`);
  const badDespite = /^(despite|in spite of)/.test(used) && despiteClause(a);
  if (badDespite) msgs.push('despite / in spite of ตามด้วยคำนามหรือ -ing เท่านั้น (Despite the rain / Despite having…) ถ้าเป็นประโยคเต็มให้ใช้ although');
  const tense = used ? checkTense(item, a) : { ok: true };      // v27: กริยาใหม่ต้องอยู่ Tense เดียวกับโจทย์ (เฉพาะข้อที่มีตัวบอก Tense)
  if (!tense.ok) msgs.push(tense.msg);
  const frame = used ? checkFrame(item, a, lemma) : { ok: true };      // v29: คำที่ตามหลังกริยาต้องถูกรูป (examine at, enables them do …)
  if (!frame.ok) msgs.push(frame.msg);
  // v29: รูปผิดแบบไทยที่จับได้แน่นอน (very like, discuss about …) ก็ไม่ผ่าน เว้นแต่มีอยู่ในโจทย์หรือฉบับตัวอย่างอยู่แล้ว
  const src = normText(`${item.prompt} ${item.model}`); const flag = flagText(a).find((f) => f.h !== 'spell' && !src.includes(normText(f.quote)));
  if (flag) msgs.push(`ดูตรง “${flag.quote}”: ${flag.msg}`);
  const ok = !!used && !avoidLeft.length && missing.length <= allowMissing && !badDespite && tense.ok && frame.ok && !flag;
  return { ok, used, other, avoidLeft, missing, msgs, tense: tense.ok, frame: frame.ok && !flag, habit: !frame.ok ? frame.habit : flag ? flag.h : tense.ok ? 'phrase' : 'tense', spell: ok ? spellNotes(item, a) : [] };
}

/** ตรวจงานเขียนท้ายบท (ในเครื่อง): ความยาวและจำนวนคำของบทที่ใช้ */
export function checkTask(text, lesson) {
  const n = wordCount(text);
  const used = lesson.words.map((w) => w.c1).filter((w) => usedWord(text, w, lesson));
  const t = lesson.task;
  const lengthOk = n >= t.min && n <= t.max + 10;
  return { words: n, used, lengthOk, enough: used.length >= t.need, ok: lengthOk && used.length >= t.need };
}

/* ───────── การพูด ───────── */
/** วลีของบทที่พบในคำพูด (ตาม chunk.match) */
export const chunksUsed = (text, chunks) => chunks.filter((c) => c.match.some((m) => hasPhrase(text, m))).map((c) => c.en);

/** หัวข้อที่ผ่านเกณฑ์ของบทพูด (ไม่ขึ้นกับ AI): พูด ≥ minWords คำ และใช้วลีของบท ≥ minChunks วลี */
export function talksPassed(rows, lesson, opts = {}) {
  const minWords = lesson.passWords || opts.minWords || 40; const minChunks = opts.minChunks || 2;
  const ok = new Set();
  rows.filter((r) => r.kind === 'lesson' && r.lessonId === lesson.id && r.step === 'talk')
    .forEach((r) => { if ((r.words || 0) >= minWords && (r.chunks || []).length >= minChunks) ok.add(r.prompt); });
  return ok.size;
}

/* ───────── ขั้นย่อยของบทพูด (v19) ───────── */
/** จำนวนข้อที่ผ่านของขั้นหนึ่ง: words = คะแนนดีที่สุด · talk = หัวข้อที่ถึงเกณฑ์ · ขั้นอื่น = จำนวนข้อ (item) ที่เคยผ่าน */
export function stepScore(rows, lesson, step, opts = {}) {
  if (step.key === 'talk') return talksPassed(rows, lesson, opts);
  const mine = rows.filter((r) => r.kind === 'lesson' && r.lessonId === lesson.id && r.step === step.key);
  if (step.key === 'words') return Math.max(0, ...mine.map((r) => r.score || 0));
  return new Set(mine.filter((r) => r.ok).map((r) => r.item)).size;
}
/**
 * สถานะของทุกขั้นในบท: done ผ่านแล้ว · skipped ข้ามไว้ · current ขั้นที่ควรทำตอนนี้ · locked ยังไม่เปิด
 * ผ่านขั้นพูดจับเวลาแล้ว = ผ่านทั้งบท (รวมบทที่ผ่านก่อนมีขั้นย่อย)
 */
export function stepStates(rows, lesson, steps, opts = {}) {
  const skipped = new Set(rows.filter((r) => r.kind === 'lesson' && r.lessonId === lesson.id && r.step === 'skip').map((r) => r.of));
  const last = steps[steps.length - 1];
  const all = stepScore(rows, lesson, last, opts) >= last.need;
  let open = true;
  return steps.map((s, i) => {
    const score = stepScore(rows, lesson, s, opts);
    const passed = score >= s.need;
    let state;
    if (passed || all) state = 'done';
    else if (skipped.has(s.key)) state = 'skipped';
    else { state = open ? 'current' : 'locked'; open = false; }
    return { ...s, no: i + 1, score: Math.min(score, s.total), state };
  });
}
/** ตำแหน่งปัจจุบันในสายพูด: บทแรกที่ยังไม่ผ่าน และขั้นที่ควรทำต่อ */
export function speakPosition(rows, lessons, steps, opts = {}) {
  const per = lessons.map((l) => ({ lesson: l, steps: stepStates(rows, l, steps, opts) }));
  const doneSteps = per.reduce((a, x) => a + x.steps.filter((s) => s.state === 'done').length, 0);
  const isDone = (x) => x.steps[x.steps.length - 1].state === 'done';
  const cur = per.find((x) => !isDone(x)) || null;
  return { per, doneSteps, totalSteps: lessons.length * steps.length, doneLessons: per.filter(isDone).length,
    lesson: cur?.lesson || null, step: cur ? cur.steps.find((s) => s.state === 'current') || cur.steps[cur.steps.length - 1] : null };
}
/** ขั้น "ประโยคของฉัน": ต้องมีวลีนี้และยาวพอ และไม่ใช่ประโยคตัวอย่างเดิม */
export function checkOwn(text, chunk, minWords = 5) {
  const n = wordCount(text);
  const has = chunksUsed(text, [chunk]).length > 0;
  const same = tokens(spellNumbers(text, chunk.example)).join(' ') === tokens(chunk.example).join(' ');
  return { ok: has && n >= minWords && !same, has, words: n, same };
}
/** ประโยคเตรียมล่าสุดของวลีหนึ่งในหัวข้อหนึ่ง (v24) */
export const prepRow = (rows, lessonId, prompt, chunk) => rows.filter((r) => r.kind === 'lesson' && r.step === 'prep' && r.lessonId === lessonId && r.prompt === prompt && r.of === chunk).slice(-1)[0] || null;
export const prepText = (...a) => prepRow(...a)?.text || '';
/** ขั้น "พูดตาม": ยอมให้ผิด 1 คำ (ประโยค 10 คำขึ้นไป 2 คำ) เพราะเครื่องเองก็ฟังพลาดได้ */
export const repeatAllowed = (total) => (total >= 10 ? 2 : 1);

/* ───────── สถานะบท ───────── */
export const WRITE_PASS = 5;   // ฝึกแบบซ่อนคลังคำ ผ่าน ≥ 5 จาก 6 ข้อ

export function lessonStatus(lesson, rows, track, opts = {}) {
  const mine = rows.filter((r) => r.kind === 'lesson' && r.lessonId === lesson.id);
  if (!mine.length) return 'new';
  if (track === 'write') {
    const best = Math.max(0, ...mine.filter((r) => r.step === 'hidden').map((r) => r.score || 0));
    return best >= WRITE_PASS ? 'done' : 'started';
  }
  return talksPassed(mine, lesson, opts) >= (opts.needTalks || 2) ? 'done' : 'started';
}
export const STATUS_TH = { new: 'ยังไม่เริ่ม', started: 'กำลังเรียน', done: 'ผ่านแล้ว' };
/** บทถัดไปที่แนะนำ: บทแรกที่ยังไม่ผ่าน */
export const nextLesson = (lessons, rows, track, opts) => lessons.find((l) => lessonStatus(l, rows, track, opts) !== 'done') || null;

/* ───────── กรองผล AI: บทพูด (บันได 3 ขั้น) ───────── */
const flat = (s) => normText(s).replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();
/** ข้อความที่ AI ยกมาต้องอยู่ในคำพูดจริง (เทียบแบบไม่สนเครื่องหมายและตัวพิมพ์) */
export const inText = (quote, text) => { const q = flat(quote); return q.length > 0 && (' ' + flat(text) + ' ').includes(' ' + q + ' '); };
const str = (x, n) => String(x ?? '').trim().slice(0, n);
export const MAX_FIX = 6;
export const MAX_C1_WORDS = 26;

export function sanitizeLessonSpeak(raw, transcript, { moves = [], max = 1 } = {}) {
  const ids = new Set(moves);
  let dropped = 0;
  const items = [];
  for (const it of Array.isArray(raw?.items) ? raw.items : []) {
    const original = str(it?.original, 400); const correct = str(it?.correct, 300); const natural = str(it?.natural, 300);
    if (!inText(original, transcript) || !correct || !natural || wordCount(natural) > 30) { dropped += 1; continue; }
    if (items.some((x) => flat(x.original) === flat(original))) continue;
    items.push({ original, correct, natural, thai: str(it?.thai, 300) });
    if (items.length >= MAX_FIX) break;
  }
  const c1 = [];
  for (const it of Array.isArray(raw?.c1) ? raw.c1 : []) {
    const original = str(it?.original, 400); const text = str(it?.c1, 300);
    const mv = (Array.isArray(it?.moves) ? it.moves : []).filter((m) => ids.has(m)).slice(0, 2);
    if (!inText(original, transcript) || !text || wordCount(text) > MAX_C1_WORDS || !mv.length) { dropped += 1; continue; }
    let cue = (Array.isArray(it?.cue) ? it.cue : []).map((c) => str(c, 40)).filter((c) => c && inText(c, text)).slice(0, 4);
    if (!cue.length) cue = [tokens(text).slice(0, 2).join(' ')];
    c1.push({ original, c1: text, moves: mv, cue, thai: str(it?.thai, 300) });
    if (c1.length >= max) break;
  }
  const used = (Array.isArray(raw?.used) ? raw.used : [])
    .filter((u) => ids.has(u?.move) && inText(u?.quote, transcript))
    .map((u) => ({ move: u.move, quote: str(u.quote, 200) })).slice(0, 6);
  const errors = sanitizeErrors(raw?.errors, transcript, 5).filter((e) => e.type && e.type !== 'spell');
  return { items, c1, used, errors, summary: str(raw?.summary, 400), dropped };
}

/* ───────── กรองผล AI: งานเขียนท้ายบท ───────── */
export function sanitizeLessonWrite(raw, text, lesson) {
  const words = new Set(lesson.words.map((w) => w.c1));
  const used = (Array.isArray(raw?.used) ? raw.used : [])
    .filter((u) => words.has(u?.word) && inText(u?.quote, text))
    .map((u) => ({ word: u.word, quote: str(u.quote, 200), ok: u.ok === true || u.ok === 'true', note: str(u.note, 300) }));
  const errors = sanitizeErrors(raw?.errors, text);
  return { used, errors, typed: true, better: str(raw?.better, 600), overall: str(raw?.overall, 400) };
}
