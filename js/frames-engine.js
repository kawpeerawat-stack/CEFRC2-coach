// ตรรกะ "Frame Lab" (ฟังก์ชันล้วน ไม่แตะ DOM — ทดสอบด้วย Node ได้)
// แนวคิด: จำ "โครงประโยค" ที่มีช่อง ___ แล้วเติมช่องด้วยคำของตัวเองในสถานการณ์ใหม่ ไม่ท่องประโยคเต็ม
// ตัวตรวจในเครื่องตรวจได้แค่ "โครงสร้าง": ใช้โครงจริงไหม ช่องถูกเติมไหม ลอกตัวอย่างไหม ใช้โครงเดิมซ้ำเกินไหม
// ความถูกต้อง/ความเป็นธรรมชาติของคำที่เติม ตัดสินด้วยโค้ดไม่ได้ ต้องให้ AI (ไม่บังคับ) หรือผู้เรียนทบทวนเอง
import { spellNumbers } from './numbers.js';
import { tokenize } from './drill-engine.js';
import { splitSentences } from './fixer-engine.js';
import { FRAMES, FUNCTIONS, SCENARIOS, framesOf, scenarioById } from './data/frames.js';

export const ROUND_SIZE = 3;
/** "จำโครงได้แล้ว" = ใช้โครงนี้ถูกแบบซ่อนโครง ใน session ต่างกันอย่างน้อยกี่ครั้ง */
export const RECALL_NEED = 2;
export const OVERUSE = { window: 12, min: 5, share: 0.7, fillerWindow: 40, fillerRepeat: 3, fillerMinTokens: 3 };
/** จำนวนคำขั้นต่ำที่ต้องเติมในช่อง (ตามชนิดของช่อง) */
export const SLOT_MIN = { clause: 3, v1: 1, ing: 1, noun: 1 };
export const COPY_SIM = 0.8;

export const slotKind = (label) => {
  const l = String(label || '');
  if (l.startsWith('ประโยค')) return 'clause';
  if (l.startsWith('กริยาช่องที่ 1')) return 'v1';
  if (l.startsWith('กริยา -ing')) return 'ing';
  return 'noun';
};

const ING_OK = /^(bring|sing|ring|swing|spring|sting|cling|fling|wring|string|ping|king|thing|something|anything|nothing|everything|morning|evening|ceiling|during)$/;

/* ───────── คอมไพล์โครง ───────── */
const compiled = new Map();
/** แยกโครงเป็นส่วนที่เป็นคำตายตัว (segs) กับช่อง; segs[0] ขึ้นต้น, ส่วนสุดท้ายว่าง = ช่องท้ายประโยค */
export function compileFrame(frame) {
  const key = frame.id + '|' + frame.text;
  if (compiled.has(key)) return compiled.get(key);
  const parts = String(frame.text).split('___');
  const c = { id: frame.id, segs: parts.map((p) => tokenize(p)), slotCount: parts.length - 1, kinds: (frame.slots || []).map(slotKind) };
  compiled.set(key, c);
  return c;
}

/** แยกคำพร้อมจำว่าแต่ละโทเคนมาจากคำที่เท่าไรในข้อความเดิม (เพื่อแสดงช่องที่เติมด้วยตัวสะกดเดิม) */
export function mapTokens(text) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const toks = []; const wi = [];
  words.forEach((w, i) => { for (const t of tokenize(w)) { toks.push(t); wi.push(i); } });
  return { words, toks, wi };
}

function findSeg(toks, seg, from, tol) {
  const n = seg.length;
  for (let pass = 0; pass <= (tol ? 1 : 0); pass++) {          // รอบแรกต้องตรงเป๊ะ รอบสองยอมให้คลาดได้ (เฉพาะตอนพูด)
    const allow = pass === 0 ? 0 : tol;
    for (let i = from; i + n <= toks.length; i++) {
      let bad = 0;
      for (let k = 0; k < n && bad <= allow; k++) if (toks[i + k] !== seg[k]) bad += 1;
      if (bad <= allow) {
        const diffs = [];
        for (let k = 0; k < n; k++) if (toks[i + k] !== seg[k]) diffs.push({ target: seg[k], heard: toks[i + k] });
        return { at: i, bad, diffs };
      }
    }
  }
  return null;
}

