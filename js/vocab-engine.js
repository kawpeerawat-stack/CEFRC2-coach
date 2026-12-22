// ตัวช่วยคำศัพท์จากบทอ่าน/บทฟัง (v15) — ฟังก์ชันล้วน ไม่แตะ DOM/DB ทดสอบได้ด้วย node
// หาประโยคตัวอย่างจากบทจริง แบ่งข้อความเพื่อไฮไลต์ จัดกลุ่มตามระดับ เลือกเสียงผู้พูด ตรวจคลังข้อมูล และกรองผลอธิบายคำจาก AI
import { englishVoices } from './pron-engine.js';

export const LEVELS = ['B1', 'B2', 'C1', 'C2'];
export const TOPICS = {
  education: 'การศึกษา', health: 'สุขภาพ', food: 'อาหาร', travel: 'การเดินทาง', nature: 'ธรรมชาติ', environment: 'สิ่งแวดล้อม',
  work: 'การทำงาน', history: 'ประวัติศาสตร์', psychology: 'จิตวิทยา', urban: 'เมือง', language: 'ภาษา', science: 'วิทยาศาสตร์',
  media: 'สื่อและเทคโนโลยีดิจิทัล', technology: 'เทคโนโลยี', lifestyle: 'ชีวิตประจำวัน',
};
const LEVEL_RANK = Object.fromEntries(LEVELS.map((l, i) => [l, i]));

/** เรียงตามระดับ (คงลำดับเดิมภายในระดับเดียวกัน) */
export const sortByLevel = (items) => items.map((it, i) => [it, i])
  .sort((a, b) => (LEVEL_RANK[a[0].level] ?? 9) - (LEVEL_RANK[b[0].level] ?? 9) || a[1] - b[1]).map((x) => x[0]);

/** รวมข้อมูลเสริม (topic/vocab/situation) เข้ากับรายการเดิม โดยไม่ทับค่าที่มีอยู่แล้ว */
export const withExtra = (items, extra) => items.map((it) => (extra[it.id] ? { ...extra[it.id], ...it } : it));

