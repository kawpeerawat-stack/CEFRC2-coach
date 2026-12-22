// ตรรกะของ "ยกระดับเป็น C1" (ไม่แตะ DOM / DB) — ทดสอบด้วย Node ได้
// หลักสำคัญ: ทุกอย่างที่ AI อ้างว่าอยู่ในงานของคุณครูต้องอยู่ในงานจริง ไม่อย่างนั้นตัดทิ้ง
// ความคืบหน้านับเฉพาะผลจาก Claude (ไม่นับโหมดจำลอง)
import { MOVES } from './data/c1moves.js';

// ทุกฟังก์ชันรับคลังกลวิธี (moves) ได้: ค่าเริ่มต้น = ฝั่งเขียน (js/data/c1moves.js), ฝั่งพูด = js/data/c1speak.js
// บันทึกฝั่งพูดมี track: 'speak' · แถวที่ไม่มี track เป็นฝั่งเขียน (ข้อมูลจาก v12)
const idsOf = (moves) => moves.map((m) => m.id);
export const trackOf = (r) => r?.track || 'write';

export const MAX_ITEMS = 4;          // ย่อหน้าหนึ่งเปลี่ยนไม่เกิน 4 จุด
export const MIN_WORDS = 15;
export const MAX_WORDS = 250;
export const NEW_PER_WEEK = 3;       // กลวิธีใหม่ที่แนะนำต่อสัปดาห์

export const STATUS = {
  unseen: { th: 'ยังไม่เคยเห็น', rank: 0 },
  seen: { th: 'เห็นแล้ว', rank: 1 },
  practised: { th: 'ฝึกแล้ว', rank: 2 },
  used: { th: 'ใช้เองแล้ว', rank: 3 },
};

