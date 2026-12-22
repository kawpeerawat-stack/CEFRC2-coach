// บทเรียน (v17) — ไต่ระดับทีละบท สองสาย
//  สายเขียน: รูปแบบ → คำใหม่ → ฝึกแบบเห็นคลังคำ → ฝึกแบบซ่อนคลังคำ (ใบ้ทีละขั้น) → เขียนจริง → ทบทวน (ตรวจข้อฝึกในเครื่อง ไม่ใช้เครดิต)
//  สายพูด: ฟังตัวอย่าง → วลีของบท → พูด 30 วินาที → Claude แก้แบบบันได ถูกต้อง → เป็นธรรมชาติ → C1 → พูดฉบับ C1 จากความจำ → ฝึกพูดจนผ่าน
// บันทึกใน store c1log (kind: 'lesson') จึงซิงก์และสำรองพร้อมข้อมูลเดิม ไม่ต้องเปลี่ยนฐานข้อมูล
import { h, card, btn, link, badge, notice, toast, uid, add, fill, field } from '../ui.js';
import { getAll, put, getSetting } from '../db.js';
import { loadConfig } from '../config.js';
import { ai } from '../ai/index.js';
import { logSession } from '../sessions.js';
import { addCard } from '../vault-api.js';
import { addDrills } from '../drill-api.js';
import { loadNames } from '../names-api.js';
import { scoreAttempt } from '../drill-engine.js';
import { createSpeaker, RATE_SLOW } from '../tts.js';
import { createDictation, dictationSupported } from '../dictation.js';
import { createTalk } from '../talk.js';
import { WRITE_LESSONS, WRITE_PLAN, findWriteLesson } from '../data/lessons-write.js';
import { SPEAK_LESSONS, SPEAK_PLAN, findSpeakLesson, SPEAK_SECONDS, PASS_WORDS, PASS_CHUNKS, PASS_TALKS } from '../data/lessons-speak.js';
import { SPOKEN_MOVES, findSpoken } from '../data/c1speak.js';
import { findMove } from '../data/c1moves.js';
import {
  checkWrite, checkTask, letterHint, wordCount, usedForm, chunksUsed, talksPassed, lessonStatus, nextLesson, STATUS_TH, WRITE_PASS,
  sanitizeLessonSpeak, sanitizeLessonWrite,
} from '../lessons-engine.js';

export const title = 'บทเรียน';
const BASE = '/lessons';
const SPEAK_OPTS = { minWords: PASS_WORDS, minChunks: PASS_CHUNKS, needTalks: PASS_TALKS };
const STATUS_TONE = { new: '', started: 'warn', done: 'good' };
const loadRows = async () => (await getAll('c1log')).filter((r) => r.kind === 'lesson').sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
const statusOf = (l, rows, track) => lessonStatus(l, rows, track, SPEAK_OPTS);

let cleanups = [];
const onLeave = (fn) => cleanups.push(fn);

export async function render(root, params) {
  cleanups = [];
  if (params.track === 'w' && params.id) await writeLesson(root, findWriteLesson(params.id));
  else if (params.track === 's' && params.id) await speakLesson(root, findSpeakLesson(params.id));
  else if (params.track) root.append(h('h1', {}, 'ไม่พบบทนี้'), link('← บทเรียน', '#' + BASE));
  else await home(root);
  return () => { cleanups.forEach((f) => { try { f(); } catch { /* ignore */ } }); cleanups = []; };
}

/* ---------- เสียงอ่าน ---------- */
async function voice() {
  const speaker = createSpeaker();
  const accent = await getSetting('pronAccent', 'en-GB');
  const voiceName = (await getSetting('pronVoices', {}))[accent] || '';
  onLeave(() => speaker.stop());
  const say = (text, rate) => (speaker.supported ? speaker.say(text, { accent, voiceName, ...(rate ? { rate } : {}) }) : toast('เครื่องนี้ไม่มีเสียงอ่าน'));
  return {
    say,
    listen: (text, label = '🔊') => h('span', { class: 'row listen' },
      btn(label, () => say(text), 'small', { 'data-listen': '', 'aria-label': `ฟัง: ${text}` }),
      btn('🐢', () => say(text, RATE_SLOW), 'small', { 'data-slow': '', 'aria-label': `ฟังช้า: ${text}` })),
  };
}

/* ================= หน้าแรก ================= */
function lessonList(plan, lessons, rows, track) {
  return h('ol', { class: 'lesson-list' }, plan.map((t, i) => {
    const l = lessons.find((x) => x.no === i + 1);
    if (!l) return h('li', { class: 'lesson-soon muted' }, h('span', {}, t), ' ', badge('กำลังจัดทำ'));
    const st = statusOf(l, rows, track);
    return h('li', { 'data-lesson': l.id, 'data-status': st },
      h('a', { href: `#${BASE}/${track === 'write' ? 'w' : 's'}/${l.id}` }, l.title), ' ', badge(STATUS_TH[st], STATUS_TONE[st]));
  }));
}

