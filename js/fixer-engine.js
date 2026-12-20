// ตรรกะล้วนของ "ประโยคของฉัน → เจ้าของภาษา" (ไม่แตะ DOM, ทดสอบด้วย Node ได้)

/** รูปแบบข้อผิดพลาดที่มาจากภาษาไทย → ป้ายภาษาไทย + หมวดในคลังข้อผิดพลาด */
export const PATTERNS = {
  literal: { th: 'แปลตรงตัวจากภาษาไทย', cat: 'grammar' },
  article: { th: 'a / an / the', cat: 'article' },
  plural: { th: 'พหูพจน์ / นับได้-นับไม่ได้', cat: 'grammar' },
  subject: { th: 'ขาดประธาน หรือ be', cat: 'grammar' },
  'verb-form': { th: 'รูปกริยา / tense', cat: 'grammar' },
  preposition: { th: 'คำบุพบท', cat: 'preposition' },
  'word-order': { th: 'ลำดับคำ', cat: 'grammar' },
  redundancy: { th: 'ซ้ำซ้อน / ยืดเยื้อ', cat: 'grammar' },
  collocation: { th: 'คำที่ใช้คู่กัน', cat: 'collocation' },
  register: { th: 'ระดับภาษา / น้ำเสียง', cat: 'register' },
  spelling: { th: 'สะกดคำ', cat: 'other' },
  other: { th: 'อื่น ๆ', cat: 'other' },
};
export const PATTERN_IDS = Object.keys(PATTERNS);
export const patternLabel = (id) => (PATTERNS[id] || PATTERNS.other).th;
export const patternCategory = (id) => (PATTERNS[id] || PATTERNS.other).cat;
export const normPattern = (id) => (id in PATTERNS ? id : 'other');

export const MAX_ITEMS = 8;
export const MAX_CHARS = 6000;

const ABBR = /^(mr|mrs|ms|dr|prof|sr|jr|st|vs|etc|e\.g|i\.e|no)\.$/i;

/** แยกประโยคอย่างง่าย: ขึ้นบรรทัดใหม่ = ย่อหน้าใหม่, ไม่ตัดที่ Mr. / 1. / e.g. */
export function splitSentences(text) {
  const out = [];
  for (const para of String(text || '').split(/\n+/)) {
    const p = para.trim();
    if (!p) continue;
    const parts = p.split(/\s+/);
    let cur = '';
    for (const tok of parts) {
      cur = cur ? cur + ' ' + tok : tok;
      const ends = /[.!?]["')\]]*$/.test(tok);
      const isAbbr = ABBR.test(tok) || /^\d+[.)]$/.test(tok);
      if (ends && !isAbbr) { out.push(cur.trim()); cur = ''; }
    }
    if (cur.trim()) out.push(cur.trim());
  }
  return out;
}

export const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim().toLowerCase();

/** คำที่ควรระวังเรื่องออกเสียง (จาก AI — เป็นคำแนะนำทั่วไป ไม่ได้วัดจากเสียงของผู้เรียน) ไม่เกิน 3 คำ และต้องเป็นคำจริงจากประโยค */
export function cleanWatch(raw) {
  const out = [];
  for (const w of Array.isArray(raw) ? raw : []) {
    const word = String(w?.word || '').trim().replace(/[^\p{L}'\- ]/gu, '');
    if (!word || word.split(/\s+/).length > 2 || out.some((x) => x.word.toLowerCase() === word.toLowerCase())) continue;
    out.push({ word, tip: String(w?.tip || '').trim().slice(0, 140) });
    if (out.length >= 3) break;
  }
  return out;
}

/**
 * ตรวจผลจาก AI: ต้องมี original ที่ "อยู่ในงานจริง" (กันประโยคที่ AI แต่งขึ้นเอง),
 * ต้องมีคำตอบอย่างน้อยหนึ่งแบบ, ตัดข้อซ้ำและข้อที่ไม่ได้เปลี่ยนอะไร
 * @returns {{ items: object[], dropped: number }}
 */
export function verifyItems(rawItems, sourceText, max = MAX_ITEMS) {
  const hay = norm(sourceText);
  const seen = new Set();
  const items = [];
  let dropped = 0;
  for (const it of Array.isArray(rawItems) ? rawItems : []) {
    const original = String(it?.original || '').trim();
    const fixed = String(it?.fixed || '').trim();
    const native = String(it?.native || fixed || '').trim();
    const key = norm(original);
    const unchanged = key && key === norm(native) && key === norm(fixed || native);
    if (!key || !hay.includes(key) || seen.has(key) || (!fixed && !native) || unchanged) { dropped += 1; continue; }
    seen.add(key);
    items.push({
      original, fixed: fixed || native, native,
      thai: String(it.thai || '').trim(),
      pattern: normPattern(it.pattern),
      chunk: String(it.chunk || '').trim(),
      cue: String(it.cue || '').trim(),
      example: String(it.example || '').trim(),
      watch: cleanWatch(it.watch),
    });
    if (items.length >= max) { dropped += Math.max(0, (rawItems.length || 0) - items.length - dropped); break; }
  }
  return { items, dropped };
}

/** นับรูปแบบที่พบบ่อยจากผลทุกครั้ง → [{ id, label, count }] เรียงมาก→น้อย */
export function patternStats(runs) {
  const c = {};
  for (const r of runs || []) for (const it of r?.output?.items || []) { const id = normPattern(it.pattern); c[id] = (c[id] || 0) + 1; }
  return Object.entries(c).map(([id, count]) => ({ id, label: patternLabel(id), count })).sort((a, b) => b.count - a.count);
}

/** ข้อความอธิบายตามกฎที่โมเดลได้รับ (ใช้ในหน้าจอเมื่อไม่มีประโยคให้แก้) */
export const NOTHING_TO_FIX = 'ไม่พบประโยคที่ต้องแก้ใน (ส่วนที่ส่งไปตรวจ) งานชิ้นนี้ อาจเพราะประโยคเป็นธรรมชาติอยู่แล้ว หรือ AI อ้างประโยคที่ไม่อยู่ในงานจริง จึงถูกตัดออก';
