// สายวลี C1 (v23): เจตนา → โครง → เติมคำของตัวเอง (ฉบับเขียนคู่ฉบับพูด) 5 ขั้นต่อบท
// ขั้น 1–4 ตรวจในเครื่อง ไม่ใช้เครดิต · ขั้น 5 ให้ Claude ตรวจ · บันทึกใน c1log (kind 'lesson', track 'phrase') นับเป็นทักษะเขียนหรือพูดของวัน
import { h, card, btn, link, badge, notice, toast, uid, add, fill } from '../ui.js';
import { getAll, put, getSetting, setSetting } from '../db.js';
import { loadConfig } from '../config.js';
import { ai } from '../ai/index.js';
import { refresh } from '../router.js';
import { logSession } from '../sessions.js';
import { addCard } from '../vault-api.js';
import { makeVoice } from '../voice.js';
import { sayBox } from '../listen.js';
import { createTalk } from '../talk.js';
import { dictationSupported } from '../dictation.js';
import { shuffle } from '../grammar-engine.js';
import { createSelfCheck } from '../self-check.js';
import { fixList, keptBox } from '../fix-ui.js';
import { currentFocus, storeErrors, dropError, storeExercise } from '../habits-api.js';
import { withReview } from '../review-gate.js';
import { PHRASE_LESSONS, PHRASE_PLAN, PHRASE_STEPS, SLOT_TH, USE_FRAMES, USE_SECONDS, USE_WORDS, findPhraseLesson } from '../data/phrases.js';
import { checkFill, checkOwnPhrase, checkRecall, checkUse, phraseHint, doneSteps, lessonDone, nextPhrase, sanitizePhrase } from '../phrase-engine.js';

export const title = 'วลี C1';
const BASE = '/phrases';
const MODE_TH = { w: '✍️ เขียน', s: '🎙️ พูด' };
let cleanups = [];
const onLeave = (fn) => cleanups.push(fn);
const loadRows = async () => (await getAll('c1log')).filter((r) => r.kind === 'lesson' && r.track === 'phrase');

export async function render(root, params) {
  cleanups = [];
  const lesson = params.id && findPhraseLesson(params.id);
  if (params.id && !lesson) add(root, h('h1', {}, 'ไม่พบบทนี้'), link('← วลี C1', '#' + BASE));
  else if (lesson) await withReview(root, { skill: 'write', onLeave }, (el) => lessonPage(el, lesson, params.step));
  else await home(root);
  return () => { cleanups.forEach((f) => { try { f(); } catch { /* ignore */ } }); cleanups = []; };
}

/* ================= หน้าแรก ================= */
async function home(root) {
  const rows = await loadRows(); const next = nextPhrase(rows);
  add(root,
    h('h1', {}, title),
    notice('', 'ไม่ต้องเริ่มจากคำไทย ให้ถามตัวเองว่า ', h('strong', {}, 'ฉันต้องการทำอะไร'), ' (เห็นด้วย แย้ง เน้น…) → เลือกโครง → เติมคำง่าย ๆ ที่รู้อยู่แล้ว · จำโครง ไม่ท่องทั้งประโยค และสลับใช้หลายโครง'),
    next ? h('p', {}, link(`${rows.length ? 'เรียนต่อ' : 'เริ่ม'}: บท ${next.lesson.no} ${next.lesson.title} · ขั้น ${next.step.no} ${next.step.th}`, next.href, 'btn primary')) : notice('good', 'ผ่านครบทุกบทที่เปิดแล้ว ใช้โครงเหล่านี้ในงานเขียนและพูดได้เลย'),
    card('บทเรียน', h('p', { class: 'muted' }, 'แต่ละขั้นที่ผ่านนับเป็นทักษะเขียนหรือพูดของวันนั้น'),
      h('ol', { class: 'lesson-list' }, PHRASE_PLAN.map((t, i) => {
        const l = PHRASE_LESSONS.find((x) => x.no === i + 1);
        if (!l) return h('li', { class: 'lesson-soon muted' }, h('span', {}, t), ' ', badge('กำลังจัดทำ'));
        const n = doneSteps(rows, l.id).size; const st = lessonDone(rows, l.id) ? 'done' : n ? 'started' : 'new';
        return h('li', { 'data-lesson': l.id, 'data-status': st }, h('a', { href: `#${BASE}/${l.id}` }, l.title), ' ', badge(st === 'done' ? 'ผ่านแล้ว' : `${n}/${PHRASE_STEPS.length} ขั้น`, st === 'done' ? 'good' : st === 'started' ? 'warn' : ''),
          h('br'), h('small', { class: 'muted' }, l.cells.map((c) => c.intent).join(' · ')));
      }))));
}