const slotText = (mapped, a, b) => {
  if (b <= a) return '';
  return mapped.words.slice(mapped.wi[a], mapped.wi[b - 1] + 1).join(' ').replace(/^[\s,;:]+|[\s.,;:!?]+$/g, '');
};

/**
 * จับคู่หนึ่งโครงกับหนึ่งประโยค คืน { slots:[{tokens,text}], start, end, fuzzy } หรือ null
 * mode 'speak': ส่วนที่เป็นคำตายตัวยาว ≥6 คำ ยอมให้ระบบถอดเสียงฟังผิดได้ 1 คำต่อ 6 คำ (คืน diffs ให้เห็นว่าคำไหนไม่ตรง)
 */
export function matchOne(frame, mapped, mode = 'type') {
  const c = compileFrame(frame);
  const toks = mapped.toks;
  const tolOf = (seg) => (mode === 'speak' ? Math.floor(seg.length / 6) : 0);
  const first = findSeg(toks, c.segs[0], 0, tolOf(c.segs[0]));
  if (!first) return null;
  let pos = first.at + c.segs[0].length;
  let fuzzy = first.bad > 0;
  const diffs = [...first.diffs];
  const slots = [];
  for (let k = 1; k < c.segs.length; k++) {
    const seg = c.segs[k];
    if (seg.length === 0) {                       // ช่องท้ายประโยค: เอาถึงสิ้นประโยค
      slots.push({ tokens: toks.slice(pos), text: slotText(mapped, pos, toks.length) });
      pos = toks.length;
      break;
    }
    const m = findSeg(toks, seg, pos + 1, tolOf(seg)); // ช่องต้องมีอย่างน้อย 1 คำ ไม่งั้นถือว่าไม่เจอโครง
    if (!m) return null;
    slots.push({ tokens: toks.slice(pos, m.at), text: slotText(mapped, pos, m.at) });
    pos = m.at + seg.length;
    if (m.bad > 0) fuzzy = true;
    diffs.push(...m.diffs);
  }
  return { slots, start: first.at, end: pos, fuzzy, diffs };
}

/**
 * หาทุกโครงที่ปรากฏในข้อความ (แยกเป็นประโยคก่อน)
 * เรียงให้โครงของหน้าที่ที่ถามมาก่อน แล้วตรงเป๊ะก่อนตรงโดยประมาณ แล้วตามตำแหน่ง
 */
export function detectFrames(text, { mode = 'type', fnId = null } = {}) {
  const found = [];
  const said = mode === 'speak' ? spellNumbers(text, 'one', { strict: true }) : text;      // เครื่องเขียน "on the one hand" เป็น "on the 1 hand" ได้ (v26)
  const parts = splitSentences(said);
  for (const s of parts.length ? parts : [String(said || '')]) {
    const mapped = mapTokens(s);
    if (!mapped.toks.length) continue;
    for (const frame of FRAMES) {
      const m = matchOne(frame, mapped, mode);
      if (m) found.push({ frame, sentence: s, ...m });
    }
  }
  const rank = (f) => [f.frame.fn === fnId ? 0 : 1, f.fuzzy ? 1 : 0, f.start];
  return found.sort((a, b) => { const x = rank(a); const y = rank(b); return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]; });
}

/* ───────── ตรวจคำตอบหนึ่งข้อ ───────── */
function lcs(a, b) {
  const d = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = a[i - 1] === b[j - 1] ? d[i - 1][j - 1] + 1 : Math.max(d[i - 1][j], d[i][j - 1]);
  return d[a.length][b.length];
}
/** ความคล้ายของลำดับคำ 0..1 */
export const similarity = (a, b) => (a.length + b.length ? (2 * lcs(a, b)) / (a.length + b.length) : 0);

