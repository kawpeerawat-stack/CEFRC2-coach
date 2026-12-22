// พยางค์ที่เน้นของคำภาษาอังกฤษ (v19) — ฟังก์ชันล้วน ไม่แตะ DOM
// ตำแหน่งมาจากพจนานุกรมเสียง (ดู tools/build-stress.py) ไม่ใช่ AI · คำพยางค์เดียว คำที่ไม่มีในพจนานุกรม และชื่อไทย = ไม่ขีด
import { STRESS, STRESS_US, STRESS_SHIFT } from './data/stress-data.js';
import { nameWords } from './drill-engine.js';

const n36 = (c) => parseInt(c, 36);
let uk = null; let us = null; let shift = null;
function load() {
  if (uk) return;
  const read = (s) => new Map(s.split(' ').map((x) => [x.slice(0, -2), [n36(x[x.length - 2]), n36(x[x.length - 1])]]));
  uk = read(STRESS); us = read(STRESS_US);
  shift = new Map(STRESS_SHIFT.split(' ').map((x) => { const e = x.slice(-4); return [x.slice(0, -4), { noun: [n36(e[0]), n36(e[1])], verb: [n36(e[2]), n36(e[3])] }]; }));
}

/** คำหน้าแบบนี้ คำถัดไปน่าจะเป็นกริยา (ใช้กับคำอย่าง record, present ที่เน้นต่างกันตามชนิดคำ) */
const VERB_CUE = new Set("to will would can could should must may might shall not don't didn't doesn't won't can't couldn't wouldn't i you we they who please let's i'll we'll you'll they'll i'd we'd they'd always often usually never".split(' '));
const DET = new Set("a an the my your his her its our their this that these those some any no every each another".split(' '));
const AFTER_VERB = new Set([...DET, 'it', 'them', 'him', 'me', 'us', 'you', 'how', 'what', 'yourself', 'myself', 'themselves']);
const low = (x) => String(x || '').toLowerCase().replace(/’/g, "'");
const looksVerb = (prev, next) => (DET.has(low(prev)) ? false : VERB_CUE.has(low(prev)) || AFTER_VERB.has(low(next)));

/**
 * ตำแหน่งพยางค์ที่เน้น [เริ่ม, จบ) ของคำเดียว หรือ null
 * prev/next = คำก่อนหน้า/ถัดไป (ช่วยแยกนาม/กริยาของคำอย่าง record, present)
 */
export function stressOf(word, { accent = 'en-GB', prev = '', next = '' } = {}) {
  load();
  const w = String(word || '').toLowerCase().replace(/’/g, "'").replace(/'s?$/, '');
  if (!/^[a-z]{3,}$/.test(w)) return null;
  const base = shift.has(w) ? w : w.endsWith('s') && shift.has(w.slice(0, -1)) ? w.slice(0, -1) : '';
  if (base) return shift.get(base)[looksVerb(prev, next) ? 'verb' : 'noun'];
  return (accent === 'en-US' && us.get(w)) || uk.get(w) || null;
}
/** คำที่เน้นต่างกันเมื่อเป็นนามกับกริยา */
export const isShift = (word) => { load(); const w = String(word || '').toLowerCase(); return shift.has(w) || (w.endsWith('s') && shift.has(w.slice(0, -1))); };

/**
 * แบ่งข้อความเป็นท่อน ๆ [{ text, on }] · on = พยางค์ที่ต้องเน้น (ต่อกันแล้วได้ข้อความเดิมทุกตัวอักษร)
 */
export function stressParts(text, { accent = 'en-GB', names = [] } = {}) {
  const s = String(text ?? '');
  const skip = nameWords(s, names);
  const out = [];
  const push = (t, on = false) => { if (!t) return; const l = out[out.length - 1]; if (l && !l.on && !on) l.text += t; else out.push({ text: t, on }); };
  const re = /[A-Za-z]+(?:['’][A-Za-z]+)*/g;
  let at = 0;
  const ws = [...s.matchAll(re)];
  for (let i = 0; i < ws.length; i++) {
    const m = ws[i];
    const r = skip.has(m[0].toLowerCase()) ? null : stressOf(m[0], { accent, prev: ws[i - 1]?.[0], next: ws[i + 1]?.[0] });
    if (!r) continue;
    push(s.slice(at, m.index + r[0]));
    push(s.slice(m.index + r[0], m.index + r[1]), true);
    at = m.index + r[1];
  }
  push(s.slice(at));
  return out;
}

/** 're-SPON-si-ble' → { word, syl:['re','spon','si','ble'], at:1 } (ใช้ในแบบทดสอบพยางค์เน้นของบทเรียน) */
export function parseSyllables(spec) {
  const parts = String(spec).split('-');
  const at = parts.findIndex((p) => p.length > 0 && p === p.toUpperCase());
  return { word: parts.join('').toLowerCase(), syl: parts.map((p) => p.toLowerCase()), at };
}