/* ================= หน้าบท ================= */
async function lessonPage(root, lesson, stepParam) {
  const [rows, v, cfg] = await Promise.all([loadRows(), makeVoice(onLeave), loadConfig()]);
  const done = () => doneSteps(rows, lesson.id);
  const first = PHRASE_STEPS.find((s) => !done().has(s.key)) || PHRASE_STEPS[0];
  const step = PHRASE_STEPS.find((s) => s.no === Number(stepParam)) || first;
  const bar = h('div');
  const drawBar = () => fill(bar, h('ol', { class: 'stepper n5', 'aria-label': 'ขั้นของบทนี้' }, PHRASE_STEPS.map((s) => {
    const ok = done().has(s.key);
    return h('li', { 'data-step': s.key, 'data-state': ok ? 'done' : 'open', 'aria-current': s === step ? 'step' : null }, h('a', { class: 'st', href: `#${BASE}/${lesson.id}/${s.no}` }, h('b', {}, ok ? '✓' : String(s.no)), h('small', {}, s.th)));
  })));
  const ctx = { lesson, rows, v, cfg, step, t0: Date.now(), out: h('div', { role: 'status' }),
    async save(row, skill = 'write') {
      const r = { id: uid(), kind: 'lesson', track: 'phrase', lessonId: lesson.id, step: step.key, skill, ...row, createdAt: new Date().toISOString() };
      await put('c1log', r); rows.push(r); drawBar();
      await logSession({ minutes: Math.max(1, Math.min(30, (Date.now() - ctx.t0) / 60000)), skill: skill === 'speak' ? 'speaking' : 'writing', module: 'phrases', kind: 'loop', note: `วลี C1 บท ${lesson.no} ${step.th}` });
      return r;
    },
    /** สรุปท้ายขั้น */
    result(ok, text) {
      const nx = PHRASE_STEPS.find((s) => s.no === step.no + 1); const after = PHRASE_LESSONS.find((l) => l.no === lesson.no + 1);
      fill(ctx.out, notice(ok ? 'good' : 'warn', h('strong', {}, ok ? 'ผ่านขั้นนี้แล้ว 🎉 ' : 'ยังไม่ผ่านขั้นนี้ '), text), h('div', { class: 'row wrap' },
        ok && nx && link(`ขั้นต่อไป: ${nx.th} →`, `#${BASE}/${lesson.id}/${nx.no}`, 'btn primary'), ok && !nx && after && link(`ไปบทที่ ${after.no}: ${after.title}`, `#${BASE}/${after.id}`, 'btn primary'),
        btn('ทำขั้นนี้ใหม่', () => { window.scrollTo(0, 0); refresh(); }), link('กลับหน้าวันนี้', '#/', 'btn')));
    } };
  drawBar();
  add(root, h('p', {}, link('← วลี C1', '#' + BASE)), h('h1', {}, `บทวลี ${lesson.no}: ${lesson.title}`), h('p', {}, lesson.goal), bar,
    h('section', { class: 'step-head' }, h('h2', {}, `ขั้นที่ ${step.no} จาก ${PHRASE_STEPS.length} · ${step.th}`), h('p', {}, 'เกณฑ์ผ่าน: ', step.rule)),
    await { learn: stepLearn, fill: stepFill, own: stepOwn, recall: stepRecall, use: stepUse }[step.key](ctx), ctx.out);
}
const cellOf = (lesson, id) => lesson.cells.find((c) => c.id === id);
const en = (t, cls = 'en') => h('span', { lang: 'en', class: cls }, t);
const frameLine = (f) => h('li', {}, h('strong', { lang: 'en', class: 'en' }, f.t), h('br'), h('small', { class: 'muted' }, f.slots.map((s, i) => `${f.slots.length > 1 ? `ช่อง ${i + 1}: ` : 'ช่อง: '}${SLOT_TH[s]}`).join(' · ')));
const sendFrames = async (lesson, mode) => {
  let n = 0;
  for (const c of lesson.cells) { const r = await addCard({ chunk: c[mode][0].t, cue: `${c.intent} (${mode === 'w' ? 'ฉบับเขียน' : 'ฉบับพูด'})`, example: mode === 'w' ? c.ew : c.es, level: 'C1', source: `phrase:${lesson.id}` }); if (!r.duplicate) n += 1; }
  if (n) toast(`ส่ง ${n} โครงเข้าคลังแล้ว จะกลับมาให้ทบทวน`);
};

