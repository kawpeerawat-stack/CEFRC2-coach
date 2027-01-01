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
import { RATE_SLOW } from '../tts.js';
import { makeVoice } from '../voice.js';
import { createDictation, dictationSupported } from '../dictation.js';
import { createTalk } from '../talk.js';
import { WRITE_LESSONS, WRITE_PLAN, findWriteLesson } from '../data/lessons-write.js';
import { SPEAK_LESSONS, SPEAK_STEPS, LEVEL_NOTE, findSpeakLesson, SPEAK_SECONDS, PASS_WORDS, PASS_CHUNKS, PASS_TALKS, talkTargets } from '../data/lessons-speak.js';
import { STEP_VIEW, builtAnswer } from '../speak-steps.js';
import { prepBox, targetBar } from '../talk-prep.js';
import { heardOf } from '../sentence-engine.js';
import { heardBox } from '../sentence-ui.js';
import { stressed } from '../stress-ui.js';
import { refresh as redraw } from '../router.js';
import { passes } from '../path-engine.js';
import { WRITE_STEPS } from '../data/daily.js';
import { stepHead } from '../practice-steps.js';
import { SPOKEN_MOVES, findSpoken } from '../data/c1speak.js';
import { findMove } from '../data/c1moves.js';
import {
  checkWrite, checkTask, letterHint, wordCount, usedWord, chunksUsed, lessonStatus, nextLesson, STATUS_TH, WRITE_PASS,
  sanitizeLessonSpeak, sanitizeLessonWrite, stepStates, speakPosition,
} from '../lessons-engine.js';

import { createSelfCheck } from '../self-check.js';
import { fixList, keptBox } from '../fix-ui.js';
import { currentFocus, storeErrors, dropError, storeExercise } from '../habits-api.js';
import { withReview } from '../review-gate.js';
import { TENSES } from '../data/lessons-tense.js';
export const title = 'บทเรียน';
const BASE = '/lessons';
const SPEAK_OPTS = { minWords: PASS_WORDS, minChunks: PASS_CHUNKS, needTalks: PASS_TALKS };
const STATUS_TONE = { new: '', started: 'warn', done: 'good' };
const loadRows = async () => (await getAll('c1log')).filter((r) => r.kind === 'lesson').sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));
const secondsOf = (l) => l.seconds || SPEAK_SECONDS;
const wordsOf = (l) => l.passWords || PASS_WORDS;
const statusOf = (l, rows, track) => lessonStatus(l, rows, track, SPEAK_OPTS);

let cleanups = [];
const onLeave = (fn) => cleanups.push(fn);

export async function render(root, params) {
  cleanups = [];
  if (params.track === 'w' && params.id) await withReview(root, { skill: 'write', onLeave }, (el) => writeLesson(el, findWriteLesson(params.id), params.step));
  else if (params.track === 's' && params.id) await withReview(root, { skill: 'speak', onLeave }, (el) => speakLesson(el, findSpeakLesson(params.id), params.step));
  else if (params.track) root.append(h('h1', {}, 'ไม่พบบทนี้'), link('← บทเรียน', '#' + BASE));
  else await home(root);
  return () => { cleanups.forEach((f) => { try { f(); } catch { /* ignore */ } }); cleanups = []; };
}

/* ---------- เสียงอ่าน ---------- */
const voice = () => makeVoice(onLeave);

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

/** แผนที่สายพูด: อยู่บทไหน ขั้นไหน และทั้งเส้นทาง B1 → C1 */
function speakMap(pos) {
  const pct = Math.round((pos.doneSteps / pos.totalSteps) * 100);
  const STATE = { done: 'ผ่าน', skipped: 'ข้ามไว้', current: 'กำลังทำ', locked: 'ยังไม่เปิด' };
  const levels = [...new Set(SPEAK_LESSONS.map((l) => l.level))];
  return card('สายพูด — ตอนนี้คุณครูอยู่ตรงนี้',
    pos.lesson
      ? h('div', { class: 'here', 'data-here': `${pos.lesson.id}/${pos.step.no}` },
        h('p', {}, h('strong', {}, `บทที่ ${pos.lesson.no}/${SPEAK_LESSONS.length} ${pos.lesson.title}`), ' ', badge(pos.lesson.level)),
        h('p', {}, `ขั้นที่ ${pos.step.no}/${SPEAK_STEPS.length} · ${pos.step.th}`),
        link(pos.doneSteps ? 'เรียนต่อจากตรงนี้ →' : 'เริ่มขั้นแรก →', `#${BASE}/s/${pos.lesson.id}/${pos.step.no}`, 'btn primary'))
      : h('div', { class: 'here' }, h('p', {}, h('strong', {}, 'ผ่านครบ 12 บทแล้ว 🎉'))),
    h('div', { class: 'bar', role: 'img', 'aria-label': `ผ่านแล้ว ${pos.doneSteps} จาก ${pos.totalSteps} ขั้น` }, h('span', { style: `width:${pct}%` })),
    h('p', { class: 'muted' }, `ผ่านแล้ว ${pos.doneSteps} จาก ${pos.totalSteps} ขั้น · ${pos.doneLessons} จาก ${SPEAK_LESSONS.length} บท · ป้าย B1/B2/C1 คือความยากของบท ไม่ใช่ผลวัดระดับของคุณครู`),
    levels.map((lv) => h('section', { class: 'lv' }, h('h3', {}, badge(lv), ' ', LEVEL_NOTE[lv]),
      h('ol', { class: 'map' }, pos.per.filter((x) => x.lesson.level === lv).map(({ lesson: l, steps }) => h('li', { 'data-lesson': l.id, 'data-status': steps[5].state === 'done' ? 'done' : steps.some((x) => x.state === 'done' || x.score > 0) ? 'started' : 'new', class: l === pos.lesson ? 'now' : '' },
        h('a', { href: `#${BASE}/s/${l.id}` }, `${l.no}. ${l.title}`),
        h('span', { class: 'dots6', role: 'img', 'aria-label': `ผ่าน ${steps.filter((x) => x.state === 'done').length} จาก ${steps.length} ขั้น` },
          steps.map((x) => h('i', { class: 's-' + x.state, title: `${x.no} ${x.th}: ${l === pos.lesson || x.state !== 'current' ? STATE[x.state] : 'ยังไม่เริ่ม'}` })))))))));
}

