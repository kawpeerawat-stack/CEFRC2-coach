// ตรวจทีละประโยค (v29) — ฟังก์ชันล้วน ทดสอบด้วย Node ได้
//  กรองผลของ Claude: ประโยคที่ยกมาต้องมีจริง · จับคู่ผลกับประโยคที่เตรียมไว้ · นับประโยคที่ถูกทั้งประโยค · วัดว่าเครื่องฟังออกแค่ไหน
import { plain, straight, similar } from './habits-engine.js';
import { scoreAttempt } from './drill-engine.js';
import { spellNumbers } from './numbers.js';

const cut = (s, n) => String(s || '').replace(/\s+/g, ' ').trim().slice(0, n);
const flat = (s) => plain(s);
const count = (s) => flat(s).split(' ').filter(Boolean).length;
const FORMULA = /^(?:dear|hi|hello|best|kind|warm|yours|regards|sincerely|see you|thank you|thanks|love|good (?:morning|afternoon|evening))\b/i;

/**
 * @param raw ผลจาก ai.generate('sentencecheck') @param text ข้อความที่ส่งไป
 * @returns {{ list:{quote,ok,fixed,why,words}[], frames:{id,quote,ok}[], summary:string, total:number, clean:number, partial:boolean }}
 *   partial = Claude ยกมาไม่ถึง 60% ของข้อความ จึงไม่ใช้เป็นตัวเลขวัดผล
 */
export function sanitizeSentences(raw, text, { frames = [] } = {}) {
  const hay = ` ${flat(text)} `; const list = []; let covered = 0;
  for (const s of (Array.isArray(raw?.sentences) ? raw.sentences : []).slice(0, 40)) {
    const quote = cut(straight(s?.quote), 400); const q = flat(quote); if (!q || !hay.includes(` ${q} `) || list.some((x) => flat(x.quote) === q)) continue;
    let ok = s.ok === true || s.ok === 'true'; const fixed = cut(straight(s.fixed), 300);
    if (!ok && (!fixed || flat(fixed) === q)) ok = true;        // ต่างแค่ตัวพิมพ์หรือเครื่องหมาย หรือไม่บอกวิธีแก้ = ไม่นับว่าผิดโครง
    const words = count(quote); const th = cut(s.th, 200); covered += words; list.push({ quote, ok, fixed: ok ? '' : fixed, why: ok ? '' : cut(s.why, 300), ...(/[ก-๙]/.test(th) ? { th } : {}), words });
  }
  const ids = frames.map((f) => f.id); const used = []; for (const f of Array.isArray(raw?.frames) ? raw.frames : []) { const q = flat(f?.quote); if (ids.includes(f?.id) && q && hay.includes(` ${q} `) && !used.some((u) => u.id === f.id && u.ok)) used.push({ id: f.id, quote: cut(f.quote, 240), ok: f.ok === true || f.ok === 'true' }); }
  const n = count(text); const real = list.filter((x) => x.words >= 2 && !(x.words <= 5 && FORMULA.test(x.quote)));      // คำขึ้นต้นและลงท้ายอีเมลไม่นับเป็นประโยค
  return { list, frames: used, summary: cut(raw?.summary, 400), total: real.length, clean: real.filter((x) => x.ok).length, partial: !n || covered / n < 0.6 };
}

/** ผลของแต่ละบรรทัดที่ส่งไป → [{ ok, fixed, why } | null (ไม่ได้ตรวจ)] ตามลำดับเดิม */
export function matchLines(lines, list) {
  return lines.map((line) => {
    const hay = ` ${flat(line)} `; const mine = list.filter((s) => hay.includes(` ${flat(s.quote)} `)); if (!mine.length) return null;
    const ok = mine.every((s) => s.ok); const covered = mine.reduce((a, s) => a + s.words, 0) / Math.max(1, count(line)); if (ok && covered < 0.6) return null;
    const th = mine.map((s) => s.th).filter(Boolean).join(' '); const more = th ? { th } : {};
    return ok ? { ok: true, fixed: '', why: '', ...more } : { ok: false, fixed: mine.map((s) => s.fixed || s.quote).join(' '), why: mine.map((s) => s.why).filter(Boolean)[0] || '', ...more };
  });
}
/** พิมพ์ฉบับแก้ตามแล้วหรือยัง (ตัวพิมพ์และเครื่องหมายไม่มีผล) */
const nums = (s) => String(s || '').replace(/(\d)[, \u00a0\u202f](?=\d{3}(?!\d))/g, '$1');      // 3,000 = 3000 = 3 000
export const sameLine = (x, y) => { const [a, b] = [nums(x), nums(y)]; return !!flat(a) && (flat(a) === flat(b) || (similar(a, b) >= 0.95 && count(a) >= 12)); };

/** คำสั้นที่ไม่ต้องเก็บไปฝึกออกเสียง (เครื่องฟังพลาดบ่อย และมักเป็นเรื่องไวยากรณ์) */
const SMALL = new Set('a an the is are am was were be been to of in on at for from by with and or but so as it its he she we they i you my our your his her their them me us this that these those do does did has have had can could will would not no if than then there here'.split(' '));
/** เครื่องฟังออกแค่ไหนเทียบกับสิ่งที่ตั้งใจพูด → { acc (0–1), pairs:[[ตั้งใจ, ได้ยิน]], missed:[] } หรือ null ถ้าไม่มีข้อความจากเครื่อง */
export function heardOf(intended, asr, names = []) {
  if (!String(asr || '').trim() || !String(intended || '').trim()) return null;
  const a = spellNumbers(asr, intended, { sound: true }); const sc = scoreAttempt(intended, a, { names }); const seen = new Set();
  const pairs = sc.pairs.filter((p) => p.target.length > 2 && !SMALL.has(p.target) && !/^\d+$/.test(p.target) && !seen.has(p.target) && seen.add(p.target)).map((p) => [p.target, p.heard]).slice(0, 10);
  const right = sc.total - sc.pairs.length - sc.missed.length; return { acc: sc.total ? Math.max(0, Math.round((right / sc.total) * 100) / 100) : 0, pairs, missed: [...new Set(sc.missed)].slice(0, 10) };
}
/** เครื่องฟังออกต่ำกว่านี้ = ผลตรวจไวยากรณ์มาจากข้อความที่แก้แล้ว ไม่ได้บอกว่าพูดชัด */
export const CLEAR_ENOUGH = 0.8;