/* ───────── 1 รู้จักโครง ───────── */
function stepLearn(ctx) {
  const { lesson, v } = ctx; const state = lesson.quiz.map(() => null); const order = shuffle(lesson.quiz.map((_, i) => i)); let saved = false;
  const cells = lesson.cells.map((c) => card(`🎯 ${c.intent}`,
    h('p', { class: 'thai-thought' }, '💭 ', c.th),
    h('dl', { class: 'versions' }, h('dt', {}, 'แบบเดิม'), h('dd', {}, h('del', { lang: 'en' }, c.b1)),
      h('dt', {}, '✍️ เขียน'), h('dd', {}, en(c.ew), ' ', v.listen(c.ew)), h('dt', {}, '🎙️ พูด'), h('dd', {}, en(c.es), ' ', v.listen(c.es))),
    h('h3', {}, 'โครงสำหรับเขียน'), h('ul', { class: 'frames' }, c.w.map(frameLine)), h('h3', {}, 'โครงสำหรับพูด'), h('ul', { class: 'frames' }, c.s.map(frameLine)),
    h('p', { class: 'muted' }, h('strong', {}, 'จุดที่ต้องระวัง: '), c.note)));
  const quiz = card('ทดสอบ: ช่องนี้ใช้รูปไหน', h('ol', { class: 'practice quiz6' }, order.map((qi) => {
    const q = lesson.quiz[qi]; const fb = h('div', { class: 'fb', role: 'status' }); const opts = shuffle(q.options.map((t, i) => ({ t, i })));
    const bs = opts.map((o) => h('button', { type: 'button', class: 'opt4', lang: 'en', 'data-opt': o.i === q.answer ? '1' : '0', onclick: () => {
      if (state[qi] !== null) return; state[qi] = o.i === q.answer;
      bs.forEach((b, k) => { b.disabled = true; if (opts[k].i === q.answer) b.classList.add('ok'); else if (opts[k] === o) b.classList.add('no'); });
      fill(fb, state[qi] ? badge('ถูก', 'good') : badge('ยังไม่ใช่', 'bad'), ' ', q.why); finish();
    } }, o.t));
    return h('li', { 'data-q': String(qi) }, h('p', {}, en(q.stem)), h('div', { class: 'opts4' }, bs), fb);
  })));
  async function finish() {
    if (saved || state.includes(null)) return; saved = true;
    const ok = state.filter(Boolean).length; const pass = ok >= PHRASE_STEPS[0].need;
    await ctx.save({ score: ok, total: state.length, ok: pass }); ctx.result(pass, `ถูก ${ok}/${state.length}`);
  }
  return [warmup(ctx), cells, quiz];
}
/** อุ่นเครื่อง: นึกโครงของบทก่อนจากเจตนา (ไม่นับคะแนน) */
function warmup({ lesson }) {
  const prev = PHRASE_LESSONS.find((l) => l.no === lesson.no - 1); if (!prev) return null;
  return card(`อุ่นเครื่อง · ทวนโครงบทที่ ${prev.no}`, h('p', { class: 'muted' }, 'นึกประโยคในใจก่อน แล้วกดดู (ไม่นับคะแนน)'),
    h('ul', { class: 'list' }, shuffle(prev.recall).slice(0, 3).map((r) => h('li', { 'data-warm': '' }, h('details', {}, h('summary', {}, `${cellOf(prev, r.cell).intent}: ${r.th}`), h('p', {}, '✍️ ', en(r.w)), h('p', {}, '🎙️ ', en(r.s)))))));
}

