// รูปที่ต้องตามหลังกริยาของบท (v29) — ฟังก์ชันล้วน ตรวจในเครื่อง ไม่ใช้เครดิต
// จับเฉพาะรูปที่ผิดแน่ เช่น examine at, enable + คน + กริยาไม่มี to, benefit for · ไม่แน่ใจ = ไม่ตัดสินว่าผิด
import { forms, tokens, normText } from './lessons-engine.js';
import { words as toks } from './tense-check.js';

const set = (s) => new Set(s.split(' '));
const BE = /^(is|are|am|was|were|be|been|being)$/;
const NOT_ADV = set('family supply reply ally bully fly rally assembly july italy apply rely early only daily weekly monthly yearly');
const isAdv = (w) => (/^\w{2,}ly$/.test(w || '') && !NOT_ADV.has(w)) || /^(also|always|often|never|now|just|even|still|not|really)$/.test(w || '');
const DET = set('a an the this that these those some any no its their our my his her your more extra less enough great good big real full strong new much many of for from in under with provide provides provided give gives gave given offer offers offered raise raised get gets got has have had');
const PERSON = set('students student children child people teachers teacher parents parent them us me him her you everyone pupils learners staff workers families kids adults patients customers passengers trees friends players');
const POSS = set('the a an our their his her my your its these those');
const TIME = set('year month week summer winter spring autumn term decade day night time weekend semester few past last next following');
/** กริยาช่องที่ 1 ที่พบบ่อยหลังคน (ใช้ดูว่าลืม to) */
const BASE = set('use do read learn speak try study register plan work practise practice share ask join go take make write improve become be have get think understand eat sleep play borrow buy help grow choose listen finish follow explore create express develop');
/** ช่องที่ 1 ที่ไม่ใช้เป็นคำนาม (หลัง lead to / result in ต้องเป็นคำนามหรือ -ing) */
const V_ONLY = set('improve become learn make give have be get reduce speak write go do think teach spend create provide produce eat buy choose sleep grow borrow feel lose keep understand');
const OBJ = { examine: 'the results', review: 'the plan', monitor: 'their progress', assess: 'students', evaluate: 'the project', analyse: 'the data', consider: 'the cost', support: 'students', fund: 'the club', enhance: 'our lessons', benefit: 'students', reduce: 'costs', prevent: 'mistakes', cause: 'problems', encourage: 'students', enable: 'students', allow: 'students' };
const TO_V = set('enable allow encourage cause');
const ONE_WAY = set('reduce cut examine review consider monitor assess evaluate analyse support encourage enable allow fund enhance benefit cause prevent lead result contribute');
const BAD_PREP = /^(at|about|to|for|on|with|of|by|into|from)$/;
const OK_PREP = { benefit: /^from$/, allow: /^for$/ };
const PLURAL_OWNER = /\b(students|teachers|parents|schools|classes|friends|workers|girls|boys|patients|colleagues|doctors|families|countries|companies|players|farmers)'s\b/;

/** ตำแหน่งของกริยา (หรือวลีกริยา) ในคำตอบ → { i, end, w } */
function find(t, lemma) {
  const [head, ...rest] = tokens(lemma); const hs = new Set(forms(head));
  for (let i = 0; i < t.length; i++) if (hs.has(t[i]) && rest.every((r, k) => t[i + 1 + k] === r)) return { i, end: i + 1 + rest.length, w: t[i] };
  return null;
}
const back = (t, i) => { let j = i - 1; while (j >= 0 && isAdv(t[j])) j -= 1; return t[j] || ''; };
const ahead = (t, i) => { let j = i; while (j < t.length && isAdv(t[j])) j += 1; return j; };
const bad = (msg, habit) => ({ ok: false, msg, habit });
const q = (s) => `“${s}”`;

/** กริยาหลัง to ในฉบับตัวอย่าง (enable students to learn → learn) */
function modelVerb(item, lemma) {
  const m = toks(item.model); const at = find(m, lemma) || [item.word, ...(item.alt || [])].map((x) => find(m, x)).find(Boolean); if (!at) return '';
  for (let k = at.end; k < Math.min(m.length - 1, at.end + 7); k++) if (m[k] === 'to') return m[k + 1]; return '';
}
/** คำสำคัญของโจทย์ที่อยู่หน้า/หลังกริยาในฉบับตัวอย่าง */
function roles(item, lemma) {
  const m = toks(item.model); const at = find(m, lemma) || find(m, item.word); if (!at) return null; const st = (w) => w.replace(/s$/, '');
  const pick = (part) => (item.keep || []).flatMap((k) => tokens(k)).map(st).filter((k) => part.map(st).includes(k)); return { before: pick(m.slice(0, at.i)), after: pick(m.slice(at.end)) };
}

