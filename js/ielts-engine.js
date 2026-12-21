// ตรรกะของโหมด IELTS (ไม่แตะ DOM / DB) — ทดสอบด้วย Node ได้
// band ทั้งหมดในแอปเป็น "ค่าประมาณ" จาก AI เทียบกับ band descriptors สาธารณะ ไม่ใช่คะแนนสอบจริง

export const W_CRITERIA = {
  t1: [
    { id: 'ta', en: 'Task Achievement', th: 'ทำตามโจทย์ครบและแม่น' },
    { id: 'cc', en: 'Coherence and Cohesion', th: 'การจัดลำดับและเชื่อมความ' },
    { id: 'lr', en: 'Lexical Resource', th: 'คลังคำ' },
    { id: 'gra', en: 'Grammatical Range and Accuracy', th: 'ความหลากหลายและความถูกต้องของไวยากรณ์' },
  ],
  t2: [
    { id: 'tr', en: 'Task Response', th: 'ตอบโจทย์และพัฒนาเหตุผล' },
    { id: 'cc', en: 'Coherence and Cohesion', th: 'การจัดลำดับและเชื่อมความ' },
    { id: 'lr', en: 'Lexical Resource', th: 'คลังคำ' },
    { id: 'gra', en: 'Grammatical Range and Accuracy', th: 'ความหลากหลายและความถูกต้องของไวยากรณ์' },
  ],
};
// Pronunciation ประเมินจาก transcript ไม่ได้ จึงไม่ส่งให้ AI และไม่รวมในค่าประมาณ
export const S_CRITERIA = [
  { id: 'fc', en: 'Fluency and Coherence', th: 'ความคล่องและความต่อเนื่อง' },
  { id: 'lr', en: 'Lexical Resource', th: 'คลังคำ' },
  { id: 'gra', en: 'Grammatical Range and Accuracy', th: 'ความหลากหลายและความถูกต้องของไวยากรณ์' },
];
export const S_PRON = { id: 'pron', en: 'Pronunciation', th: 'การออกเสียง (ไม่ได้ประเมิน)' };

export const MIN_WORDS = { t1: 150, t2: 250 };
/** ช่วงความยาวที่เสนอสำหรับซ้อม (ไม่ใช่เกณฑ์ทางการ) */
export const PRACTICE_RANGE = { t1: [170, 200], t2: [270, 310] };
export const TASK_MINUTES = { t1: 20, t2: 40 };
/** งานที่ยาวไม่เกินเท่านี้ได้ band 1 ตาม band descriptors สาธารณะ */
export const TINY_WORDS = 20;

export const MODES = {
  'w-full': { kind: 'writing', tasks: ['t1', 't2'], minutes: 60, label: 'Writing เต็ม (Task 1 + Task 2)' },
  'w-t1': { kind: 'writing', tasks: ['t1'], minutes: 20, label: 'Writing Task 1' },
  'w-t2': { kind: 'writing', tasks: ['t2'], minutes: 40, label: 'Writing Task 2' },
  's-full': { kind: 'speaking', parts: ['p1', 'p2', 'p3'], label: 'Speaking เต็ม (Part 1–3)' },
  's-p1': { kind: 'speaking', parts: ['p1'], label: 'Speaking Part 1' },
  's-p2': { kind: 'speaking', parts: ['p2'], label: 'Speaking Part 2' },
  's-p3': { kind: 'speaking', parts: ['p2', 'p3'], label: 'Speaking Part 2 + 3' },
};

/** นับคำแบบตัวนับของข้อสอบคอมพิวเตอร์: คำที่คั่นด้วยช่องว่าง นับเฉพาะชิ้นที่มีตัวอักษรหรือตัวเลข */
export function wordCount(text) {
  return (String(text || '').match(/\S+/g) || []).filter((t) => /[\p{L}\p{N}]/u.test(t)).length;
}

const EPS = 1e-9;
/** ปัดลงเป็นครึ่ง band (ใช้กับค่าประมาณของ Writing/Speaking — เลือกแบบระวัง เพราะวิธีรวมคะแนนจริงไม่เปิดเผย) */
export const halfFloor = (x) => Math.floor(x * 2 + EPS) / 2;
/** กฎทางการของ overall: เฉลี่ย 4 ทักษะ ลงท้าย .25 ปัดขึ้นเป็น .5 ลงท้าย .75 ปัดขึ้นเป็นจำนวนเต็ม ต่ำกว่านั้นปัดลง */
export const overallRound = (avg) => Math.floor(avg * 2 + 0.5 + EPS) / 2;
export const overallBand = (bands) => (bands.length === 4 && bands.every((b) => Number.isFinite(b)) ? overallRound(bands.reduce((a, b) => a + b, 0) / 4) : null);