async function home(root) {
  const rows = await loadRows();
  const nw = nextLesson(WRITE_LESSONS, rows, 'write');
  const ns = nextLesson(SPEAK_LESSONS, rows, 'speak', SPEAK_OPTS);
  const doneW = WRITE_LESSONS.filter((l) => statusOf(l, rows, 'write') === 'done').length;
  const doneS = SPEAK_LESSONS.filter((l) => statusOf(l, rows, 'speak') === 'done').length;
  add(root,
    h('h1', {}, 'บทเรียน'),
    notice('', 'ไต่ทีละบท: รับคำและวลีเข้าก่อน แล้วค่อยฝึกใช้ · ตัวอย่างกับข้อฝึกในบทเดียวกันใช้คำชุดเดียวกันเสมอ · ตัวช่วยลดลงทีละขั้นจนเขียน/พูดได้เอง · แนะนำวันละ 1 บทต่อสาย'),
    card('สายเขียน — คำศัพท์ C1 ทีละชุด',
      h('p', { class: 'muted' }, `ผ่านแล้ว ${doneW}/${WRITE_LESSONS.length} บทที่เปิดแล้ว · ข้อฝึกตรวจในเครื่อง ไม่ใช้เครดิต`),
      nw && h('p', {}, link(`เรียนต่อ: บท ${nw.no} ${nw.title}`, `#${BASE}/w/${nw.id}`, 'btn primary')),
      lessonList(WRITE_PLAN, WRITE_LESSONS, rows, 'write')),
    card('สายพูด — พูด 30 วินาที แล้วยกระดับเป็น C1',
      h('p', { class: 'muted' }, `ผ่านแล้ว ${doneS}/${SPEAK_LESSONS.length} บทที่เปิดแล้ว · ผ่านบทเมื่อพูดได้ราว ${PASS_WORDS} คำขึ้นไปและใช้วลีของบท ${PASS_CHUNKS} วลี ใน ${PASS_TALKS} จาก 3 หัวข้อ`),
      ns && h('p', {}, link(`เรียนต่อ: บท ${ns.no} ${ns.title}`, `#${BASE}/s/${ns.id}`, 'btn primary')),
      lessonList(SPEAK_PLAN, SPEAK_LESSONS, rows, 'speak')));
}

/* ================= บทเขียน ================= */
async function writeLesson(root, lesson) {
  if (!lesson) { root.append(h('h1', {}, 'ไม่พบบทนี้'), link('← บทเรียน', '#' + BASE)); return; }
  const v = await voice();
  const rows = await loadRows();
  const t0 = Date.now();
  const st = statusOf(lesson, rows, 'write');
  const next = WRITE_LESSONS.find((l) => l.no === lesson.no + 1);
  const move = findMove(lesson.move);
  const sendWord = async (w, b) => {
    const { duplicate } = await addCard({ chunk: w.c1, cue: `${w.th} (แทน ${w.plain})`, example: w.example, level: w.lv, source: `lesson:${lesson.id}` });
    if (b) { b.disabled = true; b.textContent = duplicate ? 'มีอยู่แล้ว' : 'ส่งแล้ว'; }
    return !duplicate;
  };
  const wordRows = lesson.words.map((w) => {
    const b = btn('ส่งเข้าคลัง', () => sendWord(w, b), 'small');
    return { w, b, el: h('li', { class: 'lw', 'data-word': w.c1 },
      h('div', {}, h('strong', { lang: 'en', class: 'en' }, w.c1), ' ', h('small', { class: 'muted' }, `${w.pos} · ${w.lv}`), ' — ', w.th),
      h('div', { class: 'muted' }, 'แทน: ', h('span', { lang: 'en' }, w.plain)),
      h('div', {}, h('span', { lang: 'en' }, w.example), ' ', v.listen(w.example)),
      w.partners?.length && h('div', {}, h('small', { class: 'muted' }, 'มักใช้คู่กับ: '), h('small', { lang: 'en' }, w.partners.join(' · '))),
      b) };
  });
  const allBtn = btn('ส่งทุกคำเข้าคลัง', async () => {
    allBtn.disabled = true; let n = 0;
    for (const r of wordRows) if (!r.b.disabled && await sendWord(r.w, r.b)) n += 1;
    toast(`ส่งเข้าคลัง ${n} คำ`);
  });
  const bank = h('ul', { class: 'chips bank' }, lesson.words.map((w) => h('li', { class: 'chip', lang: 'en', title: w.th }, w.c1)));

  add(root,
    h('p', {}, link('← บทเรียน', '#' + BASE)),
    h('h1', {}, `บทเขียน ${lesson.no}: ${lesson.title}`),
    h('p', {}, badge(STATUS_TH[st], STATUS_TONE[st]), ' ', lesson.goal),
    reviewWrite(WRITE_LESSONS.find((l) => l.no === lesson.no - 1)),
    card('ขั้นที่ 1 · รูปแบบ',
      h('p', { class: 'formula', lang: 'en' }, lesson.pattern.formula),
      h('p', {}, lesson.pattern.th),
      h('ol', { class: 'models' }, lesson.models.map((m) => h('li', {},
        h('div', {}, h('small', { class: 'muted' }, 'แบบง่าย  '), h('del', { lang: 'en' }, m.plain)),
        h('div', {}, h('small', { class: 'muted' }, 'C1  '), h('ins', { lang: 'en' }, m.c1), ' ', v.listen(m.c1)))))),
    card('ขั้นที่ 2 · คำใหม่ของบทนี้',
      h('p', { class: 'muted' }, 'อ่านความหมายและประโยคตัวอย่าง กดฟัง แล้วส่งเข้าคลังเพื่อทบทวนวันหลัง (ระดับคำเป็นค่าประมาณ)'),
      h('ul', { class: 'list' }, wordRows.map((r) => r.el)), allBtn),
    practiceStep(lesson, 'guided', { bank, t0 }),
    practiceStep(lesson, 'hidden', { t0 }),
    await taskStep(lesson),
    card('ขั้นที่ 6 · ทบทวนและไปต่อ',
      h('ul', {},
        h('li', {}, 'คำที่ส่งเข้าคลังจะถูกนัดทบทวนที่หน้า ', link('คลัง', '#/vault')),
        move && h('li', {}, 'ใช้คำชุดนี้กับเรื่องใหม่ได้ที่ ', link(`กลวิธี "${move.th}"`, `#/c1/move/${move.id}`)),
        h('li', {}, `ผ่านบทเมื่อขั้นที่ 4 ถูก ${WRITE_PASS} ข้อขึ้นไป (ดูเฉลยไม่นับ ใช้คำใบ้ได้)`)),
      next ? link(`ไปบทที่ ${next.no}: ${next.title}`, `#${BASE}/w/${next.id}`, 'btn') : link('กลับหน้าบทเรียน', '#' + BASE, 'btn')));
}

