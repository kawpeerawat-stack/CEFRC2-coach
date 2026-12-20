// ตรรกะ "ฝึกพูด/พิมพ์ตามจนผ่าน" (ฟังก์ชันล้วน ไม่แตะ DOM — ทดสอบด้วย Node ได้)
// ที่มา: ประโยคที่ AI แก้ให้ถูก/เป็นธรรมชาติแล้ว คุณครูต้องพูดหรือพิมพ์ตามจากความจำให้ถูกต่อเนื่องหลายครั้ง
// ข้อจำกัดที่ต้องรู้: การ "พูด" ตรวจด้วยระบบถอดเสียงของเบราว์เซอร์ → ใช้เป็นตัวชี้ว่าคำไหนฟังไม่ตรง
// ไม่ใช่คะแนนการออกเสียงที่เชื่อถือได้ (ระบบอาจเดาคำให้ถูกเองจนซ่อนข้อผิด หรือฟังผิดทั้งที่ออกเสียงดี)
import { addDays } from './dates.js';
import { splitSentences } from './fixer-engine.js';

/** ผ่านขั้นเรียนรู้ = ถูกติดกันกี่ครั้ง */
export const NEED_STREAK = 3;
/** วันถึงกำหนดทบทวนหลังผ่านแต่ละขั้น (ขั้น 0 = กำลังเรียน ยังไม่ผ่าน) */
export const INTERVALS = [0, 1, 3, 7, 14, 30];
export const MAX_STAGE = INTERVALS.length - 1;
/** ยอมให้ผิดได้กี่ส่วนของจำนวนคำเป้าหมาย เมื่อ "พูด" (ประโยคสั้นกว่า 10 คำ = ต้องถูกทุกคำ) */
export const SPEAK_TOLERANCE = 0.1;

const FILLERS = new Set(['um', 'uh', 'er', 'erm', 'hmm', 'mm', 'ah', 'eh']);
const IRREGULAR = { "can't": 'can not', cannot: 'can not', "won't": 'will not', "shan't": 'shall not', "ain't": 'is not', "let's": 'let us', gonna: 'going to', wanna: 'want to', gotta: 'got to', okay: 'ok', "y'all": 'you all' };
const IS_BASE = new Set(['i', 'he', 'she', 'it', 'that', 'there', 'here', 'what', 'who', 'where', 'how', 'when', 'why', 'this']);