async function home(root) {
  const rows = await loadRows();
  const nw = nextLesson(WRITE_LESSONS, rows, 'write');
  const doneW = WRITE_LESSONS.filter((l) => statusOf(l, rows, 'write') === 'done').length;
  const pos = speakPosition(rows, SPEAK_LESSONS, SPEAK_STEPS, SPEAK_OPTS);
  add(root,
    h('h1', {}, 'บทเรียน'),
    notice('', 'ต้องทำอะไรวันนี้ดูที่ ', link('หน้าวันนี้', '#/'), ' · ไต่ทีละบท: รับคำและวลีเข้าก่อน แล้วค่อยฝึกใช้ · ตัวอย่างกับข้อฝึกในบทเดียวกันใช้คำชุดเดียวกันเสมอ · ตัวช่วยลดลงทีละขั้นจนเขียน/พูดได้เอง'),
    h('p', {}, link('💎 วลี C1: เริ่มจากเจตนา เลือกโครง แล้วเติมคำ', '#/phrases', 'btn')),
    speakMap(pos),
    card('สายเขียน — คำศัพท์ C1 ทีละชุด',
      h('p', { class: 'muted' }, `ผ่านแล้ว ${doneW}/${WRITE_LESSONS.length} บท · ข้อฝึกตรวจในเครื่อง ไม่ใช้เครดิต`),
      nw && h('p', {}, link(`เรียนต่อ: บท ${nw.no} ${nw.title}`, `#${BASE}/w/${nw.id}`, 'btn primary')),
      lessonList(WRITE_PLAN, WRITE_LESSONS, rows, 'write')));
}