function slotIssues(frame, m) {
  const c = compileFrame(frame);
  const out = [];
  m.slots.forEach((s, k) => {
    const kind = c.kinds[k] || 'noun';
    const label = frame.slots?.[k] || `ช่อง ${k + 1}`;
    const n = s.tokens.length;
    if (n < SLOT_MIN[kind]) { out.push({ code: 'slot-short', slot: k, severity: 'fail', th: `ช่องที่ ${k + 1} (${label}) สั้นเกินไป ต้องเติมอย่างน้อย ${SLOT_MIN[kind]} คำ` }); return; }
    const first = s.tokens[0];
    if (kind === 'v1' && (first === 'to' || (/ing$/.test(first) && !ING_OK.test(first)))) {
      out.push({ code: 'slot-v1', slot: k, severity: 'warn', th: `ช่องที่ ${k + 1} ควรขึ้นต้นด้วยกริยาช่องที่ 1 (V1) แต่ขึ้นต้นด้วย “${first}” — ${first === 'to' ? 'มี to ซ้ำกับในโครง' : 'หลัง to / could / should ใช้รูปธรรมดา ไม่เติม -ing'}` });
    }
    if (kind === 'ing' && first === 'to') {
      out.push({ code: 'slot-ing', slot: k, severity: 'warn', th: `ช่องที่ ${k + 1} ใช้กริยา -ing (เช่น worth trying, recommend starting) ไม่ใช่ to + V1` });
    }
  });
  if (frame.example) {
    const ex = matchOne(frame, mapTokens(frame.example), 'type');
    if (ex) {
      const exAll = ex.slots.flatMap((s) => s.tokens);
      const myAll = m.slots.flatMap((s) => s.tokens);
      if (exAll.length >= 2 && myAll.length && similarity(myAll, exAll) >= COPY_SIM) {
        out.push({ code: 'copied', severity: 'fail', th: 'คำที่เติมในช่องเหมือนประโยคตัวอย่างเกือบทั้งหมด ลองเติมด้วยเรื่องจริงของคุณครูเอง (นี่คือสิ่งที่ข้อสอบจะวัด)' });
      }
    }
  }
  return out;
}

const stem = (w) => (w.length > 4 ? w.replace(/(ing|ed|es|s)$/, '') : w);
/** คำ/วลีในคลังคำของสถานการณ์ที่คำตอบใช้ (เทียบรากคำแบบหยาบ ๆ เป็นแค่ตัวชี้) */
export function vocabUsed(scenario, text) {
  if (!scenario?.vocab) return [];
  const toks = tokenize(text).map(stem);
  return scenario.vocab.filter((v) => {
    const seg = tokenize(v.en).map(stem);
    if (!seg.length) return false;
    for (let i = 0; i + seg.length <= toks.length; i++) if (seg.every((w, k) => toks[i + k] === w)) return true;
    return false;
  }).map((v) => v.en);
}

/**
 * ตรวจคำตอบหนึ่งข้อ
 * @returns {{words:number, primary:null|{frameId:string, fn:string, slots:string[], fuzzy:boolean, sentence:string},
 *   others:string[], onTarget:boolean, issues:object[], ok:boolean, vocab:string[]}}
 * ok = ใช้โครงของหน้าที่ที่ถาม และไม่มีข้อผิดระดับ fail (warn เป็นแค่คำเตือน)
 */
export function analyse(text, { fnId = null, mode = 'type', scenario = null } = {}) {
  const words = (String(text || '').match(/\S+/g) || []).length;
  const found = detectFrames(text, { mode, fnId });
  if (!found.length) return { words, primary: null, others: [], onTarget: false, issues: [], ok: false, vocab: scenario ? vocabUsed(scenario, text) : [] };
  const p = found[0];
  const issues = slotIssues(p.frame, p);
  const onTarget = !fnId || p.frame.fn === fnId;
  return {
    words,
    primary: { frameId: p.frame.id, fn: p.frame.fn, slots: p.slots.map((s) => s.text), fuzzy: p.fuzzy, diffs: p.diffs, sentence: p.sentence },
    others: found.slice(1).map((f) => f.frame.id),
    onTarget,
    issues,
    ok: onTarget && !issues.some((i) => i.severity === 'fail'),
    vocab: scenario ? vocabUsed(scenario, text) : [],
  };
}

/* ───────── ประวัติและสถิติ (log = แถวของ store framelog) ───────── */
const byAt = (a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : 0);

