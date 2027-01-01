// ตรรกะหน่วยการเรียน (v30) — ฟังก์ชันล้วน ทดสอบด้วย Node ได้
//  ประโยคแกนและคำใบ้ · ตรวจการพูด/เขียนประโยคแกน · แผน 12 วัน · ความคืบหน้า · สถานะรายวันในรูปเดียวกับเส้นทาง 4 ทักษะ · ด่านจบหน่วย
import { UNITS, UNIT_DAYS, PARTS, GATE } from './data/units.js';
import { scoreAttempt, tokenize } from './drill-engine.js';
import { near } from './step-engine.js';
import { straight } from './habits-engine.js';
import { hash } from './review-engine.js';
import { dayOf, dayStatus, overview } from './path-engine.js';
import { addDays } from './dates.js';
import { LISTENING_ITEMS } from './data/listening.js';
import { READING_ITEMS } from './data/reading.js';

const uniq = (a) => [...new Set(a)];
const byTime = (a, b) => String(a.createdAt).localeCompare(String(b.createdAt));

/* ───────── ข้อมูลของผู้เรียนที่เติมในประโยค ───────── */
export const factsOf = (unit, saved = {}) => Object.fromEntries(unit.facts.map((f) => [f.id, String(saved?.[f.id] || '').trim() || f.or]));
/** {city} → ค่าตรงตัว · {City} → ขึ้นต้นตัวใหญ่ */
export const fillText = (s, facts) => String(s ?? '').replace(/\{(\w)(\w*)\}/g, (_, a, b) => { const v = facts[a.toLowerCase() + b] ?? ''; return a === a.toLowerCase() ? v : v.charAt(0).toUpperCase() + v.slice(1); });

const LEAD = /^(?:At|In|The|Our|My|From|To|Own|This|That|And|But|Welcome|Dear)\s+/; const GENERIC = /^(?:High|Secondary|Primary|The|Our|My|This|That|English|Thai|Sunday|Language|Summer|Public|Private|New|Old|Own|Good|First|Every|International)$/;
const NOT_CITY = /^(?:Thailand|Thai|English|America|England|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|January|February|March|April|May|June|July|August|September|October|November|December|Grade|School|University|Netflix|Google|Facebook|Youtube|Line|The|My|Our|Mr|Mrs|Ms|Miss|Dear|And|But|What|When|IELTS|Cambridge)$/;
/** เดาข้อมูลจากงานเก่าของผู้เรียนในเครื่อง (ไม่ส่งไปไหน) ใช้เติมฟอร์มให้ล่วงหน้าเท่านั้น */
export function guessFacts(texts) {
  const all = texts.map((t) => straight(t)).join('\n');
  const top = (re, f) => { const n = {}; for (const m of all.matchAll(re)) { const k = f(m); if (k) n[k] = (n[k] || 0) + 1; } return Object.entries(n).sort((a, b) => b[1] - a[1])[0]?.[0] || ''; };
  const out = {}; const set = (k, v) => { if (v) out[k] = v; };
  set('school', top(/\b((?:[A-Z][a-z]+ ){1,3})[Ss]chool\b/g, (m) => { let s = m[1].trim(); while (LEAD.test(s + ' ')) s = (s + ' ').replace(LEAD, '').trim(); return s && !s.split(' ').every((w) => GENERIC.test(w)) ? `${s} School` : ''; }));
  set('city', top(/\b(?:in|to|at|from|of) ([A-Z][a-z]{2,})(?= [Pp]rovince| [Cc]ity| [Tt]own|[\s.,!?]|$)/g, (m) => (NOT_CITY.test(m[1]) || out.school?.includes(m[1]) ? '' : m[1])));
  set('students', top(/(?:more than|over|about|around) (\d[\d,]{2,6})\b|\b(\d[\d,]{2,6}) students\b/g, (m) => { const n = Number((m[1] || m[2]).replace(/,/g, '')); return n >= 100 && n <= 20000 ? n.toLocaleString('en-US') : ''; }));
  const named = (kinds) => top(new RegExp(`\\b((?:[A-Z][a-z]+ ){1,2}(?:${kinds}))\\b`, 'g'), (m) => m[1].replace(LEAD, ''));
  set('sight', named('Museum|Temple|Palace|Bridge|Park')); set('place', named('Dam|Lake|Market|Beach|River'));
  return out;
}

