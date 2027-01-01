// ขั้นย่อยของหน่วยการเรียน (v30): รับเข้า (ฟัง อ่าน เขียนตามคำบอก เติมคำเชื่อม เล่ากลับ) · เขียนข้อความ · พูดจับเวลา
// หลัก: ตรวจ 1 ครั้งต่อชิ้น แล้วแก้ประโยคที่ผิดให้ถูกก่อนพูดหรือเขียนซ้ำ · โหมดจำลองหรือเชื่อมต่อไม่ได้ไปต่อได้แต่บอกว่ายังไม่ได้ตรวจ
import { h, card, btn, badge, notice, toast, fill } from './ui.js';
import { put } from './db.js';
import { sayBox } from './listen.js';
import { createTalk } from './talk.js';
import { createSpeaker, RATE_SLOW } from './tts.js';
import { dictationSupported } from './dictation.js';
import { renderQuiz } from './quiz.js';
import { player, transcript } from './modules/listening.js';
import { vocabCard, highlighted } from './vocab-ui.js';
import { splitSentences } from './vocab-engine.js';
import { markPieces } from './data/unit1-texts.js';
import { scoreDictation } from './step-engine.js';
import { flagText } from './habits-engine.js';
import { wordCount } from './lessons-engine.js';
import { sameLine, heardOf } from './sentence-engine.js';
import { checkLines, checkText, lineResult, heardBox } from './sentence-ui.js';
import { judgeSay, inputOf, writeTask, talkTask, cueOf } from './unit-engine.js';
import { framesFor, marked, namesIn } from './unit-steps.js';

const en = (text, tag = 'span') => h(tag, { lang: 'en', class: 'en' }, text);
const go = (label, fn, attr = 'data-step-done') => btn(label, fn, 'primary', { [attr]: '' });

