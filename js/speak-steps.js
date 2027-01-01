// ขั้นย่อย 1–5 ของบทเรียนพูด (v19): ทีละข้อ ทีละหน้าจอ ตรวจในเครื่องทั้งหมด ไม่ใช้เครดิต AI
// ขั้น 3–5 เครื่องตรวจแค่ "ใช้วลี/ยาวพอ" จึงไม่ขึ้นว่า "ถูก" (v29) · ไวยากรณ์ให้ Claude ตรวจรวมท้ายขั้น 1 คำขอ
import { h, card, btn, badge, toast, fill, uid } from './ui.js';
import { put } from './db.js';
import { SHORT_WORDS, OWN_WORDS, BUILD_WORDS } from './data/lessons-speak.js';
import { checkOwn, chunksUsed, repeatAllowed, wordCount } from './lessons-engine.js';
import { scoreAttempt } from './drill-engine.js';
import { localTips, tipText } from './pron-engine.js';
import { parseSyllables } from './stress.js';
import { stressed, stressedWord, stressLegend } from './stress-ui.js';
import { sayBox } from './listen.js';
import { RATE_SLOW } from './tts.js';
import { checkPanel, NOT_CHECKED, notCheckedNote } from './sentence-ui.js';

/** ctx: { lesson, rows, v, cfg, names, accent, onSaved(), onLeave(fn), touched(), sendChunk(c, b), warmup } */
async function save(ctx, row) {
  const r = { id: uid(), kind: 'lesson', track: 'speak', lessonId: ctx.lesson.id, ...row, createdAt: new Date().toISOString() };
  try { await put('c1log', r); } catch (e) { toast('บันทึกผลไม่สำเร็จ: ' + e.message, 6000); }
  ctx.rows.push(r);
  ctx.onSaved();
}
const rowsOf = (ctx, step) => ctx.rows.filter((r) => r.lessonId === ctx.lesson.id && r.step === step && r.ok);
const lastRow = (ctx, step, item) => rowsOf(ctx, step).filter((r) => r.item === item).pop() || null;
const lastText = (ctx, step, item) => lastRow(ctx, step, item)?.text || '';
/** ประโยคล่าสุดของแต่ละข้อ และฉบับที่ใช้พูดซ้ำได้ (ตรวจแล้วต้องแก้ = ใช้ฉบับแก้) */
const lastRows = (ctx, step, n) => Array.from({ length: n }, (_, i) => lastRow(ctx, step, i)).filter((r) => r?.text);
const safeText = (r) => (r?.g && !r.g.ok ? r.g.fixed : r?.text) || '';
/** กล่องตรวจไวยากรณ์ท้ายขั้น (วาดใหม่ทุกครั้งที่มีประโยคใหม่) */
function grammarCard(ctx, step, n, note, onDone) { const p = checkPanel({ rows: () => lastRows(ctx, step, n), v: ctx.v, note, onDone }); return { card: h('section', { class: 'card', 'data-grammar': step }, p.el), draw: p.draw }; }

/** ทำทีละข้อ: แถบเลขข้อด้านบน (กดกระโดดได้) + เนื้อข้อเดียว */
function pager(ctx, step, n, renderItem, noun = 'ข้อ') {
  const nav = h('ol', { class: 'pips' });
  const body = h('div', { class: 'pager-item' });
  const isDone = (i) => rowsOf(ctx, step).some((r) => r.item === i);
  let at = Array.from({ length: n }, (_, i) => i).find((i) => !isDone(i)) ?? 0;
  let box = null;
  ctx.onLeave(() => box?.stop?.());
  const drawNav = () => fill(nav, Array.from({ length: n }, (_, i) => h('li', {},
    h('button', { type: 'button', class: 'pip' + (isDone(i) ? ' done' : ''), 'aria-current': i === at ? 'step' : null, 'aria-label': `${noun}ที่ ${i + 1}${isDone(i) ? ' ผ่านแล้ว' : ''}`, onclick: () => go(i) }, isDone(i) ? '✓' : String(i + 1)))));
  function go(i) {
    box?.stop?.(); at = i; drawNav();
    const out = h('div', { role: 'status', class: 'item-out' });
    const nextBtn = () => (at < n - 1 ? btn(`${noun}ถัดไป →`, () => go(at + 1), 'primary', { 'data-next-item': '' }) : null);
    const r = renderItem(i, { out, nextBtn, refresh: drawNav, done: isDone(i) });
    box = r.box || null;
    fill(body, r.el, out);
    if (isDone(i) && !out.childNodes.length) fill(out, h('p', {}, badge('ทำแล้ว', 'good'), ' พูดซ้ำได้ถ้าอยากฝึกเพิ่ม'), nextBtn());
  }
  go(at);
  return h('div', {}, nav, body);
}