/* ================= บทเขียน ================= */
async function writeLesson(root, lesson, stepParam) {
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

  const done = passes({ c1log: rows });
  const okStep = (s) => done.has(`write:${lesson.id}:${s.key}`);
  const cur = WRITE_STEPS.find((s) => !okStep(s)) || WRITE_STEPS[0];
  const step = WRITE_STEPS.find((s) => String(s.no) === String(stepParam)) || cur;
  const href = (s) => `#${BASE}/w/${lesson.id}/${s.no}`;
  add(root,
    h('p', {}, link('← แผนที่บทเรียน', '#' + BASE)),
    h('h1', {}, `บทเขียน ${lesson.no}: ${lesson.title}`),
    h('p', {}, badge(STATUS_TH[st], STATUS_TONE[st]), ' ', lesson.goal),
    h('ol', { class: 'stepper n3', 'aria-label': 'ขั้นของบทนี้' }, WRITE_STEPS.map((s) => h('li', { 'data-step': s.key, 'data-state': okStep(s) ? 'done' : 'open', 'aria-current': s === step ? 'step' : null },
      h('a', { class: 'st', href: href(s) }, h('b', {}, okStep(s) ? '✓' : String(s.no)), h('small', {}, s.th))))),
    stepHead(WRITE_STEPS, step.key));
  if (step.key === 'guided') add(root,
    reviewWrite(WRITE_LESSONS.find((l) => l.no === lesson.no - 1)),
    card('รูปแบบของบทนี้',
      h('p', { class: 'formula', lang: 'en' }, lesson.pattern.formula),
      h('p', {}, lesson.pattern.th),
      h('ol', { class: 'models' }, lesson.models.map((m) => h('li', {},
        h('div', {}, h('small', { class: 'muted' }, 'แบบง่าย  '), h('del', { lang: 'en' }, m.plain)),
        h('div', {}, h('small', { class: 'muted' }, 'C1  '), h('ins', { lang: 'en' }, m.c1), ' ', v.listen(m.c1)))))),
    card('คำใหม่ของบทนี้',
      h('p', { class: 'muted' }, 'อ่านความหมายและประโยคตัวอย่าง กดฟัง แล้วส่งเข้าคลังเพื่อทบทวนวันหลัง (ระดับคำเป็นค่าประมาณ)'),
      h('ul', { class: 'list' }, wordRows.map((r) => r.el)), allBtn),
    practiceStep(lesson, 'guided', { bank, t0, nextHref: href(WRITE_STEPS[1]) }));
  else if (step.key === 'hidden') add(root, practiceStep(lesson, 'hidden', { t0, nextHref: href(WRITE_STEPS[2]) }));
  else add(root, h('div', {}, h('small', { class: 'muted' }, 'คลังคำของบทนี้: '), bank), await taskStep(lesson),
    card('ทบทวนและไปต่อ',
      h('ul', {},
        h('li', {}, 'คำที่ส่งเข้าคลังจะถูกนัดทบทวนที่หน้า ', link('คลัง', '#/vault')),
        move && h('li', {}, 'ใช้คำชุดนี้กับเรื่องใหม่ได้ที่ ', link(`กลวิธี "${move.th}"`, `#/c1/move/${move.id}`)),
      ),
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
        const ok = !!usedWord(inp.value, w.c1, prev);
        fill(res, ok ? badge('ถูก', 'good') : badge('คำตอบ'), ' ', h('strong', { lang: 'en' }, w.c1));
        inp.readOnly = true; go.disabled = true;
      }, 'small', { 'data-review': '' });
      return h('li', { 'data-review-word': w.c1 }, h('div', {}, w.th, h('small', { class: 'muted' }, ` (แทน ${w.plain})`)), h('div', { class: 'row' }, inp, go, res));
    })));
}

/* ───────── ตัวบอก Tense (v27) ───────── */
/** โจทย์พร้อมขีดคำบอกเวลา (หรือกริยาคู่ขนาน) */
function promptWithCue(it) {
  const at = it.cue ? (it.par ? it.prompt.lastIndexOf(it.cue) : it.prompt.indexOf(it.cue)) : -1;
  return at < 0 ? it.prompt : [it.prompt.slice(0, at), h('mark', { class: 'cue' }, it.cue), it.prompt.slice(at + it.cue.length)];
}
const tenseLine = (it) => h('p', { class: 'tense', 'data-tense': it.t }, '⏱ ', h('strong', {}, TENSES[it.t].en), ' — ', it.par ? 'กริยาคู่ขนาน ' : 'ดูจาก ', h('q', { lang: 'en' }, it.cue), ` → ${it.to ? 'หลัง to ใช้กริยาช่อง 1' : TENSES[it.t].form}`, it.why && h('small', { class: 'muted' }, ` · ${it.why}`));
/** ก้อนเดิม → ก้อนใหม่ ใน Tense เดียวกัน: เห็นว่าต้องเปลี่ยนทั้งก้อน ไม่ใช่กริยาตัวเดียว */
const swapLine = (it) => h('p', { class: 'swap', 'data-swap': '' }, h('small', { class: 'muted' }, 'เปลี่ยนทั้งก้อน: '), h('del', { lang: 'en' }, it.swap[0]), ' → ', h('ins', { lang: 'en' }, it.swap[1]));