/** แถวที่นับเป็น "ใช้โครงของหน้าที่นั้นจริง": ถ้าลองหลายครั้งใน session+หน้าที่เดียวกัน นับครั้งล่าสุดครั้งเดียว */
export function usedRows(log) {
  const last = new Map();
  for (const r of [...(log || [])].sort(byAt)) if (r.frame && r.onTarget) last.set(`${r.session}|${r.fn}`, r);
  return [...last.values()].sort(byAt);
}

export function frameStats(log) {
  const m = {};
  for (const r of usedRows(log)) {
    const s = m[r.frame] || (m[r.frame] = { uses: 0, ok: 0, recallSessions: new Set(), last: '' });
    s.uses += 1;
    if (r.ok) { s.ok += 1; if (r.hidden) s.recallSessions.add(r.session); }
    s.last = r.day || s.last;
  }
  const out = {};
  for (const [id, s] of Object.entries(m)) out[id] = { uses: s.uses, ok: s.ok, recalls: s.recallSessions.size, last: s.last };
  return out;
}
export const frameStatus = (s) => (!s || s.uses === 0 ? 'new' : s.recalls >= RECALL_NEED ? 'learned' : 'seen');
export const FRAME_STATUS_TH = { new: 'ยังไม่เคยลอง', seen: 'เคยใช้แล้ว', learned: 'จำโครงได้แล้ว' };

export function labStats(log) {
  const rows = log || [];
  const fs = frameStats(rows);
  const used = usedRows(rows);
  const recent = used.slice(-10);
  const statuses = FRAMES.map((f) => frameStatus(fs[f.id]));
  return {
    attempts: rows.length,
    rounds: new Set(rows.map((r) => r.session)).size,
    total: FRAMES.length,
    learned: statuses.filter((s) => s === 'learned').length,
    seen: statuses.filter((s) => s === 'seen').length,
    recentOk: recent.filter((r) => r.ok).length,
    recentN: recent.length,
  };
}

const normSlot = (t) => tokenize(t).join(' ');

/**
 * ตรวจนิสัยซ้ำ (ใช้กับนิสัย "จำแพตเทิร์นเดิมแล้วพูดซ้ำ"):
 *  - frame: ในหน้าที่เดียวกัน ใช้โครงเดียวเกิน share ของ window ล่าสุด (ต้องมีอย่างน้อย min ครั้ง)
 *  - slot: เติมช่องด้วยข้อความเดิม (≥ fillerMinTokens คำ) ซ้ำ fillerRepeat ครั้งขึ้นไปใน fillerWindow ครั้งล่าสุด
 */
export function overuse(log) {
  const warnings = [];
  const used = usedRows(log);
  for (const f of FUNCTIONS) {
    const rows = used.filter((r) => r.fn === f.id).slice(-OVERUSE.window);
    if (rows.length < OVERUSE.min) continue;
    const c = {};
    rows.forEach((r) => { c[r.frame] = (c[r.frame] || 0) + 1; });
    const [frameId, count] = Object.entries(c).sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0];
    if (count / rows.length >= OVERUSE.share) warnings.push({ kind: 'frame', fn: f.id, frameId, count, of: rows.length });
  }
  const recent = [...(log || [])].sort(byAt).slice(-OVERUSE.fillerWindow);
  const seen = {};
  for (const r of recent) for (const s of r.slots || []) { if (tokenize(s).length >= OVERUSE.fillerMinTokens) { const k = normSlot(s); seen[k] = { text: s, count: (seen[k]?.count || 0) + 1 }; } }
  for (const v of Object.values(seen)) if (v.count >= OVERUSE.fillerRepeat) warnings.push({ kind: 'slot', text: v.text, count: v.count });
  return warnings.sort((a, b) => (a.kind < b.kind ? -1 : a.kind > b.kind ? 1 : b.count - a.count));
}

/** เคยเติมช่องด้วยข้อความนี้มาแล้วกี่ครั้ง (ใช้เตือนตอนตรวจ ก่อนบันทึกคำตอบปัจจุบัน) */
export function fillerHistory(log, slotTexts) {
  const out = [];
  for (const s of slotTexts || []) {
    if (tokenize(s).length < OVERUSE.fillerMinTokens) continue;
    const k = normSlot(s);
    const n = (log || []).reduce((acc, r) => acc + (r.slots || []).filter((x) => normSlot(x) === k).length, 0);
    if (n >= OVERUSE.fillerRepeat - 1) out.push({ text: s, before: n });
  }
  return out;
}