/* ───────── ขั้น 1: ฟังตัวอย่าง + พยางค์เน้น ───────── */
export function stepWords(ctx) {
  const { lesson, v, accent } = ctx;
  const words = lesson.words.map(([spec, th]) => ({ spec, th, ...parseSyllables(spec) }));
  const list = h('ul', { class: 'list word-list' }, words.map((w) => h('li', { 'data-w': w.word },
    h('span', { class: 'big-word' }, stressedWord(w.spec)), ' — ', w.th, ' ', v.listen(w.word))));
  const area = h('div');
  const intro = () => fill(area, stressLegend(),
    h('p', {}, 'ฟังแต่ละคำแล้วพูดตามออกเสียง ให้พยางค์ที่ขีดเส้นใต้ ', h('strong', {}, 'ดังกว่าและยาวกว่า'), ' พยางค์อื่นชัดเจน'),
    list, btn('พร้อมแล้ว ทดสอบโดยซ่อนเส้นใต้', quiz, 'primary', { 'data-quiz': '' }));
  function quiz() {
    ctx.touched();
    const queue = [...words].sort(() => Math.random() - 0.5);
    const total = queue.length; const missed = new Set(); let right = 0;
    const ask = () => {
      const w = queue[0];
      if (!w) { finish(); return; }
      const out = h('div', { role: 'status', class: 'item-out' });
      const bs = w.syl.map((x, i) => h('button', { type: 'button', class: 'syl', lang: 'en', 'data-syl': String(i), onclick: () => pick(i) }, x));
      const pick = (i) => {
        const ok = i === w.at;
        bs.forEach((b, k) => { b.disabled = true; if (k === w.at) b.classList.add('ok'); else if (k === i) b.classList.add('no'); });
        queue.shift();
        if (ok) { if (!missed.has(w.word)) right += 1; } else { missed.add(w.word); queue.push(w); }
        v.say(w.word, RATE_SLOW);
        fill(out, h('p', {}, ok ? badge('ถูก', 'good') : badge('ยังไม่ใช่', 'bad'), ' ', stressedWord(w.spec), ` — ${w.th}`, ok ? '' : ' · จะถามคำนี้อีกครั้งท้ายรอบ'),
          h('p', { class: 'muted' }, 'พูดตามเสียงที่ได้ยิน 1 ครั้ง แล้วไปต่อ'), btn('ต่อไป →', ask, 'primary', { 'data-next-word': '' }));
      };
      fill(area, h('p', { class: 'muted' }, `ถูกตั้งแต่ครั้งแรก ${right}/${total} · เหลือ ${queue.length} คำ`), h('p', {}, 'แตะพยางค์ที่ต้องเน้น'),
        h('div', { class: 'syls', role: 'group', 'aria-label': w.word }, bs), out);
    };
    const finish = async () => {
      fill(area, h('p', { class: 'score' }, `ถูกตั้งแต่ครั้งแรก ${right}/${total} คำ`),
        missed.size > 0 && h('div', {}, h('p', {}, 'คำที่ควรฟังและพูดซ้ำ:'), h('ul', { class: 'list' }, words.filter((w) => missed.has(w.word)).map((w) => h('li', {}, stressedWord(w.spec), ' ', v.listen(w.word))))),
        h('div', { class: 'row' }, btn('ดูคำทั้งหมดอีกครั้ง', intro, 'small'), btn('ทดสอบใหม่', quiz, 'small', { 'data-quiz': '' })));
      await save(ctx, { step: 'words', score: right, total });
    };
    ask();
  }
  intro();
  return [
    ctx.warmup,
    card('ฟังตัวอย่างคำตอบของบทนี้ก่อน', h('p', {}, h('small', { class: 'muted' }, 'คำถาม: '), h('span', { lang: 'en' }, lesson.model.q)),
      h('div', { class: 'row' }, btn('▶ ฟังตัวอย่าง', () => v.say(lesson.model.text), '', { 'data-model': '' }), btn('🐢 ช้า', () => v.say(lesson.model.text, RATE_SLOW))),
      h('details', {}, h('summary', {}, 'ดูสคริปต์'), stressed(lesson.model.text, { accent, tag: 'p', class: 'en model-text' }), h('p', { class: 'muted' }, `ท้ายบทคุณครูจะตอบคำถามนี้ด้วยเรื่องของตัวเอง · ${wordCount(lesson.model.text)} คำ`))),
    card('คำสำคัญ 8 คำ: เน้นพยางค์ไหน', area),
  ];
}

