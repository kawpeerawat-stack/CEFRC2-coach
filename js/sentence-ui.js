// ตรวจไวยากรณ์ทีละประโยคด้วย Claude (v29) — ใช้ก่อนพูดจับเวลา และท้ายขั้นพูดประโยคของฉัน
// หลัก: ประโยคที่ยังไม่ได้ตรวจต้องบอกว่ายังไม่ได้ตรวจ และต้องแก้ให้ถูกก่อนนำไปพูดซ้ำ (พูดซ้ำทั้งที่ผิด = จำแบบผิด)
import { h, btn, badge, toast, fill, notice } from './ui.js';
import { get, getAll, put } from './db.js';
import { ai } from './ai/index.js';
import { storeErrors } from './habits-api.js';
import { sanitizeErrors } from './habits-engine.js';
import { sanitizeSentences, matchLines, CLEAR_ENOUGH } from './sentence-engine.js';
import { splitSentences } from './fixer-engine.js';
import { newPronCard, normWord, MAX_PRON_WORDS } from './pron-engine.js';

/**
 * ส่งหลายประโยคในคำขอเดียว → { lines:[{ok,fixed,why}|null], isMock }
 * @param o { speech, question, frames, keep: 'speak'|'write'|'' เก็บข้อผิดเข้าคิวทบทวน, sourceId }
 */
export async function checkLines(lines, o = {}) {
  const r = await checkText(lines.map((x) => x.trim().replace(/([^.!?])$/, '$1.')).join('\n'), o);
  return { lines: matchLines(lines, r.list), frames: r.frames, isMock: r.isMock };
}
/** ข้อความต่อเนื่อง 1 คำขอ → { list, frames, summary, total, clean, partial, isMock } */
export async function checkText(text, { speech = false, question = '', frames = [], keep = '', sourceId = null, th = false } = {}) {
  const raw = await ai.generate('sentencecheck', { text, speech, question, frames, th }, {});
  const r = sanitizeSentences(raw, text, { frames });
  if (keep && !raw.isMock) { try { await storeErrors(sanitizeErrors(raw.errors, text), text, sourceId, { skill: keep }); } catch (e) { console.warn('store', e); } }
  return { ...r, isMock: !!raw.isMock };
}

export const NOT_CHECKED = 'ใช้วลีแล้ว';
export const notCheckedNote = () => h('small', { class: 'muted', 'data-unchecked': '' }, ' ยังไม่ได้ตรวจไวยากรณ์');

/** บรรทัดผลตรวจหนึ่งประโยค */
export const lineResult = (said, g, v) => h('div', { class: 'line-result', 'data-line-ok': g ? (g.ok ? '1' : '0') : '' },
  h('p', {}, g ? (g.ok ? badge('ถูก', 'good') : badge('ต้องแก้', 'warn')) : badge('ยังไม่ได้ตรวจ'), ' ', g && !g.ok ? h('del', { lang: 'en' }, said) : h('span', { lang: 'en', class: 'en' }, said)),
  g && !g.ok && h('p', {}, '✓ ', h('ins', { lang: 'en', class: 'en' }, g.fixed), ' ', v?.listen(g.fixed)), g && !g.ok && g.why && h('p', { class: 'muted' }, g.why));

/**
 * กล่องท้ายขั้นพูด: ตรวจประโยคล่าสุดของทุกข้อในคำขอเดียว · rows = แถวใน c1log ที่มี text (ผลเก็บใน row.g)
 * @param o { rows(): object[], v, speech, label, onDone() }
 */
export function checkPanel({ rows, v, speech = true, label = 'ให้ Claude ตรวจไวยากรณ์', note = '', onDone }) {
  const el = h('div', { class: 'check-panel' }); let busy = false;
  const draw = async () => {
    const list = rows(); if (!list.length) { fill(el); return; }
    const todo = list.filter((r) => !r.g); const info = await ai.info();
    const go = todo.length > 0 && btn(`${label} (${todo.length} ประโยค · 1 คำขอ)`, async () => {
      if (busy) return; busy = true; go.disabled = true; go.textContent = 'กำลังตรวจ…';
      try {
        const r = await checkLines(todo.map((x) => x.text), { speech, keep: 'speak', sourceId: todo[0].id });
        if (r.isMock) toast('โหมดจำลอง ยังไม่ได้ตรวจไวยากรณ์จริง', 5000);
        else for (const [i, x] of todo.entries()) if (r.lines[i]) { x.g = r.lines[i]; await put('c1log', x); }
        onDone?.();
      } catch (e) { toast(e.message, 7000); }
      busy = false; draw();
    }, '', { 'data-check-lines': '' });
    fill(el, h('h3', {}, 'ไวยากรณ์ของประโยคที่พูด'), note && h('p', { class: 'muted' }, note), list.map((r) => lineResult(r.text, r.g, v)), info.isMock && todo.length > 0 && h('p', { class: 'muted' }, 'โหมดจำลอง: ตรวจไวยากรณ์ไม่ได้'), go);
  };
  draw(); return { el, draw };
}

/** เก็บคำที่เครื่องฟังเป็นคำอื่นไว้ในรายการฝึกออกเสียง (คำที่มีอยู่แล้วไม่เพิ่มซ้ำ) → จำนวนที่เพิ่ม */
export async function keepWords(words, text) {
  const have = (await getAll('pronwords')).length; const lines = splitSentences(String(text || '')); let n = 0;
  for (const w of words) {
    const id = normWord(w); if (!id || have + n >= MAX_PRON_WORDS || (await get('pronwords', id))) continue;
    await put('pronwords', newPronCard({ word: w, sentence: lines.find((x) => x.toLowerCase().includes(w.toLowerCase())) || '' })); n += 1;
  }
  return n;
}
/**
 * คำที่เครื่องฟังเป็นคำอื่น: เป็นสัญญาณว่าเสียงอาจยังไม่ชัด ไม่ใช่คำตัดสินการออกเสียง
 * @param heard จาก heardOf() @param text ข้อความที่ตั้งใจพูด
 */
export function heardBox(heard, text, v) {
  if (!heard) return null; const low = heard.acc < CLEAR_ENOUGH; if (!low && !heard.pairs.length) return null; const pct = Math.round(heard.acc * 100);
  const keep = btn('เก็บไว้ฝึกออกเสียง', async () => { const n = await keepWords(heard.pairs.map((p) => p[0]), text); keep.disabled = true; keep.textContent = n ? `เก็บแล้ว ${n} คำ` : 'มีอยู่ในรายการแล้ว'; }, 'small', { 'data-keep-pron': '' });
  return h('div', { class: 'heard', 'data-heard': String(pct) },
    low && notice('warn', `เครื่องฟังออก ${pct}% ของข้อความนี้ ผลตรวจจึงบอกแค่ไวยากรณ์ของข้อความที่แก้แล้ว ไม่ได้บอกว่าพูดชัด`),
    heard.pairs.length > 0 && h('details', { open: low }, h('summary', {}, `คำที่เครื่องฟังเป็นคำอื่น ${heard.pairs.length} คำ`),
      h('ul', { class: 'list' }, heard.pairs.map(([t, x]) => h('li', {}, h('strong', { lang: 'en', class: 'en' }, t), ' ', v?.listen(t), h('small', { class: 'muted' }, ' เครื่องได้ยินเป็น ', h('span', { lang: 'en' }, x))))), h('div', { class: 'row' }, keep)));
}
