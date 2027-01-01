// ด่านทบทวนก่อนบทเรียน (v25) — ฟังก์ชันล้วน: เลือกข้อผิดที่ถึงกำหนด จัดรูปโจทย์ตามรอบ และตรวจคำตอบ
//  ลำดับ (v28): ข้อที่เพิ่งทำไม่ได้ → ข้อที่ผ่านมาบางรอบแล้ว → ข้อใหม่ · ข้อที่ผิดจึงกลับมาก่อนเสมอ แม้มีข้อค้างมาก
//  รอบ 1 ประโยคเดิมของผู้เรียน ขีดจุดผิดให้ → รอบ 2 ประโยคใหม่ผิดแบบเดียวกัน (บางครั้งเป็นประโยคที่ถูกอยู่แล้ว) → รอบ 3 ประโยคเดิม หาจุดผิดเอง
import { HABIT_ITEMS, findHabit } from './data/habits.js';
import { spellNumbers, alignNumbers } from './numbers.js';
import { findWriteLesson } from './data/lessons-write.js';
import { TENSES } from './data/lessons-tense.js';
import { findPhraseLesson, SLOT_TH } from './data/phrases.js';
import { checkWrite, letterHint } from './lessons-engine.js';
import { checkFill, checkRecall, phraseHint } from './phrase-engine.js';
import { diffSpan, fixOk, itemOk, plain, similar, dueRedo, habitOf, holds, isolate, tidy, straight, sentenceOf, applyFix, countSpan, MAX_CLAUSE } from './habits-engine.js';

export const REVIEW_SIZE = 3;
export const MAX_REPEAT = 2;      // ทำซ้ำท้ายด่านได้กี่ครั้งต่อข้อ
export const HARD_FAILS = 2;      // ดูเฉลยติดกันกี่ครั้ง จึงเปิดกฎให้ตั้งแต่ต้น
export const PASS_TRIES = 2;      // ถูกภายใน 2 ครั้ง = ผ่านรอบ
export const MAX_PER_TALK = 4;    // ข้อผิดที่เก็บต่อการพูดหนึ่งครั้ง
export const MAX_PER_TYPE = 2;
export const FORM_TH = { own: 'ประโยคของคุณครู · ผิดตรงที่ขีดไว้', find: 'ประโยคของคุณครู · หาจุดผิดเอง', new: 'ประโยคใหม่ · อาจผิดหรือถูกอยู่แล้ว', ok: 'ประโยคใหม่ · อาจผิดหรือถูกอยู่แล้ว', ex: 'ข้อฝึกที่เคยพลาด' };

export const hash = (s) => { let x = 7; for (const c of String(s)) x = (x * 31 + c.codePointAt(0)) >>> 0; return x; };
export const reviewId = (day, skill) => `review:${day}:${skill}`;
/** ต่างกันที่เสียงด้วย ไม่ใช่แค่เครื่องหมาย (ใช้ในโหมดพูดได้) */
const speakable = (wrong, right) => [].concat(right).every((r) => plain(r) !== plain(wrong));

/** ข้อที่ควรเก็บจากการพูด: ไม่เอาตัวสะกด (เครื่องเป็นคนสะกด) ไม่เกินชนิดละ 2 และไม่เกิน 4 ต่อครั้ง → ลำดับใน errors */
export function keepFromTalk(errors, max = MAX_PER_TALK) {
  const by = {}; const out = [];
  errors.forEach((e, i) => { if (!e.type || e.type === 'spell' || !speakable(e.span, e.fix || '-') || (by[e.type] || 0) >= MAX_PER_TYPE || out.length >= max) return; by[e.type] = (by[e.type] || 0) + 1; out.push(i); });
  return out;
}

const fromBank = (x, ok) => ({ key: x.id, form: ok ? 'ok' : 'new', habit: x.h, th: x.th, sentence: ok ? x.right[0] : x.wrong, right: x.right, why: x.why });
const bank = (habit, { spoken, used }) => { const all = HABIT_ITEMS.filter((x) => x.h === habit && (!spoken || speakable(x.wrong, x.right))); const fresh = all.filter((x) => !used.has(x.id)); return fresh.length ? fresh : all; };