/* ───────── ขั้น 2: พูดตามวลี ───────── */
export function stepRepeat(ctx) {
  const { lesson, v, accent, cfg, names } = ctx;
  return [card(null, stressLegend(), pager(ctx, 'repeat', lesson.chunks.length, (i, { out, nextBtn, refresh }) => {
    const c = lesson.chunks[i]; let tries = 0;
    const box = sayBox({ lang: cfg.speechLang || 'en-GB', label: '🎙️ พูดตามประโยคนี้', beforeListen: () => v.stop(), onText: async (text, { typed }) => {
      ctx.touched(); tries += 1;
      const sc = scoreAttempt(c.example, text, { names });
      const ok = sc.total > 0 && sc.errors <= repeatAllowed(sc.total);
      if (ok) { await save(ctx, { step: 'repeat', item: i, ok: true, tries, ...(typed ? { typed: true } : {}) }); refresh(); }
      const wrong = [...sc.pairs.map((p) => ({ w: p.target, heard: p.heard })), ...sc.missed.map((w) => ({ w, heard: '' }))].slice(0, 4);
      const tip = wrong.map((x) => ({ w: x.w, t: localTips(x.w).find((t) => t.id !== 'stress') })).find((x) => x.t);
      fill(out, h('p', {}, ok ? badge('ผ่าน', 'good') : badge('ลองอีกครั้ง', 'warn'), ' ระบบได้ยิน: ', h('span', { lang: 'en' }, text)),
        wrong.length > 0 && h('ul', { class: 'chips' }, wrong.map((x) => h('li', {}, h('span', { class: 'chip bad' }, stressed(x.w, { accent })), x.heard ? ' ได้ยินเป็น ' : ' ไม่ได้ยิน', x.heard && h('strong', { lang: 'en' }, x.heard), ' ', v.listen(x.w)))),
        tip && h('p', { class: 'muted' }, h('strong', { lang: 'en' }, tip.w), ` · ${tipText(tip.t).label}: ${tipText(tip.t).how}`),
        !ok && tries >= 3 && h('p', { class: 'muted' }, 'ลองหลายครั้งแล้วยังไม่ผ่าน อาจเป็นที่เครื่องฟังพลาดเอง ข้ามไปข้ออื่นก่อนได้ ขั้นนี้ต้องการแค่ 5 จาก 7 ประโยค'),
        (ok || tries >= 3) && nextBtn());
    } });
    const vault = btn('ส่งวลีเข้าคลัง', () => ctx.sendChunk(c, vault), 'small');
    return { box, el: h('div', { 'data-chunk': c.en },
      h('p', {}, h('strong', { lang: 'en', class: 'en' }, c.en), ' — ', c.th),
      h('p', { class: 'say-line' }, stressed(c.example, { accent, class: 'en' })), h('div', { class: 'row' }, v.listen(c.example, '🔊 ฟัง'), vault), box.el) };
  }, 'ประโยค'))];
}