/** อุ่นเครื่อง 1–2 นาที: ทวนคำของบทที่แล้ว (เห็นความหมายไทย → พิมพ์คำ C1) ไม่บันทึกคะแนน */
function reviewWrite(prev) {
  if (!prev) return null;
  const pick = [...prev.words].sort(() => Math.random() - 0.5).slice(0, 4);
  return card(`อุ่นเครื่อง · ทวนคำบทที่ ${prev.no} (1–2 นาที)`,
    h('p', { class: 'muted' }, 'เห็นความหมาย → พิมพ์คำ C1 ที่เรียนไปแล้ว (ไม่นับคะแนน)'),
    h('ol', { class: 'review' }, pick.map((w) => {
      const inp = h('input', { type: 'text', lang: 'en', autocapitalize: 'off', spellcheck: 'false', 'aria-label': `คำที่แปลว่า ${w.th}` });
      const res = h('span', { role: 'status' });
      const go = btn('ตรวจ', () => {
        const ok = !!usedForm(inp.value, w.c1);
        fill(res, ok ? badge('ถูก', 'good') : badge('คำตอบ'), ' ', h('strong', { lang: 'en' }, w.c1));
        inp.readOnly = true; go.disabled = true;
      }, 'small', { 'data-review': '' });
      return h('li', { 'data-review-word': w.c1 }, h('div', {}, w.th, h('small', { class: 'muted' }, ` (แทน ${w.plain})`)), h('div', { class: 'row' }, inp, go, res));
    })));
}