const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;

/** ค่าเฉลี่ยของงานหนึ่ง (ต้องครบทุกเกณฑ์) หรือ null */
export function taskMean(criteria, ids) {
  const vals = ids.map((id) => criteria.find((c) => c.id === id)?.band);
  return vals.every((v) => Number.isFinite(v)) ? mean(vals) : null;
}

/** ค่าประมาณ Writing: Task 2 น้ำหนัก 2 เท่าของ Task 1 แล้วปัดลงเป็นครึ่ง band */
export function writingEstimate({ t1 = null, t2 = null }) {
  if (Number.isFinite(t1) && Number.isFinite(t2)) return { band: halfFloor((t1 + 2 * t2) / 3), basis: 'both' };
  if (Number.isFinite(t2)) return { band: halfFloor(t2), basis: 't2' };
  if (Number.isFinite(t1)) return { band: halfFloor(t1), basis: 't1' };
  return { band: null, basis: 'none' };
}

/** ค่าประมาณ Speaking จาก 3 เกณฑ์ (ยังไม่รวมการออกเสียง) */
export function speakingEstimate(criteria) {
  const m = taskMean(criteria, S_CRITERIA.map((c) => c.id));
  return { band: m == null ? null : halfFloor(m), partial: true };
}

/** คำเตือนเรื่องความยาว: level = tiny | under | long | ok */
export function lengthNote(task, words) {
  const min = MIN_WORDS[task];
  const [lo, hi] = PRACTICE_RANGE[task];
  if (words <= TINY_WORDS) return { level: 'tiny', text: `ยาว ${words} คำ — ตามเกณฑ์สาธารณะ งานที่ไม่เกิน ${TINY_WORDS} คำได้ band 1 จึงไม่ส่งให้ AI ประเมิน` };
  if (words < min) return { level: 'under', text: `${words} คำ ต่ำกว่าขั้นต่ำ ${min} คำ — งานที่สั้นเกินมักแสดงหลักฐานไม่พอ ผู้ตรวจจริงอาจลดคะแนนด้านตอบโจทย์` };
  if (words > hi + 60) return { level: 'long', text: `${words} คำ ยาวกว่าช่วงซ้อม ${lo}–${hi} คำมาก — ไม่ผิดกติกา แต่เสี่ยงหมดเวลาตรวจทานและออกนอกประเด็น` };
  return { level: 'ok', text: `${words} คำ (ขั้นต่ำ ${min} · ช่วงซ้อมที่เสนอ ${lo}–${hi})` };
}