/** รายการข้อเขียนที่ตรวจในเครื่อง (ใช้ในขั้น 2, 3, 4) */
function itemList(ctx, items, { need, onDone }) {
  const state = items.map(() => ({ done: false, ok: false, answer: '' })); let saved = false; const boxes = [];
  const score = h('p', { class: 'score', role: 'status' });
  const update = async () => {
    const d = state.filter((s) => s.done).length; const ok = state.filter((s) => s.ok).length; score.textContent = `ทำแล้ว ${d}/${items.length} · ผ่าน ${ok} (ต้องผ่าน ${need})`;
    if (d === items.length && !saved) { saved = true; await onDone(ok, state); }
  };
  const list = h('ol', { class: 'practice' }, items.map((it, i) => {
    const s = state[i]; const fb = h('div', { class: 'fb', role: 'status' }); const hintBox = h('div', { class: 'hint' }); let tries = 0; let hints = 0; let bad = null;
    const keep = (self) => it.ex && storeExercise({ ex: it.ex, habit: 'phrase', prompt: it.ask, answer: bad?.text || s.answer, right: it.model, why: bad?.msgs?.[0] || '', skill: it.spoken ? 'speak' : 'write', self });
    const model = () => it.model && h('p', {}, h('small', { class: 'muted' }, 'ตัวอย่าง: '), h('ins', { lang: 'en' }, it.model), ' ', ctx.v.listen(it.model));
    let lock = () => {};
    const judge = (text) => {
      if (s.done) return; tries += 1; const r = it.check(text); s.answer = text.trim();
      if (r.ok) { s.done = true; s.ok = !s.peeked; lock(); fill(fb, badge(s.ok ? 'ผ่าน' : 'ถูก แต่ดูโครงแล้ว ไม่นับ', s.ok ? 'good' : ''), it.spoken && h('p', {}, 'ได้ยินว่า: ', en(text)), model()); if (bad || !s.ok) keep(s.ok); update(); return; }
      bad ||= { text: text.trim(), msgs: r.msgs };
      fill(fb, badge('ยังไม่ผ่าน', 'warn'), it.spoken && h('p', {}, 'ได้ยินว่า: ', en(text)), h('ul', {}, r.msgs.map((m) => h('li', {}, m))), h('div', { class: 'row' }, reveal));
    };
    const reveal = btn('ดูเฉลย (ไม่นับว่าผ่าน)', () => { if (s.done) return; s.done = true; lock(); fill(fb, badge('เฉลย'), model()); keep(false); update(); }, 'small', { 'data-reveal': '' });
    const hint = it.hint && btn('💡 ขอใบ้', () => { hints = Math.min(2, hints + 1); if (hints === 2) s.peeked = true; fill(hintBox, h('p', { lang: 'en', class: 'en' }, it.hint(hints)), hints === 2 && h('small', { class: 'muted' }, 'เห็นโครงเต็มแล้ว ข้อนี้ฝึกได้แต่ไม่นับว่าผ่าน')); hint.textContent = hints === 1 ? '💡 ดูโครงเต็ม (ไม่นับข้อนี้)' : '💡 ใบ้หมดแล้ว'; hint.disabled = hints >= 2; }, 'small', { 'data-hint': '' });
    let input;
    if (it.spoken) {
      const box = sayBox({ lang: ctx.cfg.speechLang || 'en-GB', label: '🎙️ กดแล้วพูด', silenceMs: 2600, beforeListen: () => ctx.v.stop(), onText: judge }); boxes.push(box); onLeave(() => box.stop());
      input = [box.el, h('div', { class: 'row' }, hint)]; lock = () => { box.stop(); box.el.hidden = true; if (hint) hint.disabled = true; };
    } else {
      const ta = h('textarea', { lang: 'en', rows: 2, spellcheck: 'false', autocapitalize: 'sentences', placeholder: 'เขียนทั้งประโยค', 'aria-label': 'คำตอบ' });
      const go = btn('ตรวจ', () => judge(ta.value), 'small primary', { 'data-check': '' });
      input = [ta, h('div', { class: 'row' }, go, hint)]; lock = () => { ta.readOnly = true; go.disabled = true; if (hint) hint.disabled = true; };
    }
    return h('li', { 'data-item': String(i), 'data-cell': it.cell }, it.head, input, hintBox, fb);
  }));
  update();
  return [score, list];
}