/* ───────── ประโยคแกน ───────── */
const mineOf = (log, unit) => (log || []).filter((r) => r.kind === 'unit' && r.unitId === unit.id);
/** 20 ประโยคแกนของผู้เรียน: ข้อที่เปลี่ยนเป็นเรื่องของตัวเองแล้ว (ตรวจผ่าน) ใช้ฉบับนั้นแทน */
export function coreOf(unit, facts, log = []) {
  const own = new Map(); mineOf(log, unit).filter((r) => r.part === 'core' && r.ok).sort(byTime).forEach((r) => own.set(r.item, r));
  return unit.frames.flatMap((f) => f.items.map((it) => {
    const r = own.get(it.id); const base = { id: it.id, frame: f.id, q: it.q, c1: it.c1, model: fillText(it.en, facts) };
    return r && !r.same ? { ...base, en: r.text, th: r.th || '', key: keyOf(r.text, f.id), own: true } : { ...base, en: base.model, th: fillText(it.th, facts), key: it.key, own: false };
  }));
}
const STOP = new Set('a an the is are am was were be been to of in on at for from by with and or but so as it its my our your his her their i we you they he she this that these those do does did have has had not very really there can will would'.split(' '));
/** คำใบ้อังกฤษของประโยคที่ผู้เรียนแต่งเอง: คำสำคัญก่อนโครง + คำเชื่อมกับคำถัดไป + คำสำคัญท้ายประโยค */
export function keyOf(text, frame) {
  const w = straight(text).replace(/[^\w' -]+/g, ' ').split(/\s+/).filter(Boolean); const low = w.map((x) => x.toLowerCase()); const big = (a) => a.filter((x) => !STOP.has(x.toLowerCase()));
  const tail = (from) => big(w.slice(from)).slice(-2).join(' '); let out;
  if (frame === 'D') { const j = low.findIndex((x, i) => i >= 2 && /^(is|are|was|were)$/.test(x)); out = j < 0 ? [w.slice(0, 4).join(' '), tail(4)] : [w.slice(0, Math.min(j, 4)).join(' '), w.slice(j, j + 2).join(' '), tail(j + 2)]; }
  else if (frame === 'E') { const j = low.findIndex((x, i) => x === 'is' && low[i + 1] === 'that'); const s = low.indexOf('so', Math.max(0, j)); out = [big(w.slice(0, Math.max(1, j))).join(' '), j >= 0 && w.slice(j, j + 4).join(' '), s > 0 ? w.slice(s, s + 3).join(' ') : tail(j + 3)]; }
  else { const k = low.indexOf({ A: 'which', B: 'where', C: 'who' }[frame]); out = k < 0 ? [w.slice(0, 3).join(' '), tail(3)] : [big(w.slice(0, k)).slice(-2).join(' '), w.slice(k, k + 2).join(' '), tail(k + 2)]; }
  return uniq(out.filter(Boolean));
}

/* ───────── ตรวจโครง ───────── */
const WORD = { A: 'which', B: 'where', C: 'who' };
/** มีโครงของข้อนี้ไหม */
export function hasFrame(frame, text) {
  const t = ` ${tokenize(text).join(' ')} `;
  if (WORD[frame]) return t.includes(` ${WORD[frame]} `);
  return frame === 'D' ? /^ what .+ (is|are|was|were) /.test(t) || / what .{3,} (is|was) (that|how|\w+ing) /.test(t) : / (is|was) that .+ so /.test(t);
}
const SLIPS = {
  A: [[/ which (it|they|he|she|this|that) /, 'หลัง which ตามด้วยกริยาเลย ไม่ใส่ it หรือ they ซ้ำ']],
  B: [[/ where (is|are|was|were|has|have) /, 'หลัง where ขึ้นด้วยประธานก่อน ไม่ใช่ is หรือ are (where people are …)']],
  C: [[/ who (he|she|they|it|his|her) /, 'หลัง who ตามด้วยกริยาเลย ไม่ใส่ he หรือ they ซ้ำ']],
  D: [],
  E: [[/ (is|was) that (is|are|was|were|has|have|very|so|not) /, 'หลัง is that ต้องมีประธานก่อนกริยา (is that it is …)']],
};
/** จุดผิดของโครงที่เครื่องมั่นใจ ('' = ไม่พบ ซึ่งไม่ได้แปลว่าถูก) */
export function frameSlip(frame, text) { const t = ` ${tokenize(text).join(' ')} `; return (SLIPS[frame] || []).find(([re]) => re.test(t))?.[1] || ''; }

const HOMO = { witch: ['which'], wich: ['which'], wear: ['where'], ware: ['where'], were: ['where'], "we're": ['where'], their: ['there'], there: ['their'], "they're": ['their', 'there'], hour: ['our'], are: ['our'], our: ['are'], pact: ['packed'], pack: ['packed'] };
/** คำพ้องเสียงที่เครื่องมักเลือกผิด: ใช้คำในประโยคเป้าหมายเมื่อเสียงเหมือนกัน */
function sameSound(heard, target) {
  const t = new Set(tokenize(target)); return String(heard || '').split(/\s+/).map((w) => { const k = w.toLowerCase().replace(/[^a-z']/g, ''); const to = HOMO[k]; return to && !t.has(k) ? to.find((x) => t.has(x)) || w : w; }).join(' ');
}
export const SAY_TOLERANCE = 0.15;
const KEYWORD = new Set(['which', 'where', 'who', 'what', 'that', 'is', 'are', 'so', 'how', 'when', 'then', 'than']);      // คำของโครง สะกดพลาด = คนละคำ (were แทน where)
/**
 * พูดประโยคแกนได้ไหม: เครื่องฟังตรง ≥ 85% และคำของโครง (คำเชื่อมกับคำถัดไป) ต้องได้ยินถูก
 * @returns {{ ok, acc, slip, missed:string[], heard:string }}
 */
export function judgeSay(item, heardRaw, { names = [] } = {}) {
  const heard = sameSound(heardRaw, item.en); const sc = scoreAttempt(item.en, heard, { names }); const seq = sc.ops.filter((o) => o.op !== 'ins'); const good = (o) => o && (o.op === 'ok' || o.op === 'name');
  const at = (w, from = 0) => seq.findIndex((o, i) => i >= from && o.t === w); let need = [];
  if (WORD[item.frame]) { const k = at(WORD[item.frame]); need = [k, k + 1]; }
  else if (item.frame === 'D') { const j = seq.findIndex((o, i) => i >= 2 && /^(is|are|was|were)$/.test(o.t)); need = [at('what'), j, j + 1]; }
  else if (item.frame === 'E') { const j = seq.findIndex((o, i) => /^(is|was)$/.test(o.t) && seq[i + 1]?.t === 'that'); need = [j, j + 1, at('so', j)]; }
  const bad = need.filter((i) => i >= 0 && seq[i] && !good(seq[i])); let slip = frameSlip(item.frame, heard);
  if (!slip && bad.length) { const i = bad[0]; const from = Math.max(0, WORD[item.frame] ? need[0] : i - (i > 0 ? 1 : 0)); slip = `ตรงโครง “${seq.slice(from, from + 2).map((o) => o.t).join(' ')}” เครื่องได้ยินเป็น “${seq.slice(from, from + 2).map((o) => o.h || '…').join(' ')}”`; }
  const allowed = Math.max(1, Math.floor(sc.total * SAY_TOLERANCE)); const right = sc.total ? Math.max(0, Math.round((1 - sc.errors / sc.total) * 100) / 100) : 0;
  return { ok: !!String(heardRaw || '').trim() && sc.errors <= allowed && !slip, acc: right, slip, missed: uniq([...sc.pairs.map((p) => p.target), ...sc.missed]), heard: String(heardRaw || '').trim() };
}
/**
 * เขียนตรงประโยคแกนไหม (ตัวพิมพ์ เครื่องหมาย และคำย่อไม่มีผล) สะกดพลาด 1 ตัวอักษรถือว่าตรง แต่บอก
 * @returns {{ ok, best, typos:[string,string][], diff:{ pairs:[string,string][], missed:string[], extra:string[] } }}
 */
export function judgeType(targets, typed) {
  const list = [].concat(targets).map((best) => {
    const sc = scoreAttempt(best, typed, { mode: 'type' }); const slip = (p) => !KEYWORD.has(p.target) && near(p.target, p.heard); const typos = sc.pairs.filter(slip).map((p) => [p.heard, p.target]); const pairs = sc.pairs.filter((p) => !slip(p)).map((p) => [p.heard, p.target]);
    return { best, typos, diff: { pairs, missed: sc.missed, extra: sc.extra }, n: pairs.length + sc.missed.length + sc.extra.length };
  }).sort((a, b) => a.n - b.n);
  const r = list[0]; return { ok: !!String(typed || '').trim() && r.n === 0, best: r.best, typos: r.typos, diff: r.diff };
}
/** ประโยคของผู้เรียนพร้อมส่งตรวจไหม → '' = พร้อม หรือข้อความบอกสิ่งที่ขาด */
export function ownProblem(frame, text, model) {
  const n = tokenize(text).length; if (n < 6) return 'สั้นไป เขียนอย่างน้อย 6 คำ';
  if (tokenize(text).join(' ') === tokenize(model).join(' ')) return 'เหมือนประโยคตามแบบ ถ้าตรงกับเรื่องจริงอยู่แล้วกด “ใช้ประโยคตามแบบ”';
  if (!hasFrame(frame, text)) return { D: 'ขึ้นต้นด้วย What … แล้วตามด้วย is', E: 'ใช้ The … is that …, so …' }[frame] || `ยังไม่มี ${WORD[frame]}`;
  return frameSlip(frame, text);
}

/* ───────── แผน 12 วัน ───────── */
const WEEK1 = 5;
/** ขั้นย่อยของช่วงหนึ่ง → [{ key, th }] */
export function partSteps(unit, day, part) {
  if (part === 'review') return day === 1 ? [{ key: 'baseline', th: 'พูด 1 นาทีก่อนเริ่ม' }] : day === 6 || day === UNIT_DAYS ? [{ key: 'core', th: 'พูด 20 ประโยค' }] : [{ key: 'core', th: 'พูดประโยคเก่า' }, { key: 'errs', th: 'ข้อที่เคยผิด' }];
  if (part === 'input') { const k = unit.input[day - 1].k; return k === 'dict' ? [{ key: 'dict', th: 'เขียนตามคำบอก' }] : k === 'cloze' ? [{ key: 'cloze', th: 'เติมคำเชื่อม' }] : [{ key: 'quiz', th: k === 'listen' ? 'ฟังและตอบ' : 'อ่านและตอบ' }, { key: 'retell', th: 'เล่ากลับ 3 ประโยค' }]; }
  if (part === 'write') return day <= WEEK1 ? [{ key: 'copy', th: 'โครงของวัน' }, { key: 'own', th: 'เรื่องของฉัน' }] : day === 6 ? [{ key: 'join', th: 'รวมประโยค' }] : [{ key: 'text', th: day === UNIT_DAYS ? 'อีเมล' : day <= 8 ? 'คำตอบ 30 วินาที' : 'ย่อหน้า' }];
  return day <= WEEK1 ? [{ key: 'say', th: 'พูด 4 ประโยค' }, { key: 'sound', th: 'เสียงยาก' }] : day === 6 ? [{ key: 'qa', th: 'ถามตอบ' }] : [{ key: 'talk', th: day === UNIT_DAYS ? 'คำถามใหม่' : 'พูด 3 รอบ' }];
}
const MIN = { review: [3, 5, 8, 8, 8, 12, 8, 8, 8, 8, 8, 12], input: [15, 15, 15, 15, 14, 22, 8, 6, 14, 6, 12, 8], write: [15, 15, 15, 15, 15, 12, 15, 15, 18, 18, 18, 22], speak: [12, 12, 12, 12, 12, 8, 12, 12, 15, 15, 15, 5] };
/** บทที่ใช้ในช่วงรับเข้าของวัน → { k, item } (item = บทของหน่วยหรือบทในคลัง) */
export function inputOf(unit, day) { const x = unit.input[day - 1]; if (x.k === 'dict') return { k: 'dict', lines: unit.dictation[x.i] }; if (x.k === 'cloze') return { k: 'cloze', item: unit.read[x.i] }; return { k: x.k, item: x.bank ? (x.k === 'listen' ? LISTENING_ITEMS : READING_ITEMS).find((i) => i.id === x.bank) : (x.k === 'listen' ? unit.listen : unit.read)[x.i] }; }
/** รายละเอียดที่แสดงบนหน้าวันนี้ของช่วงหนึ่ง → { th, title, min, rule } */
export function partInfo(unit, day, part, run = 1) {
  const f = unit.frames[day - 1]; const min = MIN[part][day - 1]; const steps = partSteps(unit, day, part); const th = steps.map((s) => s.th).join(' → '); const inp = inputOf(unit, day);
  const say = (title, rule) => ({ th, title, min, rule });
  if (part === 'review') return day === 1 ? say(unit.baseline, 'พูดโดยไม่เตรียม 1 ครั้ง ใช้เทียบวันจบหน่วย') : day === 6 || day === UNIT_DAYS ? say('ประโยคแกนครบ 20 ประโยค', `พูดครบทุกข้อ (เป้า นึกเองได้ ${GATE.core} จาก 20)`) : say('ประโยคแกนที่เรียนแล้ว', 'พูดจากคำใบ้ครบทุกข้อ และแก้ข้อที่เคยผิด');
  if (part === 'input') return say(inp.k === 'dict' ? 'ประโยคจากบทของหน่วย' : inp.item.title, inp.k === 'dict' || inp.k === 'cloze' ? 'ทำครบทุกข้อ' : 'ตอบคำถามครบ แล้วเล่ากลับ 3 ประโยค');
  if (part === 'write') return day <= WEEK1 ? say(`โครง ${f.id}: ${f.f}`, 'เขียน 4 ประโยคให้ถูกทั้งประโยค') : day === 6 ? say('which / where / who / what / that', 'รวมประโยคครบ 10 ข้อ') : say(writeTask(unit, day, run).q, 'เขียนครบจำนวนคำ แล้วแก้ประโยคที่ผิดให้ถูก');
  return day <= WEEK1 ? say(`โครง ${f.id}: ${f.f}`, 'พูดจากคำใบ้โดยไม่ดูประโยค') : day === 6 ? say('ตอบ 10 คำถามด้วยประโยคแกน', 'ตอบครบทุกคำถาม') : say(talkTask(unit, day, run).q, day === UNIT_DAYS ? 'พูด 1 นาทีโดยไม่เตรียม' : 'พูดครบ 3 รอบ เวลาเท่ากันทุกรอบ');
}
const fresh = (list, run) => list[(run - 1) % list.length];
/** งานเขียนของวัน 7–12 */
export function writeTask(unit, day, run = 1) {
  if (day === 7 || day === 8) { const a = unit.answers[day - 7]; return { ...a, task: a.q, th: 'เขียนคำตอบที่จะใช้พูด 30 วินาที', min: 45, max: 80 }; }
  if (day === 9 || day === 10) return unit.paragraphs[day - 9];
  if (day === 11) { const x = fresh(unit.fresh, run); return { q: x.q, task: x.q, th: x.th, min: 60, max: 100, use: [] }; }
  const g = fresh(unit.gate, run); return { q: g.task, task: g.task, th: g.th, ...unit.email, use: [], gate: true };
}
/** งานพูดของวัน 7–12 */
export function talkTask(unit, day, run = 1) {
  if (day === 7 || day === 8) return { ...unit.answers[day - 7], seconds: 30, rounds: 3 };
  if (day === 9 || day === 10) { const p = unit.paragraphs[day - 9]; return { q: p.q, use: p.use, seconds: 60, rounds: 3 }; }
  if (day === 11) return { q: fresh(unit.fresh, run).q, use: [], seconds: 60, rounds: 3 };
  return { q: fresh(unit.gate, run).q, use: [], seconds: 60, rounds: 1, gate: true };
}

/* ───────── ความคืบหน้า ───────── */
export const rowId = (unit, run, day, part) => `unit:${unit.id}:${day <= 6 ? 1 : run}:${day}:${part}`;
const partRows = (log, unit) => mineOf(log, unit).filter((r) => r.unitDay);
/** รอบที่ทำ (2 = ทำสัปดาห์ที่ 2 ซ้ำ) · แถว part 'run' มี on = วันที่เริ่มนับ · D = ดูย้อนหลัง ณ วันนั้น */
export const runOf = (log, unit, D = '') => Math.max(1, ...mineOf(log, unit).filter((r) => r.part === 'run' && (!D || r.on <= D)).map((r) => r.run));
/** before = นับเฉพาะช่วงที่จบก่อนวันนั้น (ใช้หาว่าวันนั้นกำลังทำวันเรียนที่เท่าไร) */
export function unitProgress(log, unit, before = '') {
  const run = runOf(log, unit, before); const rows = partRows(log, unit).filter((r) => r.done && (!before || dayOf(r.doneAt) < before));
  const has = new Set(rows.map((r) => r.id)); const isDone = (d, p) => has.has(rowId(unit, run, d, p)); let day = 1; while (day <= UNIT_DAYS && PARTS.every((p) => isDone(day, p.id))) day += 1;
  return { unit, run, day: Math.min(day, UNIT_DAYS), finished: day > UNIT_DAYS, isDone, doneParts: Array.from({ length: UNIT_DAYS }, (_, i) => PARTS.filter((p) => isDone(i + 1, p.id)).length) };
}
/** หน่วยที่กำลังเรียน (ยังไม่จบ) · before = ณ เช้าวันนั้น */
export const activeUnit = (log, before = '') => UNITS.find((u) => !unitProgress(log, u, before).finished) || null;
const firstDay = (log) => { const d = (log || []).filter((r) => r.kind === 'unit').map((r) => dayOf(r.createdAt)).sort(); return d[0] || ''; };

/** ผลการนึกประโยคแกนที่ผ่านมา → Map id → { n, ok, last:bool, at } */
export function coreStats(log, unit) {
  const out = new Map(); for (const r of partRows(log, unit).filter((x) => x.items?.length).sort(byTime)) for (const i of r.items) { const s = out.get(i.id) || { n: 0, ok: 0, last: false, at: '' }; s.n += 1; s.ok += i.ok ? 1 : 0; s.last = !!i.ok; s.at = r.createdAt; out.set(i.id, s); }
  return out;
}
/** ประโยคที่ต้องทวนของวัน → [{ item, level }] · level 1 ไทย+คำใบ้ 2 คำใบ้อังกฤษ 3 คำถามอย่างเดียว */
export function pickCore(unit, core, log, day) {
  const learned = core.filter((c) => unit.frames.findIndex((f) => f.id === c.frame) < Math.min(day - 1, WEEK1)); const mix = (c) => hash(c.id + day) % 97;
  if (day === 6 || day === UNIT_DAYS) return [...learned].sort((a, b) => mix(a) - mix(b)).map((item) => ({ item, level: day === 6 ? 2 : 3 }));
  const st = coreStats(log, unit); const weak = (c) => { const s = st.get(c.id); return !s ? 0 : !s.last ? 1 : 2 + s.ok; }; const old = (c) => st.get(c.id)?.at || '';
  const rank = (list) => [...list].sort((a, b) => weak(a) - weak(b) || old(a).localeCompare(old(b)) || mix(a) - mix(b));
  if (day > WEEK1) return rank(learned).slice(0, 8).map((item) => ({ item, level: 3 }));
  const last = unit.frames[day - 2]?.id; return [...learned.filter((c) => c.frame === last).map((item) => ({ item, level: 1 })), ...rank(learned.filter((c) => c.frame !== last)).slice(0, 4).map((item) => ({ item, level: 2 }))];
}
/** วัน 6: 10 คำถาม โครงละ 2 ข้อที่ยังอ่อนกว่า */
export function pickQa(unit, core, log) { const st = coreStats(log, unit); const s = (c) => { const x = st.get(c.id); return x ? x.ok / x.n + (x.last ? 1 : 0) : -1; }; return unit.frames.flatMap((f) => core.filter((c) => c.frame === f.id).sort((a, b) => s(a) - s(b) || a.id.localeCompare(b.id)).slice(0, 2)).sort((a, b) => hash(a.id + 'qa') - hash(b.id + 'qa')).map((item) => ({ item, level: 3 })); }
/** คำตอบที่จะใช้เป็นคำใบ้: ระดับ 3 ใช้คำถาม แต่ประโยคที่เปลี่ยนเป็นเรื่องของตัวเองใช้ความหมายไทยแทน (คำถามเดิมอาจไม่ตรงเรื่อง) */
export const cueOf = (item, level) => (level <= 0 ? { full: item.en, th: item.th } : level === 1 ? { th: item.th, key: item.key } : level === 2 ? { key: item.key } : item.own && item.th ? { th: item.th } : item.own ? { key: item.key.slice(0, 2) } : { q: item.q });

/* ───────── ตัวเลขวัดผลและด่านจบหน่วย ───────── */
const ratio = (c) => (c && c.total >= 2 ? c.clean / c.total : null);
/** ใช้วัดผลได้: ตรวจด้วย Claude จริง และตรวจครบเกือบทั้งข้อความ (partial = ยกประโยคมาไม่ถึง 60%) */
const usable = (c) => !!c && !c.isMock && !c.partial; const num = (c) => (usable(c) ? { ...pick(c), r: ratio(c) } : null);
/** ตัวเลขก่อนและหลังเรียน: core = ประโยคแกนที่นึกเองได้ · speak/write = สัดส่วนประโยคที่ถูกทั้งประโยค */
export function unitNumbers(log, unit, run = runOf(log, unit)) {
  const row = (d, p) => partRows(log, unit).find((r) => r.id === rowId(unit, run, d, p)); const b = row(1, 'review')?.check; const g = row(UNIT_DAYS, 'speak')?.check; const w = row(UNIT_DAYS, 'write')?.check; const firstText = row(7, 'write')?.check;
  const count = (r) => (r?.done && r.items?.length ? { ok: r.items.filter((i) => i.ok).length, n: r.items.length } : null);
  return { core: count(row(UNIT_DAYS, 'review')), core6: count(row(6, 'review')), before: num(b), speak: num(g), writeBefore: num(firstText), write: num(w) };
}
const pick = (c) => ({ clean: c.clean, total: c.total });
/** ชิ้นที่ใช้วัดผลแต่ยังไม่ได้ตรวจด้วย Claude → [{ row, question }] */
export function pendingChecks(log, unit, run = runOf(log, unit)) {
  const list = [[1, 'review', unit.baseline], [7, 'write', writeTask(unit, 7, run).task], [UNIT_DAYS, 'speak', talkTask(unit, UNIT_DAYS, run).q], [UNIT_DAYS, 'write', writeTask(unit, UNIT_DAYS, run).task]];
  return list.map(([d, p, question]) => ({ row: partRows(log, unit).find((r) => r.id === rowId(unit, run, d, p)), question })).filter((x) => x.row?.done && x.row.text && !usable(x.row.check));
}
/** ผ่านด่านจบหน่วยไหม → { pass, checked, list:[{ id, th, got, need, ok }] } · ยังไม่ได้ตรวจด้วย Claude = checked false (ตัดสินไม่ได้) */
export function gateResult(log, unit, run = runOf(log, unit)) {
  const n = unitNumbers(log, unit, run); const pc = (x) => (x?.r == null ? '–' : `${x.clean}/${x.total}`); const good = (x) => !!x && x.total >= GATE.minSentences && x.r >= GATE.clean;
  const list = [{ id: 'core', th: 'ประโยคแกนที่นึกเองได้', got: n.core ? `${n.core.ok}/${n.core.n}` : '–', need: `${GATE.core}/20`, ok: !!n.core && n.core.ok >= GATE.core }, { id: 'speak', th: 'พูดเรื่องใหม่: ประโยคที่ถูกทั้งประโยค', got: pc(n.speak), before: pc(n.before), need: 'ครึ่งหนึ่ง', ok: good(n.speak) }, { id: 'write', th: 'อีเมล: ประโยคที่ถูกทั้งประโยค', got: pc(n.write), before: pc(n.writeBefore), need: 'ครึ่งหนึ่ง', ok: good(n.write) }];
  const checked = !!n.speak && !!n.write; return { pass: list.every((x) => x.ok), checked, list, numbers: n };
}

/* ───────── สถานะรายวันในรูปเดียวกับเส้นทาง 4 ทักษะ ───────── */
const hrefOf = (unit, day, part) => `#/unit/${unit.id}/${day}/${part}`;
/** สถานะของหน่วยในวันที่ D · whole = นับช่วงที่ทำค้างไว้จากวันก่อนด้วย (หน้าวันนี้) */
function unitOn(log, unit, D, whole) {
  const p = unitProgress(log, unit, D); const day = p.day; const row = (part) => partRows(log, unit).find((r) => r.id === rowId(unit, p.run, day, part) && r.done && dayOf(r.doneAt) <= D);
  const skills = PARTS.map((pt) => { const r = row(pt.id); const now = r && dayOf(r.doneAt) === D; const ok = !!r && (whole || now); const info = partInfo(unit, day, pt.id, p.run);
    return { ...pt, need: 1, got: ok ? 1 : 0, passed: ok, big: 0, steps: ok ? [{ th: info.th, retry: false }] : [], home: '#/unit', carry: false, next: ok ? null : { href: hrefOf(unit, day, pt.id), th: info.th, title: info.title, min: info.min, rule: info.rule, no: 1, of: 1, en: true }, pathDone: p.doneParts.filter((_, i) => p.isDone(i + 1, pt.id)).length, pathTotal: UNIT_DAYS }; });
  const full = PARTS.every((pt) => row(pt.id));      // วันเรียนนี้ยังไม่ครบก่อนวัน D เสมอ (unitProgress) ครบแล้วจึงแปลว่าครบในวัน D
  return { day: D, skills, passed: skills.filter((s) => s.passed).length, full, unit: { id: unit.id, no: unit.no, title: unit.title, day, run: p.run } };
}
/** หน่วยเป็นเส้นทางหลักของวันนี้ไหม → unit | null */
export function unitFor(data, D, today = D) {
  const first = firstDay(data.c1log); const unit = activeUnit(data.c1log, D); if (!unit) return null;
  if (first) return D >= first ? unit : null;
  return D === today && !dayStatus(data, D).skills.some((s) => s.got) ? unit : null;      // วันนี้ทำแบบเดิมไปแล้วบางส่วน → เริ่มหน่วยพรุ่งนี้ (กดเริ่มเลยก็ได้)
}
/** สถานะของวันหนึ่งตามเส้นทางหลักที่เลือก */
export function mainStatus(data, D, { mode = 'unit', today = D, done } = {}) { const u = mode === 'unit' ? unitFor(data, D, today) : null; return u ? unitOn(data.c1log, u, D, D === today) : dayStatus(data, D, done); }
/** ภาพรวมหน้าวันนี้ (รูปเดียวกับ overview ของเส้นทาง 4 ทักษะ) */
export function mainOverview(data, today, { mode = 'unit', start = today, restDays = [], days = 14 } = {}) {
  const u = mode === 'unit' ? unitFor(data, today) : null; const base = overview(data, today, { start, restDays, days }); const first = firstDay(data.c1log);
  if (mode !== 'unit' || (!u && !first)) return { ...base, unit: null, unitNext: mode === 'unit' ? activeUnit(data.c1log)?.id || null : null };
  const on = (D) => mainStatus(data, D, { mode, today }); const now = u ? on(today) : base; const rest = new Set(restDays);
  const history = base.history.map((d) => (first && d.day >= first ? { ...on(d.day), rest: d.rest, before: d.before } : d));
  let streak = 0; for (let D = now.full || rest.has(today) ? today : addDays(today, -1), n = 0; n < 1000; D = addDays(D, -1), n++) { if (rest.has(D)) continue; if (!on(D).full) break; streak += 1; }
  const skills = u ? now.skills : base.skills; const pending = skills.filter((s) => !s.passed);
  return { ...base, ...now, rest: rest.has(today), skills, pending, next: pending[0] || null, history, streak, unit: now.unit || null, unitNext: null, unitDone: u ? null : UNITS.filter((x) => mineOf(data.c1log, x).length).pop()?.id || null };
}

/* ───────── หลักฐานของวันจากหน่วย (ประเมินรายวันและรายงาน) ───────── */
/** แถวของหน่วยที่ทำในวันนั้น → [{ part, day, row }] */
export const unitRowsOn = (log, D) => (log || []).filter((r) => r.kind === 'unit' && r.unitDay && dayOf(r.doneAt || r.createdAt) === D).sort(byTime);
const SKILL_OF = { review: 'speak', write: 'write', speak: 'speak' };
/** ทักษะของช่วงหนึ่ง (รับเข้าขึ้นกับบทของวัน) */
export const skillOf = (r) => SKILL_OF[r.part] || (['read', 'cloze'].includes(UNITS.find((u) => u.id === r.unitId)?.input[r.unitDay - 1]?.k) ? 'read' : 'listen');
/** เติมงานของหน่วยลงในข้อมูลที่ส่งให้ Claude ประเมินรายวัน (รูปเดียวกับ reviewInput) */
export function withUnit(input, rows) {
  const skills = Object.fromEntries(Object.entries(input.skills).map(([k, v]) => [k, { ...v, facts: [...v.facts], misses: [...v.misses] }])); const cut = (s) => String(s || '').trim().slice(0, 1200);
  for (const r of rows) {
    const s = skills[skillOf(r)]; if (!s) continue; const f = partFacts(r); const spoken = r.part !== 'write'; const say = (step, t) => { if (t) s.texts = [...(s.texts || []), spoken ? { step, said: cut(t) } : { step, wrote: cut(t) }].slice(-6); };
    s.facts.push(...f.facts); s.misses = uniq([...s.misses, ...f.misses]).slice(0, 8); if (r.done) s.passed = true;
    say(r.part, r.text); if (r.lines?.length) { const t = r.lines.map((l) => l.text).filter(Boolean).join(' '); if (r.part === 'input') { const sp = skills.speak; sp.texts = [...(sp.texts || []), { step: 'retell', said: cut(t) }].slice(-6); if (!sp.facts.length) sp.facts.push('เล่ากลับจากบทฟังหรือบทอ่าน'); } else say('own', t); }
  }
  return { ...input, skills };
}
/** สรุปหนึ่งช่วงเป็นข้อความไทย → { facts, misses, fixes } */
export function partFacts(r) {
  const facts = []; const misses = []; const fixes = [];
  if (r.items?.length) facts.push(`ประโยคแกน: นึกเองได้ ${r.items.filter((i) => i.ok).length}/${r.items.length}`);
  if (r.quiz) facts.push(`ตอบคำถามถูก ${r.quiz.score}/${r.quiz.total}`);
  for (const [k, th] of [['dict', 'เขียนตามคำบอก'], ['cloze', 'เติมคำเชื่อม'], ['join', 'รวมประโยค']]) if (r[k]) facts.push(`${th}: ${r[k].score}/${r[k].total}`);
  const bad = (list) => list.filter((x) => x && !x.ok && x.fixed).slice(0, 3).forEach((x) => { misses.push(`${x.quote || x.text} → ${x.fixed}`); if (x.why) fixes.push(x.why); });
  if (r.lines?.length) { const g = r.lines.filter((l) => l.g); facts.push(`ประโยคที่แต่งเอง ${r.lines.length} ประโยค${g.length ? ` ถูกทั้งประโยค ${g.filter((l) => l.g.ok).length}/${g.length}` : ' (ยังไม่ได้ตรวจ)'}`); bad(r.lines.map((l) => l.g && { ...l.g, text: l.text })); }
  if (r.check && !r.check.isMock) { facts.push(`${r.part === 'write' ? 'งานเขียน' : 'พูดจับเวลา'}: ถูกทั้งประโยค ${r.check.clean}/${r.check.total}`); bad(r.check.list || []); }
  if (r.rounds?.length > 1) facts.push(`จำนวนคำแต่ละรอบ ${r.rounds.map((x) => x.words).join(' → ')}`);
  return { facts, misses: uniq(misses), fixes: uniq(fixes).slice(0, 3) };
}
