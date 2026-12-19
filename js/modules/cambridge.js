// โมดูล Cambridge Lab — ฝึกรูปแบบข้อสอบ Cambridge B2 First (Reading and Use of English)
// เนื้อหาเขียนใหม่ทั้งหมด ตรวจเฉลยในเครื่อง ไม่ใช้ AI ไม่ใช้เครดิต
//   /cambridge        หน้าแรก: รายการแยกตาม Part, สถิติสะสม
//   /cambridge/<id>   ทำชุดหนึ่ง (จับเวลา → ส่งคำตอบ → เฉลยทุกข้อ → ข้อผิด Part 1–4 เข้าคลัง)
import { h, card, btn, badge, toast, fill, add, notice, uid, fmtClock } from '../ui.js';
import { getAll, put } from '../db.js';
import { CAM_TASKS, CAM_PARTS, CAM_FORMAT } from '../data/cambridge.js';
import { gradeTask, scoreOf, passed, errorFor, segments, questionCount, partStats, sentenceAround, PASS, LETTERS } from '../cambridge-engine.js';
import { shuffle } from '../grammar-engine.js';
import { createTimer } from '../timer.js';
import { addError, addCard } from '../vault-api.js';
import { logSession } from '../sessions.js';
import { refresh } from '../router.js';

export const title = 'Cambridge Lab';
const BASE = '/cambridge';
const PART_ORDER = [1, 2, 3, 4, 6, 7];
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);