export const norm = (s) => String(s || '').toLowerCase().replace(/[‘’`´]/g, "'").replace(/[“”]/g, '"')
  .replace(/[^\p{L}\p{N}']+/gu, ' ').trim();
export const words = (s) => (String(s || '').match(/\S+/g) || []).filter((t) => /[\p{L}\p{N}]/u.test(t)).length;
const cut = (s, n) => { const t = String(s ?? '').trim(); return t.length > n ? t.slice(0, n - 1) + '…' : t; };
const contains = (hay, needle) => { const n = norm(needle); return n.length >= 3 && norm(hay).includes(n); };

/** แบ่งงานเขียนเป็นย่อหน้า (บรรทัดว่างคั่น; ถ้าไม่มีบรรทัดว่างใช้การขึ้นบรรทัด) */
export function paragraphs(text) {
  const t = String(text || '').replace(/\r/g, '').trim();
  if (!t) return [];
  let parts = t.split(/\n\s*\n/);
  if (parts.length === 1) parts = t.split(/\n/);
  return parts.map((p) => p.replace(/\s+/g, ' ').trim()).filter((p) => words(p) > 0);
}

/** ตรวจย่อหน้าก่อนส่ง: คืนข้อความเตือนหรือ '' */
export function paragraphProblem(p) {
  const n = words(p);
  if (n < MIN_WORDS) return `สั้นเกินไป (${n} คำ) ต้องมีอย่างน้อย ${MIN_WORDS} คำ`;
  if (n > MAX_WORDS) return `ยาวเกินไป (${n} คำ) เลือกทีละย่อหน้า ไม่เกิน ${MAX_WORDS} คำ`;
  return '';
}

/**
 * ตรวจผลยกระดับจาก AI
 * raw: { items:[{ original, rewrite, moves:[id], changes:[{from,to,move,why}], tip }] }
 * @returns { items, dropped } — dropped = จำนวนรายการที่ถูกตัด
 */
export function sanitizeUpgrade(raw, source, moves = MOVES) {
  const MOVE_IDS = idsOf(moves);
  const src = Array.isArray(raw?.items) ? raw.items : [];
  const out = []; let dropped = 0;
  for (const it of src) {
    const original = String(it?.original || '').trim();
    const rewrite = String(it?.rewrite || '').trim();
    const ok = original && rewrite && contains(source, original) && norm(original) !== norm(rewrite)
      && words(rewrite) <= Math.ceil(words(original) * 1.6) + 8;
    const mv = [...new Set((Array.isArray(it?.moves) ? it.moves : []).filter((m) => MOVE_IDS.includes(m)))].slice(0, 3);
    const overlaps = out.some((o) => norm(o.original).includes(norm(original)) || norm(original).includes(norm(o.original)));
    if (!ok || !mv.length || overlaps || out.length >= MAX_ITEMS) { dropped++; continue; }
    const changes = (Array.isArray(it.changes) ? it.changes : [])
      .filter((c) => c && (c.move === 'fix' || mv.includes(c.move))
        && (!String(c.from || '').trim() || contains(original, c.from))
        && String(c.to || '').trim() && contains(rewrite, c.to))
      .slice(0, 5)
      .map((c) => ({ from: cut(c.from, 160), to: cut(c.to, 160), move: c.move, why: cut(c.why, 280) }));
    // คำช่วยจำสำหรับพูดโดยไม่ดูสคริปต์ (ฝั่งพูด): ต้องเป็นคำในฉบับใหม่เท่านั้น
    const cue = [...new Set((Array.isArray(it.cue) ? it.cue : []).map((w) => String(w || '').trim()).filter((w) => w && contains(rewrite, w)))].slice(0, 5);
    out.push({ original: cut(original, 600), rewrite: cut(rewrite, 700), moves: mv, changes, tip: cut(it.tip, 300), cue, attempt: '', selfRate: null });
  }
  return { items: out, dropped };
}

/** ประกอบย่อหน้าฉบับยกระดับ: แทนเฉพาะประโยคที่พบตรงตัวในต้นฉบับ */
export function buildUpgraded(source, items) {
  let s = String(source || '');
  for (const it of items) if (s.includes(it.original)) s = s.replace(it.original, it.rewrite);
  return s;
}

/** เทียบคำสองข้อความ (LCS ระดับคำ) → { a:[{w,same}], b:[{w,same}] } */
export function diffWords(a, b) {
  const A = String(a || '').split(/\s+/).filter(Boolean);
  const B = String(b || '').split(/\s+/).filter(Boolean);
  const key = (w) => norm(w);
  const n = A.length; const m = B.length;
  const L = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) {
    L[i][j] = key(A[i]) && key(A[i]) === key(B[j]) ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  }
  const ra = A.map((w) => ({ w, same: false })); const rb = B.map((w) => ({ w, same: false }));
  let i = 0; let j = 0;
  while (i < n && j < m) {
    if (key(A[i]) && key(A[i]) === key(B[j])) { ra[i].same = true; rb[j].same = true; i++; j++; }
    else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++;
  }
  return { a: ra, b: rb };
}

/** ตรวจคำตอบฝึกในเครื่องก่อนส่ง AI: คืนข้อความปัญหาหรือ '' */
export function localCheck(answer, original) {
  const n = words(answer);
  if (n < 3) return 'ยังไม่ได้เขียน (อย่างน้อย 3 คำ)';
  if (norm(answer) === norm(original)) return 'ยังเหมือนประโยคต้นฉบับ ลองใช้กลวิธีนี้เปลี่ยนสักจุด';
  if (n > words(original) * 2.2 + 6) return `ยาวกว่าต้นฉบับมาก (${n} คำ) ระดับ C1 ไม่ได้แปลว่ายาวขึ้น ลองให้กระชับ`;
  return '';
}

/**
 * ตรวจผลตรวจคำตอบฝึกจาก AI
 * raw: { applied, natural, meaning, issues:[{span,why}], better, thai }
 */
export function sanitizeCheck(raw, answer) {
  const bool = (v) => v === true || v === 'true';
  const issues = (Array.isArray(raw?.issues) ? raw.issues : [])
    .filter((x) => x && contains(answer, x.span)).slice(0, 3)
    .map((x) => ({ span: cut(x.span, 160), why: cut(x.why, 280) }));
  const applied = bool(raw?.applied); const natural = bool(raw?.natural); const meaning = raw?.meaning === undefined ? true : bool(raw?.meaning);
  return { applied, natural, meaning, ok: applied && natural && meaning, issues, better: cut(raw?.better, 400), thai: cut(raw?.thai, 400) };
}

/**
 * ตรวจผลค้นหากลวิธีที่ใช้เองในงานเขียน
 * raw: { uses:[{ move, quote, natural, note }] } → เฉพาะที่ quote อยู่ในงานจริงและ move อยู่ในคลัง
 */
export function sanitizeScan(raw, text, moves = MOVES) {
  const MOVE_IDS = idsOf(moves);
  const seen = new Set(); const uses = [];
  for (const u of (Array.isArray(raw?.uses) ? raw.uses : [])) {
    if (!u || !MOVE_IDS.includes(u.move) || !contains(text, u.quote)) continue;
    const k = u.move + '|' + norm(u.quote);
    if (seen.has(k)) continue;
    seen.add(k);
    uses.push({ move: u.move, quote: cut(u.quote, 240), natural: u.natural === true || u.natural === 'true', note: cut(u.note, 280) });
    if (uses.length >= 12) break;
  }
  return { uses };
}

/**
 * ความคืบหน้าแต่ละกลวิธีจากบันทึก (ไม่นับแถวที่มาจากโหมดจำลอง)
 * seen = ปรากฏในผลยกระดับ · practised = ฝึกกับเรื่องใหม่ผ่านอย่างน้อย 1 ครั้ง · used = AI พบในงานเขียนของคุณครูเองอย่างเป็นธรรมชาติ
 */
export function progress(log, moves = MOVES, track = 'write') {
  const real = log.filter((r) => !r.isMock && trackOf(r) === track);
  const by = Object.fromEntries(moves.map((m) => [m.id, { id: m.id, seen: 0, tried: 0, transfers: 0, transferOk: 0, used: 0, usedIn: new Set(), firstSeen: null }]));
  for (const r of real) {
    if (r.kind === 'upgrade') for (const it of r.items || []) for (const id of it.moves || []) {
      const p = by[id]; if (!p) continue;
      p.seen++; if (String(it.attempt || '').trim()) p.tried++;
      if (!p.firstSeen || r.createdAt < p.firstSeen) p.firstSeen = r.createdAt;
    }
    if (r.kind === 'transfer' && by[r.move]) {
      const p = by[r.move]; p.transfers++; if (r.ok) p.transferOk++;
      if (!p.firstSeen || r.createdAt < p.firstSeen) p.firstSeen = r.createdAt;
    }
    if (r.kind === 'scan') for (const u of r.uses || []) if (u.natural && by[u.move]) { by[u.move].used++; by[u.move].usedIn.add(r.subId); }
    // v17 บทเรียนพูด: ฉบับ C1 ที่ได้รับ = "เห็นแล้ว" · กลวิธีที่ Claude พบว่าใช้เองในคำพูด = "ใช้เองแล้ว" (ไม่นับผลจำลอง)
    if (r.kind === 'lesson' && r.check && !r.check.isMock) {
      for (const it of r.check.c1 || []) for (const id of it.moves || []) {
        const p = by[id]; if (!p) continue;
        p.seen++; if (!p.firstSeen || r.createdAt < p.firstSeen) p.firstSeen = r.createdAt;
      }
      for (const u of r.check.used || []) if (by[u.move]) { by[u.move].used++; by[u.move].usedIn.add(r.id); }
    }
  }
  return moves.map((m) => {
    const p = by[m.id];
    const status = p.usedIn.size > 0 ? 'used' : p.transferOk > 0 ? 'practised' : (p.seen > 0 || p.transfers > 0) ? 'seen' : 'unseen';
    return { ...p, usedIn: p.usedIn.size, status };
  });
}

export function summary(prog) {
  const c = { unseen: 0, seen: 0, practised: 0, used: 0 };
  prog.forEach((p) => { c[p.status]++; });
  return { ...c, total: prog.length };
}

/** กลวิธีที่ควรโฟกัส: เห็นแล้วแต่ยังไม่ฝึก → ฝึกแล้วแต่ยังไม่ใช้เอง → ยังไม่เคยเห็น */
export function focus(prog, n = 3) {
  const order = { seen: 0, practised: 1, unseen: 2 };
  return prog.filter((p) => p.status !== 'used').sort((a, b) => order[a.status] - order[b.status]).slice(0, n).map((p) => p.id);
}

/** จำนวนกลวิธีที่เริ่มใหม่ใน 7 วันที่ผ่านมา (ไว้เตือนว่าอย่ารับเกิน 2–3 ข้อต่อสัปดาห์) */
export function newThisWeek(prog, now = new Date()) {
  const since = new Date(now.getTime() - 7 * 86400000).toISOString();
  return prog.filter((p) => p.firstSeen && p.firstSeen >= since).length;
}

/** เลือกประโยคฝึกที่ใช้น้อยที่สุดของกลวิธีนี้ */
export function nextPractice(moveId, log, moves = MOVES) {
  const m = moves.find((x) => x.id === moveId);
  if (!m) return null;
  const count = m.practice.map((p) => log.filter((r) => r.kind === 'transfer' && r.move === moveId && r.prompt === p).length);
  const min = Math.min(...count);
  return m.practice[count.indexOf(min)];
}

/** งานเขียนของคุณครูที่ใช้เป็นต้นทางได้ (งานเขียน / Mediation / เขียนสั้นรายวัน / IELTS Writing) */
export const isWritingSource = (s) => !!s && typeof s.text === 'string' && s.text.trim().length > 0
  && (s.module === 'writing' || s.module === 'mediation' || s.module === 'short' || (s.module === 'ielts' && s.skill === 'writing'));

/** transcript การพูดของคุณครูที่ใช้เป็นต้นทางได้ (หน้าพูด / IELTS Speaking) */
export const isSpeakingSource = (s) => !!s && typeof s.text === 'string' && s.text.trim().length > 0
  && (s.module === 'speaking' || (s.module === 'ielts' && s.skill === 'spoken-production'));

/** ตรวจคำตอบพูดก่อนส่ง AI */
export function localCheckSpeak(answer) {
  const n = words(answer);
  if (n < 6) return `สั้นเกินไป (${n} คำ) ลองตอบให้มีเหตุผลหรือตัวอย่างด้วย`;
  return '';
}

/** สรุปสำหรับรายงาน (ไม่มีข้อความของคุณครู) */
export function c1Stats(log, moves = MOVES, track = 'write') {
  const prog = progress(log, moves, track);
  const real = log.filter((r) => !r.isMock && trackOf(r) === track);
  const transfers = real.filter((r) => r.kind === 'transfer');
  return {
    summary: summary(prog),
    upgrades: real.filter((r) => r.kind === 'upgrade').length,
    transfers: transfers.length,
    transferOk: transfers.filter((r) => r.ok).length,
    scans: real.filter((r) => r.kind === 'scan').length,
    used: prog.filter((p) => p.status === 'used').map((p) => p.id),
    practised: prog.filter((p) => p.status === 'practised').map((p) => p.id),
  };
}