const norm = (s) => String(s || '').replace(/[’‘]/g, "'");
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** regex ของคำ/วลี: ไม่สนตัวพิมพ์ ช่องว่างกี่ตัวก็ได้ และต้องไม่อยู่กลางคำอื่น */
export function phraseRegex(w, flags = 'i') {
  const body = norm(w).trim().split(/\s+/).map((x) => esc(x).replace(/'/g, "['’]")).join('\\s+');
  return new RegExp(`(?<![A-Za-z'’])${body}(?![A-Za-z])`, flags);
}

/** ข้อความทั้งหมดของรายการ (บทอ่าน / บทสนทนา / สคริปต์เดิม) */
export function textOf(item) {
  if (item.passage) return item.passage.join('\n');
  if (item.lines) return item.lines.map((l) => l.text).join('\n');
  return item.ttsScript || '';
}

/** แบ่งประโยคอย่างง่าย (จุด ? ! ตามด้วยช่องว่าง หรือขึ้นบรรทัดใหม่) */
export function splitSentences(text) {
  return norm(text).split(/\n+/).flatMap((para) => para.match(/[^.!?]+(?:[.!?]+["')\]]?|$)/g) || [])
    .map((s) => s.trim()).filter(Boolean);
}

/** คำศัพท์ของรายการ พร้อมประโยคจริงที่คำนั้นปรากฏ; found=false ถ้าหาไม่เจอ (ใช้ตรวจคลัง) */
export function vocabOf(item) {
  const sents = splitSentences(textOf(item));
  return (item.vocab || []).map((v) => {
    const re = phraseRegex(v.w);
    const sentence = sents.find((s) => re.test(s)) || '';
    return { ...v, sentence, found: Boolean(sentence) };
  });
}

/** จัดกลุ่มตามระดับ เรียง B1→C2 ไม่รวมระดับที่ว่าง */
export function groupByLevel(vocab) {
  return LEVELS.map((lv) => ({ level: lv, items: vocab.filter((v) => v.lv === lv) })).filter((g) => g.items.length);
}

/** แบ่งข้อความเป็นชิ้นเพื่อไฮไลต์: [{ text, vocab? }] — วลียาวก่อน ไม่ซ้อนกัน ครั้งแรกที่พบเท่านั้น (ถ้า firstOnly)
 *  seen: Set ที่ใช้ร่วมกันหลายย่อหน้า/หลายบรรทัด เพื่อไฮไลต์แค่ครั้งแรกของทั้งบท */
export function highlightSegments(text, vocab, { firstOnly = true, seen = new Set() } = {}) {
  const src = norm(text);
  const marks = [];
  const used = seen;
  [...(vocab || [])].sort((a, b) => b.w.length - a.w.length).forEach((v) => {
    if (firstOnly && used.has(v.w)) return;
    const re = phraseRegex(v.w, 'gi');
    let m;
    while ((m = re.exec(src))) {
      const s = m.index; const e = s + m[0].length;
      if (!marks.some((k) => s < k.e && e > k.s)) {
        marks.push({ s, e, v }); used.add(v.w);
        if (firstOnly) break;
      }
    }
  });
  marks.sort((a, b) => a.s - b.s);
  const out = []; let at = 0;
  marks.forEach((k) => { if (k.s > at) out.push({ text: src.slice(at, k.s) }); out.push({ text: src.slice(k.s, k.e), vocab: k.v }); at = k.e; });
  if (at < src.length) out.push({ text: src.slice(at) });
  return out;
}

/** สรุปความครอบคลุมหัวข้อ: [{ topic, th, total, passed }] เรียงตามชื่อไทย */
export function topicCoverage(items, passedIds = new Set()) {
  const map = new Map();
  items.forEach((it) => {
    const t = it.topic || 'lifestyle';
    const row = map.get(t) || { topic: t, th: TOPICS[t] || t, total: 0, passed: 0 };
    row.total += 1; if (passedIds.has(it.id)) row.passed += 1;
    map.set(t, row);
  });
  return [...map.values()].sort((a, b) => b.total - a.total || a.th.localeCompare(b.th, 'th'));
}

/**
 * ให้ผู้พูดแต่ละคนได้เสียงไม่ซ้ำกันเท่าที่เครื่องมี: { รหัส: { accent, voiceName, pitch } }
 * เลือกเสียงตามสำเนียงที่กำหนดก่อน ถ้าเสียงไม่พอใช้เสียงซ้ำแต่ปรับระดับเสียง (pitch) ให้ต่างกัน
 */
export function assignVoices(speakers, voices) {
  const used = new Set();
  const out = {};
  const PITCH = [1, 0.8, 1.2, 0.9, 1.1];
  Object.entries(speakers || {}).forEach(([code, sp], i) => {
    const accent = sp.accent || 'en-GB';
    const list = englishVoices(voices, accent);
    const pick = list.find((v) => !used.has(v.name));   // englishVoices เรียงเสียงสำเนียงตรงก่อนแล้ว
    if (pick) { used.add(pick.name); out[code] = { accent, voiceName: pick.name, pitch: 1 }; return; }
    const fallback = list[i % Math.max(1, list.length)];
    out[code] = { accent, voiceName: fallback ? fallback.name : '', pitch: PITCH[i % PITCH.length] };
  });
  return out;
}

/** ชุดคำพูดสำหรับ speaker.sequence() */
export function lineSequence(item, voiceMap, rate = 1) {
  if (item.lines) return item.lines.map((l) => ({ text: l.text, rate, ...(voiceMap[l.sp] || {}) }));
  if (item.ttsScript) return splitSentences(item.ttsScript).reduce((acc, s) => {   // สคริปต์ยาวเดิม: แบ่งเป็นช่วง ๆ ละ ~2 ประโยค
    const last = acc[acc.length - 1];
    if (last && last.text.length < 160) last.text += ' ' + s; else acc.push({ text: s, rate });
    return acc;
  }, []);
  return [];
}

/** v16: ความยาวบทอ่านและจำนวนข้อตามระดับ — ไต่ขึ้นจนเท่าข้อสอบจริง (IELTS Academic บทละราว 700–900 คำ) */
export const READING_TARGETS = { B1: { min: 400, max: 520, q: 8, vocab: 12 }, B2: { min: 600, max: 780, q: 10, vocab: 15 },
  C1: { min: 780, max: 950, q: 12, vocab: 17 }, C2: { min: 880, max: 1050, q: 13, vocab: 18 } };
export const wordCount = (text) => String(text || '').trim().split(/\s+/).filter(Boolean).length;

/** ตรวจความถูกต้องของคลัง: คืนรายการปัญหา (ว่าง = ผ่าน) */
export function validateItem(item) {
  const errs = [];
  const p = (m) => errs.push(`${item.id}: ${m}`);
  if (!LEVELS.includes(item.level)) p('level ไม่ถูกต้อง');
  if (!item.topic || !TOPICS[item.topic]) p(`topic ไม่รู้จัก (${item.topic})`);
  const qids = new Set();
  (item.questions || []).forEach((q) => {
    if (qids.has(q.id)) p(`คำถามซ้ำ ${q.id}`);
    qids.add(q.id);
    if (!Array.isArray(q.options) || q.options.length < 2) p(`${q.id} ตัวเลือกน้อยเกินไป`);
    if (!(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < (q.options || []).length)) p(`${q.id} answer อยู่นอกช่วง`);
    if (new Set(q.options || []).size !== (q.options || []).length) p(`${q.id} ตัวเลือกซ้ำกัน`);
    if (!q.explanation) p(`${q.id} ไม่มีคำอธิบาย`);
    if (q.tag !== 'tfng' && Array.isArray(q.options) && q.options.length >= 2) {
      const b = optionBalance(q);
      if (!b.spreadOk) p(`${q.id} ตัวเลือกยาวไม่ใกล้กัน (${b.lengths.join('/')} ตัวอักษร)`);
      if (b.standout) p(`${q.id} คำตอบที่ถูกยาวโดดกว่าตัวเลือกอื่น`);
    }
  });
  if ((item.questions || []).length < 4) p('คำถามน้อยกว่า 4 ข้อ');
  const vs = vocabOf(item);
  if (vs.length < 6) p('คำศัพท์น้อยกว่า 6 คำ');
  const seen = new Set();
  vs.forEach((v) => {
    if (!v.found) p(`ไม่พบคำว่า "${v.w}" ในบท`);
    if (!LEVELS.includes(v.lv)) p(`"${v.w}" ระดับไม่ถูกต้อง`);
    if (!v.th) p(`"${v.w}" ไม่มีความหมายภาษาไทย`);
    const k = norm(v.w).toLowerCase();
    if (seen.has(k)) p(`"${v.w}" ซ้ำ`);
    seen.add(k);
  });
  if (item.lines) item.lines.forEach((l, i) => { if (!item.speakers?.[l.sp]) p(`บรรทัด ${i + 1} ไม่มีผู้พูด ${l.sp}`); });
  paragraphRefErrors(item).forEach((e) => errs.push(e));
  if (item.passage && READING_TARGETS[item.level]) {
    const T = READING_TARGETS[item.level]; const w = wordCount(item.passage.join(' '));
    if (w < T.min || w > T.max) p(`ความยาว ${w} คำ (ระดับ ${item.level} ควร ${T.min}–${T.max})`);
    if (item.questions.length < T.q) p(`คำถาม ${item.questions.length} ข้อ (ระดับ ${item.level} ควร ≥ ${T.q})`);
    if ((item.vocab || []).length < T.vocab) p(`คำศัพท์ ${item.vocab.length} คำ (ระดับ ${item.level} ควร ≥ ${T.vocab})`);
  }
  return errs;
}

/* ───────── ความยาวตัวเลือก (v16) ─────────
   ข้อสอบจริงตัวเลือกไม่จำเป็นต้องยาวเท่ากันทุกตัว แต่ "ความยาวต้องไม่บอกคำตอบ"
   ต่อข้อ: ยาวสุด−สั้นสุด ≤ 18 ตัวอักษร หรือ ยาวสุด/สั้นสุด ≤ 1.5 และคำตอบที่ถูกต้องไม่ยาวโดดกว่าตัวลวงตัวยาวสุดเกิน 25%
   ทั้งคลัง: ข้อที่คำตอบถูกยาวที่สุดเพียงตัวเดียว ≤ 30% และสั้นที่สุดเพียงตัวเดียว ≤ 30% (กันแก้เกินจนกลายเป็นเบาะแสกลับด้าน) */
export const OPTION_RULES = { maxDiff: 18, maxRatio: 1.5, standout: 1.25, bankLongest: 0.3, bankShortest: 0.3 };
export function optionBalance(q, rules = OPTION_RULES) {
  const L = q.options.map((o) => String(o).length);
  const mx = Math.max(...L); const mn = Math.min(...L);
  const others = L.filter((_, i) => i !== q.answer);
  const om = Math.max(...others);
  const spreadOk = mx - mn <= rules.maxDiff || mx / mn <= rules.maxRatio;
  const longest = L[q.answer] > om;
  const shortest = L[q.answer] < Math.min(...others);
  const standout = longest && L[q.answer] > rules.standout * om;
  return { ok: spreadOk && !standout, spreadOk, standout, longest, shortest, lengths: L };
}
/** สถิติทั้งคลัง (ไม่นับ True/False/Not Given) */
export function optionBias(items) {
  const qs = items.flatMap((it) => it.questions.filter((q) => q.tag !== 'tfng'));
  const st = qs.map((q) => optionBalance(q));
  const n = qs.length || 1;
  return { total: qs.length, longest: st.filter((x) => x.longest).length / n, shortest: st.filter((x) => x.shortest).length / n,
    bad: st.filter((x) => !x.ok).length, byPos: [0, 1, 2, 3].map((i) => qs.filter((q) => q.answer === i).length / n) };
}

/** ตรวจการอ้างย่อหน้า (v16): คำถาม "paragraph N" / "first/final/last paragraph" ที่ยกคำในเครื่องหมายคำพูด
 *  และคำอธิบาย "ย่อหน้า N: "…"" ต้องชี้ไปย่อหน้าที่มีข้อความนั้นจริง — กันเลขย่อหน้าเพี้ยนเมื่อแทรกย่อหน้าใหม่ */
const ORD = { first: 1, second: 2, third: 3, fourth: 4, fifth: 5 };
export function paragraphRefErrors(item) {
  const P = item.passage; if (!P) return [];
  const errs = [];
  const norm2 = (t) => norm(t).toLowerCase().replace(/\s+/g, ' ');
  const has = (n, quote) => {
    const para = norm2(P[n - 1] || '');
    return norm2(quote).split(/\s*(?:\.\.\.|…)\s*/).filter((x) => x.length > 2).every((part) => para.includes(part));
  };
  const idx = (txt) => {
    let m = txt.match(/paragraph (\d+)/i); if (m) return Number(m[1]);
    m = txt.match(/\b(first|second|third|fourth|fifth) paragraph/i); if (m) return ORD[m[1].toLowerCase()];
    if (/\b(final|last) paragraph/i.test(txt)) return P.length;
    return null;
  };
  item.questions.forEach((q) => {
    const stem = String(q.stem || ''); const n = idx(stem); const quote = (stem.match(/"([^"]+)"/) || [])[1];
    if (n && quote && !has(n, quote)) errs.push(`${item.id}/${q.id}: "${quote}" ไม่อยู่ในย่อหน้า ${n}`);
    const m = String(q.explanation || '').match(/ย่อหน้า (\d+)[^"]*"([^"]+)"/);
    if (m && !has(Number(m[1]), m[2])) errs.push(`${item.id}/${q.id}: คำอธิบายอ้างย่อหน้า ${m[1]} แต่ไม่พบ "${m[2]}"`);
    if (/ย่อหน้าสุดท้าย[^"]*"([^"]+)"/.test(q.explanation || '')) { const qq = q.explanation.match(/ย่อหน้าสุดท้าย[^"]*"([^"]+)"/)[1]; if (!has(P.length, qq)) errs.push(`${item.id}/${q.id}: ไม่พบ "${qq}" ในย่อหน้าสุดท้าย`); }
  });
  return errs;
}

export const MAX_GLOSS_CHARS = 60;
/** ข้อความที่ผู้เรียนขอให้อธิบาย: ต้องมีอยู่ในบท ไม่ยาวเกิน และเป็นภาษาอังกฤษ */
export function checkGlossQuery(phrase, item) {
  const q = norm(phrase).trim().replace(/\s+/g, ' ');
  if (!q) return { ok: false, why: 'พิมพ์คำหรือวลีที่อยากรู้ความหมาย' };
  if (q.length > MAX_GLOSS_CHARS) return { ok: false, why: `ยาวเกินไป (ไม่เกิน ${MAX_GLOSS_CHARS} ตัวอักษร)` };
  if (!/[A-Za-z]/.test(q)) return { ok: false, why: 'พิมพ์คำภาษาอังกฤษจากบท' };
  const sentence = splitSentences(textOf(item)).find((s) => phraseRegex(q).test(s));
  if (!sentence) return { ok: false, why: 'ไม่พบคำนี้ในบท ลองคัดลอกจากบทโดยตรง' };
  return { ok: true, phrase: q, sentence };
}

/** กรองผลอธิบายคำจาก AI: ต้องมีความหมายไทย ระดับต้องเป็น B1–C2 (หรือ A2/ไม่ระบุ → null) ตัดความยาว */
export function sanitizeGloss(raw, phrase) {
  if (!raw || typeof raw !== 'object') return null;
  const str = (x, n) => String(x ?? '').trim().slice(0, n);
  const th = str(raw.meaning_th, 200);
  if (!th) return null;
  const lv = String(raw.cefr || '').toUpperCase().trim();
  const head = str(raw.headword, 60) || phrase;
  const example = str(raw.example, 200);
  return {
    phrase, head, th,
    pos: str(raw.pos, 20),
    lv: LEVELS.includes(lv) ? lv : null,
    lvRaw: /^(A1|A2|B1|B2|C1|C2)$/.test(lv) ? lv : '',
    note: str(raw.note_th, 300),
    collocations: (Array.isArray(raw.collocations) ? raw.collocations : []).map((c) => str(c, 60)).filter(Boolean).slice(0, 4),
    example: /[A-Za-z]/.test(example) ? example : '',
  };
}

/* สลับลำดับตัวเลือกแบบคงที่ (seed จากรหัสบท+ข้อ) เพื่อไม่ให้คำตอบที่ถูกไปกองอยู่ตำแหน่งเดียว
   ข้อ True/False/Not Given ไม่สลับ (ลำดับ True / False / Not Given ตายตัวเหมือนข้อสอบจริง) */
function seeded(str) {
  let h = 2166136261;
  for (const c of String(str)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 100000) / 100000; };
}
export function shuffleQuestions(item) {
  return { ...item, questions: item.questions.map((q) => {
    if (q.tag === 'tfng') return q;
    const rnd = seeded(`${item.id}/${q.id}`);
    const order = q.options.map((_, i) => i);
    for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
    return { ...q, options: order.map((i) => q.options[i]), answer: order.indexOf(q.answer) };
  }) };
}
