// ตรรกะของโมดูลไวยากรณ์ — ไม่แตะ DOM จึงทดสอบด้วย Node ได้
//   ตรวจคำตอบ · เลือกข้อทำ · ตารางทบทวนแบบ Leitner · ประเมินระดับคร่าว ๆ จาก diagnostic
import { addDays } from './dates.js';

/** ช่วงวันที่ทบทวนตามกล่อง (box 0 = เพิ่งผิด → พรุ่งนี้) */
export const INTERVALS = [1, 3, 7, 14, 30, 60];
export const SESSION_SIZE = 10;
export const REVIEW_SIZE = 15;
export const DIAG_PER_TOPIC = { B1: 1, B2: 2 };

export function normalizeAnswer(s) {
  return String(s ?? '').normalize('NFKC').toLowerCase()
    .replace(/[\u2018\u2019\u00b4`]/g, "'").replace(/\s+/g, ' ').trim().replace(/[.!?]+$/, '').trim();
}

/** response: mc = ลำดับตัวเลือกเดิม (ก่อนสลับ) · type = ข้อความที่พิมพ์ */
export function isCorrect(item, response) {
  if (item.type === 'mc') return response === item.answer;
  const r = normalizeAnswer(response);
  return r !== '' && item.accept.some((a) => normalizeAnswer(a) === r);
}

/** เติมคำตอบลงช่องว่าง (หลายช่องใช้ " / " คั่น) ถ้าไม่มีช่อง ถือว่าตัวเลือกเป็นประโยคเต็ม */
export function fillStem(stem, text) {
  const blanks = (stem.match(/___/g) || []).length;
  if (!blanks) return text;
  const parts = String(text).split(' / ');
  let i = 0;
  return stem.replace(/___/g, () => (parts[Math.min(i++, parts.length - 1)]).trim());
}

/** ตัดคำใบ้ท้ายประโยคของข้อพิมพ์ตอบ เช่น "(be)" ออกก่อนบันทึกเป็นประโยคเต็ม */
const stripHint = (stem) => stem.replace(/\s*\([^)]*\)\s*$/, '');

/** ประโยคที่ใช้บันทึกในคลังข้อผิดพลาด */
export function sentenceFor(item, response) {
  if (item.type === 'mc') return fillStem(item.stem, item.options[response]);
  return fillStem(stripHint(item.stem), String(response).trim());
}
export const correctSentence = (item) => (item.type === 'mc'
  ? fillStem(item.stem, item.options[item.answer])
  : fillStem(stripHint(item.stem), item.accept[0]));

export function shuffle(arr, rand = Math.random) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/**
 * สร้างชุดข้อ
 *   mode 'diagnostic'  : ทุกหัวข้อ B1 1 ข้อ + B2 2 ข้อ แล้วสลับลำดับ
 *   mode 'review'      : ข้อที่ถึงกำหนดทบทวน (กล่องต่ำก่อน) สูงสุด REVIEW_SIZE
 *   mode = id หัวข้อ   : SESSION_SIZE ข้อ — ถึงกำหนดทบทวนก่อน แล้วข้อที่ยังไม่เคยทำ แล้วที่เหลือ
 */
export function buildSession({ items, topics, mode, progress = {}, today, rand = Math.random }) {
  if (mode === 'diagnostic') {
    const picked = [];
    for (const t of topics) {
      const pool = items.filter((i) => i.topic === t.id);
      for (const [lv, n] of Object.entries(DIAG_PER_TOPIC)) picked.push(...shuffle(pool.filter((i) => i.level === lv), rand).slice(0, n));
    }
    return shuffle(picked, rand);
  }
  if (mode === 'review') {
    return items.filter((i) => progress[i.id] && progress[i.id].due <= today)
      .sort((a, b) => progress[a.id].box - progress[b.id].box || progress[a.id].due.localeCompare(progress[b.id].due))
      .slice(0, REVIEW_SIZE);
  }
  const pool = items.filter((i) => i.topic === mode);
  const due = pool.filter((i) => progress[i.id] && progress[i.id].due <= today)
    .sort((a, b) => progress[a.id].box - progress[b.id].box || progress[a.id].due.localeCompare(progress[b.id].due));
  const fresh = shuffle(pool.filter((i) => !progress[i.id]), rand);
  const rest = shuffle(pool.filter((i) => progress[i.id] && progress[i.id].due > today), rand);
  return shuffle([...due, ...fresh, ...rest].slice(0, SESSION_SIZE), rand);
}

export function dueCount(items, progress, today) {
  return items.filter((i) => progress[i.id] && progress[i.id].due <= today).length;
}

/** อัปเดตความก้าวหน้าของข้อหนึ่ง (ไม่แก้ object เดิม) */
export function updateProgress(progress, id, ok, today) {
  const p = progress[id] || { box: 0, seen: 0, right: 0 };
  const box = ok ? Math.min(INTERVALS.length - 1, p.box + 1) : 0;
  return { ...progress, [id]: { box, seen: p.seen + 1, right: p.right + (ok ? 1 : 0), last: ok, due: addDays(today, INTERVALS[box]) } };
}

/** สถิติรายหัวข้อจาก progress สะสม */
export function topicStats(items, topics, progress) {
  return topics.map((t) => {
    const its = items.filter((i) => i.topic === t.id);
    let seen = 0; let right = 0; let tried = 0; let wrongNow = 0;
    for (const i of its) {
      const p = progress[i.id];
      if (!p) continue;
      tried += 1; seen += p.seen; right += p.right;
      if (!p.last) wrongNow += 1;
    }
    return { id: t.id, total: its.length, tried, seen, right, wrongNow, accuracy: seen ? right / seen : null };
  });
}

/** ประเมินระดับไวยากรณ์คร่าว ๆ จากผล diagnostic (ไม่ใช่ผลสอบทางการ) */
export function estimateLevel(results) {
  const acc = (lv) => { const r = results.filter((x) => x.level === lv); return r.length ? r.filter((x) => x.ok).length / r.length : 0; };
  const b1 = acc('B1'); const b2 = acc('B2');
  if (b1 < 0.6) return { code: 'ต่ำกว่า B1', level: '', b1, b2, advice: 'ควรเก็บพื้นฐาน B1 ให้แน่นก่อน: เริ่มจากหัวข้อที่ได้คะแนนต่ำสุดวันละ 10 ข้อ' };
  if (b2 < 0.5) return { code: 'B1', level: 'B1', b1, b2, advice: 'พื้นฐาน B1 ใช้ได้ ขั้นต่อไปคือโครงสร้างระดับ B2 โดยเริ่มจากหัวข้อที่ B2 ยังพลาดบ่อย' };
  if (b2 < 0.75) return { code: 'B1+ ถึง B2 (กำลังขึ้น)', level: 'B1', b1, b2, advice: 'อยู่ระหว่าง B1 กับ B2 ฝึกเฉพาะหัวข้อที่ B2 ต่ำกว่า 70% ให้ถึงเกณฑ์' };
  return { code: 'B2 ขึ้นไป (ในชุดข้อสอบนี้)', level: 'B2', b1, b2, advice: 'ถึงเกณฑ์ B2 ของชุดนี้แล้ว ชุดข้อสอบ C1 ยังไม่มีในเวอร์ชันนี้ ให้วัดต่อด้วยงานเขียนจริงเมื่อ AI พร้อม' };
}