/* ───────── ข้อฝึกที่ทำพลาด (v28): e.ex = { src: 'write'|'fill'|'recall'|'bank', lesson, step, i } ───────── */
const cellOf = (l, id) => l.cells.find((c) => c.id === id);
/** โจทย์เดิมจากเนื้อหาของบท (ไม่พบ = บทถูกแก้ไปแล้ว) */
export function exerciseOf(ex) {
  if (ex?.src === 'bank') { const x = HABIT_ITEMS.find((y) => y.id === ex.i); return x ? { src: 'bank', x } : null; }
  if (ex?.src === 'write') { const l = findWriteLesson(ex.lesson); const it = l?.[ex.step]?.[ex.i]; return it ? { src: 'write', l, it, w: l.words.find((y) => y.c1 === it.word) } : null; }
  const l = ex && findPhraseLesson(ex.lesson); const it = l?.[ex.src]?.[ex.i]; return it ? { src: ex.src, l, it, cell: cellOf(l, it.cell) } : null;
}
function exerciseItem(e, base, { spoken }) {
  const d = exerciseOf(e.ex); if (!d) return null;
  if (d.src === 'bank') return { ...fromBank(d.x, false), id: e.id };
  const o = { ...base, key: e.id, form: 'ex', ex: e.ex };
  if (d.src === 'write') {
    const { it, w, l } = d; const tense = it.t ? `${TENSES[it.t].en} (“${it.cue}”) ใช้${it.to ? 'กริยาช่อง 1 หลัง to' : TENSES[it.t].form} · ` : '';
    return { ...o, from: `บทเขียน ${l.no}`, th: '', sentence: it.prompt, right: [it.model], task: `เขียนใหม่ด้วยคำที่แม่นกว่า แทน “${it.swap ? it.swap[0] : w?.plain || ''}”`, hints: [`${tense}คำใหม่แปลว่า “${w?.th || ''}”`, letterHint(it.word)] };
  }
  if (d.src === 'fill') { const f = d.cell.w[d.it.f]; return { ...o, from: `วลี C1 บท ${d.l.no}`, th: d.it.th, sentence: f.t, right: [d.it.model], task: `เขียนทั้งประโยคด้วยโครงนี้ ใช้คำว่า: ${d.it.give.join(' · ')}`, hints: [f.slots.map((s, i) => `${f.slots.length > 1 ? `ช่อง ${i + 1}: ` : 'ช่อง: '}${SLOT_TH[s]}`).join(' · '), d.it.model.split(' ').map((x) => (/^[A-Za-z]{3,}/.test(x) ? x[0] + '_'.repeat(x.replace(/[^A-Za-z]/g, '').length - 1) + x.replace(/^[A-Za-z'’-]+/, '') : x)).join(' ')] }; }
  const mode = spoken ? 's' : 'w';
  return { ...o, from: `วลี C1 บท ${d.l.no}`, th: d.it.th, sentence: '', right: [spoken ? d.it.s : d.it.w, spoken ? d.it.w : d.it.s], task: `เจตนา: ${d.cell.intent} · นึกโครงเอง`, hints: [phraseHint(d.cell, mode, 1), phraseHint(d.cell, mode, 2)] };
}
/** ข้อนี้ใช้ในโหมดนี้ได้ไหม */
function usable(e, spoken) {
  if (e.ex) { const d = exerciseOf(e.ex); return !!d && (!spoken || d.src === 'recall' || (d.src === 'bank' && speakable(d.x.wrong, d.x.right))); }
  return !!habitOf(e) && habitOf(e) !== 'spell' && holds(e.sentence, e.span ?? e.wrong) && (!spoken || speakable(e.sentence, e.fixed || ''));
}

/** โจทย์ของข้อผิดหนึ่งข้อตามรอบ (box 0, 1, 2) */
export function buildItem(e, { spoken = false, used = new Set() } = {}) {
  const box = e.box || 0; const base = { id: e.id, habit: habitOf(e), why: e.note || '', box, count: e.count || 1, fails: e.fails || 0 };
  if (e.ex) { const it = exerciseItem(e, base, { spoken }); if (it) return { ...it, box, count: base.count, fails: base.fails }; }
  const mine = e.sentence && e.fixed ? [e.sentence, e.fixed] : null;
  if (box === 1) {
    const ok = hash(e.id + e.due) % 4 === 0;   // ราว 1 ใน 4 เป็นประโยคที่ถูกอยู่แล้ว
    const t = e.twin && (!spoken || speakable(e.twin.wrong, e.twin.right)) ? e.twin : null;
    if (t) return { ...base, key: 'twin:' + e.id, form: ok ? 'ok' : 'new', th: t.th, sentence: ok ? t.right[0] : t.wrong, right: t.right, mine };
    const list = bank(base.habit, { spoken, used });
    if (list.length) return { ...base, ...fromBank(list[hash(e.id) % list.length], ok), mine: null };
  }
  return { ...base, key: 'own:' + e.id, form: box >= 2 ? 'find' : 'own', th: e.th || '', sentence: e.sentence, span: e.span ?? e.wrong, fix: e.fix || '', right: [e.fixed || e.sentence], twin: e.twin || null };
}

const stage = (e) => (e.again || (!e.box && (e.count || 1) > 1) ? 0 : (e.box || 0) > 0 ? 1 : 2);      // 0 = เพิ่งทำไม่ได้ หรือผิดซ้ำในงานใหม่
/** ข้อที่ถึงกำหนดและใช้ในทักษะนี้ได้ */
export const dueList = (errors, today, skill = 'write') => dueRedo(errors, today).filter((e) => usable(e, skill === 'speak'));

/** ชนิดที่ผิดบ่อย: จากข้อที่ยังแก้ไม่ได้ก่อน แล้วจุดเน้นของสัปดาห์ */
export function topHabits(errors, focus = []) {
  const n = {}; errors.filter((e) => !e.resolved && !e.parked && e.sentence).forEach((e) => { const k = habitOf(e); if (k && k !== 'spell') n[k] = (n[k] || 0) + (e.count || 1); });
  return [...new Set([...Object.keys(n).sort((a, b) => n[b] - n[a]), ...focus])].filter((k) => k !== 'spell' && findHabit(k));
}

/**
 * เลือกโจทย์ size ข้อ: ข้อที่เพิ่งทำไม่ได้ก่อนเสมอ → ข้อที่ผ่านมาบางรอบ → ข้อใหม่ (ทักษะเดียวกันก่อน → ชนิดที่ผิดบ่อย → ค้างนานสุด) ไม่ซ้ำประโยค ข้อใหม่ไม่เกินชนิดละ 2
 * ไม่พอเติมด้วยข้อฝึกในแอปชนิดที่ผิดบ่อย (ราว 1 ใน 3 เป็นประโยคที่ถูกอยู่แล้ว)
 */
export function pickReview({ errors = [], today, skill = 'write', size = REVIEW_SIZE, focus = [], used = [], salt = '', filler = true }) {
  const spoken = skill === 'speak'; const seen = new Set(used); const top = topHabits(errors, focus); const rank = (e) => { const i = top.indexOf(habitOf(e)); return i < 0 ? 99 : i; };
  const due = dueList(errors, today, skill).sort((a, b) => stage(a) - stage(b) || ((a.skill || 'write') === skill ? 0 : 1) - ((b.skill || 'write') === skill ? 0 : 1) || rank(a) - rank(b) || a.due.localeCompare(b.due) || String(a.createdAt).localeCompare(String(b.createdAt)));
  const out = []; const lines = new Set(); const by = {};
  const take = (cap) => { for (const e of due) {
    if (out.length >= size) return; const k = habitOf(e); const line = plain(e.fixed || e.sentence);
    if (out.some((x) => x.id === e.id) || lines.has(line) || (!e.again && (by[k] || 0) >= cap)) continue;
    const it = buildItem(e, { spoken, used: seen }); lines.add(line); by[k] = (by[k] || 0) + 1; seen.add(it.key); out.push(it);
  } };
  take(MAX_PER_TYPE); take(Infinity);
  if (!filler) return out;
  const types = top.slice(0, 3); let k = hash(salt + today + skill);
  for (let guard = 0; types.length && out.length < size && guard < 12; guard += 1, k += 1) {
    const list = bank(types[guard % types.length], { spoken, used: seen }).filter((x) => !out.some((o) => o.key === x.id)); if (!list.length) continue;
    const x = list[k % list.length]; seen.add(x.id); out.push(fromBank(x, k % 3 === 0));
  }
  return out;
}

/** ตรวจคำตอบพร้อมเหตุผล (ข้อฝึกของบทใช้ตัวตรวจของบทนั้น) → { ok, msgs } */
export function reviewCheck(item, said, { spoken = false } = {}) {
  if (item.form !== 'ex') return { ok: reviewOk(item, said, { spoken }), msgs: [] };
  const d = exerciseOf(item.ex); if (!d) return { ok: true, msgs: [] };
  const r = d.src === 'write' ? checkWrite(d.it, said, d.l) : d.src === 'fill' ? checkFill(d.it, said, d.l) : checkRecall(d.it, said, d.l, { spoken });
  return { ok: r.ok, msgs: r.msgs };
}
/** คำตอบถูกไหม */
export function reviewOk(raw, said, { spoken = false } = {}) {
  let item = raw; let answer = said;
  if (spoken) {      // เครื่องเขียน three เป็น 3: แปลงเป็นคำอ่านทั้งโจทย์และคำตอบ (v26)
    const w = (x) => spellNumbers(x, said); item = { ...raw, sentence: w(raw.sentence), right: raw.right.map(w), ...(raw.span != null ? { span: w(raw.span), fix: w(raw.fix || '') } : {}) };
    answer = spellNumbers(said, [...item.right, item.sentence].join(' | '), { sound: true });
  }
  const a = plain(answer); if (!a) return false;
  if (item.right.some((r) => (spoken ? plain(r) === a : itemOk({ right: [r] }, answer)))) return true;
  if (item.form === 'ok') return false;
  if (item.span != null) return fixOk(answer, item);
  return item.right.some((r) => { const d = diffSpan(item.sentence, r); return !!d && !!d.span && fixOk(answer, { sentence: item.sentence, ...d }); });
}
/** ทวนฉบับถูกหลังดูเฉลย: พิมพ์ให้ตรงเกือบทั้งหมด · พูดให้เครื่องฟังออกราว 3 ใน 4 */
export const copyOk = (item, answer, { spoken = false } = {}) => item.right.some((r) => { const [x, y] = spoken ? alignNumbers(r, answer, { sound: true }) : [r, answer]; return similar(y, x) >= (spoken ? 0.75 : 0.95); });

/* ───────── ผลตรวจบทพูดเก่าที่ไม่เคยเก็บ ───────── */
const ART = /^(a|an|the)$/; const PREP = /^(in|on|at|to|for|of|with|by|from|about|into|near|around|through)$/; const PRON = /^(he|she|it|they|we|i|you)$/;
/** ท่อนที่ต่างกันทุกท่อน (LCS) → [{ del:[], ins:[], prev, next }] */
export function segments(wrong, right) {
  const A = straight(wrong).trim().split(/\s+/); const B = straight(right).trim().split(/\s+/); const a = A.map(plain); const b = B.map(plain);
  const L = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  const out = []; let i = 0; let j = 0; let cur = null; const open = () => { cur ??= { del: [], ins: [], prev: A[i - 1] || '', next: '' }; return cur; };
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) { if (cur) { cur.next = A[i]; out.push(cur); cur = null; } i += 1; j += 1; }
    else if (j >= b.length || (i < a.length && L[i + 1][j] >= L[i][j + 1])) { open().del.push(A[i]); i += 1; }
    else { open().ins.push(B[j]); j += 1; }
  }
  if (cur) out.push(cur);
  return out;
}
/* ประธานไม่ตรงกริยา: เปลี่ยนแค่ตัวเลข/บุรุษ เวลาเดิม · เปลี่ยนเวลาหรือรูปกริยา = tense */
const AGREE = [/^(is|are|am)$/, /^(was|were)$/, /^(has|have)$/, /^(does|do)$/, /^(doesn't|don't|doesnt|dont)$/, /^(isn't|aren't)$/, /^(wasn't|weren't)$/]; const AUX = /^(is|are|am|was|were|be|been|being|has|have|had|do|does|did|will|would)$/;
const IRREG = 'go went gone been|see saw seen|take took taken|give gave given|come came|do did done|make made|get got gotten|have had|buy bought|teach taught|think thought|tell told|say said|write wrote written|eat ate eaten|speak spoke spoken|know knew known|begin began begun|find found|feel felt|leave left|meet met|run ran|send sent|spend spent|win won|become became|bring brought|build built|choose chose chosen|drive drove driven|fall fell fallen|grow grew grown|keep kept|lose lost|sing sang sung|sit sat|sleep slept|stand stood|understand understood'.split('|').map((x) => x.split(' '));
const stems = (w) => { const b = w.replace(/(ing|ed)$/, ''); return b === w ? [w] : b.length < 2 ? [] : [b, b + 'e', b.replace(/(.)\1$/, '$1'), b.replace(/i$/, 'y')]; };
const verbForm = (x, y) => IRREG.some((g) => g.includes(x) && g.includes(y)) || ((/(ing|ed)$/.test(x) || /(ing|ed)$/.test(y)) && stems(x).some((a) => stems(y).includes(a)));
function guessType({ del, ins, prev }) {
  const d = del.map(plain); const n = ins.map(plain); const p = plain(prev);
  if (d.length + n.length && [...d, ...n].every((w) => ART.test(w))) return 'article';
  if (d.length === 1 && !n.length && PRON.test(d[0]) && /^(which|who|that)$/.test(p)) return 'link';
  if (d.length === 1 && n.length === 1) {
    const [x, y] = [d[0], n[0]]; const s = (u, w) => w === u + 's' || w === u + 'es' || (/y$/.test(u) && w === u.slice(0, -1) + 'ies');
    if (s(x, y) || s(y, x)) return /^(he|she|it|this|that|who|which|what|everyone|everybody)$/.test(p) ? 'sv' : 'plural';
    if (PREP.test(x) && PREP.test(y)) return 'prep';
    if (AGREE.some((g) => g.test(x) && g.test(y))) return 'sv';
    if ((AUX.test(x) && AUX.test(y)) || verbForm(x, y)) return 'tense';
  }
  if (d.length === 2 && d[0] === 'to' && n.length === 1 && verbForm(d[1], n[0])) return 'tense';      // enjoy to read → enjoy reading
  if (d.length + n.length === 1 && PREP.test(d[0] || n[0])) return /^(can|could|must|should|will|would|may|might)$/.test(p) ? 'tense' : 'prep';
  return 'phrase';
}
const ORDER = ['link', 'sv', 'tense', 'plural', 'phrase', 'prep', 'article'];
const trimW = (s) => s.replace(/^[,.;:!?"]+|[,.;:!?"]+$/g, '');
const near = (x, y) => { // สะกดต่างกันตัวเดียว = น่าจะพิมพ์/ฟังผิด ไม่ใช่เลือกคำผิด
  if (Math.abs(x.length - y.length) > 1) return false; let i = 0; while (i < x.length && x[i] === y[i]) i += 1;
  return x.slice(i + 1) === y.slice(i + 1) || x.slice(i) === y.slice(i + 1) || x.slice(i + 1) === y.slice(i);
};
/**
 * ข้อผิดจากผลตรวจเก่า (มีแค่ท่อนเดิมกับท่อนที่แก้) ชนิดเป็นการเดาจากรูปที่เปลี่ยน → ไม่เกิน max ข้อ ชนิดไม่ซ้ำ
 * โจทย์เป็นประโยคเต็มที่แก้จุดอื่นให้แล้ว
 */
export function oldTalkErrors(items, text = '', max = 3) {
  const all = []; const list = items || [];
  for (const it of list) {
    const whole = sentenceOf(text || it.original, it.original); const base = whole.split(/\s+/).length <= MAX_CLAUSE && holds(whole, it.original) ? whole : it.original;
    const ctx = list.reduce((s, o) => (o !== it && holds(s, o.original) && holds(applyFix(s, o.original, o.correct), it.original) ? applyFix(s, o.original, o.correct) : s), base);
    const errs = segments(it.original, it.correct).map((s) => {
      const type = guessType(s); let { del, ins } = s; const raw = del.join(' ');
      if (!del.length) { if (s.next) { del = [s.next]; ins = [...ins, s.next]; } else { del = [s.prev]; ins = [s.prev, ...ins]; } }
      return { span: trimW(del.join(' ')), fix: trimW(ins.join(' ')), type, why: it.thai || '', prev: s.prev, raw };
    }).filter((e) => e.span && plain(e.span) !== plain(e.fix) && e.span.split(' ').length <= 4 && e.fix.split(' ').length <= 5);
    for (const e of errs) {
      if (e.type === 'phrase' && (!e.raw || near(plain(e.span), plain(e.fix)) || /^[A-Z][a-z]{3,}$/.test(e.span))) continue;   // คำแทรก พิมพ์ผิด หรือชื่อเฉพาะ: เดาไม่ได้ว่าผิดเรื่องไหน
      const clause = isolate(it.original, e, errs); if (!holds(clause.sentence, e.span)) continue;
      const sentence = tidy(applyFix(ctx, it.original, clause.sentence)); let { span, fix } = e;
      if (countSpan(sentence, span) > 1 && e.prev && holds(sentence, `${trimW(e.prev)} ${span}`)) { span = `${trimW(e.prev)} ${span}`; fix = `${trimW(e.prev)} ${fix}`.trim(); }
      if (countSpan(sentence, span) !== 1 || sentence.split(' ').length < 4) continue;
      all.push({ span, fix, type: e.type, why: e.why, sentence, fixed: tidy(applyFix(sentence, span, fix)) });
    }
  }
  const seen = new Set(); const long = (e) => Math.max(...e.span.split(' ').map((w) => w.length));
  return all.sort((a, b) => ORDER.indexOf(a.type) - ORDER.indexOf(b.type) || long(b) - long(a)).filter((e) => !seen.has(e.type) && seen.add(e.type)).slice(0, max);
}

/* ───────── ข้อผิดที่เก็บไว้แต่ยังไม่วนซ้ำ (v28) ───────── */
/**
 * ข้อผิดจากผลตรวจเต็มรูปแบบ/เก็บเอง (มีแค่ wrong → correct) → ช่องที่ต้องใช้วนซ้ำ หรือ null ถ้าแปลงไม่ได้
 * @param text งานต้นทาง ('' = ไม่มี ใช้ได้เฉพาะเมื่อ wrong เป็นประโยค)
 */
export function loopFields(e, text = '') {
  const wrong = straight(e.wrong).replace(/\s+/g, ' ').trim(); const correct = straight(e.correct).replace(/\s+/g, ' ').trim(); const n = (x) => x.split(' ').filter(Boolean).length;
  if (!wrong || !correct || /[ก-๙]/.test(wrong + correct)) return null;
  let sentence; let fixed;
  if (n(wrong) >= 5) { sentence = tidy(wrong); fixed = tidy(correct); }
  else { const s = text && sentenceOf(text, wrong); if (!s || !holds(s, wrong) || n(s) > MAX_CLAUSE || n(s) < 3) return null; sentence = s; fixed = applyFix(s, wrong, correct); }
  const d = diffSpan(sentence, fixed); if (!d || !d.span || n(d.span) > 8 || n(d.fix) > 10 || countSpan(sentence, d.span) !== 1 || similar(sentence, fixed) < 0.3) return null;
  const g = segments(sentence, fixed); const habit = habitOf(e) || (g.length === 1 ? guessType(g[0]) : 'phrase'); if (habit === 'spell') return null;
  return { habit, sentence, span: d.span, fix: d.fix, fixed };
}

/** สรุปสำหรับรายงาน */
export function reviewStats(rows) {
  const mine = (rows || []).filter((r) => r.kind === 'review'); const a = mine.flatMap((r) => r.answers || []).filter((x) => !x.r);      // r = ทำซ้ำท้ายด่าน
  return { rounds: mine.filter((r) => r.done).length, skipped: mine.filter((r) => r.skipped).length, total: a.length, ok: a.filter((x) => x.ok).length };
}