/* ───────── 2 เติมคำที่ให้มา ───────── */
function stepFill(ctx) {
  const { lesson } = ctx;
  return [h('p', { class: 'muted' }, 'เขียนทั้งประโยคด้วยโครงที่ให้ ใช้คำที่ให้มาครบทุกคำ และผันรูปเอง (เช่น spend → spending)'),
    itemList(ctx, lesson.fill.map((f, fi) => { const c = cellOf(lesson, f.cell); return { cell: f.cell, ex: { src: 'fill', lesson: lesson.id, i: fi }, ask: f.th, model: f.model, check: (a) => checkFill(f, a, lesson),
      head: [h('p', { class: 'thai-thought' }, '💭 ', f.th), h('p', {}, en(c.w[f.f].t), h('br'), h('small', { class: 'muted' }, c.intent)), h('ul', { class: 'chips' }, f.give.map((g) => h('li', { class: 'chip', lang: 'en' }, g)))] }; }),
    { need: ctx.step.need, onDone: async (ok, state) => { const pass = ok >= ctx.step.need; await ctx.save({ score: ok, total: state.length, ok: pass }); if (pass) await sendFrames(lesson, 'w'); ctx.result(pass, `ผ่าน ${ok}/${state.length} ข้อ`); } })];
}

/* ───────── 3 เรื่องจริงของฉัน ───────── */
function stepOwn(ctx) {
  const { lesson } = ctx; const extra = h('div');
  return [h('p', { class: 'muted' }, 'เลือกโครงเขียนหรือโครงพูดก็ได้ ใช้ศัพท์ง่าย ๆ ที่มั่นใจ ขั้นนี้แอปตรวจแค่โครงกับรูปของช่อง ไม่ได้ตรวจไวยากรณ์ทั้งประโยค'),
    itemList(ctx, lesson.own.map(([cell, th]) => { const c = cellOf(lesson, cell); return { cell, check: (a) => checkOwnPhrase(c, a),
      head: [h('p', { class: 'thai-thought' }, '💭 ', th), h('p', {}, badge(c.intent)), h('details', {}, h('summary', {}, 'ดูโครงของเจตนานี้'), h('ul', { class: 'frames' }, [...c.w, ...c.s].map(frameLine)))] }; }),
    { need: ctx.step.need, onDone: async (ok, state) => {
      const pass = ok >= ctx.step.need; const text = state.map((s) => s.answer).filter(Boolean).map((t) => (/[.!?]$/.test(t) ? t : t + '.')).join('\n');
      const row = await ctx.save({ score: ok, total: state.length, ok: pass, text }); ctx.result(pass, `ผ่าน ${ok}/${state.length} ข้อ`);
      if (pass) fill(extra, card('ให้ Claude ตรวจไวยากรณ์ทั้ง 4 ประโยค (ไม่บังคับ)', await aiPanel(ctx, row, 'own')));
    } }), extra];
}

/* ───────── 4 เห็นแค่เจตนา ───────── */
async function modeToggle(redraw) {
  const m = await getSetting('phraseMode', 'w');
  return { mode: m, el: h('div', { class: 'row modes', role: 'group', 'aria-label': 'เลือกเขียนหรือพูด' }, Object.entries(MODE_TH).map(([k, t]) => h('button', { type: 'button', class: 'btn' + (k === m ? ' primary' : ''), 'aria-pressed': String(k === m), 'data-mode': k, onclick: async () => { if (k === m) return; await setSetting('phraseMode', k, { auto: true }); redraw(); } }, t)),
    h('small', { class: 'muted' }, m === 'w' ? 'นับเป็นทักษะเขียน' : 'นับเป็นทักษะพูด')) };
}
async function stepRecall(ctx) {
  const { lesson } = ctx; const t = await modeToggle(refresh); const spoken = t.mode === 's';
  return [t.el, h('p', { class: 'muted' }, spoken ? 'พูดทั้งประโยคจากเจตนา ใช้โครงพูดหรือโครงเขียนก็ได้ ระบบตรวจจากข้อความที่ถอดเสียงได้' : 'เขียนทั้งประโยคจากเจตนา ใช้โครงใดของเจตนานั้นก็ได้'),
    itemList(ctx, shuffle(lesson.recall).map((r) => { const c = cellOf(lesson, r.cell); return { cell: r.cell, ex: { src: 'recall', lesson: lesson.id, i: lesson.recall.indexOf(r) }, ask: r.th, spoken, model: spoken ? r.s : r.w, check: (a) => checkRecall(r, a, lesson, { spoken }), hint: (n) => phraseHint(c, t.mode, n),
      head: [h('p', {}, badge(c.intent)), h('p', { class: 'thai-thought' }, '💭 ', r.th)] }; }),
    { need: ctx.step.need, onDone: async (ok, state) => { const pass = ok >= ctx.step.need; await ctx.save({ score: ok, total: state.length, ok: pass }, spoken ? 'speak' : 'write'); if (pass) await sendFrames(lesson, 's'); ctx.result(pass, `ผ่าน ${ok}/${state.length} ข้อ`); } })];
}