/** ขั้นฝึก 3 (เห็นคลังคำ) / 4 (ซ่อนคลังคำ + ใบ้ทีละขั้น) — ตรวจในเครื่อง */
function practiceStep(lesson, step, { bank, t0 }) {
  const hidden = step === 'hidden';
  const items = lesson[step];
  const state = items.map(() => ({ done: false, ok: false, revealed: false, hints: 0, answer: '' }));
  const score = h('p', { class: 'score', role: 'status' });
  const out = h('div');
  const update = () => {
    const done = state.filter((s) => s.done).length; const ok = state.filter((s) => s.ok).length;
    score.textContent = `ทำแล้ว ${done}/${items.length} · ผ่าน ${ok}`;
    if (done === items.length && !out.dataset.saved) finishStep(ok);
  };
  async function finishStep(ok) {
    out.dataset.saved = '1';
    await put('c1log', { id: uid(), kind: 'lesson', track: 'write', lessonId: lesson.id, step, score: ok, total: items.length,
      items: items.map((it, i) => ({ prompt: it.prompt, answer: state[i].answer, ok: state[i].ok })), createdAt: new Date().toISOString() });
    await logSession({ minutes: Math.min(30, (Date.now() - t0) / 60000), skill: 'writing', module: 'lessons', kind: 'loop', note: `บทเขียน ${lesson.no} ${step}` });
    const pass = hidden && ok >= WRITE_PASS;
    fill(out, hidden
      ? notice(pass ? 'good' : 'warn', pass ? `ผ่านบทนี้แล้ว (${ok}/${items.length}) 🎉 ` : `ได้ ${ok}/${items.length} — ต้อง ${WRITE_PASS} ข้อขึ้นไป ทบทวนคำในขั้นที่ 2 แล้วลองใหม่ `,
        btn('ฝึกขั้นนี้ใหม่', () => location.reload(), 'small'))
      : notice('good', `ทำครบแล้ว ผ่าน ${ok}/${items.length} — ไปขั้นที่ 4 ฝึกแบบซ่อนคลังคำ`));
  }
  const list = h('ol', { class: 'practice' }, items.map((it, i) => {
    const s = state[i];
    const w = lesson.words.find((x) => x.c1 === it.word);
    const ta = h('textarea', { lang: 'en', rows: 2, spellcheck: 'false', autocapitalize: 'sentences', placeholder: 'เขียนประโยคนี้ใหม่ด้วยคำจากบทนี้' });
    const fb = h('div', { class: 'fb', role: 'status' });
    const hintBox = h('div', { class: 'hint' });
    const model = () => h('p', {}, h('small', { class: 'muted' }, 'ฉบับตัวอย่าง: '), h('ins', { lang: 'en' }, it.model));
    const lock = () => { ta.readOnly = true; check.disabled = true; hintBtn && (hintBtn.disabled = true); reveal.disabled = true; };
    const check = btn('ตรวจ', () => {
      const r = checkWrite(it, ta.value, lesson);
      s.answer = ta.value.trim();
      if (r.ok) {
        s.ok = true; s.done = true; lock();
        fill(fb, badge('ผ่าน', 'good'), ` ใช้ "${r.used}" `, model());
        update();
      } else {
        fill(fb, badge('ยังไม่ผ่าน'), h('ul', {}, r.msgs.map((m) => h('li', {}, m))), h('small', { class: 'muted' }, 'แก้แล้วกดตรวจอีกครั้ง'));
      }
    }, 'primary small', { 'data-check': '' });
    const hintBtn = hidden ? btn('ขอใบ้', () => {
      s.hints = Math.min(2, s.hints + 1);
      fill(hintBox, h('p', {}, '💡 ความหมาย: ', w.th, h('small', { class: 'muted' }, ` (แทน ${w.plain})`)),
        s.hints >= 2 && h('p', { lang: 'en', class: 'letters' }, '💡 ', letterHint(w.c1)));
      if (s.hints >= 2) hintBtn.disabled = true;
    }, 'small', { 'data-hint': '' }) : null;
    const reveal = btn('ดูเฉลย', () => {
      s.revealed = true; s.done = true; s.answer = ta.value.trim(); lock();
      fill(fb, badge('ดูเฉลย (ไม่นับ)'), model(), h('p', { class: 'muted' }, `คำที่ใช้: ${it.word} — ${w.th}`));
      update();
    }, 'small', { 'data-reveal': '' });
    return h('li', { 'data-item': String(i) },
      h('p', { class: 'en orig', lang: 'en' }, it.prompt), ta, h('div', { class: 'row' }, check, hintBtn, reveal), hintBox, fb);
  }));
  update();
  const c = card(hidden ? 'ขั้นที่ 4 · ฝึกแบบซ่อนคลังคำ' : 'ขั้นที่ 3 · ฝึกแบบเห็นคลังคำ',
    h('p', {}, hidden ? 'คำเดิม ประโยคใหม่ — นึกคำเอง ถ้านึกไม่ออกกด "ขอใบ้" (ความหมาย → ตัวอักษรแรก) ใช้ใบ้แล้วยังนับว่าผ่าน' : 'เขียนแต่ละประโยคใหม่ด้วยคำจากคลังคำด้านล่าง เปลี่ยนเท่าที่จำเป็น ความหมายต้องเท่าเดิม'),
    bank && h('div', {}, h('small', { class: 'muted' }, 'คลังคำ: '), bank),
    score, list, out);
  c.dataset.step = step;
  return c;
}

