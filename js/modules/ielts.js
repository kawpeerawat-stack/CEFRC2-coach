// โหมด IELTS — Writing แบบสอบคอมพิวเตอร์ (นับคำ ปิดตัวตรวจสะกด จับเวลา) และ Speaking 3 parts
// ผลเป็น "ค่าประมาณ band" จาก AI เทียบกับเกณฑ์สาธารณะ 4 ด้าน ไม่ใช่คะแนนสอบจริง
import { h, card, btn, link, badge, notice, toast, uid, add, fill, select, field, confirmDialog } from '../ui.js';
import { getAll, put, getSetting, setSetting } from '../db.js';
import { loadConfig } from '../config.js';
import { ai } from '../ai/index.js';
import { tierPicker } from '../ai/tier.js';
import { createTimer } from '../timer.js';
import { logSession } from '../sessions.js';
import { fmtDate } from '../dates.js';
import { TASK1, TASK2, PART1, PART2, T2_TYPES, findT1, findT2, findP1, findP2, t1DataText } from '../data/ielts.js';
import { task1Visual } from '../ielts-chart.js';
import { createDictation, dictationSupported } from '../dictation.js';
import {
  MODES, W_CRITERIA, S_CRITERIA, S_PRON, MIN_WORDS, PRACTICE_RANGE, TASK_MINUTES, TINY_WORDS,
  wordCount, lengthNote, sanitizeBands, summarise, wpm, steadyAt,
} from '../ielts-engine.js';

export const title = 'โหมด IELTS';
const BASE = '/ielts';
const DRAFT_KEY = 'ieltsDraft';
const CUSTOM = '__custom';
const RANDOM = '__random';
const rand = (list) => list[Math.floor(Math.random() * list.length)];
const fmtBand = (b) => (Number.isFinite(b) ? b.toFixed(1) : '—');
const DISCLAIMER = 'band ในหน้านี้เป็นค่าประมาณจาก AI เทียบกับเกณฑ์สาธารณะของ IELTS ไม่ใช่คะแนนสอบจริง ใช้ดูแนวโน้มและจุดที่ควรแก้ ผู้ตรวจจริงอาจให้ต่างไปได้';

export async function render(root, params) {
  if (params.mode === 'view' && params.id) return view(root, params.id);
  if (params.mode && MODES[params.mode]) return MODES[params.mode].kind === 'writing' ? writing(root, params.mode) : speaking(root, params.mode);
  if (params.mode) { root.append(h('h1', {}, 'ไม่พบหน้านี้'), link('กลับ', '#' + BASE)); return; }
  return home(root);
}

/* ================= หน้าแรก ================= */
async function home(root) {
  const cfg = await loadConfig();
  const subs = (await getAll('submissions')).filter((s) => s.module === 'ielts').sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const draft = await getSetting(DRAFT_KEY, null);
  const target = Number(cfg.ieltsTarget) || 7;
  const real = (kind) => subs.filter((s) => s.ielts?.kind === kind && !s.ielts.isMock && Number.isFinite(s.ielts.estimate?.band)).reverse().map((s) => s.ielts.estimate.band);
  const trend = (kind, name) => {
    const st = steadyAt(real(kind), target);
    if (!st.values.length) return h('li', {}, `${name}: ยังไม่มีค่าประมาณ`);
    return h('li', {}, `${name} ${st.values.length} ครั้งล่าสุด: ${st.values.map(fmtBand).join(', ')} — `,
      st.met ? badge(`ถึงเป้า ${fmtBand(target)} ครบ 3 ครั้งติด`, 'good') : st.enough ? badge(`ยังไม่ถึงเป้า ${fmtBand(target)} ทุกครั้ง`) : badge(`ต้องมี 3 ครั้งจึงสรุปได้ (เป้า ${fmtBand(target)})`));
  };
  const mb = (m) => h('a', { class: 'btn', href: `#${BASE}/${m}` }, MODES[m].label);

  add(root,
    h('h1', {}, 'โหมด IELTS'),
    notice('', DISCLAIMER),
    draft && MODES[draft.mode] && notice('warn', `มีร่าง ${MODES[draft.mode].label} ที่ยังไม่ได้ส่ง (${draft.parts.map((p) => `${p.key.toUpperCase()} ${wordCount(p.text)} คำ`).join(' · ')}) `, link('ทำต่อ', `#${BASE}/${draft.mode}`)),
    card('Writing — แบบสอบคอมพิวเตอร์',
      h('p', { class: 'muted' }, 'พิมพ์คำตอบ มีตัวนับคำ ไม่มีตัวตรวจสะกด เวลาแนะนำ Task 1 = 20 นาที Task 2 = 40 นาที (Task 2 มีน้ำหนักเป็น 2 เท่าของ Task 1)'),
      h('div', { class: 'row wrap' }, mb('w-full'), mb('w-t1'), mb('w-t2'))),
    card('Speaking',
      h('p', { class: 'muted' }, 'พูดตอบตามโจทย์ ระบบถอดเสียงเป็นข้อความ แก้เฉพาะคำที่ฟังผิด แล้วรับค่าประมาณ 3 ด้าน (การออกเสียงประเมินจากข้อความไม่ได้ ',
        link('ฝึกที่ห้องออกเสียง', '#/pron'), ')'),
      h('div', { class: 'row wrap' }, mb('s-full'), mb('s-p1'), mb('s-p2'), mb('s-p3'))),
    card('แนวโน้มค่าประมาณ',
      h('ul', { class: 'list' }, trend('writing', 'Writing'), trend('speaking', 'Speaking (ไม่รวมออกเสียง)')),
      h('p', { class: 'muted' }, 'นับเฉพาะผลจาก Claude (ไม่นับโหมดจำลอง) และดู 3 ครั้งล่าสุด ไม่ดูครั้งที่ดีที่สุดครั้งเดียว เปลี่ยนเป้าได้ที่หน้าตั้งค่า')),
    card('ประวัติ', subs.length
      ? h('ul', { class: 'list' }, subs.slice(0, 30).map((s) => h('li', {}, h('a', { class: 'item-link', href: `#${BASE}/view/${s.id}` },
        h('strong', {}, MODES[s.ielts?.mode]?.label || s.title || 'IELTS'), ' ',
        s.ielts?.estimate ? badge(`≈ ${fmtBand(s.ielts.estimate.band)}`, s.ielts.isMock ? '' : 'good') : badge('ยังไม่ประเมิน'),
        s.ielts?.isMock && badge('จำลอง'), h('br'), h('small', { class: 'muted' }, fmtDate(s.createdAt.slice(0, 10)))))))
      : h('p', { class: 'empty' }, 'ยังไม่มีงานในโหมดนี้')));
}