/* ───────── ตรวจด้วย Claude ───────── */
async function aiPanel(ctx, row, mode, { auto = false, onChecked } = {}) {
  const out = h('div'); const info = await ai.info(); const focus = await currentFocus(); const writing = row.skill === 'write';
  const run = async () => {
    go.disabled = true; go.textContent = 'กำลังตรวจ…';
    try {
      const raw = await ai.generate('phraseuse', { lesson: ctx.lesson, mode, text: row.text }, {});
      row.check = { ...sanitizePhrase(raw, row.text, ctx.lesson), isMock: !!raw.isMock }; await put('c1log', row);
      if (!raw.isMock) { const kept = await storeErrors(row.check.errors, row.text, row.id, { skill: row.skill }); if (!writing) { row.check.kept = kept; await put('c1log', row); } }
      show(); go.remove(); onChecked?.();
    } catch (e) { toast(e.message, 7000); go.disabled = false; go.textContent = 'ลองตรวจอีกครั้ง'; if (!row.noAi) { row.noAi = true; await put('c1log', row); onChecked?.(); } }
  };
  const show = () => { const c = row.check; fill(out, card('ผลตรวจ', c.isMock && badge('จำลอง'), c.overall && h('p', {}, c.overall),
    c.used.length > 0 && h('ul', { class: 'list' }, c.used.map((u) => h('li', {}, u.ok ? badge('ใช้ถูก', 'good') : badge('ควรแก้', 'warn'), ' ', h('q', { lang: 'en' }, u.quote), u.note && h('div', { class: 'muted' }, u.note)))),
    fixList({ errors: c.errors, text: row.text, focus: focus.ids, onResult: async (i, ok, tries) => { c.errors[i].self = { ok, tries }; await put('c1log', row); } }),
    !writing && keptBox({ errors: c.errors, kept: c.kept, onDrop: async (n) => { await dropError(c.kept[n].id); c.kept[n].dropped = true; await put('c1log', row); } }),
    c.better && h('details', {}, h('summary', {}, c.errors.length ? 'ดูฉบับแก้ทั้งหมด (ลองแก้เองก่อน)' : 'ดูฉบับแก้ทั้งหมด'), h('p', { lang: 'en', class: 'en pre' }, c.better), ctx.v.listen(c.better)))); };
  const go = btn('ตรวจ (AI)', run, 'primary', { 'data-ai': '' });
  if (auto) run();
  return [info.isMock && notice('warn', 'โหมดจำลอง: ผลตรวจไม่ใช่ของจริง'), go, out];
}