/* ───────── รับเข้า ───────── */
/** ประโยคในบทที่มีโครงของหน่วย (ดูหลังตอบคำถาม) */
function frameLines(item) {
  const list = item.raw.flatMap((p) => splitSentences(p)).filter((x) => x.includes('[['));
  return card('โครงของหน่วยในบทนี้', h('p', { class: 'muted' }, 'อ่านออกเสียงตาม 1 รอบ สังเกตคำที่ขีดไว้กับคำถัดไป'), h('ul', { class: 'list' }, list.slice(0, 8).map((x) => h('li', { lang: 'en', class: 'en' }, markPieces(x).map((p) => (p.gap ? h('mark', { class: 'cue' }, p.t) : p.t))))));
}
export function quizStep(ctx, done) {
  const { k, item } = inputOf(ctx.unit, ctx.day); const root = h('div', { 'data-quiz': item.id }); const speaker = createSpeaker(); const was = ctx.row.quiz;
  if (was) root.append(card(null, h('p', {}, badge('ตอบแล้ว', 'good'), ` ถูก ${was.score}/${was.total} ข้อ ทำใหม่ด้านล่างได้`), go('ไปต่อ: เล่ากลับ 3 ประโยค →', () => done({}), 'data-quiz-go'))); const next = () => h('p', { class: 'row' }, go('ไปต่อ: เล่ากลับ 3 ประโยค →', () => done({})));
  const save = ({ score, total }) => { speaker.stop(); ctx.save({ quiz: { itemId: item.id, score, total } }); };
  if (k === 'listen') {
    const p = player(item, speaker); const after = h('div', {}, next(), item.raw && frameLines(item), transcript(item, speaker, p.voiceMap), vocabCard(item, { source: `unit:${item.id}`, speaker, voiceOpts: { accent: 'en-GB' } }));
    const off = renderQuiz(root, { item, module: 'listening', skill: 'listening', stimulus: p.el, afterSubmit: after, onSubmit: save }); ctx.onLeave(() => { p.stop(); off(); });
  } else {
    const body = h('div', { class: 'passage', lang: 'en' }, item.passage.map((p) => h('p', {}, p))); const after = h('div', {}, next(), item.raw && frameLines(item), vocabCard(item, { source: `unit:${item.id}`, speaker, voiceOpts: { accent: 'en-GB' } }));
    const off = renderQuiz(root, { item, module: 'reading', skill: 'reading', stimulus: card(`บทอ่าน · ${wordCount(item.passage.join(' '))} คำ`, body), afterSubmit: after, split: true,
      onSubmit: (r) => { const seen = new Set(); if (item.vocab?.length) body.replaceChildren(...item.passage.map((p) => highlighted(p, item.vocab, 'p', seen))); save(r); } }); ctx.onLeave(() => { speaker.stop(); off(); });
  }
  return root;
}
/** พูดประโยคที่แก้แล้วประโยคละ 1 ครั้ง (ไม่เกิน max) ก่อนไปต่อ */
function sayFixed(ctx, list, { onDone, max = 3 }) {
  const todo = list.slice(0, max); const stage = h('div'); let at = 0; let box = null; ctx.onLeave(() => box?.stop());
  const show = () => {
    box?.stop(); if (at >= todo.length) { onDone(); return; } const x = todo[at]; let tries = 0; const out = h('div', { role: 'status' }); const item = { en: x.fixed, frame: '' };
    const next = () => btn(at < todo.length - 1 ? 'ประโยคต่อไป →' : 'เสร็จแล้ว →', () => { at += 1; show(); }, 'primary', { 'data-next': '' });
    box = sayBox({ lang: ctx.cfg.speechLang || 'en-GB', label: '🎙️ พูดประโยคที่ถูก', silenceMs: 2600, beforeListen: () => ctx.v.stop(), onText: (text) => { tries += 1; const r = judgeSay(item, text, { names: namesIn(ctx, x.fixed) }); fill(out, h('p', {}, r.ok ? badge('ดีมาก', 'good') : badge('ลองอีกครั้ง', 'warn'), ' ได้ยินว่า: ', en(text)), (r.ok || tries >= 3) && next()); } });
    fill(stage, h('p', { class: 'muted' }, `พูดประโยคที่ถูก ${at + 1}/${todo.length}`), h('p', {}, h('del', { lang: 'en' }, x.quote || x.text)), h('p', { class: 'say-line' }, '✓ ', en(x.fixed), ' ', ctx.v.listen(x.fixed)), x.why && h('p', { class: 'muted' }, x.why), box.el, out);
  };
  show(); return h('div', { class: 'say-fixed', 'data-say-fixed': '' }, stage);
}
/** เล่ากลับ 3 ประโยค: ตอบคำถามละ 1 ประโยค → ตรวจรวม 1 คำขอ → พูดประโยคที่แก้ */
export function retellStep(ctx, done) {
  const { item } = inputOf(ctx.unit, ctx.day); const qs = item.retell || ctx.unit.retell; const lines = qs.map((_, i) => ctx.row.lines?.[i] || null); const tail = h('div'); const boxes = []; let busy = false; let failed = false;
  const save = () => ctx.save({ lines: lines.map((l) => l || { text: '' }) });
  const list = h('ol', { class: 'practice' }, qs.map((q, i) => {
    const out = h('div', { role: 'status' }); const show = () => fill(out, lines[i]?.text && (lines[i].g ? lineResult(lines[i].text, lines[i].g, ctx.v) : h('p', {}, badge('พูดแล้ว', 'good'), ' ', en(lines[i].text))));
    const box = sayBox({ lang: ctx.cfg.speechLang || 'en-GB', label: '🎙️ ตอบ 1 ประโยค', silenceMs: 2800, beforeListen: () => ctx.v.stop(), onText: async (text) => { if (wordCount(text) < 4) { toast('ตอบเป็นประโยคเต็ม อย่างน้อย 4 คำ'); return; } lines[i] = { text }; await save(); show(); drawTail(); } }); ctx.onLeave(() => box.stop()); if (lines[i]?.text) show();
    boxes.push(box); return h('li', { 'data-retell': String(i) }, h('p', { class: 'ask' }, en(q), ' ', ctx.v.listen(q)), box.el, out);
  }));
  function drawTail() {
    if (!lines.every((l) => l?.text)) { fill(tail, h('p', { class: 'muted' }, 'ตอบครบ 3 ข้อแล้วจึงตรวจ')); return; }
    const todo = lines.filter((l) => !l.g); const finish = () => done({});
    if (!todo.length) { boxes.forEach((b) => { b.stop(); b.el.hidden = true; }); const bad = lines.filter((l) => !l.g.ok && l.g.fixed).map((l) => ({ text: l.text, ...l.g })); fill(tail, bad.length ? sayFixed(ctx, bad, { onDone: () => fill(tail, go('ไปต่อ →', finish)) }) : [notice('good', 'ถูกทั้ง 3 ประโยค'), go('ไปต่อ →', finish)]); return; }
    if (ctx.mock) { fill(tail, notice('warn', 'โหมดจำลองตรวจไวยากรณ์ไม่ได้ ประโยคเหล่านี้ยังไม่ได้ตรวจ'), go('ไปต่อ →', finish)); return; }
    const check = btn('ให้ Claude ตรวจ 3 ประโยค (1 คำขอ)', async () => {
      if (busy) return; busy = true; check.disabled = true; check.textContent = 'กำลังตรวจ…';
      try { const r = await checkLines(lines.map((l) => l.text), { speech: true, frames: framesFor(ctx.unit), keep: 'speak', sourceId: ctx.row.id }); r.lines.forEach((g, i) => { if (g) lines[i].g = g; }); failed = r.lines.some((g) => !g); await save(); redraw(); } catch (e) { failed = true; toast(e.message, 7000); }
      busy = false; drawTail();
    }, 'primary', { 'data-check-retell': '' });
    fill(tail, h('div', { class: 'row wrap' }, check, failed && btn('ข้ามการตรวจครั้งนี้', finish, 'small', { 'data-skip-check': '' })));
  }
  const redraw = () => list.querySelectorAll('[data-retell]').forEach((li, i) => { const out = li.querySelector(':scope > [role=status]'); fill(out, lines[i].g ? lineResult(lines[i].text, lines[i].g, ctx.v) : en(lines[i].text)); });
  drawTail();
  return card('เล่ากลับ 3 ประโยค', h('p', { class: 'muted' }, 'ตอบด้วยคำของตัวเองข้อละ 1 ประโยค ใช้โครงของหน่วยอย่างน้อย 1 ประโยค (', h('span', { lang: 'en' }, 'which · where · who · What … is · The … is that'), ')'), list, tail);
}
/** เขียนตามคำบอก: ประโยคที่มีโครงของหน่วย */
export function dictStep(ctx, done) {
  const { lines } = inputOf(ctx.unit, ctx.day); let at = ctx.row.dict?.n || 0; let score = ctx.row.dict?.score || 0; const stage = h('div'); const head = h('p', { class: 'muted', role: 'status', 'data-count': '' }); const el = card('เขียนตามคำบอก', h('p', { class: 'muted' }, 'ฟังกี่ครั้งก็ได้ แล้วพิมพ์ทุกคำ ฟังคำเชื่อมกับคำถัดไปให้ชัด'), head, stage);
  const close = () => { head.textContent = ''; fill(stage, notice(score >= 5 ? 'good' : '', h('strong', {}, `ฟังออก ${score}/${lines.length} ประโยค`)), go('ไปต่อ →', () => done({}))); };
  function show() {
    if (at >= lines.length) { close(); return; } const text = lines[at]; let tries = 0; head.textContent = `ประโยค ${at + 1} จาก ${lines.length}`;
    const inp = h('input', { type: 'text', lang: 'en', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'data-dict': '', 'aria-label': 'พิมพ์ประโยคที่ได้ยิน', placeholder: 'พิมพ์ประโยคที่ได้ยิน' }); const out = h('div', { role: 'status' });
    const check = async () => {
      if (!inp.value.trim()) { toast('พิมพ์สิ่งที่ได้ยินก่อน'); return; } tries += 1; const r = scoreDictation(text, inp.value); const ok = r.acc >= 0.9;
      if (ok || tries >= 2) { inp.readOnly = true; b.disabled = true; if (ok) score += 1; at += 1; await ctx.save({ dict: { score, total: lines.length, n: at } }); fill(out, h('p', {}, ok ? badge('ฟังออก', 'good') : badge('ยังไม่ครบ', 'warn'), ` ถูก ${r.right}/${r.total} คำ`), h('p', { class: 'say-line' }, en(text)), r.misses.length > 0 && h('p', { class: 'muted' }, 'คำที่ไม่ตรง: ', en(r.misses.join(', '))), btn(at < lines.length ? 'ประโยคต่อไป →' : 'ดูผล →', () => show(), 'primary', { 'data-next': '' })); return; }
      fill(out, h('p', {}, badge('เกือบแล้ว', 'warn'), ` ถูก ${r.right}/${r.total} คำ ฟังซ้ำแล้วเติม`), h('p', { class: 'say-line', lang: 'en' }, r.words.map((w, i) => [i ? ' ' : '', w.ok ? w.t : h('mark', { class: 'gap' }, '____')])));
    };
    const b = btn('ตรวจ', check, 'primary', { 'data-dict-check': '' }); inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); check(); } });
    fill(stage, h('div', { class: 'row' }, btn('▶ ฟัง', () => ctx.v.say(text), '', { 'data-listen': '' }), btn('🐢 ฟังช้า', () => ctx.v.say(text, RATE_SLOW + 0.1))), h('div', { class: 'row' }, inp, b), out);
  }
  show(); return el;
}
/** เติมคำเชื่อมในบทอ่านของหน่วย (ไม่เกิน 10 ช่อง) */
export function clozeStep(ctx, done) {
  const { item } = inputOf(ctx.unit, ctx.day); const all = item.raw.flatMap((p) => markPieces(p).filter((x) => x.gap)); const step = Math.max(1, all.length / 10); const pick = new Set(Array.from({ length: Math.min(10, all.length) }, (_, i) => Math.floor(i * step)));
  let n = -1; const gaps = []; const OPTS = ['', 'which', 'where', 'who', 'what', 'that']; const out = h('div', { role: 'status' }); let tries = 0;
  const body = h('div', { class: 'passage cloze', lang: 'en' }, item.raw.map((p) => h('p', {}, markPieces(p).map((x) => {
    if (!x.gap) return x.t; n += 1; if (!pick.has(n)) return x.t; const sel = h('select', { 'aria-label': `ช่องที่ ${gaps.length + 1}`, 'data-gap': String(gaps.length) }, OPTS.map((o) => h('option', { value: o }, o || '…'))); gaps.push({ sel, ok: x.ok.map((w) => w.toLowerCase()), t: x.t.toLowerCase() }); return sel;
  }))));
  const check = btn('ตรวจ', async () => {
    if (gaps.some((g) => !g.sel.value)) { toast('เติมให้ครบทุกช่องก่อน'); return; } tries += 1; const ok = gaps.map((g) => g.ok.includes(g.sel.value)); const score = ok.filter(Boolean).length;
    gaps.forEach((g, i) => { g.sel.className = ok[i] ? 'ok' : 'no'; }); if (tries === 1) await ctx.save({ cloze: { score, total: gaps.length } });
    if (score === gaps.length || tries >= 2) { gaps.forEach((g, i) => { g.sel.disabled = true; if (!ok[i]) g.sel.after(h('ins', {}, ` ${g.t} `)); }); check.disabled = true; fill(out, notice(score === gaps.length ? 'good' : '', h('strong', {}, `ครั้งแรกถูก ${ctx.row.cloze.score}/${gaps.length}`)), go('ไปต่อ →', () => done({}))); return; }
    fill(out, h('p', {}, badge(`ถูก ${score}/${gaps.length}`, 'warn'), ' แก้ช่องที่เป็นสีแดง: คนใช้ who สถานที่ที่มีประธานตามใช้ where ของหรือทั้งเรื่องใช้ which หลัง is ที่ตามด้วยประโยคเต็มใช้ that'));
  }, 'primary', { 'data-cloze-check': '' });
  return card(h('span', { lang: 'en' }, item.title), h('p', { class: 'muted' }, 'อ่านบทเดิมอีกครั้ง แล้วเลือกคำเชื่อมให้ถูก'), body, h('div', { class: 'row' }, check), out);
}