/** ขั้นฝึก 3 (เห็นคลังคำ) / 4 (ซ่อนคลังคำ + ใบ้ทีละขั้น) — ตรวจในเครื่อง */
function practiceStep(lesson, step, { bank, t0, nextHref }) {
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
    const need = hidden ? WRITE_PASS : WRITE_STEPS[0].need;
    const pass = ok >= need;
    fill(out, notice(pass ? 'good' : 'warn', pass ? h('strong', {}, `ผ่านขั้นนี้แล้ว (${ok}/${items.length}) 🎉 `) : `ได้ ${ok}/${items.length} ต้อง ${need} ข้อขึ้นไป ทบทวนคำแล้วลองใหม่ `,
      pass && nextHref ? link('ขั้นต่อไปของบทนี้ →', nextHref, 'btn') : null, ' ', btn('ฝึกขั้นนี้ใหม่', () => { window.scrollTo(0, 0); redraw(); }, 'small')), link('กลับหน้าวันนี้', '#/', 'btn'));
  }
  const list = h('ol', { class: 'practice' }, items.map((it, i) => {
    const s = state[i];
    const w = lesson.words.find((x) => x.c1 === it.word);
    const ta = h('textarea', { lang: 'en', rows: 2, spellcheck: 'false', autocapitalize: 'sentences', placeholder: 'เขียนประโยคนี้ใหม่ด้วยคำจากบทนี้' });
    const fb = h('div', { class: 'fb', role: 'status' });
    const hintBox = h('div', { class: 'hint' });
    const model = () => [it.swap && swapLine(it), h('p', {}, h('small', { class: 'muted' }, 'ฉบับตัวอย่าง: '), h('ins', { lang: 'en' }, it.model))];
    // ขั้นเห็นคลังคำ: บอก Tense ให้เลย · ขั้นซ่อนคลังคำ: มีคำบอกเวลาในโจทย์ ดูเองก่อน แล้วกดดูได้ (ไม่นับเป็นการใบ้)
    const sentence = h('p', { class: 'en orig', lang: 'en' }, it.t && !hidden ? promptWithCue(it) : it.prompt); const tenseBox = h('div', {}, it.t && !hidden && tenseLine(it));
    const showTense = () => { if (!it.t) return; fill(sentence, promptWithCue(it)); fill(tenseBox, tenseLine(it)); tenseBtn?.remove(); };
    const tenseBtn = it.t && hidden ? btn('⏱ Tense อะไร', showTense, 'small', { 'data-tense-btn': '' }) : null;
    // พลาดข้อนี้ → กลับมาในด่านทบทวน (แก้จนถูกเองได้ = อีก 3 วัน · ดูเฉลย = พรุ่งนี้)
    let wrong = null;
    const keep = (self) => storeExercise({ ex: { src: 'write', lesson: lesson.id, step, i }, habit: wrong?.habit || 'phrase', prompt: it.prompt, answer: wrong?.text || ta.value, right: it.model, why: wrong?.msgs?.[0] || '', self });
    const lock = () => { ta.readOnly = true; check.disabled = true; hintBtn && (hintBtn.disabled = true); reveal.disabled = true; };
    const check = btn('ตรวจ', () => {
      const r = checkWrite(it, ta.value, lesson);
      s.answer = ta.value.trim();
      if (r.ok) {
        s.ok = true; s.done = true; lock(); showTense(); if (wrong) keep(true);
        fill(fb, badge('ผ่าน', 'good'), ` ใช้ "${r.used}" `, r.spell.length > 0 && h('p', { class: 'muted', 'data-spell': '' }, 'ดูตัวสะกด: ', r.spell.map(([a, b], k) => [k > 0 && ' · ', h('del', { lang: 'en' }, a), ' → ', h('ins', { lang: 'en' }, b)])), model());
        update();
      } else {
        if (r.tense === false) showTense(); wrong ||= { ...r, text: ta.value.trim() };
        fill(fb, badge('ยังไม่ผ่าน'), h('ul', {}, r.msgs.map((m) => h('li', {}, m))), h('small', { class: 'muted' }, 'แก้แล้วกดตรวจอีกครั้ง'));
      }
    }, 'primary small', { 'data-check': '' });
    const hintBtn = hidden ? btn('ขอใบ้', () => {
      s.hints = Math.min(2, s.hints + 1);
      fill(hintBox, h('p', {}, '💡 ความหมาย: ', w.th, h('small', { class: 'muted' }, ` (แทน ${w.plain})`)),
        s.hints >= 2 && h('p', { lang: 'en', class: 'letters' }, '💡 ', letterHint(w.c1).split(/( {3})/).map((x) => (x.trim() ? h('span', {}, x) : x))));
      if (s.hints >= 2) hintBtn.disabled = true;
    }, 'small', { 'data-hint': '' }) : null;
    const reveal = btn('ดูเฉลย', () => {
      s.revealed = true; s.done = true; s.answer = ta.value.trim(); lock(); showTense(); keep(false);
      fill(fb, badge('ดูเฉลย (ไม่นับ)'), model(), h('p', { class: 'muted' }, `คำที่ใช้: ${it.word} — ${w.th}`, w.partners?.length > 0 && [' · มักใช้: ', h('span', { lang: 'en' }, w.partners.join(' · '))]));
      update();
    }, 'small', { 'data-reveal': '' });
    return h('li', { 'data-item': String(i) },
      sentence, tenseBox, it.note && h('p', { class: 'intent' }, '🎯 ', it.note), ta, h('div', { class: 'row wrap' }, check, tenseBtn, hintBtn, reveal), hintBox, fb);
  }));
  update();
  const c = card(hidden ? 'ฝึกแบบซ่อนคลังคำ' : 'ฝึกแบบเห็นคลังคำ',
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
  const focus = await currentFocus();
  let self = null;
  const gate = createSelfCheck({ textarea: ta, focus: focus.ids, onDone: (r) => { self = r; gate.close(); go.hidden = false; go.click(); } });
  const go = btn('ตรวจ (AI)', async () => {
    const c = checkTask(ta.value, lesson);
    if (!c.ok) { msg.textContent = !c.lengthOk ? `ความยาวควรอยู่ราว ${t.min}–${t.max} คำ` : `ใช้คำของบทนี้อย่างน้อย ${t.need} คำ`; return; }
    msg.textContent = '';
    if (!self) { go.hidden = true; gate.open(); return; }
    go.disabled = true; go.textContent = 'กำลังตรวจ…';
    try {
      const raw = await ai.generate('lessonwrite', { lesson, text: ta.value.trim() }, {});
      const r = sanitizeLessonWrite(raw, ta.value, lesson);
      const row = { id: uid(), kind: 'lesson', track: 'write', lessonId: lesson.id, step: 'task', text: ta.value.trim(), words: c.words, used: c.used, self, check: { ...r, isMock: !!raw.isMock }, createdAt: new Date().toISOString() };
      await put('c1log', row);
      if (!raw.isMock) await storeErrors(r.errors, row.text, row.id);
      fill(out, card('ผลตรวจ', raw.isMock && badge('จำลอง'),
        r.overall && h('p', {}, r.overall),
        r.used.length > 0 && h('ul', { class: 'list' }, r.used.map((u) => h('li', {}, u.ok ? badge('ใช้ถูก', 'good') : badge('ยังไม่ถูก'), ' ', h('q', { lang: 'en' }, u.quote), u.note && h('div', { class: 'muted' }, u.note)))),
        fixList({ errors: row.check.errors, text: row.text, focus: focus.ids, onResult: async (i, ok, tries) => { row.check.errors[i].self = { ok, tries }; await put('c1log', row); } }),
        r.better && h('details', {}, h('summary', {}, r.errors.length ? 'ดูฉบับแก้ทั้งย่อหน้า (ลองแก้เองก่อน)' : 'ดูฉบับแก้ทั้งย่อหน้า'), h('p', { lang: 'en', class: 'en' }, r.better))));
      go.textContent = 'ตรวจแล้ว';
    } catch (e) {
      toast(e.message, 7000); go.disabled = false; go.textContent = 'ลองตรวจอีกครั้ง';
      if (!out.dataset.noAi) {     // AI ใช้ไม่ได้: เก็บงานไว้และนับว่าทำแล้ว (ตรวจได้ทีหลัง)
        out.dataset.noAi = '1';
        await put('c1log', { id: uid(), kind: 'lesson', track: 'write', lessonId: lesson.id, step: 'task', text: ta.value.trim(), words: c.words, used: c.used, self, noAi: true, createdAt: new Date().toISOString() });
        fill(out, notice('warn', 'ตรวจด้วย AI ไม่ได้ตอนนี้ แต่บันทึกงานและนับว่าทำขั้นนี้แล้ว'));
      }
    }
  }, 'primary');
  return card('เขียนจริง',
    h('p', {}, t.th), h('p', { lang: 'en', class: 'en orig' }, t.en),
    h('p', { class: 'muted' }, `${t.min}–${t.max} คำ ใช้คำจากบทนี้อย่างน้อย ${t.need} คำ`),
    info.isMock && notice('warn', 'โหมดจำลอง: ผลตรวจไม่ใช่ของจริง'),
    ta, meter, msg, go, gate.el, out);
}