/** ขั้นที่ 5: เขียนจริง (ตรวจความยาว/คำของบทในเครื่อง · Claude ตรวจละเอียดได้ถ้าต้องการ) */
async function taskStep(lesson) {
  const info = await ai.info();
  const t = lesson.task;
  const ta = h('textarea', { lang: 'en', rows: 5, spellcheck: 'false', placeholder: 'เขียนเป็นภาษาอังกฤษ' });
  const meter = h('p', { class: 'muted', role: 'status' });
  const msg = h('p', { class: 'error', role: 'alert' });
  const out = h('div');
  const upd = () => { const c = checkTask(ta.value, lesson); meter.textContent = `${c.words} คำ (${t.min}–${t.max}) · ใช้คำของบท ${c.used.length}/${t.need}${c.used.length ? ': ' + c.used.join(', ') : ''}`; };
  ta.addEventListener('input', upd); upd();
  const go = btn('ตรวจ (AI)', async () => {
    const c = checkTask(ta.value, lesson);
    if (!c.ok) { msg.textContent = !c.lengthOk ? `ความยาวควรอยู่ราว ${t.min}–${t.max} คำ` : `ใช้คำของบทนี้อย่างน้อย ${t.need} คำ`; return; }
    msg.textContent = ''; go.disabled = true; go.textContent = 'กำลังตรวจ…';
    try {
      const raw = await ai.generate('lessonwrite', { lesson, text: ta.value.trim() }, {});
      const r = sanitizeLessonWrite(raw, ta.value, lesson);
      await put('c1log', { id: uid(), kind: 'lesson', track: 'write', lessonId: lesson.id, step: 'task', text: ta.value.trim(), words: c.words, used: c.used, check: { ...r, isMock: !!raw.isMock }, createdAt: new Date().toISOString() });
      fill(out, card('ผลตรวจ', raw.isMock && badge('จำลอง'),
        r.overall && h('p', {}, r.overall),
        r.used.length > 0 && h('ul', { class: 'list' }, r.used.map((u) => h('li', {}, u.ok ? badge('ใช้ถูก', 'good') : badge('ยังไม่ถูก'), ' ', h('q', { lang: 'en' }, u.quote), u.note && h('div', { class: 'muted' }, u.note)))),
        r.errors.length > 0 && h('ul', {}, r.errors.map((e) => h('li', {}, h('del', { lang: 'en' }, e.span), ' → ', h('ins', { lang: 'en' }, e.fix), e.why && ` — ${e.why}`))),
        r.better && h('p', {}, h('strong', {}, 'ฉบับแก้: '), h('span', { lang: 'en' }, r.better))));
      go.textContent = 'ตรวจแล้ว';
    } catch (e) { toast(e.message, 7000); go.disabled = false; go.textContent = 'ลองอีกครั้ง'; }
  }, 'primary');
  return card('ขั้นที่ 5 · เขียนจริง (ไม่บังคับ)',
    h('p', {}, t.th), h('p', { lang: 'en', class: 'en orig' }, t.en),
    h('p', { class: 'muted' }, `${t.min}–${t.max} คำ ใช้คำจากบทนี้อย่างน้อย ${t.need} คำ`),
    info.isMock && notice('warn', 'โหมดจำลอง: ผลตรวจไม่ใช่ของจริง'),
    ta, meter, msg, go, out);
}