/* ───────── ผลตรวจทั้งข้อความ ───────── */
export function checkReport(ctx, c, { title = '', max = 5 } = {}) {
  const bad = c.list.filter((x) => !x.ok);
  return h('div', { class: 'report', 'data-clean': `${c.clean}/${c.total}` }, h('p', {}, title, h('strong', {}, `ถูกทั้งประโยค ${c.clean} จาก ${c.total} ประโยค`), c.partial && h('small', { class: 'muted' }, ' (ตรวจได้ไม่ครบทั้งข้อความ)')), c.summary && h('p', { class: 'muted' }, c.summary),
    bad.length > max && h('details', {}, h('summary', {}, `${max ? 'ประโยคที่ต้องแก้อีก' : 'ดูประโยคที่ต้องแก้'} ${bad.length - max} ประโยค`), bad.slice(max).map((x) => lineResult(x.quote, x, ctx.v))));
}
const slim = (c) => ({ list: c.list.map(({ quote, ok, fixed, why }) => ({ quote, ok, fixed, why })), frames: c.frames, summary: c.summary, total: c.total, clean: c.clean, partial: c.partial, isMock: c.isMock });

/** ตรวจชิ้นที่ข้ามไว้ (เชื่อมต่อไม่ได้ในวันนั้น) → บันทึกผลลงแถวเดิม */
export async function checkLate(unit, row, question) {
  const spoken = row.part !== 'write'; const c = slim(await checkText(row.text, { speech: spoken, question, frames: framesFor(unit), keep: spoken ? 'speak' : 'write', sourceId: row.id })); if (c.isMock) throw new Error('โหมดจำลองตรวจไม่ได้ เชื่อมต่อ Claude ก่อน');
  row.check = c; await put('c1log', row); return c;
}

