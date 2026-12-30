// ตรรกะขั้นย่อยของบทฟังและบทอ่าน (v20): เขียนตามคำบอก · พูดตาม · คำศัพท์ — ฟังก์ชันล้วน
import { alignNumbers } from './numbers.js';
import { tokenize, align } from './drill-engine.js';
import { chunkSentence } from './pron-engine.js';
import { splitSentences, vocabOf, phraseRegex } from './vocab-engine.js';

const words = (t) => String(t).split(/\s+/).filter(Boolean).length;
const fits = (t) => { const n = words(t); return n >= 5 && n <= 14 && !/\d/.test(t); };

/** ประโยคสำหรับฟัง (5–14 คำ ไม่มีตัวเลข) ถ้ามีน้อยกว่า min ให้ตัดประโยคยาวตามเครื่องหมายวรรคตอน/กลุ่มคำ */
export function lineBank(item, min = 10) {
  const lines = item.lines?.length ? item.lines : [{ sp: '', text: item.ttsScript || '' }];
  const all = lines.flatMap((l) => splitSentences(l.text).map((text) => ({ sp: l.sp, text: text.trim() })));
  const good = all.filter((x) => fits(x.text));
  if (good.length < min) {
    for (const x of all.filter((y) => words(y.text) > 14)) {
      for (const c of chunkSentence(x.text, { max: 12 })) if (fits(c.text) && good.length < min) good.push({ sp: x.sp, text: c.text });
    }
  }
  const seen = new Set();
  return good.filter((x) => { const k = x.text.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; });
}
/** เลือก n ประโยคของรอบที่ round (รอบใหม่ได้ประโยคชุดใหม่จนกว่าจะหมด) เริ่มจากสั้นไปยาว */
export function pickLines(item, n, round = 0) {
  const bank = lineBank(item);
  if (!bank.length) return [];
  const out = Array.from({ length: Math.min(n, bank.length) }, (_, i) => bank[(round * n + i) % bank.length]);
  return out.sort((a, b) => words(a.text) - words(b.text));
}

const NUM = { 0: 'zero', 1: 'one', 2: 'two', 3: 'three', 4: 'four', 5: 'five', 6: 'six', 7: 'seven', 8: 'eight', 9: 'nine', 10: 'ten', 11: 'eleven', 12: 'twelve', 13: 'thirteen', 14: 'fourteen', 15: 'fifteen', 16: 'sixteen', 17: 'seventeen', 18: 'eighteen', 19: 'nineteen', 20: 'twenty', 30: 'thirty', 40: 'forty', 50: 'fifty', 60: 'sixty', 70: 'seventy', 80: 'eighty', 90: 'ninety' };
const norm = (w) => NUM[w] || w.replace(/ise(d|s)?$/, 'ize$1').replace(/ising$/, 'izing').replace(/our(s|ed|ing|ite)?$/, 'or$1');
/** ต่างกันไม่เกิน 1 ตัวอักษร (แทน เพิ่ม ลด หรือสลับที่ติดกัน) = ฟังออกแต่สะกดพลาด */
export function near(a, b) {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1 || Math.min(a.length, b.length) < 4) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  let j = 0; while (j < a.length - i && j < b.length - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
  const x = a.slice(i, a.length - j); const y = b.slice(i, b.length - j);
  if (j === 0 && /^[sd]?$/.test(x) && /^[sd]?$/.test(y)) return false;      // ตกหรือเกิน -s / -d ท้ายคำ = ผิดจริง (จุดที่คนไทยพลาดบ่อย) ไม่ใช่สะกดผิด
  return (x.length <= 1 && y.length <= 1) || (x.length === 2 && y.length === 2 && x[0] === y[1] && x[1] === y[0]);
}
/** ชื่อเฉพาะกลางประโยค (ตัวพิมพ์ใหญ่) ไม่นับผิด เพราะเดาการสะกดจากเสียงไม่ได้ */
export const properNouns = (text) => String(text).split(/\s+/).slice(1).filter((w) => /^[A-Z][a-z]/.test(w)).map((w) => w.replace(/[^A-Za-z]+$/, '').replace(/['’]s$/, ''));

/**
 * ตรวจเขียนตามคำบอก: สะกดผิด 1 ตัวอักษรถือว่าฟังออก (รายงานแยก) ชื่อเฉพาะไม่นับ
 * @returns {{ acc:number, right:number, total:number, words:{t:string, ok:boolean, typo?:string}[], misses:string[], typos:string[] }}
 */
export function scoreDictation(targetRaw, typedRaw) {
  const [target, typed] = alignNumbers(targetRaw, typedRaw);      // เขียน 48 แทน forty-eight หรือ £55 แทน fifty-five pounds ได้
  const t = tokenize(target); const h = tokenize(typed);
  const free = new Set(properNouns(target).flatMap((w) => tokenize(w)));
  const nt = t.map(norm);
  const nh = h.map(norm).map((w) => (nt.includes(w) ? w : nt.find((x) => near(x, w)) || w));
  const typo = new Map(); h.map(norm).forEach((w, i) => { if (nh[i] !== w) typo.set(nh[i], h[i]); });
  const ops = align(nt, nh).filter((o) => o.op !== 'ins');
  const extra = Math.max(0, h.length - t.length);
  const out = ops.map((o, i) => ({ t: t[i], ok: o.op === 'ok' || free.has(t[i]), ...(o.op === 'ok' && typo.has(nt[i]) ? { typo: typo.get(nt[i]) } : {}) }));
  const right = out.filter((w) => w.ok).length;
  return { acc: t.length ? Math.max(0, (right - extra * 0.5) / t.length) : 0, right, total: t.length, words: out, misses: out.filter((w) => !w.ok).map((w) => w.t), typos: out.filter((w) => w.typo).map((w) => `${w.typo} → ${w.t}`) };
}

const shuffle = (a, rnd) => { const x = [...a]; for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
/**
 * ข้อสอบคำศัพท์จากบทอ่าน: ครึ่งแรกเลือกความหมาย ครึ่งหลังเติมคำในประโยคจริงของบท
 * library = บทอ่านทั้งหมด (ใช้หาตัวลวง)
 */
export function vocabQuiz(item, library, n = 10, rnd = Math.random) {
  const mine = vocabOf(item).filter((v) => v.sentence && phraseRegex(v.w).test(v.sentence));
  const pool = library.flatMap((x) => x.vocab || []);
  const picked = shuffle(mine, rnd).slice(0, n);
  return picked.map((v, i) => {
    const cloze = i >= Math.ceil(picked.length / 2);
    const bad = (x) => x.w === v.w || x.th === v.th || x.th.split(/[\s,/;]+/).some((p) => p.length > 2 && v.th.includes(p));
    const near4 = (src) => { const a = src.filter((x) => !bad(x) && x.pos === v.pos); const b = src.filter((x) => !bad(x) && x.pos !== v.pos); const seen = new Set(); return [...shuffle(a, rnd), ...shuffle(b, rnd)].filter((x) => { const k = cloze ? x.w : x.th; if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 3); };
    const others = near4(cloze ? mine.filter((x) => !v.sentence.toLowerCase().includes(x.w.toLowerCase())) : pool.filter((x) => Math.abs('B1B2C1C2'.indexOf(x.lv) - 'B1B2C1C2'.indexOf(v.lv)) <= 2));
    const options = shuffle([v, ...others], rnd);
    return { type: cloze ? 'cloze' : 'meaning', v, options: options.map((o) => (cloze ? o.w : o.th)), answer: options.indexOf(v) };
  });
}