/* ================= บทพูด ================= */
async function speakLesson(root, lesson) {
  if (!lesson) { root.append(h('h1', {}, 'ไม่พบบทนี้'), link('← บทเรียน', '#' + BASE)); return; }
  const v = await voice();
  const cfg = await loadConfig();
  const info = await ai.info();
  const rows = await loadRows();
  const mine = () => rows.filter((r) => r.lessonId === lesson.id);
  const next = SPEAK_LESSONS.find((l) => l.no === lesson.no + 1);
  const progressLine = h('p', { class: 'score', role: 'status' });
  const passBox = h('div');
  const refresh = () => {
    const n = talksPassed(mine(), lesson, SPEAK_OPTS);
    progressLine.textContent = `ผ่านเกณฑ์ ${Math.min(n, 3)}/3 หัวข้อ (ต้อง ${PASS_TALKS}) · เกณฑ์: พูด ≥ ${PASS_WORDS} คำ และใช้วลีของบท ≥ ${PASS_CHUNKS} วลี`;
    fill(passBox, n >= PASS_TALKS
      ? notice('good', 'ผ่านบทนี้แล้ว 🎉 ', next ? link(`ไปบทที่ ${next.no}: ${next.title}`, `#${BASE}/s/${next.id}`) : link('กลับหน้าบทเรียน', '#' + BASE))
      : h('p', { class: 'muted' }, 'พูดให้ผ่านเกณฑ์อีก ' + (PASS_TALKS - n) + ' หัวข้อ'));
  };
  const moves = SPOKEN_MOVES.filter((m) => lesson.moves.includes(m.id));
  const sendChunk = async (c, b) => {
    const { duplicate } = await addCard({ chunk: c.en.replace(/\s*…\s*/g, ' ').trim(), cue: c.th, example: c.example, level: lesson.level, source: `lesson:${lesson.id}` });
    if (b) { b.disabled = true; b.textContent = duplicate ? 'มีอยู่แล้ว' : 'ส่งแล้ว'; }
    return !duplicate;
  };
  const chunkRows = lesson.chunks.map((c) => {
    const b = btn('ส่งเข้าคลัง', () => sendChunk(c, b), 'small');
    return { c, b, el: h('li', { 'data-chunk': c.en },
      h('div', {}, h('strong', { lang: 'en', class: 'en' }, c.en), ' — ', c.th),
      h('div', {}, h('span', { lang: 'en' }, c.example), ' ', v.listen(c.example)), b) };
  });
  const allBtn = btn('ส่งทุกวลีเข้าคลัง', async () => {
    allBtn.disabled = true; let n = 0;
    for (const r of chunkRows) if (!r.b.disabled && await sendChunk(r.c, r.b)) n += 1;
    toast(`ส่งเข้าคลัง ${n} วลี`);
  });
  const st = statusOf(lesson, rows, 'speak');
  add(root,
    h('p', {}, link('← บทเรียน', '#' + BASE)),
    h('h1', {}, `บทพูด ${lesson.no}: ${lesson.title}`),
    h('p', {}, badge(STATUS_TH[st], STATUS_TONE[st]), ' ', badge(lesson.level), ' ', badge(lesson.part), ' ', lesson.goal),
    info.isMock && notice('warn', 'โหมดจำลอง: พูดและนับเกณฑ์ได้ตามปกติ แต่การแก้และฉบับ C1 ไม่ใช่ของจริง ', link('ไปตั้งค่า AI จริง', '#/settings')),
    reviewSpeak(SPEAK_LESSONS.find((l) => l.no === lesson.no - 1), v),
    card('ขั้นที่ 1 · ฟังตัวอย่าง 30 วินาที',
      h('p', {}, h('small', { class: 'muted' }, 'คำถาม: '), h('span', { lang: 'en' }, lesson.model.q)),
      h('div', { class: 'row' }, btn('▶ ฟังตัวอย่าง', () => v.say(lesson.model.text), 'primary', { 'data-model': '' }), btn('🐢 ช้า', () => v.say(lesson.model.text, RATE_SLOW))),
      h('details', {}, h('summary', {}, 'ดูสคริปต์ตัวอย่าง'), h('p', { lang: 'en', class: 'en' }, lesson.model.text),
        h('p', { class: 'muted' }, `ใช้วลีของบท ${chunksUsed(lesson.model.text, lesson.chunks).length} วลี · ${wordCount(lesson.model.text)} คำ`))),
    card('ขั้นที่ 2 · วลีของบทนี้ (ฟังแล้วพูดตาม 2 รอบ)',
      h('p', { class: 'muted' }, 'กด 🔊 ฟังประโยคตัวอย่าง แล้วพูดตามออกเสียง เลียนจังหวะและการเน้นคำ วลีเหล่านี้คือสิ่งที่จะใช้ในขั้นต่อไปและในฉบับ C1'),
      h('ul', { class: 'list' }, chunkRows.map((r) => r.el)), allBtn),
    card('ขั้นที่ 3–5 · พูด 30 วินาที → แก้ → พูดฉบับ C1', progressLine,
      h('p', { class: 'muted' }, 'พูดตอบทีละหัวข้อ ใช้วลีของบทให้ได้ ไม่ต้องกลัวผิด แล้วดูการแก้เป็นบันได ① ถูกต้อง → ② เป็นธรรมชาติ → ③ C1'),
      ...lesson.prompts.map((q, i) => talkBlock({ lesson, q, i, v, cfg, moves, rows, onSaved: refresh }))),
    card('ขั้นที่ 6 · ทบทวน', passBox,
      h('p', { class: 'muted' }, 'ประโยค C1 ที่พูดได้จะเข้า ', link('ฝึกพูดจนผ่าน', '#/drill'), ' เพื่อทวนวันต่อ ๆ ไป · ฝึกกลวิธีพูดเพิ่มที่ ', link('ยกระดับคำพูด C1', '#/c1s'))));
  refresh();
}

/** อุ่นเครื่อง: ทวนวลีของบทพูดที่แล้ว — เห็นความหมายไทย พูดวลีออกเสียง แล้วกดดูคำตอบ/ฟัง */
function reviewSpeak(prev, v) {
  if (!prev) return null;
  const pick = [...prev.chunks].sort(() => Math.random() - 0.5).slice(0, 4);
  return card(`อุ่นเครื่อง · ทวนวลีบทที่ ${prev.no} (1–2 นาที)`,
    h('p', { class: 'muted' }, 'อ่านความหมาย พูดวลีภาษาอังกฤษออกเสียงก่อน แล้วกดดูคำตอบและฟัง'),
    h('ol', { class: 'review' }, pick.map((c) => {
      const ans = h('span', { hidden: true }, h('strong', { lang: 'en' }, c.en), ' ', v.listen(c.example));
      const show = btn('ดูคำตอบ', () => { ans.hidden = false; show.remove(); }, 'small', { 'data-review': '' });
      return h('li', { 'data-review-chunk': c.en }, h('div', {}, c.th), h('div', { class: 'row' }, show, ans));
    })));
}