async function cambridgeAttempts() {
  return (await getAll('attempts')).filter((a) => a.module === 'cambridge').sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

/* ───────────── หน้าแรก ───────────── */
async function home(root) {
  const attempts = await cambridgeAttempts();
  const latest = new Map();
  attempts.forEach((a) => latest.set(a.itemId, a));
  const done = (id) => { const a = latest.get(id); return Boolean(a && passed(a.score, a.total)); };
  const next = CAM_TASKS.find((t) => !done(t.id));
  const stats = partStats(attempts, CAM_TASKS);

  add(root,
    h('h1', {}, 'Cambridge Lab'),
    h('p', { class: 'muted' }, `ฝึกรูปแบบข้อสอบ ${CAM_FORMAT.exam} · ${CAM_FORMAT.summary}`),
    notice('', 'ข้อสอบในหน้านี้เขียนขึ้นใหม่เพื่อฝึกรูปแบบ ไม่ใช่ข้อสอบจริง และผลที่ได้ไม่ใช่ระดับ CEFR ทางการ ข้อสอบตัวอย่างจริงทำได้ฟรีที่เว็บ Cambridge (ลิงก์ในหัวข้อด้านล่าง) แล้วจับเวลาและบันทึกคะแนนที่หน้า "ข้อสอบจำลอง"'),

    card('ขั้นถัดไปที่แนะนำ',
      next
        ? h('div', {},
          h('p', {}, h('a', { class: 'btn primary', href: `#${BASE}/${next.id}` }, `${CAM_PARTS[next.part].name} — ${next.title}`)),
          h('p', { class: 'muted' }, 'ผ่านเมื่อได้ ≥ 70% ทำให้ครบทุก Part ก่อน แล้วค่อยย้อนไปทำชุดที่คะแนนต่ำ'))
        : h('p', {}, 'ผ่านครบทุกชุดแล้ว 👍 ขอเพิ่มชุดข้อสอบหรือเพิ่มระดับ C1 ได้'),
      h('details', {}, h('summary', {}, 'ลำดับการฝึกที่แนะนำและข้อควรรู้'),
        h('ol', {},
          h('li', {}, 'ทำแต่ละชุดแบบจับเวลา 1 รอบ โดยไม่เปิดพจนานุกรม และตอบให้ครบทุกข้อ (ข้อสอบจริงไม่หักคะแนนเมื่อตอบผิด)'),
          h('li', {}, 'ดูเฉลยทุกข้อ รวมข้อที่ถูก เพราะบางข้อถูกโดยเดา'),
          h('li', {}, 'ข้อที่ผิดใน Part 1–4 จะเข้า "คลังข้อผิดพลาด" ให้อัตโนมัติ ส่วน Part 1 กดเก็บวลีเข้า "คลัง" ได้'),
          h('li', {}, 'ทำซ้ำชุดเดิมได้หลัง 1 สัปดาห์ เพื่อดูว่าจำรูปแบบได้หรือยัง แต่คะแนนชุดซ้ำอย่านับเป็นความก้าวหน้าจริง'),
          h('li', {}, 'เวลาในแต่ละชุดเป็นเวลาแนะนำ ข้อสอบจริงทั้ง Paper มี 75 นาที')))),

    stats.length ? card('สถิติสะสมรายส่วน',
      h('div', { class: 'table-wrap' }, h('table', {},
        h('thead', {}, h('tr', {}, ['ส่วน', 'ทำแล้ว (ครั้ง)', 'ถูกสะสม', 'เวลาเฉลี่ย / แนะนำ'].map((t) => h('th', {}, t)))),
        h('tbody', {}, stats.map((s) => {
          const rec = CAM_TASKS.filter((t) => t.part === s.part).map((t) => t.minutes);
          return h('tr', {}, h('td', {}, CAM_PARTS[s.part].name), h('td', {}, String(s.runs)), h('td', {}, `${s.right}/${s.total} (${pct(s.right, s.total)}%)`),
            h('td', {}, `${fmtClock(s.avgSec)} / ${fmtClock(Math.round((rec.reduce((x, y) => x + y, 0) / rec.length) * 60))}`));
        }))))) : null,

    ...PART_ORDER.map((p) => {
      const part = CAM_PARTS[p];
      const tasks = CAM_TASKS.filter((t) => t.part === p);
      return card(part.name,
        h('p', {}, part.th),
        h('details', {}, h('summary', {}, 'เทคนิคของส่วนนี้'), h('p', {}, part.tip)),
        h('ul', { class: 'list' }, tasks.map((t) => {
          const last = latest.get(t.id);
          return h('li', {}, h('a', { class: 'item-link', href: `#${BASE}/${t.id}` },
            h('strong', { lang: 'en' }, t.title), ' ', done(t.id) && badge('ผ่านแล้ว', 'good'), h('br'),
            h('small', { class: 'muted' }, `ระดับ ${t.level} · ${questionCount(t)} ข้อ · ${t.minutes} นาที`),
            last && h('div', {}, h('small', {}, `ล่าสุด: ${last.score}/${last.total}`))));
        })));
    }),

    card('Part 5 (บทอ่านปรนัย) และข้อสอบจริงของ Cambridge',
      h('p', {}, 'Part 5 ของ B2 First คือบทอ่านที่มีคำถามปรนัย 6 ข้อ ซึ่งตรงกับแบบฝึกใน Reading Lab'),
      h('div', { class: 'row' },
        h('a', { class: 'btn', href: '#/reading' }, 'ไป Reading Lab'),
        h('a', { class: 'btn', href: CAM_FORMAT.source, target: '_blank', rel: 'noopener noreferrer' }, 'คู่มือ B2 First (Cambridge)'),
        h('a', { class: 'btn', href: '#/mock' }, 'ข้อสอบจำลอง (จับเวลา)'))));
}

/* ───────────── ส่วนประกอบของข้อ ───────────── */
const mkInput = (label, width) => h('input', { type: 'text', lang: 'en', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', 'aria-label': label, placeholder: label, style: width ? `width:${width}` : null });

/** สร้างตัวควบคุมของงานชิ้นหนึ่ง คืน { node, controls[], read(): responses[], decorate(results) } */
function buildControls(task) {
  const part = CAM_PARTS[task.part];
  const type = part.type;
  let controls;
  let body;

  const paragraphs = (render) => h('div', { class: 'cam-text', lang: 'en' }, segments(task.text).map((para) => h('p', {}, para.map((x) => (typeof x === 'number' ? render(x) : x)))));

  if (type === 'mcCloze') {
    controls = task.gaps.map((g, i) => {
      const order = shuffle(g.options.map((_, k) => k));
      return h('select', { 'aria-label': `ช่องว่างที่ ${i + 1}` },
        h('option', { value: '' }, `(${i + 1})`),
        order.map((k, pos) => h('option', { value: String(k) }, `${LETTERS[pos]}  ${g.options[k]}`)));
    });
    body = card('บทอ่าน — เลือกคำที่เหมาะสมที่สุดในแต่ละช่อง', paragraphs((n) => controls[n - 1]));
  } else if (type === 'openCloze') {
    controls = task.gaps.map((_, i) => mkInput(`(${i + 1})`, '7.5rem'));
    body = card('บทอ่าน — เติมคำเดียวในแต่ละช่อง', paragraphs((n) => controls[n - 1]));
  } else if (type === 'wordFormation') {
    controls = task.gaps.map((_, i) => mkInput(`(${i + 1})`, '9rem'));
    body = card('บทอ่าน — เปลี่ยนรูปคำที่ให้ แล้วเติมในช่อง',
      paragraphs((n) => h('span', { class: 'gapwrap' }, controls[n - 1], ' ', h('strong', { class: 'stem' }, task.gaps[n - 1].base))));
  } else if (type === 'keyWord') {
    controls = task.items.map((_, i) => mkInput(`ช่องข้อ ${i + 1} (2–5 คำ)`, 'min(100%, 17rem)'));
    body = card('เขียนประโยคที่สองให้ความหมายเหมือนประโยคแรก',
      h('p', { class: 'muted' }, 'เติม 2–5 คำ (รวม key word) ห้ามเปลี่ยนรูป key word และเขียนเฉพาะคำที่เติมในช่อง'),
      h('ol', { class: 'list kw-list', lang: 'en' }, task.items.map((it, i) => {
        const [before, after] = it.second.split('___');
        return h('li', {}, h('p', { class: 'en q-sentence' }, it.first), h('p', {}, badge(it.key), ' (key word)'),
          h('p', { class: 'en q-sentence' }, before, controls[i], after));
      })));
  } else if (type === 'gappedText') {
    controls = task.answers.map((_, i) => h('select', { 'aria-label': `ช่องว่างที่ ${i + 1}` },
      h('option', { value: '' }, `(${i + 1})`), task.sentences.map((_s, k) => h('option', { value: String(k) }, LETTERS[k]))));
    body = h('div', {},
      card('บทอ่าน — เลือกประโยค A–G เติมช่องว่าง (มี 1 ประโยคที่ไม่ได้ใช้)', paragraphs((n) => controls[n - 1])),
      card('ประโยคที่หายไป', h('ul', { class: 'list', lang: 'en' }, task.sentences.map((s, k) => h('li', {}, h('strong', {}, `${LETTERS[k]}  `), h('span', { class: 'en' }, s))))));
  } else {
    controls = task.statements.map((_, i) => h('select', { 'aria-label': `ข้อ ${i + 1}` },
      h('option', { value: '' }, `(${i + 1})`), task.sections.map((s) => h('option', { value: s.id }, s.id))));
    body = h('div', {},
      card('บทอ่าน', task.sections.map((s) => h('div', { lang: 'en', class: 'passage' }, h('h3', {}, `${s.id} — ${s.title}`), h('p', {}, s.text)))),
      card(`${task.lead || 'Which person'} …`, h('ol', { class: 'list', lang: 'en' }, task.statements.map((s, i) => h('li', {}, h('p', { class: 'en' }, `${i + 1}.  … ${s.text}?`), controls[i])))));
  }

  const read = () => controls.map((c) => {
    const v = c.value.trim();
    if (v === '') return null;
    if (type === 'mcCloze' || type === 'gappedText') return Number(v);
    return v;
  });
  return { node: body, controls, read, type };
}

/* ───────────── หน้าทำชุดฝึก ───────────── */
function taskPage(root, task) {
  const part = CAM_PARTS[task.part];
  const total = questionCount(task);
  const nextTask = CAM_TASKS[CAM_TASKS.findIndex((t) => t.id === task.id) + 1];
  add(root,
    h('p', {}, h('a', { href: '#' + BASE }, '← กลับไปหน้า Cambridge Lab')),
    h('h1', { lang: 'en' }, task.title),
    h('div', { class: 'row' }, badge(part.name.split(' · ')[0]), badge(`ระดับ ${task.level}`), badge(`${total} ข้อ`), badge(`${task.minutes} นาที`)));

  const timer = createTimer({ mode: 'down', seconds: task.minutes * 60, onEnd: () => toast('หมดเวลาแนะนำแล้ว ตอบให้ครบแล้วส่งได้เลย') });
  const stage = h('div');
  const result = h('div', { role: 'status', tabindex: '-1' });
  let started = false;
  let submitted = false;

  const start = btn('เริ่มทำ (เริ่มจับเวลา)', () => {
    started = true;
    timer.start();
    const ui = buildControls(task);

    const submit = btn('ส่งคำตอบ', async () => {
      if (submitted) return;
      const responses = ui.read();
      const unanswered = responses.filter((r) => r === null).length;
      submitted = true;
      timer.pause();
      submit.disabled = true;
      ui.controls.forEach((c) => { c.disabled = true; });
      const results = gradeTask(task, responses);
      const score = scoreOf(results);
      const durationSec = timer.elapsed();

      results.forEach((r, i) => {
        const c = ui.controls[i];
        c.classList.add(r.ok ? 'gap-ok' : 'gap-bad');
        c.after(h('span', { class: 'gap-mark', role: 'img', 'aria-label': r.ok ? 'ถูก' : 'ผิด' }, r.ok ? ' ✓' : ' ✗'));
      });

      await put('attempts', { id: uid(), module: 'cambridge', itemId: task.id, part: task.part, level: task.level, score, total, answers: responses, durationSec, createdAt: new Date().toISOString(), detail: results.map((r) => ({ n: r.n, ok: r.ok })) });
      await logSession({ minutes: Math.max(1, durationSec / 60), skill: part.skill, module: 'cambridge', kind: 'loop', note: `${part.name.split(' · ')[0]}: ${task.title}` });
      let saved = 0;
      for (let i = 0; i < total; i++) {
        const e = errorFor(task, i, responses[i]);
        if (e) { await addError(e); saved += 1; }
      }

      const wrong = results.filter((r) => !r.ok);
      const right = results.filter((r) => r.ok);
      const showAnswer = (r) => {
        if (task.sentences) return h('span', {}, `${r.correct} — `, h('span', { lang: 'en', class: 'en' }, r.correctText));
        return h('strong', { lang: 'en' }, r.correct);
      };
      const row = (r) => h('li', {},
        h('div', { class: 'row' }, badge(r.ok ? 'ถูก' : 'ผิด', r.ok ? 'good' : 'bad'), h('strong', {}, `ข้อ ${r.n}`),
          !r.ok && h('span', { class: 'muted' }, r.given === null ? 'ไม่ได้ตอบ' : 'คำตอบของคุณ: ', r.given !== null && h('span', { lang: 'en' }, r.given))),
        !r.ok && h('div', {}, 'คำตอบที่ถูก: ', showAnswer(r), r.accepted && r.accepted.length > 1 ? h('span', { class: 'muted' }, ` (ยอมรับ: ${r.accepted.join(' / ')})`) : null),
        r.reason && !r.ok && h('div', { class: 'muted' }, r.reason),
        h('div', { class: 'muted' }, r.why));

      const vaultCard = task.gaps && task.gaps[0]?.chunk ? card('เก็บวลีเข้าคลัง',
        h('p', { class: 'muted' }, 'เลือกเฉพาะวลีที่อยากนำไปใช้เขียนหรือพูดจริง'),
        h('ul', { class: 'list' }, task.gaps.map((g) => {
          const b = btn('ส่งเข้าคลัง', async () => {
            const { duplicate } = await addCard({ chunk: g.chunk, cue: g.cue, example: sentenceAround(task.text, task.gaps.indexOf(g) + 1, g.options[g.answer]), level: task.level, source: `cambridge:${task.id}` });
            toast(duplicate ? 'มีวลีนี้ในคลังอยู่แล้ว' : 'ส่งเข้าคลังแล้ว');
            b.disabled = true; b.textContent = duplicate ? 'มีอยู่แล้ว' : 'ส่งแล้ว';
          }, 'small');
          return h('li', {}, h('strong', { lang: 'en', class: 'en' }, g.chunk), h('div', { class: 'muted' }, g.cue), b);
        }))) : null;

      fill(result,
        card('ผลแบบฝึก',
          h('p', { class: 'headline' }, `${score}/${total} ข้อ (${pct(score, total)}%)`),
          h('p', { class: 'muted' }, passed(score, total) ? `ถึงเกณฑ์ผ่านของแอป (${PASS * 100}%)` : `ยังไม่ถึงเกณฑ์ผ่านของแอป (${PASS * 100}%)`),
          h('p', { class: 'muted' }, `ใช้เวลา ${fmtClock(durationSec)} จากเวลาแนะนำ ${task.minutes} นาที${unanswered ? ` · ไม่ได้ตอบ ${unanswered} ข้อ (ข้อสอบจริงไม่หักคะแนน ควรเดาเสมอ)` : ''}`),
          saved ? notice('good', `บันทึกข้อที่ตอบผิด ${saved} ข้อไว้ใน "คลังข้อผิดพลาด" แล้ว`) : null,
          h('div', { class: 'row' },
            nextTask && h('a', { class: 'btn primary', href: `#${BASE}/${nextTask.id}` }, 'ชุดถัดไป'),
            btn('ทำชุดนี้อีกครั้ง', () => refresh()),
            h('a', { class: 'btn', href: '#' + BASE }, 'กลับหน้า Cambridge Lab'))),
        wrong.length ? card(`ข้อที่ผิด (${wrong.length})`, h('ul', { class: 'list' }, wrong.map(row))) : card(null, h('p', {}, 'ถูกทุกข้อ 👍')),
        right.length ? card(`ข้อที่ถูก (${right.length}) — อ่านเหตุผลเพื่อแยกว่ารู้จริงหรือเดาถูก`,
          h('details', {}, h('summary', {}, 'แสดงเหตุผลของข้อที่ถูก'), h('ul', { class: 'list' }, right.map(row)))) : null,
        vaultCard);
      result.focus({ preventScroll: true });
      result.scrollIntoView({ block: 'nearest' });
    }, 'primary', { id: 'cam-submit' });

    fill(stage,
      card(null, h('div', { class: 'row' }, h('strong', {}, 'เวลาที่เหลือ'), timer.el)),
      ui.node,
      card(null, h('div', { class: 'row' }, submit)),
      result);
  }, 'primary', { id: 'cam-start' });

  stage.append(card(null,
    h('p', {}, part.th),
    h('p', { class: 'muted' }, part.tip),
    h('p', { class: 'muted' }, `${total} ข้อ · เวลาแนะนำ ${task.minutes} นาที · เนื้อหาจะแสดงเมื่อกดเริ่ม`),
    start));
  root.append(stage);

  return () => {
    const sec = timer.elapsed();
    timer.destroy();
    if (started && !submitted && sec >= 60) logSession({ minutes: Math.max(1, sec / 60), skill: part.skill, module: 'cambridge', kind: 'loop', note: `${part.name.split(' · ')[0]}: ${task.title} (ทำไม่จบ)` });
  };
}

export async function render(root, params) {
  if (params.id) {
    const task = CAM_TASKS.find((t) => t.id === params.id);
    if (!task) { add(root, h('h1', {}, 'ไม่พบชุดนี้'), h('a', { href: '#' + BASE }, '← กลับ')); return undefined; }
    return taskPage(root, task);
  }
  await home(root);
  return undefined;
}