/** แยกเป็นคำตัวพิมพ์เล็ก ไม่มีเครื่องหมาย ขยายคำย่อ (I'm = I am) เพื่อไม่ให้ระบบถอดเสียงเลือกแบบย่อ/เต็มแล้วถูกนับว่าผิด */
export function tokenize(text) {
  const s = String(text || '').toLowerCase().replace(/[\u2018\u2019\u02bc`]/g, "'").replace(/[-\u2010-\u2015]/g, ' ').replace(/[^\p{L}\p{N}'\s]/gu, ' ');
  const out = [];
  for (let w of s.split(/\s+/)) {
    w = w.replace(/^'+|'+$/g, '');
    if (!w) continue;
    if (IRREGULAR[w]) { out.push(...IRREGULAR[w].split(' ')); continue; }
    let m;
    if ((m = w.match(/^(.+)n't$/))) { out.push(m[1], 'not'); continue; }
    if ((m = w.match(/^(.+)'re$/))) { out.push(m[1], 'are'); continue; }
    if ((m = w.match(/^(.+)'ve$/))) { out.push(m[1], 'have'); continue; }
    if ((m = w.match(/^(.+)'ll$/))) { out.push(m[1], 'will'); continue; }
    if ((m = w.match(/^(.+)'m$/))) { out.push(m[1], 'am'); continue; }
    if ((m = w.match(/^(.+)'d$/))) { out.push(m[1], 'would'); continue; }
    if ((m = w.match(/^(.+)'s$/)) && IS_BASE.has(m[1])) { out.push(m[1], 'is'); continue; }
    out.push(w);
  }
  return out.filter((w) => !FILLERS.has(w));
}

/** จัดแนวคำเป้าหมายกับคำที่ได้ยิน (Levenshtein ระดับคำ) → [{op:'ok'|'sub'|'del'|'ins', t?, h?}] */
export function align(target, heard) {
  const n = target.length; const m = heard.length;
  const d = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = 0; i <= n; i++) d[i][0] = i;
  for (let j = 0; j <= m; j++) d[0][j] = j;
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      d[i][j] = Math.min(d[i - 1][j - 1] + (target[i - 1] === heard[j - 1] ? 0 : 1), d[i - 1][j] + 1, d[i][j - 1] + 1);
    }
  }
  const ops = [];
  let i = n; let j = m;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && d[i][j] === d[i - 1][j - 1] + (target[i - 1] === heard[j - 1] ? 0 : 1)) {
      ops.push(target[i - 1] === heard[j - 1] ? { op: 'ok', t: target[i - 1], h: heard[j - 1] } : { op: 'sub', t: target[i - 1], h: heard[j - 1] });
      i--; j--;
    } else if (i > 0 && d[i][j] === d[i - 1][j] + 1) { ops.push({ op: 'del', t: target[i - 1] }); i--; }
    else { ops.push({ op: 'ins', h: heard[j - 1] }); j--; }
  }
  return ops.reverse();
}

/**
 * ให้คะแนนหนึ่งครั้งที่พยายาม
 * mode 'speak': ผิดได้ ≤ 10% ของคำ (ปัดลง) · mode 'type': ต้องถูกทุกคำ (สะกดผิด = ผิด; ตัวพิมพ์ใหญ่/เครื่องหมาย ไม่นับ)
 * @returns {{pass:boolean, errors:number, total:number, allowed:number, accuracy:number, ops:object[], pairs:{target:string,heard:string}[], missed:string[], extra:string[]}}
 */
export function scoreAttempt(targetText, heardText, { mode = 'speak' } = {}) {
  const t = tokenize(targetText); const hd = tokenize(heardText);
  const ops = align(t, hd);
  const pairs = ops.filter((o) => o.op === 'sub').map((o) => ({ target: o.t, heard: o.h }));
  const missed = ops.filter((o) => o.op === 'del').map((o) => o.t);
  const extra = ops.filter((o) => o.op === 'ins').map((o) => o.h);
  const errors = pairs.length + missed.length + extra.length;
  const total = t.length;
  const allowed = mode === 'type' ? 0 : Math.floor(total * SPEAK_TOLERANCE);
  return { pass: total > 0 && hd.length > 0 && errors <= allowed, errors, total, allowed, accuracy: total ? Math.max(0, 1 - errors / total) : 0, ops, pairs, missed, extra };
}

/** ผิดเกินครึ่ง = น่าจะพูดคนละประโยค/พึมพำ/เครื่องฟังไม่รู้เรื่อง: ไม่ควรนับเป็นสถิติรายคำ (ไม่งั้นทุกคำในประโยคจะกลายเป็น "คำที่พลาดบ่อย") */
export const isNoisy = (score) => score.total > 0 && score.errors / score.total > 0.5;

/** คำเป้าหมายที่พลาดในครั้งนี้ (แทนที่ด้วยคำอื่นหรือตกหล่น) — ใช้นับ "คำที่พลาดบ่อย" */
export const missesOf = (score) => [...score.pairs.map((p) => p.target), ...score.missed];

/**
 * หาคำที่ระบบถอดเสียงได้ไม่ตรงกับที่ผู้พูดตั้งใจ (เทียบข้อความจากระบบก่อนแก้ กับข้อความที่ผู้ใช้แก้แล้ว)
 * ข้ามถ้าผู้ใช้เขียนใหม่เกือบทั้งหมด (ไม่ใช่ข้อผิดของระบบถอดเสียง) · คืน [{intended, heard, sentence}]
 */
export function asrDiffs(asrText, editedText, max = 8) {
  const a = String(asrText || '').trim();
  const e = String(editedText || '').trim();
  if (!a || !e) return [];
  const s = scoreAttempt(e, a);
  if (!s.total || s.errors / s.total > 0.4) return [];
  const sentences = splitSentences(e);
  const seen = new Set();
  const out = [];
  for (const p of s.pairs) {
    if (p.target.length < 2 || /^\d+$/.test(p.target) || /^\d+$/.test(p.heard)) continue;
    const key = p.target + '>' + p.heard;
    if (seen.has(key)) continue;
    seen.add(key);
    const sentence = sentences.find((x) => tokenize(x).includes(p.target)) || '';
    out.push({ intended: p.target, heard: p.heard, sentence });
    if (out.length >= max) break;
  }
  return out;
}

/* ───────── สถานะการเรียนรู้ของแต่ละประโยค ───────── */
export function newDrill({ id, text, original = '', thai = '', cue = '', watch = [], source = null }, today) {
  return {
    id, text: String(text).trim(), original: String(original).trim(), thai, cue, watch, source,
    streak: 0, stage: 0, passes: 0, tries: 0, due: today, misses: {}, confusions: {}, lastAt: null, createdAt: new Date().toISOString(),
  };
}

/** บันทึกผลหนึ่งครั้ง คืนระเบียนใหม่ (ไม่แก้ของเดิม) */
export function applyAttempt(d, { passed, misses = [], pairs = [] }, today) {
  const n = { ...d, misses: { ...(d.misses || {}) }, confusions: { ...(d.confusions || {}) }, tries: d.tries + 1, lastAt: today };
  for (const w of misses) n.misses[w] = (n.misses[w] || 0) + 1;
  for (const { target, heard } of pairs) {      // คำที่ระบบฟังเป็นอีกคำ เช่น "think>sink" (เก็บไม่เกิน 30 คู่)
    const k = target + '>' + heard;
    if (n.confusions[k] || Object.keys(n.confusions).length < 30) n.confusions[k] = (n.confusions[k] || 0) + 1;
  }
  if (passed) {
    n.passes = d.passes + 1; n.streak = d.streak + 1;
    const need = d.stage === 0 ? NEED_STREAK : 1;
    if (n.streak >= need) { n.stage = Math.min(MAX_STAGE, d.stage + 1); n.streak = 0; n.due = addDays(today, INTERVALS[n.stage]); }
  } else {
    n.streak = 0;
    if (d.stage > 0) { n.stage = 0; n.due = today; }   // ทบทวนแล้วทำไม่ได้ → กลับไปเรียนใหม่
  }
  return n;
}

export const isDue = (d, today) => d.due <= today;
export const statusOf = (d) => (d.stage >= 1 ? 'passed' : d.tries === 0 ? 'new' : 'learning');
export const STATUS_TH = { new: 'ใหม่', learning: 'กำลังเรียน', passed: 'ผ่านแล้ว' };

/** รวมคู่ "ตั้งใจพูด > ระบบฟังเป็น" จากทุกประโยค เรียงจากบ่อยสุด */
export function topConfusions(drills, n = 8) {
  const c = {};
  for (const d of drills) for (const [k, v] of Object.entries(d.confusions || {})) c[k] = (c[k] || 0) + v;
  return Object.entries(c).map(([k, count]) => { const [target, heard] = k.split('>'); return { target, heard, count }; })
    .sort((a, b) => b.count - a.count || (a.target < b.target ? -1 : 1)).slice(0, n);
}

export function drillStats(drills, today) {
  const miss = {};
  let due = 0; let passed = 0; let learning = 0;
  for (const d of drills) {
    if (isDue(d, today)) due += 1;
    if (d.stage >= 1) passed += 1; else learning += 1;
    for (const [w, c] of Object.entries(d.misses || {})) miss[w] = (miss[w] || 0) + c;
  }
  const topMisses = Object.entries(miss).map(([word, count]) => ({ word, count })).sort((a, b) => b.count - a.count || (a.word < b.word ? -1 : 1)).slice(0, 8);
  return { total: drills.length, due, passed, learning, topMisses };
}

/** คำใบ้ตอนซ่อนประโยค: ขึ้นต้นด้วยกี่คำ */
export const firstWords = (text, n = 2) => String(text || '').trim().split(/\s+/).slice(0, n).join(' ');
