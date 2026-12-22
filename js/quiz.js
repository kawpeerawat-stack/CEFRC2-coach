// แบบฝึกปรนัยจับเวลา ตรวจด้วยเฉลยในเครื่อง (ใช้ร่วมกันโดย Reading Lab และ Listening Lab)
import { h, card, btn, badge, toast, uid, fill } from './ui.js';
import { put, getAll } from './db.js';
import { createTimer } from './timer.js';
import { logSession } from './sessions.js';
import { refresh } from './router.js';
import { quizPass } from './path-engine.js';
import { QUIZ_FIRST, QUIZ_RETRY } from './data/daily.js';

const TAGS = { detail: 'รายละเอียด', inference: 'อนุมาน', purpose: 'จุดประสงค์', tone: 'น้ำเสียง', vocab: 'คำศัพท์', main: 'ใจความหลัก', tfng: 'True / False / Not Given', reference: 'คำอ้างอิง' };

/**
 * @param opts { item, module, skill, stimulus: Node (บทอ่านหรือเครื่องเล่นเสียง), afterSubmit?: Node, onSubmit?: ({score,total}) => void,
 *               split?: boolean — จอกว้าง: บทอ่านซ้าย คำถามขวา เลื่อนแยกกัน (แบบสอบ IELTS บนคอมพิวเตอร์),
 *               next?: { href, th } — ขั้นต่อไปของบท }
 * @returns cleanup function
 */
export function renderQuiz(root, { item, module, skill, stimulus, afterSubmit, onSubmit, split = false, next = null }) {
  const timer = createTimer({ mode: 'down', seconds: item.minutes * 60, onEnd: () => toast('หมดเวลาแล้ว ส่งคำตอบได้เลย') });
  const result = h('div', { role: 'status' });
  const stage = h('div');

  const start = btn('เริ่มทำ (เริ่มจับเวลา)', () => {
    timer.start();
    const groups = item.questions.map((q, qi) => {
      const name = `${item.id}-${q.id}`;
      const note = h('div');
      const fs = h('fieldset', {},
        h('legend', {}, `${qi + 1}. `, h('span', { lang: 'en' }, q.stem), ' ', badge(TAGS[q.tag] || q.tag)),
        q.options.map((opt, oi) => h('label', { class: 'choice' }, h('input', { type: 'radio', name, value: String(oi) }), h('span', { lang: 'en' }, opt))),
        note);
      return { q, fs, note, name };
    });

    const submit = btn('ส่งคำตอบ', async () => {
      const answers = groups.map((g) => { const c = g.fs.querySelector('input:checked'); return c ? Number(c.value) : null; });
      if (answers.includes(null)) { toast('ยังตอบไม่ครบทุกข้อ'); return; }
      timer.pause();
      submit.disabled = true;
      let score = 0;
      groups.forEach((g, i) => {
        const ok = answers[i] === g.q.answer;
        if (ok) score += 1;
        g.fs.querySelectorAll('input').forEach((el) => { el.disabled = true; });
        fill(g.note,
          badge(ok ? 'ถูก' : 'ผิด', ok ? 'good' : 'bad'),
          !ok && h('span', {}, ' คำตอบที่ถูก: ', h('strong', { lang: 'en' }, g.q.options[g.q.answer])),
          h('p', { class: 'muted' }, g.q.explanation));
      });
      const total = groups.length;
      await put('attempts', { id: uid(), module, itemId: item.id, level: item.level, score, total, answers, durationSec: timer.elapsed(), createdAt: new Date().toISOString() });
      await logSession({ minutes: Math.max(1, timer.elapsed() / 60), skill, module, kind: 'loop', note: item.title });
      const pass = quizPass((await getAll('attempts')).filter((a) => a.module === module && a.itemId === item.id));
      const again = pass ? null : btn('ทำบทนี้ใหม่', () => { window.scrollTo(0, 0); refresh(); }, 'primary', { 'data-again': '' });
      result.replaceChildren(card('ผลแบบฝึก',
        h('p', { class: 'headline' }, `${score}/${total} ข้อ (${Math.round(score / total * 100)}%)`),
        h('div', { class: 'notice ' + (pass ? 'good' : 'warn'), 'data-quiz-pass': pass ? '1' : '0' }, pass ? h('strong', {}, 'ผ่านขั้นนี้แล้ว 🎉 ') : h('strong', {}, 'ยังไม่ผ่าน '),
          pass ? (next ? h('a', { class: 'btn', href: next.href }, `ขั้นต่อไป: ${next.th} →`) : '') : [`ต้องได้ ${QUIZ_FIRST * 100}% ในครั้งแรก อ่านเฉลยด้านบนให้เข้าใจ แล้วทำใหม่ให้ได้ ${QUIZ_RETRY * 100}% `, again]),
        afterSubmit));
      onSubmit?.({ score, total });
      result.scrollIntoView({ block: 'nearest' });
    }, 'primary');

    const timerCard = card(null, h('div', { class: 'row' }, h('strong', {}, 'เวลาที่เหลือ'), timer.el));
    const questions = card('คำถาม', groups.map((g) => g.fs), submit);
    // จอกว้าง (≥ 1000px ตอนกดเริ่ม): เวลาอยู่หัวฝั่งคำถาม (ติดด้านบนเสมอ) แล้วเลื่อนหน้าให้กรอบทั้งสองเต็มจอ
    // จอแคบ: เรียงตามเดิม เวลา → บทอ่าน → คำถาม
    if (split && globalThis.matchMedia?.('(min-width: 1000px)').matches) {
      timerCard.classList.add('quiz-timer');
      const wrap = h('div', { class: 'quiz-split' },
        h('div', { class: 'quiz-pane quiz-stim', tabindex: '0', 'aria-label': 'บทอ่าน (เลื่อนแยกจากคำถาม)' }, stimulus),
        h('div', { class: 'quiz-pane quiz-qs', tabindex: '0', 'aria-label': 'คำถาม (เลื่อนแยกจากบทอ่าน)' }, timerCard, questions));
      stage.replaceChildren(wrap, result);
      requestAnimationFrame(() => window.scrollTo({ top: Math.max(0, wrap.getBoundingClientRect().top + window.scrollY - 58) }));
    } else {
      stage.replaceChildren(timerCard, stimulus, questions, result);
    }
  }, 'primary');

  stage.append(card(null,
    h('p', {}, `${item.questions.length} ข้อ · ${item.minutes} นาที · เนื้อหาจะแสดงเมื่อกดเริ่ม`), start));
  root.append(stage);
  return () => timer.destroy();
}