/**
 * @param lemma คำของบทที่ผู้เรียนใช้ (item.word หรือคำใน item.alt)
 * @returns {{ ok:boolean, msg?:string, habit?:string }} ok=false เฉพาะเมื่อแน่ใจ
 */
export function checkFrame(item, answer, lemma) {
  const poss = normText(answer).match(PLURAL_OWNER); if (poss) return bad(`แสดงความเป็นเจ้าของของคำพหูพจน์ที่ลงท้าย s ใช้ ' ตัวเดียว: ${poss[1]}' ไม่ใช่ ${poss[1]}'s`, 'plural');
  const t = toks(answer); const head = tokens(lemma)[0]; const v = head === 'analyze' ? 'analyse' : head; const at = find(t, lemma); if (!at) return { ok: true };
  const prev = back(t, at.i); const n = ahead(t, at.end); const next = t[n] || ''; const whole = tokens(lemma).length > 1; const isBase = at.w === head; const isS = forms(head)[1] === at.w;
  const passive = BE.test(prev) && !/ing$/.test(at.w); const noun = (isBase || isS) && DET.has(t[at.i - 1] || '') && !/^(to)$/.test(prev);

  if (!whole && OBJ[v] && !passive && !noun) {
    const eg = `${v} + ${OBJ[v]}`;
    if (v === 'fund' && next === 'money') return bad('fund แปลว่าให้เงินอยู่แล้ว ไม่ต้องมี money: fund + สิ่งที่ได้รับเงิน', 'phrase');
    if (v === 'benefit' && /^(good|better|best|well)$/.test(next)) return bad(`benefit แปลว่าเป็นประโยชน์ต่ออยู่แล้ว ไม่ต้องมี ${q(next)}: ${eg}`, 'phrase');
    if (TO_V.has(v) && next === 'to') return bad(`ต้องบอกก่อนว่าใคร: ${v} + คน + to + กริยาช่อง 1`, 'phrase');
    if (BAD_PREP.test(next) && !OK_PREP[v]?.test(next)) return bad(`หลัง ${q(at.w)} ตามด้วยกรรมได้เลย ไม่มี ${q(next)}: ${eg}`, 'prep');
    if (!next && !t.some((w) => /^(that|which|who|what|how)$/.test(w))) return bad(`${q(at.w)} ต้องมีกรรมตามหลัง: ${eg}`, 'phrase');
  }
  if (!whole && TO_V.has(v) && !passive && !noun) {
    const mv = modelVerb(item, lemma); const fs = mv ? new Set(forms(mv)) : null; const k = fs ? t.findIndex((w, i) => i >= at.end && fs.has(w)) : -1;
    const joined = k > 0 && /^(and|or|then)$/.test(t[k - 1]) && t.slice(at.end, k).includes('to');      // to go out and try
    if (k > 0 && !joined && back(t, k) !== 'to') return bad(`หลังคนต้องมี to ก่อนกริยา: ${v} + ${PERSON.has(t[k - 1]) ? t[k - 1] : 'คน'} + to ${mv}`, 'tense');
    if (k > 0 && t[k] !== mv) return bad(`หลัง to ใช้กริยาช่อง 1: to ${mv}`, 'tense');
    if (k < 0) for (let i = at.end; i < t.length - 1; i++) if (PERSON.has(t[i]) && BASE.has(t[i + 1])) return bad(`หลังคนต้องมี to ก่อนกริยา: ${v} + ${t[i]} + to ${t[i + 1]}`, 'tense');
  }
  if (v === 'prevent' && !passive) {
    const rest = t.slice(at.end); const f = rest.indexOf('from');
    if (f < 0 && rest.some((w, i) => w === 'to' && BASE.has(rest[i + 1] || '') && rest.slice(0, i).some((x) => PERSON.has(x)))) return bad('prevent + คน + from + กริยาเติม -ing (ไม่ใช้ to)', 'prep');
    if (f >= 0 && (BASE.has(rest[f + 1] || '') || rest[f + 1] === 'happen')) return bad(`หลัง from ใช้กริยาเติม -ing (ตอนนี้เขียน ${q(rest[f + 1])})`, 'tense');
  }
  if (/^(lead to|result in|contribute to)$/.test(lemma)) {
    if (V_ONLY.has(next)) return bad(`หลัง ${q(lemma)} ต้องเป็นคำนามหรือกริยาเติม -ing (ตอนนี้เขียน ${q(next)})`, 'tense');
    if (/^(i|we|they|he|she|you)$/.test(next)) return bad(`หลัง ${q(lemma)} ต้องเป็นคำนามหรือกริยาเติม -ing ไม่ใช่ทั้งประโยค`, 'link');
    if (PERSON.has(next) && BASE.has(t[n + 1] || '')) return bad(`หลัง ${q(lemma)} ใช้ ${next} + กริยาเติม -ing (ตอนนี้เขียน ${q(t[n + 1])})`, 'tense');
  }
  if (/^(rise|decline|fall|drop)$/.test(v) && !noun) {
    if ((POSS.has(next) && !TIME.has(t[n + 1] || '')) || PERSON.has(next)) return bad(`${q(v)} ไม่มีกรรม (สิ่งนั้นเปลี่ยนเอง) ถ้าจะบอกว่าทำให้สิ่งอื่นเปลี่ยน ใช้ increase หรือ reduce`, 'phrase');
  }
  if (/^(increase|rise|decline|double)$/.test(v) && !noun && next === 'to' && BASE.has(t[n + 1] || '')) return bad(`หลัง ${q(at.w)} ต้องเป็นสิ่งที่เปลี่ยน หรือ to + ตัวเลข ไม่ใช่ to + กริยา`, 'phrase');
  if (v === 'double' && /^(time|times|two|twice)$/.test(next)) return bad('double แปลว่าเพิ่มเป็นสองเท่าอยู่แล้ว ไม่ต้องมีคำอื่นตามหลัง', 'phrase');
  if (/^(tend to|be likely to|appear to|seem to|may|can|might|will probably)$/.test(lemma)) {
    const w = next; const fine = /^(need|feed|speed|succeed|proceed|exceed|bring|sing|ring|cling|be|focus|discuss|miss|pass|cross|express|process|guess|press|dress|access)$/.test(w);
    if (w === 'to' || (!fine && (/^(is|are|am|was|were|has|had|does|did|goes|went)$/.test(w) || /[a-z]{2,}(ed|ing)$/.test(w) || (/[a-z]{2,}s$/.test(w) && (BASE.has(w.replace(/s$/, '')) || BASE.has(w.replace(/es$/, '')) || /^(makes|damages|walks|works|comes|replaces|causes|becomes)$/.test(w)))))) return bad(`หลัง ${q(lemma.replace(/^be /, ''))} ใช้กริยาช่อง 1 ไม่เติมอะไร (ตอนนี้เขียน ${q(w)})`, 'tense');
  }
  // ใครทำอะไร: สิ่งที่อยู่หน้ากับหลังกริยาสลับกันทั้งคู่ = ความหมายกลับด้าน
  if (ONE_WAY.has(v) && !passive && !noun && !(v === 'benefit' && next === 'from')) {
    const r = roles(item, lemma); const st = (w) => w.replace(/s$/, ''); const B = t.slice(0, at.i).map(st); const A = t.slice(at.end).map(st);
    if (r && r.before.length && r.after.length && r.before.every((w) => A.includes(w) && !B.includes(w)) && r.after.every((w) => B.includes(w) && !A.includes(w))) return bad(`ความหมายกลับด้าน: สิ่งที่ทำให้เกิดผลต้องอยู่หน้า ${q(at.w)}`, 'phrase');
  }
  return { ok: true };
}

/** ตัวสะกดที่ใกล้กับคำในโจทย์ (Snaller → smaller) เป็นแค่ข้อสังเกต ไม่ทำให้ไม่ผ่าน */
export function spellNotes(item, answer) {
  const known = new Set([...tokens(item.prompt), ...tokens(item.model), ...tokens(item.word), ...(item.alt || []).flatMap((x) => tokens(x))]); const long = [...known].filter((w) => w.length >= 5); const out = [];
  for (const w of new Set(tokens(answer))) {
    if (w.length < 5 || known.has(w) || long.some((k) => w.startsWith(k.slice(0, -1)) || k.startsWith(w.slice(0, -1)) || forms(k).includes(w))) continue;
    const hit = long.find((k) => oneOff(w, k)); if (hit) out.push([w, hit]);
  }
  return out.slice(0, 2);
}
function oneOff(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false; let i = 0; while (i < a.length && a[i] === b[i]) i += 1;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
}
