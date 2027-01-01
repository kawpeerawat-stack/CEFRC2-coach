// ขั้นย่อยของหน่วยการเรียน (v30): ส่วนที่ทำกับประโยคแกน — พูดจากคำใบ้ · โครงของวัน · เรื่องของฉัน · รวมประโยค · เสียงยาก
// ctx = { unit, day, run, row, facts, core, log, v, cfg, names, mock, onLeave, save(patch), part } · ทุกขั้นคืน element และเรียก done(patch) ครั้งเดียวเมื่อจบ
import { h, card, btn, badge, notice, toast, fill } from './ui.js';
import { put } from './db.js';
import { sayBox } from './listen.js';
import { stressed } from './stress-ui.js';
import { scoreAttempt } from './drill-engine.js';
import { properNouns } from './step-engine.js';
import { flagText } from './habits-engine.js';
import { sameLine } from './sentence-engine.js';
import { checkLines } from './sentence-ui.js';
import { reviewGate } from './review-gate.js';
import { judgeSay, judgeType, cueOf, ownProblem, pickCore, pickQa } from './unit-engine.js';

const COMMON = /^(English|Thai|Thailand|Grade|School|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|I|I'm|I'll|I've|Ms|Mr|Mrs)$/;
export const namesIn = (ctx, text) => [...ctx.names, ...properNouns(text).filter((w) => !COMMON.test(w))];
export const framesFor = (unit) => unit.frames.map((f) => ({ id: f.id, f: f.f }));
const en = (text, tag = 'span') => h(tag, { lang: 'en', class: 'en' }, text);
/** ไฮไลต์คำเชื่อมของโครง */
const LINK = { A: /\b(which)\b/i, B: /\b(where)\b/i, C: /\b(who)\b/i, D: /\b(what|is|are)\b/i, E: /\b(is that|so)\b/i };
export function marked(text, frame) { const re = LINK[frame]; if (!re) return [text]; return String(text).split(new RegExp(re.source, 'gi')).map((t) => (new RegExp(`^(?:${re.source})$`, 'i').test(t) ? h('mark', { class: 'cue' }, t) : t)); }
const diffLine = (d) => h('p', { class: 'muted', 'data-diff': '' }, [d.pairs.map(([a, b]) => [h('del', { lang: 'en' }, a), ' → ', h('ins', { lang: 'en' }, b)]), d.missed.length > 0 && [['ขาด: ', h('ins', { lang: 'en' }, d.missed.join(', '))]], d.extra.length > 0 && [['เกิน: ', h('del', { lang: 'en' }, d.extra.join(', '))]]].flat().filter(Boolean).map((x, i) => [i > 0 && ' · ', x]));

/* ───────── พูดประโยคแกนจากคำใบ้ ───────── */
/** หนึ่งข้อ · ผล: ok นึกเองได้ | help ใช้ใบ้เพิ่มหรือลองเกิน 2 ครั้ง | miss พูดไม่ได้ */
export function recallBox(ctx, item, level, { repeat = false, onDone }) {
  const { v, cfg } = ctx; const names = namesIn(ctx, item.en); let lv = level; let help = false; let tries = 0; let over = false;
  const cue = h('div', { class: 'cue-box' }); const out = h('div', { role: 'status', class: 'item-out' });
  const hint = btn('💡 ใบ้เพิ่ม', () => { lv -= 1; help = true; draw(); }, 'small', { 'data-hint': '' });
  function draw() {
    const c = cueOf(item, lv); cue.dataset.level = String(lv); hint.hidden = over || lv <= 0;
    fill(cue, c.q && h('p', { class: 'ask' }, '❓ ', en(c.q), ' ', v.listen(c.q)), c.th && h('p', { class: 'thai-thought' }, '💭 ', c.th), c.key && h('ul', { class: 'keys', lang: 'en', 'aria-label': 'คำใบ้' }, c.key.map((k) => h('li', {}, k))),
      c.full && h('p', { class: 'say-line' }, stressed(c.full, { class: 'en', names }), ' ', v.listen(c.full)));
  }
  const end = (result, r, said) => {
    over = true; box.stop(); box.el.hidden = true; hint.hidden = true;
    fill(out, said, h('p', {}, result === 'ok' ? badge(level === 0 ? 'เครื่องฟังออก' : 'นึกเองได้', 'good') : result === 'help' ? badge('ได้แล้ว แต่ใช้ตัวช่วย', 'warn') : badge('ยังพูดไม่ได้ จะกลับมาอีก', 'warn'), ' ', en(marked(item.en, item.frame)), ' ', v.listen(item.en)), item.c1 && level > 0 && !item.own && h('p', { class: 'muted' }, '💎 ', item.c1));
    onDone({ result, tries, acc: r.acc });
  };
  const box = sayBox({ lang: cfg.speechLang || 'en-GB', label: level === 0 ? '🎙️ พูดตาม' : '🎙️ พูดทั้งประโยค', silenceMs: 2600, beforeListen: () => v.stop(), onText: (text) => {
    if (over) return; tries += 1; const r = judgeSay(item, text, { names }); const said = h('p', {}, 'ได้ยินว่า: ', en(text));
    if (r.ok) { end(level > 0 && (help || tries > 2) ? 'help' : 'ok', r, said); return; }
    const opened = tries >= 2 && lv > 0; if (opened) { lv = 0; help = true; draw(); }
    fill(out, said, h('p', {}, badge('ยังไม่ตรง', 'warn'), ' ', r.slip || (r.missed.length ? ['คำที่ไม่ตรง: ', h('strong', { lang: 'en' }, r.missed.slice(0, 6).join(', '))] : 'พูดให้ครบทั้งประโยค')),
      lv === 0 && level > 0 && h('p', { class: 'muted' }, 'ดูประโยคเต็มด้านบน แล้วพูดตาม 1 ครั้ง'), tries >= 4 && btn('ไปต่อ', () => end('miss', r, said), 'small', { 'data-pass': '' }));
  } });
  draw();
  return { el: h('div', { class: 'recall', 'data-item': item.id, 'data-level': String(level), ...(repeat ? { 'data-repeat': '' } : {}) }, repeat && h('p', {}, badge('ทำซ้ำ', 'warn')), cue, box.el, h('div', { class: 'row' }, hint), out), stop: () => box.stop() };
}

/** ชุดประโยค [{ item, level, rec }] · rec !== false = นับเป็นผลการนึกเอง · ข้อที่ยังนึกไม่ได้ต่อท้ายให้ทำซ้ำ 1 ครั้ง · ออกกลางทางแล้วกลับมาทำต่อได้ */
export function recallRun(ctx, list, { intro, done }) {
  const key = (e) => `${e.item.id}:${e.level}`; const seen = [...(ctx.row.seen || [])]; const items = [...(ctx.row.items || [])];
  const queue = list.filter((e) => !seen.includes(key(e))).map((e) => ({ ...e, n: 0 })); let at = list.length - queue.length; let cur = null; ctx.onLeave(() => cur?.stop());
  const head = h('p', { class: 'muted', role: 'status', 'data-count': '' }); const stage = h('div'); const next = h('div', { class: 'row wrap' });
  const el = card(null, intro && h('p', { class: 'muted' }, intro), head, stage, next);
  const close = () => { const rec = items.filter((i) => list.some((e) => e.rec !== false && e.item.id === i.id)); const ok = rec.filter((i) => i.ok).length; fill(next); fill(stage, notice(ok === rec.length ? 'good' : '', h('strong', { 'data-recalled': String(ok) }, `นึกเองได้ ${ok}/${rec.length} `), ok < rec.length && 'ข้อที่ยังนึกไม่ได้จะกลับมาก่อนข้ออื่นในวันถัดไป'), btn('ไปต่อ →', () => done({}), 'primary', { 'data-step-done': '' })); head.textContent = ''; };
  function show() {
    const e = queue.shift(); cur?.stop(); if (!e) { close(); return; }
    if (!e.n) at += 1; head.textContent = e.n ? `ทำซ้ำข้อที่ยังนึกไม่ได้ · เหลือ ${queue.length + 1} ข้อ` : `ข้อ ${at} จาก ${list.length}`; fill(next);
    cur = recallBox(ctx, e.item, e.level, { repeat: e.n > 0, onDone: async ({ result, tries, acc }) => {
      if (!e.n) { seen.push(key(e)); if (e.rec !== false) items.push({ id: e.item.id, ok: result === 'ok', help: result === 'help', tries, acc }); await ctx.save({ seen, items }); }
      if (result !== 'ok' && e.rec !== false && !e.n) queue.push({ ...e, n: 1 });
      const go = btn(queue.length ? 'ข้อต่อไป →' : 'ดูผล →', () => { show(); el.scrollIntoView({ block: 'start' }); }, 'primary', { 'data-next': '' }); fill(next, go);
    } });
    fill(stage, cur.el);
  }
  show(); return el;
}
export const coreStep = (ctx, done) => recallRun(ctx, pickCore(ctx.unit, ctx.core, ctx.log, ctx.day), { done, intro: ctx.day > 6 ? 'ฟังหรืออ่านคำถาม แล้วตอบด้วยประโยคแกนทั้งประโยค' : 'ดูคำใบ้ แล้วพูดทั้งประโยค ติดตรงไหนกด 💡 ดีกว่าแต่งไปพูดไป' });
export const qaStep = (ctx, done) => recallRun(ctx, pickQa(ctx.unit, ctx.core, ctx.log), { done, intro: 'เห็นแค่คำถาม ตอบด้วยประโยคแกน 1 ประโยค' });
/** วัน 1–5: ประโยคของวัน ฟังแล้วพูดตาม → ไทย+คำใบ้ → คำใบ้อังกฤษ → สลับข้อ เห็นแค่คำถาม */
export function sayStep(ctx, done) {
  const mine = ctx.core.filter((c) => c.frame === ctx.unit.frames[ctx.day - 1].id);
  const list = [...mine.flatMap((item) => [0, 1, 2].map((level) => ({ item, level, rec: false }))), ...[2, 0, 3, 1].map((i) => mine[i]).filter(Boolean).map((item) => ({ item, level: 3 }))];
  return recallRun(ctx, list, { done, intro: 'ประโยคละ 3 ขั้น: ดูแล้วพูดตาม → ดูไทยกับคำใบ้ → ดูแค่คำใบ้ แล้วปิดท้ายด้วยคำถามสลับข้อ' });
}

/* ───────── ข้อที่เคยผิด (ด่านทบทวนเดิม) ───────── */
export async function errsStep(ctx, done) {
  const gate = await reviewGate({ skill: ctx.day % 2 ? 'write' : 'speak', onLeave: ctx.onLeave, onOpen: () => done({}), label: 'ไปต่อ' });
  return gate ? gate.el : card(null, h('p', {}, 'วันนี้ไม่มีข้อที่เคยผิดถึงกำหนด'), btn('ไปต่อ →', () => done({}), 'primary', { 'data-step-done': '' }));
}

/* ───────── เขียนประโยคจากคำใบ้ ───────── */
/** กล่องพิมพ์หนึ่งประโยค: เห็นประโยคก่อน → ซ่อน → เขียนเองจากไทยกับคำใบ้ · onDone(tries) */
export function typeBox(ctx, item, { onDone, hidden = false }) {
  const { v } = ctx; const slot = h('div'); let tries = 0;
  const look = () => fill(slot, h('p', { class: 'say-line' }, en(marked(item.en, item.frame)), ' ', v.listen(item.en)), h('p', {}, '💭 ', item.th), item.c1 && h('p', { class: 'muted' }, '💎 ', item.c1), btn('จำแล้ว ซ่อนและเขียนเอง', write, 'primary small', { 'data-hide': '' }));
  function write() {
    const ta = h('textarea', { lang: 'en', rows: 2, spellcheck: 'false', autocapitalize: 'sentences', 'aria-label': 'เขียนทั้งประโยค', placeholder: 'เขียนทั้งประโยค' }); const fb = h('div', { role: 'status' });
    const go = btn('ตรวจ', () => {
      const r = judgeType(item.en, ta.value); tries += 1;
      if (r.ok) { ta.readOnly = true; go.disabled = true; again.hidden = true; fill(fb, h('p', {}, badge('ตรงแล้ว', 'good'), ' ', en(marked(item.en, item.frame)), ' ', v.listen(item.en)), r.typos.length > 0 && h('p', { class: 'muted' }, 'ดูตัวสะกด: ', r.typos.map(([a, b], i) => [i > 0 && ' · ', h('del', { lang: 'en' }, a), ' → ', h('ins', { lang: 'en' }, b)]))); onDone(tries); return; }
      fill(fb, h('p', {}, badge('ยังไม่ตรงประโยคแกน', 'warn'), tries >= 2 ? ' กด “ดูประโยคอีกครั้ง” ได้' : ' ลองแก้ก่อน'), tries >= 2 && diffLine(r.diff));
    }, 'small primary', { 'data-type-check': '' }); const again = btn('ดูประโยคอีกครั้ง', look, 'small', { 'data-look': '' });
    fill(slot, h('p', {}, '💭 ', item.th), h('ul', { class: 'keys', lang: 'en' }, item.key.map((k) => h('li', {}, k))), ta, h('div', { class: 'row wrap' }, go, again), fb); ta.focus?.({ preventScroll: true });
  }
  if (hidden) write(); else look();
  return h('div', { class: 'type-item', 'data-type-item': item.id }, slot);
}
const frameCard = (f) => card(`โครง ${f.id}: ${f.th}`, h('p', {}, h('strong', {}, 'ใช้เมื่อ: '), f.use), h('p', {}, h('strong', {}, 'กฎ: '), f.rule), h('p', {}, h('del', { lang: 'en' }, f.bad)), h('p', {}, '✓ ', en(marked(f.good, f.id))));
/** ขั้น 1: เรียนโครง แล้วเขียน 2 ประโยคแรกจากความจำ */
export function copyStep(ctx, done) {
  const f = ctx.unit.frames[ctx.day - 1]; const mine = ctx.core.filter((c) => c.frame === f.id).slice(0, 2); let left = mine.length; const end = h('div');
  return h('div', {}, frameCard(f), card('เขียน 2 ประโยคนี้จากความจำ', h('ol', { class: 'practice' }, mine.map((item) => h('li', {}, typeBox(ctx, item, { onDone: () => { left -= 1; if (!left) fill(end, btn('ไปต่อ: เรื่องของฉัน →', () => done({}), 'primary', { 'data-step-done': '' })); } })))), end));
}

/**
 * ขั้น 2: เปลี่ยนประโยคที่ 3–4 เป็นเรื่องจริง → เครื่องดูโครง → Claude ตรวจทั้งสองใน 1 คำขอ → ประโยคที่ผิดพิมพ์ฉบับถูก → เก็บเป็นประโยคแกนของตัวเอง
 * ตรวจไม่ได้ (โหมดจำลอง/เชื่อมต่อไม่ได้) = ใช้ประโยคตามแบบไปก่อน ไม่ฝึกพูดประโยคที่ยังไม่ได้ตรวจ
 */
export function ownStep(ctx, done) {
  const f = ctx.unit.frames[ctx.day - 1]; const models = f.items.slice(2).map((it) => ({ ...ctx.core.find((c) => c.id === it.id), en: ctx.core.find((c) => c.id === it.id).model })); const th = new Map(f.items.map((it) => [it.id, ctx.fillTh(it.th)]));
  const st = models.map((m) => ({ m: { ...m, th: th.get(m.id), key: f.items.find((x) => x.id === m.id).key }, state: 'edit', text: '', fix: null })); st.forEach((s) => { const r = ctx.log.find((x) => x.id === `unit:${ctx.unit.id}:core:${s.m.id}` && x.ok && x.createdAt >= ctx.row.createdAt); if (r) { s.state = 'done'; s.text = r.same ? '' : r.text; s.g = r.same ? null : { ok: !r.from, fixed: r.from ? r.text : '', why: '' }; } });      // ทำค้างไว้: ประโยคที่เสร็จแล้วไม่ต้องทำใหม่
  const bar = h('div', { class: 'prep-bar', role: 'status' }); let busy = false; let failed = false;
  const keep = (s, patch) => put('c1log', { id: `unit:${ctx.unit.id}:core:${s.m.id}`, kind: 'unit', unitId: ctx.unit.id, part: 'core', item: s.m.id, createdAt: new Date().toISOString(), ...patch });
  const els = st.map((s) => { const slot = h('div'); s.slot = slot; return h('li', { 'data-own': s.m.id }, h('p', {}, h('small', { class: 'muted' }, 'ตามแบบ: '), en(marked(s.m.en, f.id)), ' ', ctx.v.listen(s.m.en)), h('p', { class: 'muted' }, '💭 ', s.m.th), slot); });
  function paint(s) {
    const li = s.slot.parentElement; if (li) li.dataset.state = s.state;
    if (s.state === 'edit') {
      const ta = h('textarea', { lang: 'en', rows: 2, spellcheck: 'false', value: s.text, 'aria-label': 'เขียนเรื่องจริงด้วยโครงนี้', placeholder: 'เขียนเรื่องจริงของคุณครูด้วยโครงเดียวกัน' }); const fb = h('div', { role: 'status' });
      fill(s.slot, ta, h('div', { class: 'row wrap' }, btn('ใช้ประโยคนี้', () => {
        const bad = ownProblem(f.id, ta.value, s.m.en); if (bad) { fill(fb, badge('ยังไม่พร้อม', 'warn'), ' ', bad); return; }
        s.text = ta.value.trim(); s.state = 'wait'; paint(s); bars();
      }, 'small primary', { 'data-own-ok': '' }), btn('ตรงกับเรื่องของฉันแล้ว ใช้ประโยคตามแบบ', () => { s.state = 'model'; paint(s); bars(); }, 'small', { 'data-own-model': '' })), fb);
    } else if (s.state === 'model') fill(s.slot, typeBox(ctx, s.m, { hidden: true, onDone: async () => { await keep(s, { text: s.m.en, th: s.m.th, same: true, ok: true }); s.state = 'done'; if (li) li.dataset.state = 'done'; bars(); } }));
    else if (s.state === 'wait') { const fl = flagText(s.text); fill(s.slot, h('p', {}, badge('รอตรวจ'), ' ', en(s.text)), fl.length > 0 && h('ul', { class: 'flags' }, fl.map((x) => h('li', {}, '⚠️ ', h('q', { lang: 'en' }, x.quote), ' — ', x.msg))), btn('แก้', () => { s.state = 'edit'; paint(s); bars(); }, 'small', { 'data-own-edit': '' })); }
    else if (s.state === 'fix') {
      const ta = h('textarea', { lang: 'en', rows: 2, spellcheck: 'false', 'aria-label': 'พิมพ์ประโยคที่ถูก' }); const fb = h('div', { role: 'status' });
      fill(s.slot, h('div', { class: 'retype' }, h('p', {}, badge('ต้องแก้', 'warn'), ' ', h('del', { lang: 'en' }, s.text)), h('p', {}, '✓ ', h('ins', { lang: 'en', class: 'en' }, s.fix.fixed), ' ', ctx.v.listen(s.fix.fixed)), s.fix.why && h('p', { class: 'muted' }, s.fix.why), h('p', {}, h('strong', {}, 'พิมพ์ประโยคที่ถูก 1 ครั้ง')), ta, btn('ตรวจ', async () => {
        if (!sameLine(ta.value, s.fix.fixed)) { fill(fb, badge('ยังไม่ตรง', 'warn'), ' เทียบกับบรรทัดที่มี ✓ ทีละคำ'); return; }
        await keep(s, { text: s.fix.fixed, th: s.fix.th || '', from: s.text, ok: true }); s.text = s.fix.fixed; s.state = 'done'; paint(s); bars();
      }, 'small primary', { 'data-retype': '' }), fb));
    } else if (s.state === 'done') fill(s.slot, h('p', {}, badge('ถูกแล้ว', 'good'), ' ', en(marked(s.text || s.m.en, f.id)), ' ', ctx.v.listen(s.text || s.m.en)));
    else fill(s.slot, h('p', {}, badge('ยังไม่ได้ตรวจ'), ' ', en(s.text)));
  }
  const finish = () => done({ lines: st.filter((s) => s.text).map((s) => ({ item: s.m.id, text: s.text, ...(s.g ? { g: s.g } : {}) })) });
  function bars() {
    const wait = st.filter((s) => s.state === 'wait');
    if (st.every((s) => ['done', 'skip'].includes(s.state))) { fill(bar, btn('ไปต่อ →', finish, 'primary', { 'data-step-done': '' })); return; }
    if (!wait.length || st.some((s) => s.state === 'edit')) { fill(bar); return; }
    if (ctx.mock) { fill(bar, notice('warn', 'โหมดจำลองตรวจไวยากรณ์ไม่ได้ ช่วงพูดจะใช้ประโยคตามแบบไปก่อน'), btn('ไปต่อ →', () => { wait.forEach((s) => { s.state = 'skip'; paint(s); }); bars(); }, 'primary', { 'data-skip-check': '' })); return; }
    const go = btn(`ให้ Claude ตรวจ ${wait.length} ประโยค (1 คำขอ)`, async () => {
      if (busy) return; busy = true; go.disabled = true; go.textContent = 'กำลังตรวจ…';
      try {
        const r = await checkLines(wait.map((s) => s.text), { frames: framesFor(ctx.unit), keep: 'write', sourceId: ctx.row.id, th: true });
        for (const [i, s] of wait.entries()) { const g = r.lines[i]; if (!g) { failed = true; continue; } s.g = { ok: g.ok, fixed: g.fixed, why: g.why }; if (g.ok) { await keep(s, { text: s.text, th: g.th || '', ok: true }); s.state = 'done'; } else { s.fix = g; s.state = 'fix'; } paint(s); }
      } catch (e) { failed = true; toast(e.message, 7000); }
      busy = false; bars();
    }, 'primary', { 'data-check-own': '' });
    fill(bar, h('div', { class: 'row wrap' }, go, failed && btn('ข้ามการตรวจครั้งนี้', () => { wait.forEach((s) => { s.state = 'skip'; paint(s); }); bars(); }, 'small', { 'data-skip-check': '' })));
  }
  st.forEach(paint); bars();
  return card('เปลี่ยนเป็นเรื่องจริงของคุณครู', h('p', { class: 'muted' }, 'เขียนประโยคใหม่ 2 ประโยคด้วยโครงเดียวกัน สั้นและถูกดีกว่ายาว (10–16 คำ) ประโยคที่ตรวจผ่านจะกลายเป็นประโยคแกนของคุณครู'), h('ol', { class: 'practice' }, els), bar);
}

/* ───────── รวมประโยค ───────── */
export function joinStep(ctx, done) {
  const list = ctx.unit.join; let at = (ctx.row.join?.n) || 0; let score = ctx.row.join?.score || 0; const head = h('p', { class: 'muted', role: 'status', 'data-count': '' }); const stage = h('div'); const el = card('รวมเป็นประโยคเดียว', h('p', { class: 'muted' }, 'รวมด้วยโครงของหน่วย ใช้คำเดิมให้มากที่สุด ตรวจในเครื่อง'), head, stage);
  const close = () => { head.textContent = ''; fill(stage, notice(score >= 7 ? 'good' : '', h('strong', {}, `ถูกตั้งแต่ครั้งแรก ${score}/${list.length}`)), btn('ไปต่อ →', () => done({}), 'primary', { 'data-step-done': '' })); };
  function show() {
    if (at >= list.length) { close(); return; }
    const x = list[at]; const f = ctx.unit.frames.find((y) => y.id === x.f); let tries = 0; head.textContent = `ข้อ ${at + 1} จาก ${list.length}`;
    const ta = h('textarea', { lang: 'en', rows: 2, spellcheck: 'false', 'aria-label': 'เขียนเป็นประโยคเดียว', placeholder: 'เขียนเป็นประโยคเดียว' }); const fb = h('div', { role: 'status' });
    const go = btn('ตรวจ', async () => {
      tries += 1; const r = judgeType(x.to, ta.value);
      if (r.ok || tries >= 3) {
        ta.readOnly = true; go.disabled = true; if (r.ok && tries === 1) score += 1; at += 1; await ctx.save({ join: { score, total: list.length, n: at } });
        fill(fb, h('p', {}, r.ok ? badge('ถูก', 'good') : badge('เฉลย'), ' ', en(marked(x.to[0], x.f)), ' ', ctx.v.listen(x.to[0])), !r.ok && h('p', { class: 'muted' }, f.rule), btn(at < list.length ? 'ข้อต่อไป →' : 'ดูผล →', () => { show(); el.scrollIntoView({ block: 'start' }); }, 'primary', { 'data-next': '' })); return;
      }
      fill(fb, h('p', {}, badge('ยังไม่ตรงเฉลย', 'warn'), ' ', f.rule), tries >= 2 && diffLine(r.diff));
    }, 'small primary', { 'data-join-check': '' });
    fill(stage, h('ul', { class: 'join-from', lang: 'en' }, x.from.map((t) => h('li', {}, t))), h('p', {}, 'ใช้โครง: ', h('strong', {}, f.th)), ta, h('div', { class: 'row' }, go), fb);
  }
  show(); return el;
}

/* ───────── เสียงยากของวัน ───────── */
export function soundStep(ctx, done) {
  return card('เสียงยากของวันนี้', h('p', { class: 'muted' }, 'ฟัง 2 ครั้ง พูดตาม 3 ครั้ง เครื่องฟังเป็นแค่ตัวช่วยบอก ไม่ใช่ตัวตัดสินการออกเสียง'),
    h('ol', { class: 'practice' }, ctx.unit.sounds[ctx.day - 1].map(([text, tip]) => {
      const out = h('div', { role: 'status' }); const box = sayBox({ lang: ctx.cfg.speechLang || 'en-GB', label: '🎙️ พูดตาม', beforeListen: () => ctx.v.stop(), onText: (said) => { const sc = scoreAttempt(text, said); fill(out, sc.errors === 0 ? badge('เครื่องฟังออกทุกคำ', 'good') : badge('เครื่องได้ยินต่างไป', 'warn'), ' ', en(said)); } }); ctx.onLeave(() => box.stop());
      return h('li', { 'data-sound': text }, h('p', { class: 'say-line' }, stressed(text, { class: 'en' }), ' ', ctx.v.listen(text)), h('p', { class: 'muted' }, tip), box.el, out);
    })), btn('ไปต่อ →', () => done({}), 'primary', { 'data-step-done': '' }));
}