/* ───────── เขียนข้อความ ───────── */
export function textStep(ctx, done) {
  const t = writeTask(ctx.unit, ctx.day, ctx.run); const stage = h('div'); const use = (t.use || []).map((id) => ctx.core.find((c) => c.id === id)).filter(Boolean); let warned = false; let busy = false;
  let timer = 0; let latest = null; const flush = () => { clearTimeout(timer); if (latest != null && latest !== ctx.row.draft) { const draft = latest; latest = null; return ctx.save({ draft }); } return null; }; ctx.onLeave(flush);      // เก็บร่างระหว่างพิมพ์
  const write = (value = ctx.row.draft || ctx.row.text || '') => {
    const ta = h('textarea', { lang: 'en', rows: t.gate ? 11 : 7, spellcheck: 'false', value, 'data-unit-text': '', 'aria-label': 'เขียนที่นี่', placeholder: t.gate ? 'Dear …,' : 'เขียนเป็นประโยคเต็ม ประโยคละไม่เกิน 2 ท่อน' }); const meter = h('p', { class: 'muted', role: 'status' }); const msg = h('div', { role: 'status' });
    const upd = () => { meter.textContent = `${wordCount(ta.value)} คำ (${t.min}–${t.max})`; }; ta.addEventListener('input', () => { upd(); warned = false; latest = ta.value; clearTimeout(timer); timer = setTimeout(flush, 1500); }); upd();
    const check = btn(ctx.mock ? 'ส่ง' : 'ส่งให้ Claude ตรวจ (1 คำขอ)', async () => {
      const text = ta.value.trim(); const n = wordCount(text); if (n < t.min || n > t.max + 20) { fill(msg, notice('warn', n < t.min ? `ยังขาดอีก ${t.min - n} คำ` : `ยาวเกินไป ตัดให้เหลือไม่เกิน ${t.max} คำ`)); return; }
      const flags = flagText(text); if (flags.length && !warned) { warned = true; fill(msg, h('p', {}, h('strong', {}, `เครื่องพบจุดน่าสงสัย ${flags.length} จุด`), ' แก้เองก่อนได้ หรือกดส่งอีกครั้ง'), h('ul', { class: 'flags' }, flags.map((x) => h('li', {}, '⚠️ ', h('q', { lang: 'en' }, x.quote), ' — ', x.msg)))); return; }
      if (busy) return; busy = true; check.disabled = true; check.textContent = 'กำลังตรวจ…';
      try {
        const c = ctx.mock ? null : slim(await checkText(text, { question: t.task, frames: framesFor(ctx.unit), keep: 'write', sourceId: ctx.row.id }));
        latest = null; clearTimeout(timer); await ctx.save({ text, words: n, draft: '', ...(c && !c.isMock ? { check: c } : {}) }); result();
      } catch (e) { toast(e.message, 7000); fill(msg, btn('ไปต่อโดยยังไม่ตรวจ', async () => { latest = null; clearTimeout(timer); await ctx.save({ text, words: n, draft: '' }); done({}); }, 'small', { 'data-skip-check': '' })); check.disabled = false; check.textContent = 'ลองส่งอีกครั้ง'; }
      busy = false;
    }, 'primary', { 'data-send': '' });
    fill(stage, use.length > 0 && h('details', { class: 'use' }, h('summary', {}, `ประโยคแกนที่ใช้ได้ ${use.length} ประโยค`), h('ul', { class: 'list' }, use.map((c) => h('li', {}, en(marked(c.en, c.frame)))))), ta, meter, msg, h('div', { class: 'row' }, check));
  };
  function result() {
    const c = ctx.row.check; if (!c) { fill(stage, h('p', { class: 'en said', lang: 'en' }, ctx.row.text), notice('warn', 'ยังไม่ได้ตรวจไวยากรณ์ (โหมดจำลอง)'), go('ไปต่อ →', () => done({}))); return; }
    const bad = c.list.filter((x) => !x.ok).slice(0, 5); let left = bad.filter((x) => !x.redone).length; const end = h('div'); const finish = () => { if (!left) fill(end, go('ไปต่อ →', () => done({}))); };
    if (t.gate) { fill(stage, checkReport(ctx, c, { max: 0 }), go('ไปต่อ →', () => done({}))); return; }
    fill(stage, checkReport(ctx, c), bad.length > 0 && h('p', {}, h('strong', {}, 'พิมพ์ฉบับที่ถูกประโยคละ 1 ครั้ง')), h('ol', { class: 'practice' }, bad.map((x, i) => {
      const ta = h('textarea', { lang: 'en', rows: 2, spellcheck: 'false', 'aria-label': 'พิมพ์ประโยคที่ถูก' }); const fb = h('div', { role: 'status' }); const b = btn('ตรวจ', async () => { if (!sameLine(ta.value, x.fixed)) { fill(fb, badge('ยังไม่ตรง', 'warn'), ' เทียบกับบรรทัดที่มี ✓ ทีละคำ'); return; } ta.readOnly = true; b.disabled = true; fill(fb, badge('ถูก', 'good')); if (!x.redone) { x.redone = true; left -= 1; await ctx.save({ check: c }); } finish(); }, 'small primary', { 'data-retype': '' });
      if (x.redone) { ta.value = x.fixed; ta.readOnly = true; b.disabled = true; fill(fb, badge('ถูก', 'good')); }
      return h('li', { class: 'retype', 'data-wrong': String(i) }, h('p', {}, h('del', { lang: 'en' }, x.quote)), h('p', {}, '✓ ', h('ins', { lang: 'en', class: 'en' }, x.fixed), ' ', ctx.v.listen(x.fixed)), x.why && h('p', { class: 'muted' }, x.why), ta, h('div', { class: 'row' }, b), fb);
    })), end); finish();
  }
  if (ctx.row.text && (ctx.row.check || ctx.mock)) result(); else write();
  return card(t.gate ? 'เขียนอีเมล (ไม่เปิดงานเก่า)' : 'เขียนก่อน แล้วค่อยพูด', h('p', {}, en(t.task), t.gate ? '' : [' ', ctx.v.listen(t.task)]), h('p', { class: 'muted' }, `${t.th} · ${t.min}–${t.max} คำ`), stage);
}
/** ข้อความฉบับที่แก้แล้ว (แทนประโยคที่ผิดด้วยฉบับแก้) */
export function cleanText(row) { let s = row?.text || ''; for (const x of row?.check?.list || []) if (!x.ok && x.fixed) s = s.replace(x.quote, x.fixed); return s; }

