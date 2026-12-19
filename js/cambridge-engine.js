// ตรรกะของ Cambridge Lab — ไม่แตะ DOM จึงทดสอบด้วย Node ได้
//   ตรวจคำตอบทุกชนิดข้อ · กฎคำย่อและจำนวนคำของ Part 4 · ตัดข้อความเป็นช่องว่าง · สร้างรายการข้อผิดสำหรับคลัง
import { normalizeAnswer } from './grammar-engine.js';

export const PASS = 0.7;
export const LETTERS = 'ABCDEFG';

/* ───────────── ข้อความและคำย่อ ───────────── */

/** แปลงคำย่อให้เป็นรูปเต็มเพื่อเทียบคำตอบ (can't = cannot ตามกฎของ Cambridge) ไม่ขยาย 's และ 'd เพราะกำกวม */
export function expandContractions(s) {
  return s.replace(/\bcan't\b/g, 'cannot').replace(/\bwon't\b/g, 'will not').replace(/\bshan't\b/g, 'shall not')
    .replace(/n't\b/g, ' not').replace(/'ll\b/g, ' will').replace(/'ve\b/g, ' have').replace(/'m\b/g, ' am').replace(/'re\b/g, ' are')
    .replace(/\s+/g, ' ').trim();
}

export const canon = (s) => expandContractions(normalizeAnswer(s));

/** นับคำตามกฎ Part 4: คำย่อนับเป็น 2 คำ ยกเว้น can't (= cannot) นับ 1 คำ */
export function countKeyWords(s) {
  const t = normalizeAnswer(s);
  if (!t) return 0;
  return t.split(' ').reduce((n, w) => {
    if (w === "can't" || w === 'cannot') return n + 1;
    if (/n't$|'ll$|'ve$|'m$|'re$|'d$/.test(w)) return n + 2;
    return n + 1;
  }, 0);
}

export const letterOf = (i) => LETTERS[i];

/** แบ่งข้อความเป็นย่อหน้า แต่ละย่อหน้าเป็นอาร์เรย์ของข้อความ (string) และเลขช่องว่าง (number) */
export function segments(text) {
  return text.split(/\n\n+/).map((para) => {
    const out = [];
    const re = /\{(\d+)\}/g;
    let last = 0;
    let m;
    while ((m = re.exec(para))) {
      if (m.index > last) out.push(para.slice(last, m.index));
      out.push(Number(m[1]));
      last = m.index + m[0].length;
    }
    if (last < para.length) out.push(para.slice(last));
    return out;
  });
}

/** ประโยคที่มีช่องว่างเลข n โดยเติมคำตอบ และช่องอื่นในประโยคเดียวกันแทนด้วย ___ */
export function sentenceAround(text, n, fill) {
  const flat = text.replace(/\s+/g, ' ');
  const sentences = flat.match(/[^.!?]*[.!?]+(?:["”’]?)|[^.!?]+$/g) || [flat];
  const marker = `{${n}}`;
  const hit = sentences.find((x) => x.includes(marker)) || '';
  return hit.replace(marker, fill).replace(/\{\d+\}/g, '___').trim();
}

/* ───────────── โครงข้อ ───────────── */

export function questionCount(task) {
  if (task.gaps) return task.gaps.length;
  if (task.items) return task.items.length;
  if (task.statements) return task.statements.length;
  if (task.answers) return task.answers.length;
  return 0;
}

/**
 * ตรวจคำตอบทั้งชุด
 * responses (ลำดับตามข้อ):
 *   mcCloze    = index ของตัวเลือกเดิมใน data (ก่อนสลับ) หรือ null
 *   openCloze / wordFormation / keyWord = ข้อความที่พิมพ์ หรือ null
 *   gappedText = index ของประโยค (0–6) หรือ null
 *   matching   = ตัวอักษรส่วน (A–D) หรือ null
 * คืน [{ n, ok, given, correct, accepted?, why, reason? }]
 */
export function gradeTask(task, responses) {
  const blank = (r) => r === null || r === undefined || (typeof r === 'string' && !r.trim());
  const res = [];
  const type = task.gaps && task.gaps[0]?.options ? 'mcCloze'
    : task.gaps && task.gaps[0]?.base ? 'wordFormation'
      : task.gaps ? 'openCloze'
        : task.items ? 'keyWord' : task.sentences ? 'gappedText' : 'matching';

  if (type === 'mcCloze') {
    task.gaps.forEach((g, i) => {
      const r = responses[i];
      res.push({ n: i + 1, ok: !blank(r) && r === g.answer, given: blank(r) ? null : g.options[r], correct: g.options[g.answer], why: g.why });
    });
  } else if (type === 'openCloze' || type === 'wordFormation') {
    task.gaps.forEach((g, i) => {
      const r = responses[i];
      const ok = !blank(r) && g.accept.some((a) => canon(a) === canon(r));
      res.push({ n: i + 1, ok, given: blank(r) ? null : String(r).trim(), correct: g.accept[0], accepted: g.accept, why: g.why });
    });
  } else if (type === 'keyWord') {
    task.items.forEach((it, i) => {
      const r = responses[i];
      let ok = false;
      let reason = '';
      if (blank(r)) reason = 'ไม่ได้ตอบ';
      else {
        const words = countKeyWords(r);
        const hasKey = canon(r).split(' ').includes(it.key.toLowerCase());
        if (words > 5) reason = 'เกิน 5 คำ — ข้อนี้ไม่ได้คะแนนตามกฎของ Cambridge';
        else if (words < 2) reason = 'ต้องเติมอย่างน้อย 2 คำ';
        else if (!hasKey) reason = `ต้องใช้ key word "${it.key}" ตามรูปเดิม`;
        else if (it.accept.some((a) => canon(a) === canon(r))) ok = true;
        else reason = 'ความหมายหรือโครงสร้างไม่ตรงกับเฉลย';
      }
      res.push({ n: i + 1, ok, given: blank(r) ? null : String(r).trim(), correct: it.accept[0], accepted: it.accept, why: it.why, reason });
    });
  } else if (type === 'gappedText') {
    task.answers.forEach((a, i) => {
      const r = responses[i];
      res.push({ n: i + 1, ok: !blank(r) && r === a, given: blank(r) ? null : letterOf(r), correct: letterOf(a), correctText: task.sentences[a], why: task.whys[i] });
    });
  } else {
    task.statements.forEach((s, i) => {
      const r = responses[i];
      res.push({ n: i + 1, ok: !blank(r) && r === s.answer, given: blank(r) ? null : r, correct: s.answer, why: s.why });
    });
  }
  return res;
}

export const scoreOf = (results) => results.filter((r) => r.ok).length;
export const passed = (score, total) => total > 0 && score / total >= PASS;

/** ข้อผิดที่ควรเข้า "คลังข้อผิดพลาด" (เฉพาะ Part 1–4 ที่ตอบแล้วแต่ผิด) → { category, wrong, correct, note, sourceId } หรือ null */
export function errorFor(task, index, response) {
  const n = index + 1;
  const part = `Cambridge Part ${task.part}`;
  const blank = response === null || response === undefined || (typeof response === 'string' && !response.trim());
  if (blank) return null;
  if (task.gaps && task.gaps[0]?.options) {
    const g = task.gaps[index];
    if (response === g.answer) return null;
    return { category: 'collocation', wrong: sentenceAround(task.text, n, g.options[response]), correct: sentenceAround(task.text, n, g.options[g.answer]), note: `${part}: ${g.why}`, sourceId: `${task.id}#${n}` };
  }
  if (task.gaps) {
    const g = task.gaps[index];
    if (g.accept.some((a) => canon(a) === canon(response))) return null;
    return { category: g.cat || 'grammar', wrong: sentenceAround(task.text, n, String(response).trim()), correct: sentenceAround(task.text, n, g.accept[0]), note: `${part}${g.base ? ` (${g.base})` : ''}: ${g.why}`, sourceId: `${task.id}#${n}` };
  }
  if (task.items) {
    const it = task.items[index];
    const res = gradeTask({ items: [it] }, [response])[0];
    if (res.ok) return null;
    return { category: 'grammar', wrong: it.second.replace('___', String(response).trim()), correct: it.second.replace('___', it.accept[0]), note: `${part} · ${it.first} [${it.key}]: ${it.why}`, sourceId: `${task.id}#${n}` };
  }
  return null;
}

/** รวมสถิติรายส่วนจากรายการ attempts ของ module 'cambridge' → Map(part → {tasks, right, total, avgSec, minutes}) */
export function partStats(attempts, tasks) {
  const byPart = new Map();
  for (const a of attempts) {
    const task = tasks.find((t) => t.id === a.itemId);
    if (!task) continue;
    const p = byPart.get(task.part) || { part: task.part, runs: 0, right: 0, total: 0, sec: 0, taskIds: new Set() };
    p.runs += 1; p.right += a.score; p.total += a.total; p.sec += a.durationSec || 0; p.taskIds.add(task.id);
    byPart.set(task.part, p);
  }
  return [...byPart.values()].sort((x, y) => x.part - y.part).map((p) => ({
    part: p.part, runs: p.runs, tasks: p.taskIds.size, right: p.right, total: p.total, avgSec: p.runs ? Math.round(p.sec / p.runs) : 0,
  }));
}