/* ───────── วางรอบฝึก ───────── */
const LEVEL_ORDER = { B2: 0, C1: 1 };

/** โครงที่ควรลองในรอบนี้: ใช้น้อยที่สุดในหน้าที่นั้น (เท่ากัน → ระดับต่ำกว่าก่อน → ตามลำดับในคลัง) */
export function suggestFrame(log, fnId) {
  const fs = frameStats(log);
  const list = framesOf(fnId);
  return [...list].sort((a, b) => ((fs[a.id]?.uses || 0) - (fs[b.id]?.uses || 0)) || ((LEVEL_ORDER[a.level] ?? 0) - (LEVEL_ORDER[b.level] ?? 0)) || list.indexOf(a) - list.indexOf(b))[0];
}

/** เลือกสถานการณ์ (เลี่ยง 3 อันล่าสุด) และ 3 หน้าที่ที่ฝึกน้อยที่สุดในสถานการณ์นั้น */
export function planRound(log, { rng = Math.random, scenarioId = null, count = ROUND_SIZE } = {}) {
  const rows = [...(log || [])].sort(byAt);
  const recent = [];
  for (let i = rows.length - 1; i >= 0 && recent.length < 3; i--) if (!recent.includes(rows[i].scenario)) recent.push(rows[i].scenario);
  let sc = scenarioId ? scenarioById(scenarioId) : null;
  if (!sc) {
    const pool = SCENARIOS.filter((s) => !recent.includes(s.id));
    const list = pool.length ? pool : SCENARIOS;
    sc = list[Math.min(list.length - 1, Math.floor(rng() * list.length))];
  }
  const used = usedRows(log);
  const picks = sc.fns.map((fn) => ({ fn, n: used.filter((r) => r.fn === fn).length, r: rng() }))
    .sort((a, b) => a.n - b.n || a.r - b.r).slice(0, count).map((x) => x.fn);
  return { scenario: sc, prompts: picks.map((fn) => ({ fn, suggested: suggestFrame(log, fn).id })) };
}

/* ───────── ตรวจผลจาก AI (ตรวจเนื้อหาในช่อง) ───────── */
const cleanStr = (x, n) => String(x ?? '').trim().slice(0, n);
const normText = (s) => String(s || '').replace(/\s+/g, ' ').trim().toLowerCase();

/**
 * responses: [{ i, text }] ที่ส่งไปให้ AI · raw: ผลดิบจาก AI
 * - ตัดข้อที่ i ไม่ตรงกับที่ส่งไป และข้อที่ซ้ำ
 * - ตัดประเด็น (issue) ที่ span ไม่อยู่ในคำตอบจริง (กัน AI อ้างข้อความที่ผู้เรียนไม่ได้เขียน)
 * - native ที่เหมือนคำตอบเดิมทุกตัวอักษรถือว่าไม่มีข้อแก้
 */
export function verifyFrameCheck(raw, responses) {
  const bySlot = new Map((responses || []).map((r) => [Number(r.i), r]));
  const seen = new Set();
  const items = [];
  let dropped = 0;
  for (const it of Array.isArray(raw?.items) ? raw.items : []) {
    const i = Number(it?.i);
    const r = bySlot.get(i);
    if (!r || seen.has(i)) { dropped += 1; continue; }
    seen.add(i);
    const hay = normText(r.text);
    const issues = [];
    for (const x of Array.isArray(it.issues) ? it.issues : []) {
      const span = cleanStr(x?.span, 200);
      const why = cleanStr(x?.why, 300);
      if (!why) continue;
      if (span && !hay.includes(normText(span))) { dropped += 1; continue; }
      issues.push({ span, why });
      if (issues.length >= 3) break;
    }
    let fixed = cleanStr(it.fixed, 400);
    let native = cleanStr(it.native, 400);
    if (normText(fixed) === hay) fixed = '';
    if (normText(native) === hay) native = '';
    const ok = it.ok !== false && issues.length === 0;
    items.push({ i, ok, issues, fixed, native, thai: cleanStr(it.thai, 400) });
  }
  return { items, summary: cleanStr(raw?.summary, 600), dropped };
}
