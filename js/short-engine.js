// ตรรกะของ "เขียนสั้นรายวัน" (ไม่แตะ DOM / DB) — ทดสอบด้วย Node ได้
import { SHORT_PROMPTS } from './data/shortwrite.js';
import { MOVE_IDS } from './data/c1moves.js';
import { wordCount } from './ielts-engine.js';
import { sanitizeErrors } from './habits-engine.js';

export { wordCount };
export const SUGGESTED_MINUTES = 10;
export const WEEK_TARGET = 5;

const norm = (s) => String(s || '').toLowerCase().replace(/[‘’`´]/g, "'").replace(/[“”]/g, '"').replace(/[^\p{L}\p{N}']+/gu, ' ').trim();
const contains = (hay, needle) => { const n = norm(needle); return n.length >= 2 && norm(hay).includes(n); };
const cut = (s, n) => { const t = String(s ?? '').trim(); return t.length > n ? t.slice(0, n - 1) + '…' : t; };

/** สถานะความยาว: empty | under | ok | over */
export function lengthState(words, p) {
  if (!words) return 'empty';
  if (words < p.min) return 'under';
  if (words > p.max) return 'over';
  return 'ok';
}
export function lengthMessage(words, p) {
  const st = lengthState(words, p);
  if (st === 'under') return `ยังขาดอีก ${p.min - words} คำ (ช่วง ${p.min}–${p.max} คำ)`;
  if (st === 'over') return `เกินเพดาน ${words - p.max} คำ — ตัดคำที่ซ้ำความออกให้เหลือไม่เกิน ${p.max} คำ`;
  if (st === 'ok') return `อยู่ในช่วง ${p.min}–${p.max} คำ`;
  return `เขียน ${p.min}–${p.max} คำ`;
}

const subsOf = (subs) => subs.filter((s) => s.module === 'short' && s.day);

/** วันที่เขียนติดกัน (นับถึงวันนี้ ถ้าวันนี้ยังไม่เขียนแต่เมื่อวานเขียน ยังไม่ถือว่าขาด) */
export function streak(subs, today, addDays) {
  const days = new Set(subsOf(subs).map((s) => s.day));
  let d = days.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (days.has(d)) { n++; d = addDays(d, -1); }
  return { days: n, today: days.has(today) };
}

/** จำนวนวันที่เขียนในสัปดาห์นี้ (7 วันล่าสุด รวมวันนี้) */
export function weekCount(subs, today, addDays) {
  const from = addDays(today, -6);
  return new Set(subsOf(subs).filter((s) => s.day >= from && s.day <= today).map((s) => s.day)).size;
}

/**
 * เลือกโจทย์ถัดไป: ระดับ 1 จนกว่าจะเขียนผ่านระดับ 1 ครบ 10 ข้อ แล้วเปิดระดับ 2
 * ไม่ซ้ำ 10 โจทย์ล่าสุด เลือกข้อที่เคยเขียนน้อยที่สุดตามลำดับในคลัง
 */
export function unlockedTier(subs) {
  const passed = new Set(subsOf(subs).filter((s) => s.short?.check?.ok && !s.short.check.isMock).map((s) => s.taskId));
  const t1 = SHORT_PROMPTS.filter((p) => p.tier === 1 && passed.has(p.id)).length;
  return t1 >= 10 ? 2 : 1;
}
export function pickNext(subs, { tier = unlockedTier(subs), exclude = [] } = {}) {
  const mine = subsOf(subs).sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
  const recent = new Set(mine.slice(-10).map((s) => s.taskId));
  const count = (id) => mine.filter((s) => s.taskId === id).length;
  const pool = SHORT_PROMPTS.filter((p) => p.tier <= tier && !exclude.includes(p.id));
  const fresh = pool.filter((p) => !recent.has(p.id));
  const list = (fresh.length ? fresh : pool).slice().sort((a, b) => (count(a.id) - count(b.id)) || (b.tier - a.tier));
  return list[0] || SHORT_PROMPTS[0];
}

/**
 * ตรวจผลจาก AI
 * raw: { points:[{ i, covered, quote }], register:{ ok, note }, errors:[{ span, fix, why }], precise:[{ span, better, why }], move:{ id, span }, overall }
 */
export function sanitizeShort(raw, text, prompt, words) {
  const points = prompt.points.map((_, i) => {
    const r = (Array.isArray(raw?.points) ? raw.points : []).find((x) => x && Number(x.i) === i + 1) || {};
    const quoteOk = contains(text, r.quote);
    return { covered: (r.covered === true || r.covered === 'true') && quoteOk, quote: quoteOk ? cut(r.quote, 200) : '' };
  });
  const pick = (arr, key) => (Array.isArray(arr) ? arr : []).filter((x) => x && contains(text, x.span) && String(x[key] || '').trim()).slice(0, 3)
    .map((x) => ({ span: cut(x.span, 160), [key]: cut(x[key], 200), why: cut(x.why, 240) }));
  const register = { ok: raw?.register?.ok === true || raw?.register?.ok === 'true', note: cut(raw?.register?.note, 240) };
  const mv = raw?.move && MOVE_IDS.includes(raw.move.id) && contains(text, raw.move.span) ? { id: raw.move.id, span: cut(raw.move.span, 200) } : null;
  const lengthOk = lengthState(words, prompt) === 'ok';
  return {
    points, register, errors: sanitizeErrors(raw?.errors, text), typed: true, precise: pick(raw?.precise, 'better'), move: mv,
    overall: cut(raw?.overall, 400), lengthOk,
    ok: lengthOk && register.ok && points.every((p) => p.covered),
  };
}

/** สรุปสำหรับรายงาน (ไม่มีข้อความ) */
export function shortStats(subs, today, addDays, days = 14) {
  const mine = subsOf(subs);
  const from = addDays(today, -(days - 1));
  const recent = mine.filter((s) => s.day >= from);
  const checked = recent.filter((s) => s.short?.check && !s.short.check.isMock);
  const words = recent.map((s) => s.short?.words || 0).filter(Boolean);
  const pct = (n) => (checked.length ? Math.round((n / checked.length) * 100) : null);
  return {
    total: mine.length, recent: recent.length, daysWritten: new Set(recent.map((s) => s.day)).size,
    streak: streak(subs, today, addDays).days, tier: unlockedTier(subs),
    avgWords: words.length ? Math.round(words.reduce((a, b) => a + b, 0) / words.length) : null,
    checked: checked.length,
    passRate: pct(checked.filter((s) => s.short.check.ok).length),
    pointsRate: pct(checked.filter((s) => s.short.check.points.every((p) => p.covered)).length),
    registerRate: pct(checked.filter((s) => s.short.check.register.ok).length),
    errors: checked.reduce((a, s) => a + s.short.check.errors.length, 0),
  };
}