/* ---------- ตรวจผลจาก AI ---------- */
const norm = (s) => String(s || '').toLowerCase().replace(/[‘’`´]/g, "'").replace(/[“”]/g, '"').replace(/[^\p{L}\p{N}']+/gu, ' ').trim();
const cut = (s, n) => { const t = String(s ?? '').trim(); return t.length > n ? t.slice(0, n - 1) + '…' : t; };
const toBand = (v) => {
  const n = typeof v === 'string' ? Number(v.trim()) : v;
  if (!Number.isFinite(n)) return null;
  return Math.min(9, Math.max(0, Math.round(n)));
};

/**
 * ทำความสะอาดผลประเมินของ AI
 * @param raw   { tasks:[{ key, criteria:[{ id, band, why, evidence:[{quote,note}], toNext }], summary }], priorities:[] }
 * @param spec  [{ key, ids:[criterion ids], text, words }] — งานที่ส่งไปจริง
 * @returns { tasks:[...], priorities:[] } — เกณฑ์ครบตาม spec, band เป็นจำนวนเต็ม 0–9 หรือ null, หลักฐานต้องอยู่ในข้อความจริง
 */
export function sanitizeBands(raw, spec) {
  const src = Array.isArray(raw?.tasks) ? raw.tasks : [];
  const tasks = spec.map((sp) => {
    const r = src.find((t) => t && t.key === sp.key) || (spec.length === 1 && src.length === 1 ? src[0] : null) || {};
    const hay = norm(sp.text);
    const tiny = sp.words != null && sp.words <= TINY_WORDS;
    const criteria = sp.ids.map((id) => {
      const c = (Array.isArray(r.criteria) ? r.criteria : []).find((x) => x && x.id === id) || {};
      const evidence = (Array.isArray(c.evidence) ? c.evidence : [])
        .filter((e) => e && norm(e.quote).length >= 3 && hay.includes(norm(e.quote)))
        .slice(0, 3)
        .map((e) => ({ quote: cut(e.quote, 220), note: cut(e.note, 240) }));
      const band = tiny ? 1 : toBand(c.band);
      const claimed = (Array.isArray(c.evidence) ? c.evidence : []).length;
      return {
        id, band,
        why: tiny ? 'งานสั้นไม่เกิน 20 คำ: band 1 ตามเกณฑ์ (คำนวณในแอป)' : cut(c.why, 400),
        evidence,
        toNext: tiny ? '' : cut(c.toNext, 300),
        unverified: !tiny && band != null && evidence.length === 0,
        dropped: Math.max(0, claimed - evidence.length),
      };
    });
    return { key: sp.key, criteria, summary: tiny ? '' : cut(r.summary, 500) };
  });
  const priorities = (Array.isArray(raw?.priorities) ? raw.priorities : []).map((p) => cut(p, 300)).filter(Boolean).slice(0, 3);
  return { tasks, priorities };
}

/** ผลรวมของการประเมินหนึ่งครั้ง (ใช้แสดงและเก็บ) */
export function summarise(kind, clean) {
  if (kind === 'writing') {
    const t1 = clean.tasks.find((t) => t.key === 't1');
    const t2 = clean.tasks.find((t) => t.key === 't2');
    const m1 = t1 ? taskMean(t1.criteria, W_CRITERIA.t1.map((c) => c.id)) : null;
    const m2 = t2 ? taskMean(t2.criteria, W_CRITERIA.t2.map((c) => c.id)) : null;
    return { means: { t1: m1, t2: m2 }, ...writingEstimate({ t1: m1, t2: m2 }) };
  }
  const sp = clean.tasks.find((t) => t.key === 'sp');
  return { means: { sp: sp ? taskMean(sp.criteria, S_CRITERIA.map((c) => c.id)) : null }, ...speakingEstimate(sp ? sp.criteria : []) };
}

/** คำต่อนาที (ตัวชี้หยาบ ๆ ของความคล่องจาก transcript) */
export const wpm = (words, seconds) => (seconds >= 10 ? Math.round((words / seconds) * 60) : null);

/* ---------- ข้อสอบจำลอง: คะแนนตัวเลขและสาเหตุข้อผิด ---------- */

export const CAUSES = {
  listening: [
    { id: 'segment', th: 'แยกเสียงเป็นคำไม่ได้', fix: 'ฟังช่วงสั้น เขียนตามที่ได้ยิน แล้วเทียบ transcript' },
    { id: 'speed', th: 'รู้คำแต่ฟังไม่ทัน', fix: 'ฟังแล้วถอดความทันทีเป็นข้อความสั้น' },
    { id: 'detail', th: 'จับเรื่องได้แต่พลาดรายละเอียด', fix: 'ฝึกจดเฉพาะข้อมูลเป้าหมาย ไม่จดทุกคำ' },
    { id: 'lost', th: 'หลุดลำดับคำถาม', fix: 'ฝึกข้ามข้อที่พลาดแล้วกลับเข้าข้อถัดไปทันที' },
    { id: 'spelling', th: 'ได้ยินถูกแต่สะกด/บันทึกผิด', fix: 'ตรวจตัวสะกด พหูพจน์ และจำนวนคำตามคำสั่งเป็นขั้นตอนแยก' },
  ],
  reading: [
    { id: 'vocab', th: 'ไม่รู้คำหรือโครงสร้าง', group: 'lang', fix: 'เก็บคำ/วลีที่ทำให้ผิดเข้าคลัง แล้วอ่านบทเดิมซ้ำ' },
    { id: 'paraphrase', th: 'จับคำที่ถอดความไม่ได้', group: 'lang', fix: 'จดคู่คำในคำถามกับคำในบทอ่านที่ความหมายเดียวกัน' },
    { id: 'logic', th: 'ตรรกะ/อนุมานพลาด (เช่น NOT GIVEN)', group: 'lang', fix: 'ถามทุกข้อว่า "ประโยคไหนในบทยืนยันคำตอบนี้"' },
    { id: 'locate', th: 'หาตำแหน่งไม่ทัน/หมดเวลา', group: 'exam', fix: 'ซ้อมแบ่งเวลาเป็นรายบท และข้ามข้อที่ติดก่อน' },
    { id: 'instruction', th: 'อ่านคำสั่งพลาด/เกินจำนวนคำ/สะกดผิด', group: 'exam', fix: 'ขีดเส้นใต้จำนวนคำที่อนุญาตก่อนเริ่มทุกชุดคำถาม' },
  ],
};
export const causesFor = (skill) => CAUSES[skill] || [];

/** ชนิดคะแนนของแต่ละส่วนข้อสอบ */
export const SCORE_KINDS = {
  raw40: { min: 0, max: 40, step: 1, label: 'คะแนนดิบ (0–40)' },
  band: { min: 0, max: 9, step: 0.5, label: 'Band (0–9)' },
  scale: { min: 80, max: 230, step: 1, label: 'Cambridge English Scale (80–230)' },
};

/** แปลงค่าที่พิมพ์เป็นตัวเลข คืน { ok, value, error } — ช่องว่างถือว่าไม่กรอก (ok, value null) */
export function parseScore(kind, input) {
  const k = SCORE_KINDS[kind];
  const s = String(input ?? '').trim().replace(',', '.');
  if (!s) return { ok: true, value: null };
  const n = Number(s);
  if (!k || !Number.isFinite(n)) return { ok: false, value: null, error: 'ไม่ใช่ตัวเลข' };
  if (n < k.min || n > k.max) return { ok: false, value: null, error: `ต้องอยู่ระหว่าง ${k.min}–${k.max}` };
  if (Math.abs(n / k.step - Math.round(n / k.step)) > EPS) return { ok: false, value: null, error: k.step === 1 ? 'ต้องเป็นจำนวนเต็ม' : 'ต้องลงท้ายด้วย .0 หรือ .5' };
  return { ok: true, value: n };
}

/** ตรวจว่าจำนวนสาเหตุรวมไม่เกินจำนวนข้อที่ผิด */
export function causeCheck(causes, score, total) {
  const sum = Object.values(causes || {}).reduce((a, b) => a + (Number(b) || 0), 0);
  const wrong = Number.isFinite(score) && Number.isFinite(total) ? total - score : null;
  return { sum, wrong, over: wrong != null && sum > wrong };
}

/**
 * สรุปผลข้อสอบจำลองของส่วนหนึ่ง (เช่น 'ielts-academic/listening')
 * @returns { n, last:[{date,score,total,band}], minScore, minBand, causes:[{id,count}] } — causes นับจาก 5 ครั้งล่าสุด
 */
export function mockStats(attempts, itemId, n = 3) {
  const list = attempts.filter((a) => a.module === 'mock' && a.itemId === itemId)
    .sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
  const numeric = list.filter((a) => Number.isFinite(a.score) || Number.isFinite(a.band));
  const last = numeric.slice(-n).map((a) => ({ date: String(a.createdAt).slice(0, 10), score: Number.isFinite(a.score) ? a.score : null, total: Number.isFinite(a.total) ? a.total : null, band: Number.isFinite(a.band) ? a.band : null }));
  const scores = last.map((x) => x.score).filter((v) => v != null);
  const bands = last.map((x) => x.band).filter((v) => v != null);
  const tally = {};
  list.slice(-5).forEach((a) => Object.entries(a.causes || {}).forEach(([k, v]) => { if (Number(v) > 0) tally[k] = (tally[k] || 0) + Number(v); }));
  return {
    n: numeric.length, last,
    minScore: scores.length === last.length && scores.length ? Math.min(...scores) : null,
    minBand: bands.length === last.length && bands.length ? Math.min(...bands) : null,
    causes: Object.entries(tally).map(([id, count]) => ({ id, count })).sort((a, b) => b.count - a.count),
  };
}

/** ครบเป้าไหม: ต้องมีอย่างน้อย 3 ครั้ง และทุกครั้งถึงเป้า (ไม่ดูคะแนนสูงสุดครั้งเดียว) */
export function steadyAt(values, target, need = 3) {
  const v = values.filter((x) => Number.isFinite(x)).slice(-need);
  return { enough: v.length >= need, met: v.length >= need && v.every((x) => x >= target), values: v };
}

/** สรุปค่าประมาณจากโหมด IELTS สำหรับรายงาน (ไม่รวมผลจำลอง) */
export function ieltsStats(subs) {
  const real = subs.filter((s) => s.module === 'ielts' && s.ielts?.estimate && !s.ielts.isMock && Number.isFinite(s.ielts.estimate.band))
    .sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
  const pick = (kind) => real.filter((s) => s.ielts.kind === kind);
  const crit = (list) => {
    const acc = {};
    list.slice(-3).forEach((s) => (s.ielts.tasks || []).forEach((t) => t.criteria.forEach((c) => {
      if (Number.isFinite(c.band)) (acc[c.id] = acc[c.id] || []).push(c.band);
    })));
    return Object.fromEntries(Object.entries(acc).map(([k, v]) => [k, +(mean(v)).toFixed(1)]));
  };
  const w = pick('writing'); const sp = pick('speaking');
  return {
    total: subs.filter((s) => s.module === 'ielts').length,
    writing: { n: w.length, last: w.slice(-3).map((s) => s.ielts.estimate.band), crit: crit(w) },
    speaking: { n: sp.length, last: sp.slice(-3).map((s) => s.ielts.estimate.band), crit: crit(sp) },
  };
}