/* ───────── พูดจับเวลา ───────── */
const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
/** kind: baseline (วันแรก ไม่เตรียม 1 รอบ) | talk (3 รอบ ตรวจหลังรอบแรก) | gate (คำถามใหม่ ไม่เตรียม 1 รอบ) */
export function talkStep(ctx, done, kind = 'talk') {
  const t = kind === 'baseline' ? { q: ctx.unit.baseline, use: [], seconds: 60, rounds: 1 } : talkTask(ctx.unit, ctx.day, ctx.run); const cold = t.rounds === 1; const stage = h('div'); const box = h('div', { class: 'talk', 'data-talk': kind }); const rounds = [...(ctx.row.rounds || [])]; let talk = null; ctx.onLeave(() => talk?.stop());
  const chips = () => (ctx.row.notes || '').split(/[,،·]+/).map((x) => x.trim()).filter(Boolean); const use = (t.use || []).map((id) => ctx.core.find((c) => c.id === id)).filter(Boolean);
  const keys = (list) => h('ul', { class: 'keys', lang: 'en', 'aria-label': 'คำใบ้' }, list.map((k) => h('li', {}, k)));
  function ready() {
    const n = rounds.length + 1; const notes = h('input', { type: 'text', lang: 'en', autocomplete: 'off', value: ctx.row.notes || '', 'data-notes': '', placeholder: 'เช่น 600 students, proud, hardest part', 'aria-label': 'คำใบ้ไม่เกิน 5 ข้อ' }); const msg = h('div', { role: 'status' });
    const start = btn(`🎙️ ${cold ? 'เริ่มพูด' : `รอบ ${n}: เริ่มพูด`} ${t.seconds === 60 ? '1 นาที' : `${t.seconds} วินาที`}`, async () => {
      if (!cold && n === 1) { const list = notes.value.split(/[,،·]+/).map((x) => x.trim()).filter(Boolean); if (!list.length || list.length > 5 || list.some((x) => x.split(/\s+/).length > 3)) { fill(msg, notice('warn', 'จดคำใบ้ 1–5 ข้อ คั่นด้วยจุลภาค ข้อละไม่เกิน 3 คำ (ไม่จดเป็นประโยค)')); return; } await ctx.save({ notes: list.join(', ') }); }
      speak();
    }, 'primary', { 'data-start': '' });
    fill(stage, cold ? h('p', { class: 'muted' }, kind === 'baseline' ? 'ไม่ต้องเตรียม ไม่ต้องกลัวผิด พูดเท่าที่พูดได้ ครั้งนี้ใช้เทียบกับวันจบหน่วย' : 'คำถามใหม่ ไม่เตรียมและไม่ดูโน้ต ประโยคสั้นที่ถูกดีกว่าประโยคยาวที่พัง')
      : n === 1 ? [use.length > 0 && h('details', { class: 'use' }, h('summary', {}, `คำใบ้ของประโยคแกน ${use.length} ประโยค`), use.map((c) => keys(cueOf(c, 2).key))), h('p', {}, h('strong', {}, 'เตรียม 1 นาที: '), 'จดคำใบ้ไม่เกิน 5 ข้อ'), notes, h('p', { class: 'muted' }, 'ตอนพูด: หยุดคิดได้ที่ท้ายท่อน ไม่หยุดกลางท่อน · จบประโยคก่อนเริ่มประโยคใหม่')] : [keys(chips()), h('p', { class: 'muted' }, n === 2 ? 'เรื่องเดิม เวลาเท่าเดิม ใช้ประโยคที่แก้แล้ว' : 'รอบสุดท้าย ลองไม่มองคำใบ้')],
    msg, h('div', { class: 'row' }, start), !dictationSupported() && h('p', {}, h('small', { class: 'muted' }, 'เครื่องนี้ถอดเสียงไม่ได้: พูดออกเสียงจริง แล้วพิมพ์สิ่งที่พูดหลังจบ')));
  }
  function speak() {
    const clock = h('span', { class: 'clock' }); const live = h('p', { class: 'live muted', lang: 'en' });
    talk = createTalk({ lang: ctx.cfg.speechLang || 'en-GB', seconds: t.seconds, onTick: (l) => { clock.textContent = fmt(l); }, onLive: (a, b) => { live.textContent = `${a} ${b}`.trim(); }, onEnd: after });
    fill(stage, h('div', { class: 'row' }, h('strong', {}, 'เหลือ '), clock, btn('⏹ หยุด', () => talk.stop(), '', { 'data-stop': '' })), !cold && keys(chips()), live); box.scrollIntoView({ block: 'start' }); talk.start();
  }
  function after({ text, audioUrl, seconds }) {
    const first = rounds.length === 0; const ta = h('textarea', { lang: 'en', rows: 5, spellcheck: 'false', value: text, 'aria-label': 'ข้อความที่พูด' });
    const keep = async () => { const said = ta.value.trim(); if (wordCount(said) < 5) { toast('ข้อความสั้นเกินไป พูดใหม่หรือพิมพ์สิ่งที่พูด'); return; } rounds.push({ words: wordCount(said), seconds: seconds || t.seconds, heard: heardOf(said, text, ctx.names) || undefined, ...(first ? {} : { text: said }) }); await ctx.save({ rounds, ...(first ? { text: said, asr: text || undefined } : {}) }); if (first) check(); else between(); };
    if (!first && wordCount(text) >= 5) { keep(); return; }
    fill(stage, audioUrl && h('audio', { controls: true, src: audioUrl, style: 'width:100%' }), h('p', { class: 'muted' }, 'แก้เฉพาะคำที่เครื่องฟังผิด อย่าแก้สิ่งที่พูดผิดจริง'), ta, h('div', { class: 'row wrap' }, btn('ใช้ข้อความนี้', keep, 'primary', { 'data-confirm': '' }), btn('พูดใหม่', ready, '', { 'data-redo': '' })));
  }
  async function check() {
    const row = ctx.row; if (row.check) { report(); return; }
    if (ctx.mock) { fill(stage, h('p', { lang: 'en', class: 'en said' }, row.text), notice('warn', 'โหมดจำลองตรวจไวยากรณ์ไม่ได้'), btn(cold ? 'ไปต่อ →' : 'ไปรอบ 2 →', () => (cold ? done({}) : ready()), 'primary', { [cold ? 'data-step-done' : 'data-next']: '' })); return; }
    fill(stage, h('p', { lang: 'en', class: 'en said' }, row.text), h('p', { role: 'status' }, 'Claude กำลังตรวจทีละประโยค…'));
    try { const c = slim(await checkText(row.text, { speech: true, question: t.q, frames: framesFor(ctx.unit), keep: 'speak', sourceId: row.id })); if (c.isMock) throw new Error('โหมดจำลองตรวจไม่ได้'); await ctx.save({ check: c }); report(); } catch (e) {
      fill(stage, h('p', { lang: 'en', class: 'en said' }, row.text), notice('bad', e.message), h('div', { class: 'row wrap' }, btn('ลองตรวจอีกครั้ง', check, 'primary', { 'data-recheck': '' }), btn(cold ? 'ข้ามการตรวจครั้งนี้' : 'ข้ามการตรวจ ไปรอบ 2', () => (cold ? done({}) : ready()), '', { 'data-skip-check': '' }))); }
  }
  function report() {
    const c = ctx.row.check; const bad = c.list.filter((x) => !x.ok && x.fixed); const heard = heardBox(rounds[0]?.heard, ctx.row.text, ctx.v);
    if (cold) { fill(stage, checkReport(ctx, c, { title: kind === 'baseline' ? 'จุดเริ่มต้นของคุณครู: ' : '', max: 0 }), kind === 'baseline' && h('p', { class: 'muted' }, 'เก็บไว้เทียบกับวันที่ 12'), heard, go('ไปต่อ →', () => done({}))); return; }
    fill(stage, checkReport(ctx, c, { title: 'รอบ 1: ', max: 3 }), heard, bad.length ? sayFixed(ctx, bad, { onDone: ready }) : btn('ไปรอบ 2 →', ready, 'primary', { 'data-next': '' }));
  }
  function between() {
    const last = rounds.length >= t.rounds; const w = rounds.map((r) => r.words);
    fill(stage, h('p', { 'data-rounds': String(rounds.length) }, h('strong', {}, `จำนวนคำ: รอบ 1 ${w[0]}`), w.slice(1).map((x, i) => ` → รอบ ${i + 2} ${x}`)), h('p', { lang: 'en', class: 'en said' }, rounds[rounds.length - 1].text),
      last ? [notice('good', 'ครบ 3 รอบแล้ว'), go('ไปต่อ →', () => done({}))] : btn(`ไปรอบ ${rounds.length + 1} →`, ready, 'primary', { 'data-next': '' }));
  }
  box.append(h('h3', {}, en(t.q), ' ', ctx.v.listen(t.q)), t.th ? h('p', { class: 'muted' }, t.th) : '', stage);
  if (!rounds.length) ready(); else if (rounds.length === 1) check(); else if (rounds.length >= t.rounds) between(); else ready();
  return card(null, box);
}