/* ================= บทพูด ================= */
async function speakLesson(root, lesson, stepParam) {
  if (!lesson) { root.append(h('h1', {}, 'ไม่พบบทนี้'), link('← บทเรียน', '#' + BASE)); return; }
  const [v, cfg, info, rows, names, accent] = await Promise.all([voice(), loadConfig(), ai.info(), loadRows(), loadNames(), getSetting('pronAccent', 'en-GB')]);
  const states = () => stepStates(rows, lesson, SPEAK_STEPS, SPEAK_OPTS);
  const first = states();
  const at = Number(stepParam) >= 1 && Number(stepParam) <= first.length ? Number(stepParam) : (first.find((x) => x.state === 'current') || first[first.length - 1]).no;
  const step = first[at - 1];
  const href = (n) => `#${BASE}/s/${lesson.id}/${n}`;
  const nextL = SPEAK_LESSONS.find((l) => l.no === lesson.no + 1);
  const t0 = Date.now(); let tried = false;

  const stepper = h('ol', { class: 'stepper', 'aria-label': 'ขั้นของบทนี้' });
  const progressLine = h('p', { class: 'score', role: 'status', 'data-progress': '' });
  const passBox = h('div', { 'data-passbox': '' });
  const MARK = { done: '✓', skipped: '–', locked: '🔒' };
  const WORD = { done: 'ผ่านแล้ว', skipped: 'ข้ามไว้', locked: 'ยังไม่เปิด', current: 'ทำขั้นนี้' };
  const refresh = () => {
    const st = states(); const me = st[at - 1];
    fill(stepper, st.map((x) => h('li', { 'data-step': x.key, 'data-state': x.state, 'aria-current': x.no === at ? 'step' : null },
      x.state === 'locked' && x.no !== at ? h('span', { class: 'st', title: WORD.locked }, h('b', {}, MARK.locked), h('small', {}, x.short))
        : h('a', { class: 'st', href: href(x.no), title: WORD[x.state] }, h('b', {}, MARK[x.state] || String(x.no)), h('small', {}, x.short)))));
    progressLine.textContent = `ผ่านแล้ว ${me.score}/${me.total} ${me.unit} (ต้อง ${me.need})`;
    const ok = me.score >= me.need;
    const nx = st[at];
    fill(passBox, ok
      ? notice('good', h('strong', {}, `ผ่านขั้นที่ ${at} แล้ว 🎉 `), nx ? link(`ไปขั้นที่ ${nx.no}: ${nx.th} →`, href(nx.no), 'btn primary') : nextL ? link(`ไปบทที่ ${nextL.no}: ${nextL.title} →`, `#${BASE}/s/${nextL.id}`, 'btn primary') : link('จบครบทุกบทแล้ว กลับหน้าบทเรียน', '#' + BASE))
      : nx && me.state === 'current' ? h('details', { class: 'skip' }, h('summary', {}, 'ทำขั้นนี้ไม่ได้ตอนนี้?'),
        h('p', { class: 'muted' }, 'ข้ามไว้ก่อนแล้วกลับมาทำทีหลังได้ แผนที่จะแสดงว่า "ข้ามไว้" ไม่นับว่าผ่าน'),
        btn('ข้ามขั้นนี้ไปก่อน', async () => {
          await put('c1log', { id: uid(), kind: 'lesson', track: 'speak', lessonId: lesson.id, step: 'skip', of: me.key, createdAt: new Date().toISOString() });
          location.hash = href(at + 1);
        }, 'small', { 'data-skip': '' })) : null);
  };
  const sendChunk = async (c, b) => {
    const { duplicate } = await addCard({ chunk: c.en.replace(/\s*…\s*/g, ' ').trim(), cue: c.th, example: c.example, level: lesson.level, source: `lesson:${lesson.id}` });
    if (b) { b.disabled = true; b.textContent = duplicate ? 'มีอยู่แล้ว' : 'ส่งแล้ว'; }
  };
  const ctx = { lesson, rows, v, cfg, names, accent, onSaved: refresh, onLeave, sendChunk, touched: () => { tried = true; }, warmup: reviewSpeak(SPEAK_LESSONS.find((l) => l.no === lesson.no - 1), v) };
  onLeave(() => {   // ขั้น 1–5 บันทึกเวลาจริงที่ใช้ (ขั้น 6 บันทึกต่อการพูดหนึ่งครั้งอยู่แล้ว)
    if (tried && step.key !== 'talk') logSession({ minutes: Math.min(20, Math.max(1, Math.round((Date.now() - t0) / 60000))), skill: 'speaking', module: 'lessons', kind: 'loop', note: `บทพูด ${lesson.no} ขั้น ${at}` }).catch(() => {});
  });

  add(root,
    h('p', {}, link('← แผนที่บทเรียน', '#' + BASE)),
    h('h1', {}, `บทพูด ${lesson.no}: ${lesson.title}`),
    h('p', { class: 'muted' }, `บทที่ ${lesson.no} จาก ${SPEAK_LESSONS.length} · `, badge(lesson.level), ' ', badge(lesson.part), ' ', lesson.goal),
    stepper,
    h('section', { class: 'step-head' }, h('h2', {}, `ขั้นที่ ${at} จาก ${first.length} · ${step.th}`), h('p', {}, 'เกณฑ์ผ่าน: ', step.key === 'talk' ? `พูดต่อเนื่อง ${secondsOf(lesson)} วินาที ได้อย่างน้อย ${wordsOf(lesson)} คำ และใช้วลีของบท ${PASS_CHUNKS} วลี ใน ${PASS_TALKS} จาก 3 หัวข้อ` : step.rule), progressLine));
  if (step.state === 'locked') {
    const cur = first.find((x) => x.state === 'current');
    add(root, notice('', `ขั้นนี้ยังไม่เปิด ทำขั้นที่ ${cur.no} (${cur.th}) ก่อน `, link(`ไปขั้นที่ ${cur.no}`, href(cur.no), 'btn')));
    refresh(); return;
  }
  if (step.key === 'talk') {
    const moves = SPOKEN_MOVES.filter((m) => lesson.moves.includes(m.id));
    const mine = builtAnswer(ctx);
    add(root,
      info.isMock && notice('warn', 'โหมดจำลอง: พูดและนับเกณฑ์ได้ตามปกติ แต่การแก้และฉบับ C1 ไม่ใช่ของจริง ', link('ไปตั้งค่า AI จริง', '#/settings')),
      card(null, h('p', { class: 'muted' }, 'แต่ละหัวข้อ: เขียนประโยคด้วย 2 วลีที่กำหนด → พูดโดยเห็นวลีบนจอ → กดตรวจเพื่อดูการแก้เป็นบันได ① ถูกต้อง → ② เป็นธรรมชาติ → ③ C1'),
        mine && h('details', {}, h('summary', {}, 'ดูคำตอบที่ต่อไว้ในขั้นที่ 5 (หัวข้อ 1)'), h('p', { lang: 'en', class: 'en said' }, mine)),
        ...lesson.prompts.map((q, i) => talkBlock({ lesson, q, i, v, cfg, moves, rows, names, accent, mock: info.isMock, onSaved: refresh }))),
      h('p', { class: 'muted' }, 'ประโยค C1 ที่พูดได้ส่งเข้า ', link('ฝึกพูดจนผ่าน', '#/drill'), ' เพื่อทวนวันต่อ ๆ ไป · ฝึกกลวิธีพูดเพิ่มที่ ', link('ยกระดับคำพูด C1', '#/c1s')));
  } else add(root, STEP_VIEW[step.key](ctx));
  add(root, passBox);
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
function talkBlock({ lesson, q, i, v, cfg, moves, rows, names, accent, mock, onSaved }) {
  const secs = secondsOf(lesson); const need = wordsOf(lesson);
  const box = h('div', { class: 'talk', 'data-talk': String(i) });
  const clock = h('span', { class: 'clock', 'aria-live': 'off' });
  const live = h('p', { class: 'live muted', lang: 'en' });
  const stage = h('div');
  const prev = rows.filter((r) => r.lessonId === lesson.id && r.step === 'talk' && r.prompt === q);
  const last = prev[prev.length - 1];
  const targets = talkTargets(lesson, i);
  const meets = (r) => r.words >= need && (r.chunks || []).length >= PASS_CHUNKS;
  let talk = null;

  const fmt = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  function idle() {
    const start = btn(`🎙️ เริ่มพูด ${secs} วินาที`, startTalk, 'primary', { 'data-start': '' });
    const why = h('small', { class: 'muted' });
    const upd = () => { start.disabled = !prep.ready(); why.textContent = prep.message(); };
    const prep = prepBox({ lesson, q, targets, rows, v, mock, onChange: () => upd() });
    const before = rows.filter((r) => r.lessonId === lesson.id && r.step === 'talk' && r.prompt === q).slice(-1)[0];
    fill(stage, before && h('details', {}, h('summary', {}, 'ดูคำตอบครั้งก่อน'), h('p', { lang: 'en', class: 'en said' }, before.text)), prep.el, h('div', { class: 'row' }, start, why),
      !dictationSupported() && h('p', {}, h('small', { class: 'muted' }, 'เครื่องนี้ถอดเสียงไม่ได้: พูดออกเสียงจริง แล้วพิมพ์สิ่งที่พูดในขั้นถัดไป')));
    upd();
  }
  function startTalk() {
    // เคยผ่านหัวข้อนี้แล้ว = ลองนึกวลีเอง เห็นแค่ความหมายไทย
    const bar = targetBar(targets, { recall: rows.some((r) => r.lessonId === lesson.id && r.step === 'talk' && r.prompt === q && meets(r)) });
    talk = createTalk({ lang: cfg.speechLang || 'en-GB', seconds: secs,
      onTick: (l) => { clock.textContent = fmt(l); },
      onLive: (fin, interim) => { live.textContent = `${fin} ${interim}`.trim(); bar.update(chunksUsed(live.textContent, lesson.chunks)); },
      onEnd: review });
    onLeave(() => talk?.stop());
    live.textContent = '';
    fill(stage, h('div', { class: 'row' }, h('strong', {}, 'เหลือ '), clock, btn('⏹ หยุด', () => talk.stop(), '', { 'data-stop': '' })), bar.el, live);
    box.scrollIntoView({ block: 'start' });   // ฟอร์มเตรียมหายไป หน้าจะเลื่อนเอง ต้องพาแถบวลีกลับมาให้เห็น
    talk.start();
  }
  function review({ text, audioUrl, seconds }) {
    const ta = h('textarea', { lang: 'en', rows: 4, spellcheck: 'false', value: text });
    const meta = h('p', { class: 'muted', role: 'status' }); const miss = h('div');
    const upd = () => {
      const c = chunksUsed(ta.value, lesson.chunks); const n = wordCount(ta.value);
      meta.textContent = `${n} คำ · วลีของบท ${c.length}${c.length ? ': ' + c.join(' · ') : ''}`;
      const lack = missing(c);
      fill(miss, (n < need || lack.length > 0) && notice('warn', n < need && `ยังขาดอีก ${need - n} คำ `, lack.length > 0 && ['ยังไม่ได้ยินวลี: ', h('strong', { lang: 'en' }, lack.join(' · '))], ' · กด “พูดใหม่” ได้เลย'));
    };
    ta.addEventListener('input', upd); upd();
    fill(stage,
      audioUrl && h('audio', { controls: true, src: audioUrl, style: 'width:100%' }),
      h('p', { class: 'muted' }, 'แก้เฉพาะคำที่เครื่องฟังผิด อย่าแก้สิ่งที่พูดผิดจริง (จะได้เห็นการแก้) · ไฟล์เสียงอยู่ชั่วคราวในหน้านี้เท่านั้น'),
      ta, meta, miss,
      h('div', { class: 'row' },
        btn('ยืนยันคำพูดนี้', async () => {
          const t = ta.value.trim();
          if (wordCount(t) < 5) { toast('ข้อความสั้นเกินไป'); return; }
          const row = { id: uid(), kind: 'lesson', track: 'speak', lessonId: lesson.id, step: 'talk', prompt: q, text: t, asr: text || undefined, heard: heardOf(t, text, names) || undefined,
            words: wordCount(t), chunks: chunksUsed(t, lesson.chunks), seconds: seconds || secs, createdAt: new Date().toISOString() };
          await put('c1log', row);
          rows.push(row);
          await logSession({ minutes: 2, skill: 'speaking', module: 'lessons', kind: 'loop', note: `บทพูด ${lesson.no}` });
          onSaved();
          showSaved(row);
        }, 'primary', { 'data-confirm': '' }),
        btn('พูดใหม่', idle)));
  }
  /** วลีที่กำหนดซึ่งยังไม่ได้ใช้ (ใช้วลีอื่นของบทแทนครบ 2 วลีก็ไม่ถือว่าขาด) */
  const missing = (used) => (used.length >= PASS_CHUNKS ? [] : targets.filter((c) => !used.includes(c.en)).map((c) => c.en).slice(0, PASS_CHUNKS - used.length));
  function showSaved(row) {
    const passed = meets(row); const lack = missing(row.chunks || []);
    const go = btn('ตรวจและยกระดับ (AI)', async () => {
      go.disabled = true; go.textContent = 'กำลังตรวจ…';
      try {
        const raw = await ai.generate('lessonspeak', { lesson, question: q, text: row.text, moves, max: lesson.c1Max }, {});
        row.check = { ...sanitizeLessonSpeak(raw, row.text, { moves: lesson.moves, max: lesson.c1Max }), isMock: !!raw.isMock, model: raw.provider || '' };
        row.check.kept = raw.isMock ? [] : await storeErrors(row.check.errors, row.text, row.id, { skill: 'speak' });
        await put('c1log', row);
        go.remove(); open.remove();
        ladder.replaceChildren(renderLadder(row));
      } catch (e) { toast(e.message, 7000); go.disabled = false; go.textContent = 'ลองอีกครั้ง'; }
    }, 'primary', { 'data-ai': '' });
    const ladder = h('div'); const open = h('p', { class: 'muted', 'data-unchecked': '' }, 'เกณฑ์นี้นับแค่ความยาวกับวลี ยังไม่ได้ตรวจไวยากรณ์');
    fill(stage,
      h('p', {}, passed ? badge('ผ่านเกณฑ์', 'good') : badge('ยังไม่ถึงเกณฑ์'), ` ${row.words} คำ · วลีของบท ${row.chunks.length}`, !passed ? h('small', { class: 'muted' }, ` (ต้อง ≥ ${need} คำ และ ≥ ${PASS_CHUNKS} วลี)`) : ''),
      lack.length > 0 && h('div', { 'data-lack': '' }, h('p', {}, 'ลองพูดใหม่โดยใส่: ', h('strong', { lang: 'en' }, lack.join(' · '))), btn('เตรียมวลีแล้วพูดใหม่', idle, 'primary', { 'data-again': '' })),
      h('p', { lang: 'en', class: 'en said' }, row.text), heardBox(row.heard, row.text, v),
      row.check ? null : open, row.check ? null : go, ladder,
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
        h('div', {}, '💬 ', h('strong', {}, stressed(it.natural, { accent, names })), ' ', v.listen(it.natural)),
        it.thai && h('div', { class: 'muted' }, it.thai))))
        : h('p', {}, badge('ไม่พบประโยคที่ผิด', 'good')),
      h('h4', {}, '③ ฉบับ C1'),
      c.c1.length ? h('ol', { class: 'c1s' }, c.c1.map((it, k) => c1Item(row, it, k))) : h('p', { class: 'muted' }, 'ไม่มีข้อเสนอฉบับ C1 ครั้งนี้'),
      c.used.length > 0 && h('div', {}, h('h4', {}, 'กลวิธี C1 ที่คุณครูใช้เองแล้ว'),
        h('ul', {}, c.used.map((u) => h('li', {}, badge(findSpoken(u.move)?.th || u.move, 'good'), ' ', h('q', { lang: 'en' }, u.quote))))),
      keptBox({ errors: c.errors, kept: c.kept, onDrop: async (n) => { await dropError(c.kept[n].id); c.kept[n].dropped = true; await put('c1log', row); } }));
    return steps;
  }
  function c1Item(row, it, k) {
    const textEl = h('p', { class: 'c1-text' }, h('ins', {}, stressed(it.c1, { accent, names })), ' ', v.listen(it.c1));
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
        const sc = scoreAttempt(it.c1, ta.value, { mode: 'speak', names });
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