/* ───────── ขั้น 3: ประโยคของฉัน ───────── */
export function stepOwn(ctx) {
  const { lesson, v, accent, cfg } = ctx; const g = grammarCard(ctx, 'own', lesson.chunks.length, 'ตรวจก่อนจำไปใช้ ประโยคที่ยังไม่ได้ตรวจอาจผิดอยู่');
  return [card(null, h('p', { class: 'muted' }, 'พูด 1 ประโยคที่เป็นเรื่องจริงของคุณครู โดยขึ้นต้นหรือใส่วลีนี้ เครื่องดูแค่ว่าใช้วลีและยาวพอ ไวยากรณ์ตรวจท้ายหน้านี้'),
    pager(ctx, 'own', lesson.chunks.length, (i, { out, nextBtn, refresh }) => {
      const c = lesson.chunks[i]; let tries = 0;
      const box = sayBox({ lang: cfg.speechLang || 'en-GB', label: '🎙️ พูดประโยคของฉัน', silenceMs: 2800, beforeListen: () => v.stop(), onText: async (text) => {
        ctx.touched(); tries += 1;
        const r = checkOwn(text, c, OWN_WORDS);
        if (r.ok) { await save(ctx, { step: 'own', item: i, ok: true, tries, text }); refresh(); g.draw(); }
        fill(out, h('p', {}, r.ok ? [badge(NOT_CHECKED, 'good'), notCheckedNote()] : badge('ลองอีกครั้ง', 'warn'), ' ', stressed(text, { accent })),
          !r.has && h('p', {}, 'ยังไม่ได้ยินวลี ', h('strong', { lang: 'en' }, c.en), ' ในประโยค'),
          r.has && r.words < OWN_WORDS && h('p', {}, `สั้นไป (${r.words} คำ) เติมรายละเอียดอีกนิด`),
          r.same && h('p', {}, 'เหมือนประโยคตัวอย่าง ลองเปลี่ยนเป็นเรื่องของคุณครูเอง'),
          r.ok ? nextBtn() : tries >= 3 && nextBtn());
      } });
      const old = lastText(ctx, 'own', i);
      return { box, el: h('div', { 'data-own': c.en }, h('p', {}, c.th), h('p', { class: 'say-line' }, h('strong', { lang: 'en', class: 'en' }, c.en)),
        h('details', {}, h('summary', {}, 'ดูตัวอย่าง'), h('p', {}, stressed(c.example, { accent }), ' ', v.listen(c.example))),
        old && h('p', { class: 'muted' }, 'ครั้งก่อนพูดว่า: ', h('span', { lang: 'en' }, old)), box.el) };
    }, 'วลี')), g.card];
}

/* ───────── ขั้น 4: ตอบสั้น ───────── */
const chunkBank = (lesson) => h('details', {}, h('summary', {}, 'ดูวลีของบทนี้'), h('ul', { class: 'chips bank' }, lesson.chunks.map((c) => h('li', { class: 'chip', lang: 'en', title: c.th }, c.en))));
export function stepShort(ctx) {
  const { lesson, v, accent, cfg } = ctx; const g = grammarCard(ctx, 'short', lesson.short.length, 'ตรวจก่อนต่อเป็นคำตอบเต็มในขั้นที่ 5');
  return [card(null, h('p', { class: 'muted' }, `ฟังคำถาม แล้วตอบ 1–2 ประโยค อย่างน้อย ${SHORT_WORDS} คำ ใช้วลีของบทอย่างน้อย 1 วลี`),
    pager(ctx, 'short', lesson.short.length, (i, { out, nextBtn, refresh }) => {
      const q = lesson.short[i]; let tries = 0;
      const box = sayBox({ lang: cfg.speechLang || 'en-GB', label: '🎙️ ตอบคำถามนี้', silenceMs: 3500, beforeListen: () => v.stop(), onText: async (text) => {
        ctx.touched(); tries += 1;
        const n = wordCount(text); const used = chunksUsed(text, lesson.chunks); const ok = n >= SHORT_WORDS && used.length > 0;
        if (ok) { await save(ctx, { step: 'short', item: i, ok: true, tries, text, words: n, chunks: used }); refresh(); g.draw(); }
        fill(out, h('p', {}, ok ? badge(NOT_CHECKED, 'good') : badge('ลองอีกครั้ง', 'warn'), ` ${n} คำ · วลีของบท ${used.length}`, ok && notCheckedNote()), h('p', { class: 'said' }, stressed(text, { accent })),
          n < SHORT_WORDS && h('p', {}, 'ขยายต่ออีกประโยค เช่น บอกเหตุผล (because …) หรือยกตัวอย่าง'), !used.length && h('p', {}, 'ลองขึ้นต้นด้วย ', h('strong', { lang: 'en' }, q.start)),
          (ok || tries >= 3) && nextBtn());
      } });
      return { box, el: h('div', { 'data-short': String(i) }, h('p', { class: 'say-line' }, h('strong', { lang: 'en', class: 'en' }, q.q), ' ', v.listen(q.q)),
        h('p', {}, 'แนวตอบ: ', q.th), h('p', {}, 'ขึ้นต้นด้วย ', h('strong', { lang: 'en' }, q.start)), chunkBank(lesson), box.el) };
    }, 'คำถาม')), g.card];
}