/* ================= Writing ================= */
function promptOf(part) {
  if (part.custom) return { prompt: part.custom.prompt, data: part.custom.data || '', t1: null, custom: true };
  if (part.key === 't1') { const t = findT1(part.promptId); return { prompt: t ? `${t.prompt}\n${t.rubric}` : '', data: t1DataText(t), t1: t }; }
  const t = findT2(part.promptId); return { prompt: t ? `${t.prompt}\n${t.rubric}` : '', data: '', t1: null };
}

async function writing(root, mode) {
  const M = MODES[mode];
  const info = await ai.info();
  const draft = await getSetting(DRAFT_KEY, null);
  const stage = h('div');
  add(root,
    h('p', {}, link('← โหมด IELTS', '#' + BASE)),
    h('h1', {}, M.label),
    info.isMock && notice('warn', 'กำลังใช้โหมดจำลอง — ฝึกพิมพ์และจับเวลาได้ แต่ band ที่ได้คิดจากความยาวเท่านั้น ', link('ไปตั้งค่า AI จริง', '#/settings')),
    stage);
  let cleanup = () => {};
  setup();
  return () => cleanup();

  function setup() {
    const pickers = M.tasks.map((key) => {
      const list = key === 't1' ? TASK1 : TASK2;
      const sel = select([[RANDOM, 'สุ่มโจทย์'], ...list.map((t) => [t.id, key === 't1' ? t.title : `${T2_TYPES[t.type]} — ${t.prompt.slice(0, 70)}…`]), [CUSTOM, 'โจทย์ของฉันเอง (เช่น จากชุดตัวอย่างทางการ)']], RANDOM, { 'data-task': key });
      const cPrompt = h('textarea', { lang: 'en', rows: 4, placeholder: 'วางโจทย์ภาษาอังกฤษ' });
      const cData = key === 't1' ? h('textarea', { lang: 'en', rows: 4, placeholder: 'พิมพ์ข้อมูลจากกราฟ/ตารางเป็นข้อความ เช่น 2010: 41%, 2025: 29% … (AI มองไม่เห็นรูป จึงต้องมีข้อมูลนี้เพื่อตรวจความถูกต้อง)' }) : null;
      const box = h('div', { hidden: true }, field('โจทย์', cPrompt), cData && field('ข้อมูลในภาพ', cData));
      sel.onchange = () => { box.hidden = sel.value !== CUSTOM; };
      return { key, sel, cPrompt, cData, box };
    });
    const go = () => {
      const parts = [];
      for (const p of pickers) {
        if (p.sel.value === CUSTOM) {
          if (!p.cPrompt.value.trim()) { toast(`ใส่โจทย์ของ ${p.key.toUpperCase()} ก่อน`); return; }
          parts.push({ key: p.key, promptId: null, custom: { prompt: p.cPrompt.value.trim(), data: p.cData?.value.trim() || '' }, text: '' });
        } else {
          const list = p.key === 't1' ? TASK1 : TASK2;
          parts.push({ key: p.key, promptId: p.sel.value === RANDOM ? rand(list).id : p.sel.value, custom: null, text: '' });
        }
      }
      exam(parts, 0);
    };
    const resume = draft && draft.mode === mode;
    fill(stage,
      resume && notice('warn', `มีร่างที่ยังไม่ได้ส่ง (${draft.parts.map((p) => `${p.key.toUpperCase()} ${wordCount(p.text)} คำ`).join(' · ')} · ใช้เวลาไปแล้ว ${Math.round((draft.elapsed || 0) / 60)} นาที) `,
        btn('ทำต่อจากร่าง', () => exam(draft.parts, draft.elapsed || 0), 'primary')),
      card('เลือกโจทย์', pickers.map((p) => h('div', {}, field(p.key === 't1' ? 'Task 1 (กราฟ/ตาราง/ขั้นตอน)' : 'Task 2 (เรียงความ)', p.sel), p.box)),
        h('p', { class: 'muted' }, `เวลา ${M.minutes} นาที · ปิดพจนานุกรมและตัวช่วยทั้งหมด · ช่องพิมพ์ปิดตัวตรวจสะกดเหมือนข้อสอบคอมพิวเตอร์ (บน iPad ให้ปิด "แก้ไขอัตโนมัติ" ของแป้นพิมพ์ด้วย)`),
        btn(resume ? 'เริ่มใหม่ (ทิ้งร่างเดิม)' : 'เริ่มทำข้อสอบ', go, resume ? '' : 'primary')));
  }

  function exam(parts, elapsedBefore) {
    const total = M.minutes * 60;
    let done = false;
    const timer = createTimer({ mode: 'down', seconds: Math.max(1, total - elapsedBefore), onEnd: () => { toast('หมดเวลา — ระบบส่งงานให้แล้ว', 6000); submit(); } });
    const used = () => elapsedBefore + timer.elapsed();
    const clock = h('span', { class: 'exam-clock' }, timer.el);
    const hideClock = h('input', { type: 'checkbox' });
    hideClock.onchange = () => { clock.hidden = hideClock.checked; };
    let saveT = 0;
    const saveDraft = () => { clearTimeout(saveT); saveT = setTimeout(() => { if (!done) setSetting(DRAFT_KEY, { mode, parts: parts.map((p) => ({ ...p })), elapsed: used(), savedAt: new Date().toISOString() }, { auto: true }); }, 600); };
    const warn = setInterval(() => {
      const left = total - used();
      clock.classList.toggle('warn', left <= 600 && left > 300);
      clock.classList.toggle('warn2', left <= 300);
    }, 1000);

    const panels = parts.map((p) => {
      const q = promptOf(p);
      const ta = h('textarea', { class: 'exam-input', lang: 'en', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', autocorrect: 'off', 'data-gramm': 'false', 'aria-label': `คำตอบ ${p.key.toUpperCase()}`, value: p.text });
      const wc = h('span', { class: 'wc' });
      const hint = h('small', { class: 'muted' });
      const paint = () => {
        const n = wordCount(ta.value);
        wc.textContent = `Word count: ${n}`;
        const [lo, hi] = PRACTICE_RANGE[p.key];
        hint.textContent = n < MIN_WORDS[p.key] ? `ขั้นต่ำ ${MIN_WORDS[p.key]} คำ` : n < lo ? `ถึงขั้นต่ำแล้ว · ช่วงซ้อมที่เสนอ ${lo}–${hi}` : n <= hi ? 'อยู่ในช่วงซ้อมที่เสนอ' : 'เกินช่วงซ้อมที่เสนอ — เผื่อเวลาตรวจทาน';
      };
      ta.oninput = () => { p.text = ta.value; paint(); saveDraft(); };
      paint();
      const question = h('div', { class: 'exam-q', lang: 'en' },
        h('p', { class: 'muted' }, `You should spend about ${TASK_MINUTES[p.key]} minutes on this task.`),
        h('p', { class: 'en pre' }, q.prompt),
        q.t1 && task1Visual(q.t1),
        q.custom && q.data && h('pre', { class: 'custom-data' }, q.data));
      return { p, el: h('div', { class: 'exam-panel', 'data-task': p.key }, question, h('div', { class: 'exam-answer' }, ta, h('div', { class: 'wc-row' }, wc, hint))), ta };
    });
    let active = 0;
    const tabs = parts.length > 1 ? h('div', { class: 'row exam-tabs', role: 'tablist' }, panels.map((x, i) => btn(`Task ${x.p.key.slice(1)}`, () => show(i), '', { role: 'tab', 'data-tab': x.p.key }))) : null;
    const body = h('div');
    function show(i) {
      active = i;
      fill(body, panels[i].el);
      tabs?.querySelectorAll('[role=tab]').forEach((b, k) => b.setAttribute('aria-selected', String(k === i)));
    }
    async function submit() {
      if (done) return;
      done = true;
      clearInterval(warn); clearTimeout(saveT); timer.pause();
      panels.forEach((x) => { x.p.text = x.ta.value; });
      const secs = used();
      timer.destroy();
      await setSetting(DRAFT_KEY, null, { auto: true });
      const sub = {
        id: uid(), rootId: null, version: 1, module: 'ielts', skill: 'writing', taskId: mode, taskType: `ielts-${mode}`, title: M.label, level: '',
        text: parts.map((p) => p.text.trim()).filter(Boolean).join('\n\n'),
        parts: parts.map((p) => { const q = promptOf(p); return { key: p.key, promptId: p.promptId, prompt: q.prompt, data: q.data, custom: !!p.custom, text: p.text, words: wordCount(p.text) }; }),
        durationSec: secs, result: null, ielts: { kind: 'writing', mode, estimate: null }, createdAt: new Date().toISOString(),
      };
      await put('submissions', sub);
      await logSession({ minutes: Math.max(1, secs / 60), skill: 'writing', module: 'ielts', kind: 'mock', note: M.label });
      rateStage(stage, sub, info);
    }
    fill(stage,
      h('div', { class: 'exam-bar' }, clock, h('label', { class: 'opt' }, hideClock, ' ซ่อนเวลา'), tabs, btn('ส่งงาน', async () => {
        if (used() < total - 5 && !(await confirmDialog('ส่งงานก่อนหมดเวลา? ส่งแล้วแก้ไม่ได้', 'ส่งงาน'))) return;
        submit();
      }, 'primary')),
      body);
    show(0);
    timer.start();
    panels[0].ta.focus();
    cleanup = () => { if (!done) { clearTimeout(saveT); setSetting(DRAFT_KEY, { mode, parts: parts.map((p) => ({ ...p, text: panels.find((x) => x.p === p)?.ta.value ?? p.text })), elapsed: used(), savedAt: new Date().toISOString() }, { auto: true }); } clearInterval(warn); timer.destroy(); };
  }
}

/* ================= Speaking ================= */
async function speaking(root, mode) {
  const M = MODES[mode];
  const cfg = await loadConfig();
  const info = await ai.info();
  const canDictate = dictationSupported();
  const stage = h('div');
  add(root,
    h('p', {}, link('← โหมด IELTS', '#' + BASE)),
    h('h1', {}, M.label),
    info.isMock && notice('warn', 'กำลังใช้โหมดจำลอง — ฝึกพูดได้ แต่ band คิดจากความยาวเท่านั้น ', link('ไปตั้งค่า AI จริง', '#/settings')),
    !canDictate && notice('warn', 'เบราว์เซอร์นี้ถอดเสียงพูดไม่ได้ (ลอง Chrome บนพีซี หรือ Safari บน iPad) — พูดแล้วพิมพ์สิ่งที่พูดลงช่องเองได้ แต่จะไม่เห็นความคล่องจริง'),
    stage);
  let stopAll = () => {};
  setup();
  return () => stopAll();

  function setup() {
    const need = new Set(M.parts);
    const p1 = need.has('p1') ? select([[RANDOM, 'สุ่มหัวข้อ'], ...PART1.map((x) => [x.id, x.topic]), [CUSTOM, 'คำถามของฉันเอง']], RANDOM) : null;
    const p2 = need.has('p2') ? select([[RANDOM, 'สุ่มบัตรหัวข้อ'], ...PART2.map((x) => [x.id, x.cue]), [CUSTOM, 'บัตรหัวข้อของฉันเอง']], RANDOM) : null;
    const c1 = h('textarea', { lang: 'en', rows: 4, placeholder: 'คำถาม Part 1 บรรทัดละข้อ' });
    const c2 = h('textarea', { lang: 'en', rows: 4, placeholder: 'บรรทัดแรก = หัวข้อ (Describe …) บรรทัดถัดไป = หัวข้อย่อย' });
    const c3 = h('textarea', { lang: 'en', rows: 4, placeholder: 'คำถาม Part 3 บรรทัดละข้อ' });
    const box1 = h('div', { hidden: true }, field('คำถาม Part 1', c1));
    const box2 = h('div', { hidden: true }, field('บัตรหัวข้อ Part 2', c2), need.has('p3') && field('คำถาม Part 3', c3));
    if (p1) p1.onchange = () => { box1.hidden = p1.value !== CUSTOM; };
    if (p2) p2.onchange = () => { box2.hidden = p2.value !== CUSTOM; };
    const lines = (t) => t.value.split('\n').map((x) => x.trim()).filter(Boolean);
    fill(stage, card('เลือกโจทย์',
      p1 && h('div', {}, field('Part 1 — คำถามเรื่องตัวเอง (4–5 นาที)', p1), box1),
      p2 && h('div', {}, field(need.has('p3') ? 'Part 2 บัตรหัวข้อ (พูด 1–2 นาที) + Part 3 อภิปรายต่อ (4–5 นาที)' : 'Part 2 บัตรหัวข้อ (เตรียม 1 นาที พูด 1–2 นาที)', p2), box2),
      h('p', { class: 'muted' }, 'ในห้องสอบจริงผู้คุมสอบถามทีละข้อ ที่นี่ให้อ่านคำถามแล้วพูดตอบต่อกันไป ตอบให้มีเหตุผลหรือตัวอย่าง ไม่ใช่คำเดียว'),
      btn('เริ่ม', () => {
        const parts = [];
        if (p1) {
          const set = p1.value === CUSTOM ? { topic: 'Custom', questions: lines(c1) } : p1.value === RANDOM ? rand(PART1) : findP1(p1.value);
          if (!set.questions.length) { toast('ใส่คำถาม Part 1 ก่อน'); return; }
          parts.push({ key: 'p1', label: 'Part 1', setId: set.id || null, questions: set.questions, text: '', seconds: 0 });
        }
        if (p2) {
          let c;
          if (p2.value === CUSTOM) { const l = lines(c2); c = { cue: l[0] || '', bullets: l.slice(1), part3: lines(c3) }; }
          else c = p2.value === RANDOM ? rand(PART2) : findP2(p2.value);
          if (!c.cue) { toast('ใส่บัตรหัวข้อ Part 2 ก่อน'); return; }
          if (need.has('p3') && !c.part3.length) { toast('ใส่คำถาม Part 3 ก่อน'); return; }
          parts.push({ key: 'p2', label: 'Part 2', cardId: c.id || null, cue: c.cue, bullets: c.bullets, notes: '', text: '', seconds: 0 });
          if (need.has('p3')) parts.push({ key: 'p3', label: 'Part 3', cardId: c.id || null, questions: c.part3, text: '', seconds: 0 });
        }
        runPart(parts, 0);
      }, 'primary')));
  }

  function runPart(parts, i) {
    stopAll();
    const part = parts[i];
    const last = i === parts.length - 1;
    const ta = h('textarea', { lang: 'en', spellcheck: 'false', rows: 7, placeholder: canDictate ? 'ข้อความที่ถอดได้จะขึ้นที่นี่ — แก้ได้หลังหยุดพูด' : 'พิมพ์สิ่งที่พูด', value: part.text });
    const live = h('p', { class: 'live muted', lang: 'en', 'aria-live': 'off' });
    const wc = h('small', { class: 'muted' });
    const paintWc = () => { wc.textContent = `${wordCount(ta.value)} คำ · พูดไป ${Math.round(part.seconds)} วินาที`; };
    ta.oninput = () => { part.text = ta.value; paintWc(); };
    const talkMax = part.key === 'p2' ? 120 : 0;
    const timer = createTimer({ mode: talkMax ? 'down' : 'up', seconds: talkMax, onEnd: () => { toast('ครบ 2 นาที — หยุดพูด'); stopTalk(); } });
    let prep = null;
    let secsBefore = part.seconds;
    const dict = canDictate ? createDictation({
      lang: cfg.speechLang || 'en-GB',
      onUpdate: (fin, interim) => { ta.value = fin; part.text = fin; live.textContent = interim; paintWc(); },
      onError: () => toast('เข้าถึงไมโครโฟนไม่ได้ — พิมพ์สิ่งที่พูดเองได้', 5000),
    }) : null;
    const talkBtn = btn('เริ่มพูด', () => (timer.running() ? stopTalk() : startTalk()), 'primary');
    function startTalk() {
      prep?.destroy(); prep = null;
      secsBefore = part.seconds;
      timer.reset(); timer.start();
      ta.readOnly = !!dict;
      dict?.start(ta.value);
      talkBtn.textContent = 'หยุด';
      tick = setInterval(() => { part.seconds = secsBefore + (talkMax ? Math.min(talkMax, timer.elapsed()) : timer.elapsed()); paintWc(); }, 1000);
    }
    let tick = 0;
    function stopTalk() {
      if (!timer.running() && !dict?.running()) return;
      timer.pause(); clearInterval(tick);
      part.seconds = secsBefore + (talkMax ? Math.min(talkMax, timer.elapsed()) : timer.elapsed());
      dict?.stop();
      ta.readOnly = false; live.textContent = '';
      talkBtn.textContent = 'พูดต่อ';
      paintWc();
    }
    stopAll = () => { stopTalk(); prep?.destroy(); timer.destroy(); clearInterval(tick); };

    let qBox;
    if (part.key === 'p2') {
      const notes = h('textarea', { lang: 'en', rows: 3, placeholder: 'โน้ตระหว่างเตรียม (ไม่ถูกประเมิน)', value: part.notes });
      notes.oninput = () => { part.notes = notes.value; };
      const prepBtn = btn('เริ่มเตรียม 1 นาที', () => {
        prep = createTimer({ mode: 'down', seconds: 60, onEnd: () => { toast('หมดเวลาเตรียม — เริ่มพูด'); startTalk(); } });
        prepSlot.replaceChildren(h('span', {}, 'เวลาเตรียม '), prep.el);
        prep.start();
      });
      const prepSlot = h('span', { class: 'row' }, prepBtn);
      qBox = card('บัตรหัวข้อ (Part 2)', h('div', { class: 'cue-card', lang: 'en' }, h('p', {}, h('strong', {}, part.cue)), part.bullets.length && h('p', {}, 'You should say:'),
        h('ul', {}, part.bullets.map((b) => h('li', {}, b)))),
        h('p', { class: 'muted' }, 'เตรียม 1 นาที (จดโน้ตได้) แล้วพูด 1–2 นาที ระบบหยุดเองเมื่อครบ 2 นาที'), prepSlot, notes);
    } else {
      qBox = card(part.key === 'p1' ? 'คำถาม Part 1' : 'คำถาม Part 3 (อภิปรายเชิงลึก)', h('ol', { lang: 'en', class: 'en' }, part.questions.map((q) => h('li', {}, q))),
        h('p', { class: 'muted' }, part.key === 'p1' ? 'ตอบแต่ละข้อ 2–3 ประโยค (ตอบตรง + เหตุผล/ตัวอย่าง)' : 'ตอบยาวขึ้น ให้เหตุผล เปรียบเทียบ ยกตัวอย่าง และพูดถึงข้อยกเว้น'));
    }
    fill(stage,
      h('p', { class: 'muted' }, `ส่วนที่ ${i + 1}/${parts.length}`),
      qBox,
      card('คำตอบของคุณ', h('div', { class: 'row' }, talkBtn, h('strong', {}, timer.el), wc), live, ta,
        h('div', { class: 'row' },
          i > 0 && btn('← ส่วนก่อนหน้า', () => { stopTalk(); runPart(parts, i - 1); }),
          btn(last ? 'จบ — ตรวจ transcript' : 'ส่วนถัดไป →', () => { stopTalk(); part.text = ta.value; last ? review(parts) : runPart(parts, i + 1); }, 'primary'))));
    paintWc();
  }

  function review(parts) {
    stopAll(); stopAll = () => {};
    const areas = parts.map((p) => {
      const ta = h('textarea', { lang: 'en', spellcheck: 'false', rows: 6, value: p.text });
      const wc = h('small', { class: 'muted' }, `${wordCount(p.text)} คำ · ${Math.round(p.seconds)} วินาที`);
      ta.oninput = () => { p.text = ta.value; wc.textContent = `${wordCount(p.text)} คำ · ${Math.round(p.seconds)} วินาที`; };
      return h('div', {}, field(p.label, ta), wc);
    });
    fill(stage, card('ตรวจ transcript ก่อนประเมิน',
      notice('warn', 'แก้เฉพาะคำที่เครื่องฟังผิดจากที่พูดจริง อย่าเกลาไวยากรณ์หรือเปลี่ยนคำให้ดีขึ้น ไม่เช่นนั้นค่าประมาณจะสูงกว่าความสามารถจริง'),
      areas,
      btn('บันทึกและไปขั้นประเมิน', async () => {
        if (!parts.some((p) => p.text.trim())) { toast('ยังไม่มีข้อความ'); return; }
        const secs = parts.reduce((a, p) => a + p.seconds, 0);
        const sub = {
          id: uid(), rootId: null, version: 1, module: 'ielts', skill: 'spoken-production', taskId: mode, taskType: `ielts-${mode}`, title: M.label, level: '',
          text: parts.map((p) => p.text.trim()).filter(Boolean).join('\n\n'),
          parts: parts.map((p) => ({ key: p.key, label: p.label, prompt: p.key === 'p2' ? [p.cue, ...p.bullets].join('\n') : p.questions.join('\n'), text: p.text, words: wordCount(p.text), seconds: Math.round(p.seconds) })),
          durationSec: Math.round(secs), result: null, ielts: { kind: 'speaking', mode, estimate: null }, createdAt: new Date().toISOString(),
        };
        await put('submissions', sub);
        await logSession({ minutes: Math.max(1, secs / 60), skill: 'spoken-production', module: 'ielts', kind: 'mock', note: M.label });
        rateStage(stage, sub, info);
      }, 'primary')));
  }
}

/* ================= ขั้นประเมิน (ใช้ร่วมกัน) ================= */
function specOf(sub) {
  if (sub.ielts.kind === 'speaking') return [{ key: 'sp', ids: S_CRITERIA.map((c) => c.id), text: sub.parts.map((p) => p.text).join('\n'), words: null }];
  return sub.parts.map((p) => ({ key: p.key, ids: W_CRITERIA[p.key].map((c) => c.id), text: p.text, words: p.words }));
}

function rateStage(stage, sub, info) {
  // ย้ายที่อยู่ไปหน้าของงานนี้ (ไม่วาดหน้าใหม่) เพื่อให้ลิงก์ "ทำอีกชุด" และการรีเฟรชหน้าไม่หลุดกลับไปหน้าเริ่มข้อสอบ
  const here = `#${BASE}/view/${sub.id}`;
  if (location.hash !== here) history.replaceState(null, '', here);
  const tier = tierPicker(info);
  const out = h('div');
  const notes = sub.ielts.kind === 'writing'
    ? sub.parts.map((p) => { const n = lengthNote(p.key, p.words); return h('li', {}, `Task ${p.key.slice(1)}: `, n.level === 'ok' ? n.text : h('strong', {}, n.text)); })
    : sub.parts.map((p) => h('li', {}, `${p.label}: ${p.words} คำ · ${p.seconds} วินาที${wpm(p.words, p.seconds) ? ` · ราว ${wpm(p.words, p.seconds)} คำ/นาที` : ''}`));
  const go = btn('ประเมิน band (ค่าประมาณ)', async () => {
    go.disabled = true; go.textContent = 'กำลังประเมิน…';
    try { await rate(sub, info, tier.tier()); fill(out, await bandsView(sub)); go.remove(); tier.el?.remove(); }
    catch (e) { toast(e.message, 7000); go.disabled = false; go.textContent = 'ลองประเมินอีกครั้ง'; }
  }, 'primary');
  fill(stage,
    notice('good', 'บันทึกงานแล้ว — ถ้าออกจากหน้านี้ กลับมาประเมินได้จากประวัติในหน้าโหมด IELTS'),
    card('ก่อนประเมิน', h('ul', { class: 'list' }, notes), tier.el, go, h('p', { class: 'muted' }, DISCLAIMER)),
    out);
}

async function rate(sub, info, tier) {
  const spec = specOf(sub);
  const kind = sub.ielts.kind;
  const send = kind === 'writing' ? sub.parts.filter((p) => p.words > TINY_WORDS) : sub.parts;
  let raw = { tasks: [], priorities: [] };
  let isMock = info.isMock; let model = 'local';
  if (send.length) {
    const payload = {
      kind,
      tasks: kind === 'writing'
        ? send.map((p) => ({ key: p.key, prompt: p.prompt, data: p.data, text: p.text, words: p.words }))
        : send.map((p) => ({ label: p.label, prompt: p.prompt, text: p.text, words: p.words, seconds: p.seconds, wpm: wpm(p.words, p.seconds) })),
    };
    raw = await ai.generate('ieltsband', payload, { tier });
    isMock = raw.isMock;
    model = raw.isMock ? 'mock' : (tier === 'milestone' ? info.milestoneModel : info.model);
  }
  const clean = sanitizeBands(raw, spec);
  sub.ielts = { ...sub.ielts, tasks: clean.tasks, priorities: clean.priorities, estimate: summarise(kind, clean), isMock: !!isMock, model, tier, ratedAt: new Date().toISOString() };
  await put('submissions', sub);
}

async function bandsView(sub) {
  const cfg = await loadConfig();
  const target = Number(cfg.ieltsTarget) || 7;
  const I = sub.ielts;
  const est = I.estimate;
  const speakingKind = I.kind === 'speaking';
  const basisText = speakingKind ? 'เฉลี่ย 3 ด้าน (ยังไม่รวมการออกเสียง) ปัดลงเป็นครึ่ง band'
    : est.basis === 'both' ? 'รวม Task 1 + Task 2 โดย Task 2 น้ำหนัก 2 เท่า แล้วปัดลงเป็นครึ่ง band (ปัดแบบระวัง เพราะวิธีรวมจริงไม่เปิดเผย)'
      : `จาก Task ${est.basis.slice(1)} อย่างเดียว ปัดลงเป็นครึ่ง band`;
  const gap = Number.isFinite(est.band) ? +(target - est.band).toFixed(1) : null;
  const critList = (key) => (speakingKind ? S_CRITERIA : W_CRITERIA[key]);
  const taskCard = (t) => {
    const mean = est.means?.[t.key];
    return card(speakingKind ? 'Speaking — 3 ด้าน' : `Task ${t.key.slice(1)}${Number.isFinite(mean) ? ` · เฉลี่ย ${mean.toFixed(2)}` : ''}`,
      h('div', { class: 'table-wrap' }, h('table', { class: 'crit' },
        h('thead', {}, h('tr', {}, ['เกณฑ์', 'Band', 'เหตุผล'].map((x) => h('th', { scope: 'col' }, x)))),
        h('tbody', {}, t.criteria.map((c) => {
          const def = critList(t.key).find((d) => d.id === c.id);
          return h('tr', { 'data-crit': c.id },
            h('th', { scope: 'row' }, h('span', { lang: 'en' }, def?.en || c.id), h('br'), h('small', { class: 'muted' }, def?.th || '')),
            h('td', { class: 'band-cell' }, c.band ?? '—'),
            h('td', {}, c.why || '—',
              c.unverified && h('p', {}, badge('ไม่มีหลักฐานที่ยกจากงานจริงได้ — เชื่อถือน้อย')),
              c.evidence.length > 0 && h('details', {}, h('summary', {}, `หลักฐาน ${c.evidence.length}`),
                h('ul', {}, c.evidence.map((e) => h('li', {}, h('q', { lang: 'en' }, e.quote), e.note ? ` — ${e.note}` : '')))),
              c.toNext && h('p', { class: 'to-next' }, h('strong', {}, 'ขึ้นอีกหนึ่ง band: '), c.toNext)));
        }),
        speakingKind && h('tr', {}, h('th', { scope: 'row' }, h('span', { lang: 'en' }, S_PRON.en), h('br'), h('small', { class: 'muted' }, S_PRON.th)),
          h('td', { class: 'band-cell' }, '—'), h('td', {}, 'ประเมินจากข้อความไม่ได้ ', link('ฝึกที่ห้องออกเสียง', '#/pron')))))),
      t.summary && h('p', {}, t.summary));
  };
  return h('div', { class: 'ielts-result' },
    card('ค่าประมาณ band',
      h('p', { class: 'band-big' }, `${speakingKind ? 'Speaking' : 'Writing'} ≈ `, h('strong', { 'data-band': est.band ?? '' }, fmtBand(est.band)), ' ', I.isMock ? badge('ผลจำลอง ไม่นับ') : badge('ไม่ใช่คะแนนจริง')),
      h('p', { class: 'muted' }, basisText),
      gap != null && h('p', {}, gap <= 0 ? badge(`ถึงเป้า ${fmtBand(target)} ในครั้งนี้`, 'good') : `ห่างเป้า ${fmtBand(target)} อีก ${gap.toFixed(1)} band`, ' — ดูแนวโน้ม 3 ครั้งล่าสุดในหน้าโหมด IELTS'),
      h('p', { class: 'muted' }, `ประเมินโดย ${I.model || '—'}${I.tier === 'milestone' ? ' (หลักไมล์)' : ''}`)),
    I.priorities?.length > 0 && card('สิ่งที่ควรแก้ก่อน', h('ol', {}, I.priorities.map((p) => h('li', {}, p)))),
    (I.tasks || []).map(taskCard),
    card('ต่อจากนี้',
      h('div', { class: 'row wrap' },
        link('ส่งงานนี้ไปแก้ประโยคใน "ประโยคของฉัน"', `#/fixer/${sub.id}`, 'btn'),
        !speakingKind && link('ตรวจกลวิธี C1 ที่ใช้เองในงานนี้', `#/c1/scan/${sub.id}`, 'btn'),
        speakingKind && link('ยกระดับคำพูดนี้เป็น C1', '#/c1s/upgrade', 'btn'),
        speakingKind && link('ตรวจกลวิธีพูดที่ใช้เอง', `#/c1s/scan/${sub.id}`, 'btn'),
        link('ทำอีกชุด', `#${BASE}/${I.mode}`, 'btn'),
        link('กลับหน้าโหมด IELTS', '#' + BASE, 'btn'))));
}

async function view(root, id) {
  const sub = (await getAll('submissions')).find((s) => s.id === id && s.module === 'ielts');
  if (!sub) { root.append(h('h1', {}, 'ไม่พบงานนี้'), link('กลับ', '#' + BASE)); return; }
  const info = await ai.info();
  const stage = h('div');
  add(root,
    h('p', {}, link('← โหมด IELTS', '#' + BASE)),
    h('h1', {}, MODES[sub.ielts?.mode]?.label || sub.title),
    h('p', { class: 'muted' }, fmtDate(sub.createdAt.slice(0, 10))),
    stage,
    card('งานที่ส่ง', sub.parts.map((p) => h('details', {}, h('summary', {}, `${p.label || `Task ${p.key.slice(1)}`} · ${p.words} คำ`),
      h('p', { class: 'en pre muted', lang: 'en' }, p.prompt), h('p', { class: 'en pre', lang: 'en' }, p.text || '—')))));
  if (sub.ielts?.estimate) fill(stage, await bandsView(sub));
  else rateStage(stage, sub, info);
}