/** หนึ่งหัวข้อ: พูด 30 วินาที → ยืนยันข้อความ → ตรวจและยกระดับ */
function talkBlock({ lesson, q, i, v, cfg, moves, rows, onSaved }) {
  const box = h('div', { class: 'talk', 'data-talk': String(i) });
  const clock = h('span', { class: 'clock', 'aria-live': 'off' });
  const live = h('p', { class: 'live muted', lang: 'en' });
  const stage = h('div');
  const prev = rows.filter((r) => r.lessonId === lesson.id && r.step === 'talk' && r.prompt === q);
  const last = prev[prev.length - 1];
  let talk = null;

  const fmt = (s) => `0:${String(s).padStart(2, '0')}`;
  const idle = () => fill(stage,
    h('div', { class: 'row' }, btn(`🎙️ เริ่มพูด ${SPEAK_SECONDS} วินาที`, startTalk, 'primary', { 'data-start': '' }),
      !dictationSupported() && h('small', { class: 'muted' }, 'เครื่องนี้ถอดเสียงไม่ได้: พูดออกเสียงจริง แล้วพิมพ์สิ่งที่พูดในขั้นถัดไป')));
  function startTalk() {
    talk = createTalk({ lang: cfg.speechLang || 'en-GB', seconds: SPEAK_SECONDS,
      onTick: (l) => { clock.textContent = fmt(l); },
      onLive: (fin, interim) => { live.textContent = `${fin} ${interim}`.trim(); },
      onEnd: review });
    onLeave(() => talk?.stop());
    live.textContent = '';
    fill(stage, h('div', { class: 'row' }, h('strong', {}, 'เหลือ '), clock, btn('⏹ หยุด', () => talk.stop(), '', { 'data-stop': '' })), live);
    talk.start();
  }
  function review({ text, audioUrl, seconds }) {
    const ta = h('textarea', { lang: 'en', rows: 4, spellcheck: 'false', value: text });
    const meta = h('p', { class: 'muted', role: 'status' });
    const upd = () => { const c = chunksUsed(ta.value, lesson.chunks); meta.textContent = `${wordCount(ta.value)} คำ · วลีของบท ${c.length}${c.length ? ': ' + c.join(' · ') : ''}`; };
    ta.addEventListener('input', upd); upd();
    fill(stage,
      audioUrl && h('audio', { controls: true, src: audioUrl, style: 'width:100%' }),
      h('p', { class: 'muted' }, 'แก้เฉพาะคำที่เครื่องฟังผิด อย่าแก้สิ่งที่พูดผิดจริง (จะได้เห็นการแก้) · ไฟล์เสียงอยู่ชั่วคราวในหน้านี้เท่านั้น'),
      ta, meta,
      h('div', { class: 'row' },
        btn('ยืนยันคำพูดนี้', async () => {
          const t = ta.value.trim();
          if (wordCount(t) < 5) { toast('ข้อความสั้นเกินไป'); return; }
          const row = { id: uid(), kind: 'lesson', track: 'speak', lessonId: lesson.id, step: 'talk', prompt: q, text: t, asr: text || undefined,
            words: wordCount(t), chunks: chunksUsed(t, lesson.chunks), seconds: seconds || SPEAK_SECONDS, createdAt: new Date().toISOString() };
          await put('c1log', row);
          rows.push(row);
          await logSession({ minutes: 2, skill: 'speaking', module: 'lessons', kind: 'loop', note: `บทพูด ${lesson.no}` });
          onSaved();
          showSaved(row);
        }, 'primary', { 'data-confirm': '' }),
        btn('พูดใหม่', idle)));
  }
  function showSaved(row) {
    const passed = row.words >= PASS_WORDS && row.chunks.length >= PASS_CHUNKS;
    const go = btn('ตรวจและยกระดับ (AI)', async () => {
      go.disabled = true; go.textContent = 'กำลังตรวจ…';
      try {
        const raw = await ai.generate('lessonspeak', { lesson, question: q, text: row.text, moves, max: lesson.c1Max }, {});
        row.check = { ...sanitizeLessonSpeak(raw, row.text, { moves: lesson.moves, max: lesson.c1Max }), isMock: !!raw.isMock, model: raw.provider || '' };
        await put('c1log', row);
        go.remove();
        ladder.replaceChildren(renderLadder(row));
      } catch (e) { toast(e.message, 7000); go.disabled = false; go.textContent = 'ลองอีกครั้ง'; }
    }, 'primary', { 'data-ai': '' });
    const ladder = h('div');
    fill(stage,
      h('p', {}, passed ? badge('ผ่านเกณฑ์', 'good') : badge('ยังไม่ถึงเกณฑ์'), ` ${row.words} คำ · วลีของบท ${row.chunks.length}`, !passed ? h('small', { class: 'muted' }, ` (ต้อง ≥ ${PASS_WORDS} คำ และ ≥ ${PASS_CHUNKS} วลี)`) : ''),
      h('p', { lang: 'en', class: 'en said' }, row.text),
      row.check ? null : go, ladder,
      h('div', { class: 'row' }, btn('พูดหัวข้อนี้อีกครั้ง', idle, 'small')));
    if (row.check) ladder.replaceChildren(renderLadder(row));
  }
  function renderLadder(row) {
    const c = row.check;
    const steps = h('div', { class: 'ladder' },
      c.isMock && notice('warn', 'ผลจำลอง ไม่ใช่การแก้จริง'),
      c.summary && notice('', c.summary),
      h('h4', {}, '① ถูกต้อง → ② เป็นธรรมชาติ'),
      c.items.length ? h('ol', { class: 'fixes' }, c.items.map((it) => h('li', {},
        h('div', {}, h('del', { lang: 'en' }, it.original)),
        h('div', {}, '✓ ', h('span', { lang: 'en' }, it.correct), ' ', v.listen(it.correct)),
        h('div', {}, '💬 ', h('strong', { lang: 'en' }, it.natural), ' ', v.listen(it.natural)),
        it.thai && h('div', { class: 'muted' }, it.thai))))
        : h('p', {}, badge('ไม่พบประโยคที่ผิด', 'good')),
      h('h4', {}, '③ ฉบับ C1'),
      c.c1.length ? h('ol', { class: 'c1s' }, c.c1.map((it, k) => c1Item(row, it, k))) : h('p', { class: 'muted' }, 'ไม่มีข้อเสนอฉบับ C1 ครั้งนี้'),
      c.used.length > 0 && h('div', {}, h('h4', {}, 'กลวิธี C1 ที่คุณครูใช้เองแล้ว'),
        h('ul', {}, c.used.map((u) => h('li', {}, badge(findSpoken(u.move)?.th || u.move, 'good'), ' ', h('q', { lang: 'en' }, u.quote))))));
    return steps;
  }
  function c1Item(row, it, k) {
    const textEl = h('p', { class: 'c1-text' }, h('ins', { lang: 'en' }, it.c1), ' ', v.listen(it.c1));
    const res = h('div', { role: 'status' });
    const recallBox = h('div');
    const drillBtn = btn('ส่งเข้าฝึกพูดจนผ่าน', async () => {
      const r = await addDrills([{ text: it.c1, original: it.original, thai: it.thai, cue: it.cue.join(' · '), source: { module: 'lessons', id: row.id } }]);
      drillBtn.disabled = true; drillBtn.textContent = r.added ? 'ส่งแล้ว' : 'มีอยู่แล้ว';
    }, 'small', { 'data-drill': '' });
    const recall = btn('พูดฉบับ C1 จากความจำ', () => {
      textEl.hidden = true;
      const ta = h('textarea', { lang: 'en', rows: 2, spellcheck: 'false', placeholder: 'พูด (หรือพิมพ์) ประโยค C1 จากความจำ' });
      let dict = null;
      const mic = dictationSupported() ? btn('🎙️ พูด', () => {
        if (dict?.running()) { dict.stop(); mic.textContent = '🎙️ พูดใหม่'; return; }
        dict = createDictation({ lang: 'en-GB', onUpdate: (fin) => { ta.value = fin; } });
        onLeave(() => dict?.stop());
        dict.start(''); mic.textContent = '⏹ หยุด';
      }, 'primary small', { 'data-recall-mic': '' }) : null;
      const cmp = btn('เทียบ', async () => {
        dict?.stop();
        const sc = scoreAttempt(it.c1, ta.value, { mode: 'speak', names: await loadNames() });
        it.recallTries = (it.recallTries || 0) + 1;
        it.recallBest = Math.max(it.recallBest || 0, sc.accuracy);
        it.recallPass = !!(it.recallPass || sc.pass);
        await put('c1log', row);
        textEl.hidden = false;
        fill(res, sc.pass ? badge('ผ่าน', 'good') : badge('ยังไม่ผ่าน'), ` ตรง ${Math.round(sc.accuracy * 100)}%`,
          !sc.pass && sc.missed.length > 0 && h('div', { class: 'muted' }, 'คำที่หลุด: ', h('span', { lang: 'en' }, sc.missed.join(', '))));
      }, 'small', { 'data-compare': '' });
      fill(recallBox, h('p', {}, 'คำช่วยจำ: ', h('strong', { lang: 'en', 'data-cue': '' }, it.cue.join(' · '))), h('div', { class: 'row' }, mic, cmp), ta);
    }, 'small', { 'data-recall': '' });
    return h('li', { 'data-c1': String(k) },
      h('div', {}, h('del', { lang: 'en' }, it.original)),
      textEl,
      h('div', {}, it.moves.map((m) => badge(findSpoken(m)?.th || m)), ' ', it.thai),
      h('div', { class: 'row' }, recall, drillBtn), recallBox, res,
      it.recallPass && badge('พูดจากความจำผ่านแล้ว', 'good'));
  }

  box.append(h('h3', {}, `หัวข้อ ${i + 1}`), h('p', {}, h('span', { lang: 'en', class: 'en' }, q), ' ', v.listen(q)), stage);
  if (last) showSaved(last); else idle();
  return box;
}