/* ───────── ขั้น 5: ต่อเป็นคำตอบเต็ม ───────── */
export function stepBuild(ctx) {
  const { lesson, v, accent, cfg } = ctx;
  const whole = h('div'); const g = grammarCard(ctx, 'build', lesson.build.length, 'ตรวจก่อนพูดทั้งคำตอบซ้ำ ๆ จะได้ไม่จำแบบที่ผิด', () => drawWhole());
  const drawWhole = () => {
    const rows = lesson.build.map((_, i) => lastRow(ctx, 'build', i)); const parts = rows.map(safeText); const checked = rows.every((x) => x?.g);
    if (parts.some((p) => !p)) { fill(whole); return; }
    const text = parts.map((p) => p.charAt(0).toUpperCase() + p.slice(1).replace(/[.!?]?$/, '.')).join(' ');
    fill(whole, card('คำตอบเต็มของคุณครู', h('p', { class: 'muted' }, `${wordCount(text)} คำ · `, checked ? 'ตรวจไวยากรณ์แล้ว พูดทั้งหมดนี้รวดเดียว 1–2 รอบโดยมองให้น้อยที่สุด แล้วไปขั้นที่ 6' : h('strong', { 'data-unchecked': '' }, 'ยังไม่ได้ตรวจไวยากรณ์ กดตรวจด้านบนก่อนพูดซ้ำ')),
      stressed(text, { accent, tag: 'p', class: 'en said' }), v.listen(text, '🔊 ฟัง')));
  };
  drawWhole();
  return [card(null, h('p', { class: 'say-line' }, h('strong', { lang: 'en', class: 'en' }, lesson.model.q), ' ', v.listen(lesson.model.q)),
    h('p', { class: 'muted' }, `ตอบคำถามเดียวนี้ทีละส่วน ส่วนละอย่างน้อย ${BUILD_WORDS} คำ แล้วแอปจะต่อให้เป็นคำตอบเต็ม`),
    pager(ctx, 'build', lesson.build.length, (i, { out, nextBtn, refresh }) => {
      const [what, start] = lesson.build[i];
      const box = sayBox({ lang: cfg.speechLang || 'en-GB', label: '🎙️ พูดส่วนนี้', silenceMs: 3500, beforeListen: () => v.stop(), onText: async (text) => {
        ctx.touched();
        const n = wordCount(text); const ok = n >= BUILD_WORDS;
        if (ok) { await save(ctx, { step: 'build', item: i, ok: true, text, words: n }); refresh(); drawWhole(); g.draw(); }
        fill(out, h('p', {}, ok ? [badge('ยาวพอแล้ว', 'good'), notCheckedNote()] : badge('สั้นไป', 'warn'), ` ${n} คำ`), h('p', { class: 'said' }, stressed(text, { accent })), ok && nextBtn());
      } });
      const old = lastText(ctx, 'build', i);
      return { box, el: h('div', { 'data-build': String(i) }, h('p', {}, h('strong', {}, `ส่วนที่ ${i + 1}: ${what}`)), h('p', {}, 'ขึ้นต้นด้วย ', h('strong', { lang: 'en' }, start)),
        old && h('p', { class: 'muted' }, 'ที่พูดไว้: ', h('span', { lang: 'en' }, old)), chunkBank(lesson), box.el) };
    }, 'ส่วน')), g.card, whole];
}

/** คำตอบที่ต่อไว้ในขั้น 5 (ใช้เป็นตัวช่วยในขั้น 6) */
export const builtAnswer = (ctx) => ctx.lesson.build.map((_, i) => safeText(lastRow(ctx, 'build', i))).filter(Boolean).join(' ');
export const STEP_VIEW = { words: stepWords, repeat: stepRepeat, own: stepOwn, short: stepShort, build: stepBuild };