/* ───────── 5 ใช้จริง ───────── */
async function stepUse(ctx) {
  const { lesson } = ctx; const t = await modeToggle(refresh); const spoken = t.mode === 's'; const focus = await currentFocus();
  const stage = h('div'); const bank = h('details', { open: true }, h('summary', {}, 'โครงของบทนี้ (เลือกใช้ 2 โครง · แตะเพื่อซ่อนถ้าอยากนึกเอง)'), lesson.cells.map((c) => h('div', {}, h('p', {}, badge(c.intent)), h('ul', { class: 'frames' }, (spoken ? c.s : c.w).map(frameLine)))));
  const meterText = (c) => `${c.words} คำ${spoken ? ` (ต้อง ${USE_WORDS} ขึ้นไป)` : ` (${lesson.use.min}–${lesson.use.max})`} · ใช้โครง ${c.used.length}/${USE_FRAMES}${c.used.length ? ': ' + c.used.join(' · ') : ''}`;
  const submit = async (text, extra) => {
    const c = checkUse(text, lesson, { spoken });
    // ส่งตรวจก่อน แล้วจึงนับว่าผ่าน (AI ใช้ไม่ได้ก็นับว่าทำแล้ว)
    const row = await ctx.save({ text, words: c.words, used: c.used, score: 1, total: 1, ok: true, ...extra }, spoken ? 'speak' : 'write');
    fill(stage, h('blockquote', { lang: 'en', class: 'pre' }, text), await aiPanel(ctx, row, spoken ? 'speak' : 'write', { auto: true, onChecked: () => ctx.result(true, `ใช้ ${c.used.length} โครงใน ${c.words} คำ`) }));
  };
  const need = (c) => (!c.lengthOk ? (spoken ? `พูดให้ได้อย่างน้อย ${USE_WORDS} คำ` : `ความยาวควรอยู่ราว ${lesson.use.min}–${lesson.use.max} คำ`) : `ใช้โครงของบทนี้อย่างน้อย ${USE_FRAMES} โครง`);
  if (!spoken) {
    const ta = h('textarea', { lang: 'en', rows: 6, spellcheck: 'false', placeholder: 'เขียนเป็นภาษาอังกฤษ', 'data-use': '' }); const meter = h('p', { class: 'muted', role: 'status' }); const warn = h('ul', { class: 'flags' }); const msg = h('p', { class: 'error', role: 'alert' });
    const upd = () => { const c = checkUse(ta.value, lesson); msg.textContent = ''; meter.textContent = meterText(c); fill(warn, c.problems.map((p) => h('li', {}, '⚠️ ', en(p.frame), ' — ', p.p))); };
    let self = null; const gate = createSelfCheck({ textarea: ta, focus: focus.ids, onDone: (r) => { self = r; gate.close(); go.hidden = false; go.click(); } });
    const go = btn('ตรวจเองแล้วส่งตรวจ', async () => {
      const c = checkUse(ta.value, lesson); if (!c.ok) { msg.textContent = need(c); return; }
      msg.textContent = ''; if (!self) { go.hidden = true; gate.open(); return; }
      go.disabled = true; await submit(ta.value.trim(), { self });
    }, 'primary', { 'data-send': '' });
    ta.addEventListener('input', upd); upd(); fill(stage, ta, meter, warn, msg, go, gate.el);
  } else {
    const clock = h('span', { class: 'clock' }, `0:${USE_SECONDS}`); const live = h('p', { class: 'live', lang: 'en' }); let talk = null;
    const idle = () => fill(stage, h('div', { class: 'row' }, btn(`🎙️ เริ่มพูด ${USE_SECONDS} วินาที`, start, 'primary', { 'data-start': '' }), !dictationSupported() && h('small', { class: 'muted' }, 'เครื่องนี้ถอดเสียงไม่ได้: พูดออกเสียงจริง แล้วพิมพ์สิ่งที่พูดในขั้นถัดไป')));
    const start = () => {
      ctx.v.stop(); talk = createTalk({ lang: ctx.cfg.speechLang || 'en-GB', seconds: USE_SECONDS, onTick: (l) => { clock.textContent = `0:${String(l).padStart(2, '0')}`; }, onLive: (a, b) => { live.textContent = `${a} ${b}`.trim(); }, onEnd: review });
      onLeave(() => talk?.stop()); live.textContent = ''; fill(stage, h('div', { class: 'row' }, h('strong', {}, 'เหลือ '), clock, btn('⏹ หยุด', () => talk.stop(), '', { 'data-stop': '' })), live); talk.start();
    };
    const review = ({ text, audioUrl }) => {
      const ta = h('textarea', { lang: 'en', rows: 4, spellcheck: 'false', value: text }); const meter = h('p', { class: 'muted', role: 'status' }); const msg = h('p', { class: 'error', role: 'alert' });
      const upd = () => { msg.textContent = ''; meter.textContent = meterText(checkUse(ta.value, lesson, { spoken })); }; ta.addEventListener('input', upd); upd();
      fill(stage, audioUrl && h('audio', { controls: true, src: audioUrl, style: 'width:100%' }), h('p', { class: 'muted' }, 'แก้เฉพาะคำที่เครื่องฟังผิด อย่าแก้สิ่งที่พูดผิดจริง'), ta, meter, msg,
        h('div', { class: 'row' }, btn('ยืนยันและส่งตรวจ', async () => { const c = checkUse(ta.value, lesson, { spoken }); if (!c.ok) { msg.textContent = need(c); return; } await submit(ta.value.trim(), { asr: text || undefined }); }, 'primary', { 'data-send': '' }), btn('พูดใหม่', idle)));
    };
    idle();
  }
  return [t.el, card('โจทย์', h('p', {}, lesson.use.th), h('p', { lang: 'en', class: 'en orig' }, lesson.use.en), h('p', { class: 'muted' }, `ใช้โครงของบทนี้ ${USE_FRAMES} โครงก็พอ ใส่มากไปจะฟังฝืน`), bank, h('div', { class: 'talk' }, stage))];
}
