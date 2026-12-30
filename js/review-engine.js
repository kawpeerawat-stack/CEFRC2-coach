// ด่านทบทวนก่อนบทเรียน (v25) — ฟังก์ชันล้วน: เลือกข้อผิดที่ถึงกำหนด จัดรูปโจทย์ตามรอบ และตรวจคำตอบ
//  รอบ 1 ประโยคเดิมของผู้เรียน ขีดจุดผิดให้ → รอบ 2 ประโยคใหม่ผิดแบบเดียวกัน (บางครั้งเป็นประโยคที่ถูกอยู่แล้ว) → รอบ 3 ประโยคเดิม หาจุดผิดเอง
import { HABIT_ITEMS, findHabit } from './data/habits.js';
import { spellNumbers, alignNumbers } from './numbers.js';
import { diffSpan, fixOk, itemOk, plain, similar, dueRedo, habitOf, holds, isolate, tidy, straight, sentenceOf, applyFix, countSpan, MAX_CLAUSE } from './habits-engine.js';

export const REVIEW_SIZE = 3;
export const PASS_TRIES = 2;      // ถูกภายใน 2 ครั้ง = ผ่านรอบ
export const MAX_PER_TALK = 4;    // ข้อผิดที่เก็บต่อการพูดหนึ่งครั้ง
export const MAX_PER_TYPE = 2;
export const FORM_TH = { own: 'ประโยคของคุณครู · ผิดตรงที่ขีดไว้', find: 'ประโยคของคุณครู · หาจุดผิดเอง', new: 'ประโยคใหม่ · อาจผิดหรือถูกอยู่แล้ว', ok: 'ประโยคใหม่ · อาจผิดหรือถูกอยู่แล้ว' };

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

/** โจทย์ของข้อผิดหนึ่งข้อตามรอบ (box 0, 1, 2) */
export function buildItem(e, { spoken = false, used = new Set() } = {}) {
  const base = { id: e.id, habit: habitOf(e), why: e.note || '' }; const box = e.box || 0;
  if (box === 1) {
    const ok = hash(e.id + e.due) % 4 === 0;   // ราว 1 ใน 4 เป็นประโยคที่ถูกอยู่แล้ว
    const t = e.twin && (!spoken || speakable(e.twin.wrong, e.twin.right)) ? e.twin : null;
    if (t) return { ...base, key: 'twin:' + e.id, form: ok ? 'ok' : 'new', th: t.th, sentence: ok ? t.right[0] : t.wrong, right: t.right };
    const list = bank(base.habit, { spoken, used });
    if (list.length) return { ...fromBank(list[hash(e.id) % list.length], ok), id: e.id };
  }
  return { ...base, key: 'own:' + e.id, form: box >= 2 ? 'find' : 'own', th: e.th || '', sentence: e.sentence, span: e.wrong, fix: e.fix || '', right: [e.fixed || e.sentence] };
}

/** ชนิดที่ผิดบ่อย: จากข้อที่ยังแก้ไม่ได้ก่อน แล้วจุดเน้นของสัปดาห์ */
export function topHabits(errors, focus = []) {
  const n = {}; errors.filter((e) => !e.resolved && e.sentence).forEach((e) => { const k = habitOf(e); if (k && k !== 'spell') n[k] = (n[k] || 0) + (e.count || 1); });
  return [...new Set([...Object.keys(n).sort((a, b) => n[b] - n[a]), ...focus])].filter((k) => k !== 'spell' && findHabit(k));
}

/**
 * เลือกโจทย์ size ข้อ: ข้อที่ถึงกำหนด (ทักษะเดียวกันก่อน → ชนิดที่ผิดบ่อย → ค้างนานสุด) ไม่ซ้ำประโยค ไม่เกินชนิดละ 2
 * ไม่พอเติมด้วยข้อฝึกในแอปชนิดที่ผิดบ่อย (ราว 1 ใน 3 เป็นประโยคที่ถูกอยู่แล้ว)
 */
export function pickReview({ errors = [], today, skill = 'write', size = REVIEW_SIZE, focus = [], used = [], salt = '' }) {
  const spoken = skill === 'speak'; const seen = new Set(used); const top = topHabits(errors, focus); const rank = (e) => { const i = top.indexOf(habitOf(e)); return i < 0 ? 99 : i; };
  const usable = (e) => habitOf(e) && habitOf(e) !== 'spell' && holds(e.sentence, e.wrong) && (!spoken || speakable(e.sentence, e.fixed || ''));
  const due = dueRedo(errors, today).filter(usable).sort((a, b) => ((a.skill || 'write') === skill ? 0 : 1) - ((b.skill || 'write') === skill ? 0 : 1) || rank(a) - rank(b) || a.due.localeCompare(b.due) || String(a.createdAt).localeCompare(String(b.createdAt)));
  const out = []; const lines = new Set(); const by = {};
  const take = (cap) => { for (const e of due) {
    if (out.length >= size) return; const k = habitOf(e); const line = plain(e.fixed || e.sentence);
    if (out.some((x) => x.id === e.id) || lines.has(line) || (by[k] || 0) >= cap) continue;
    const it = buildItem(e, { spoken, used: seen }); lines.add(line); by[k] = (by[k] || 0) + 1; seen.add(it.key); out.push(it);
  } };
  take(MAX_PER_TYPE); take(Infinity);
  const types = top.slice(0, 3); let k = hash(salt + today + skill);
  for (let guard = 0; types.length && out.length < size && guard < 12; guard += 1, k += 1) {
    const list = bank(types[guard % types.length], { spoken, used: seen }).filter((x) => !out.some((o) => o.key === x.id)); if (!list.length) continue;
    const x = list[k % list.length]; seen.add(x.id); out.push(fromBank(x, k % 3 === 0));
  }
  return out;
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
function guessType({ del, ins, prev }) {
  const d = del.map(plain); const n = ins.map(plain); const p = plain(prev);
  if (d.length + n.length && [...d, ...n].every((w) => ART.test(w))) return 'article';
  if (d.length === 1 && !n.length && PRON.test(d[0]) && /^(which|who|that)$/.test(p)) return 'link';
  if (d.length === 1 && n.length === 1) {
    const [x, y] = [d[0], n[0]]; const s = (u, w) => w === u + 's' || w === u + 'es' || (/y$/.test(u) && w === u.slice(0, -1) + 'ies');
    if (s(x, y) || s(y, x)) return /^(he|she|it|this|that|who|which|what|everyone|everybody)$/.test(p) ? 'sv' : 'plural';
    if (PREP.test(x) && PREP.test(y)) return 'prep';
  }
  return 'phrase';
}
const ORDER = ['link', 'sv', 'plural', 'phrase', 'prep', 'article'];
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

/** สรุปสำหรับรายงาน */
export function reviewStats(rows) {
  const mine = (rows || []).filter((r) => r.kind === 'review'); const a = mine.flatMap((r) => r.answers || []);
  return { rounds: mine.filter((r) => r.done).length, skipped: mine.filter((r) => r.skipped).length, total: a.length, ok: a.filter((x) => x.ok).length };
}
