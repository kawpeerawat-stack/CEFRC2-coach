// โมดูล Grammar Lab — ไวยากรณ์ B1–B2 ตรวจเฉลยในเครื่อง (ไม่ใช้ AI ไม่ใช้เครดิต)
//   /grammar               หน้าแรก: diagnostic · ทบทวน · ฝึกรายหัวข้อ
//   /grammar/diagnostic    วัดระดับ 42 ข้อ (ไม่เฉลยทีละข้อ)
//   /grammar/review        ข้อที่ถึงกำหนดทบทวน (Leitner)
//   /grammar/<หัวข้อ>      ฝึก 10 ข้อ เฉลยทันที
// ข้อที่ผิดถูกส่งเข้า "คลังข้อผิดพลาด" อัตโนมัติ ความก้าวหน้ารายข้อเก็บใน settings.grammarProgress
import { h, card, btn, badge, toast, fill, add, notice, uid, fmtNum } from '../ui.js';
import { getAll, put, getSetting, setSetting } from '../db.js';
import { GRAMMAR_ITEMS, GRAMMAR_TOPICS, topicById } from '../data/grammar.js';
import {
  buildSession, isCorrect, sentenceFor, correctSentence, shuffle, updateProgress, topicStats, dueCount, estimateLevel,
} from '../grammar-engine.js';
import { addError } from '../vault-api.js';
import { logSession } from '../sessions.js';
import { todayISO, fmtDate } from '../dates.js';
import { refresh } from '../router.js';

export const title = 'Grammar Lab';
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
const TITLES = { diagnostic: 'วัดระดับไวยากรณ์ (Diagnostic)', review: 'ทบทวนข้อที่ถึงกำหนด' };

async function flagItem(item, button) {
  const flags = await getSetting('grammarFlags', []);
  if (!flags.includes(item.id)) await setSetting('grammarFlags', [...flags, item.id]);
  toast('บันทึกแล้ว — ส่งรายการนี้ให้ผู้พัฒนาตรวจเฉลยได้ที่หน้า Grammar');
  if (button) { button.disabled = true; button.textContent = 'แจ้งแล้ว'; }
}

const flagButton = (item) => { const b = btn('เฉลยข้อนี้น่าสงสัย', () => flagItem(item, b), 'small'); return b; };

/* ───────────── หน้าแรก ───────────── */
async function home(root) {
  const today = todayISO();
  const progress = await getSetting('grammarProgress', {});
  const flags = await getSetting('grammarFlags', []);
  const attempts = (await getAll('attempts')).filter((a) => a.module === 'grammar').sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const lastDiag = [...attempts].reverse().find((a) => a.itemId === 'diagnostic');
  const stats = topicStats(GRAMMAR_ITEMS, GRAMMAR_TOPICS, progress);
  const due = dueCount(GRAMMAR_ITEMS, progress, today);
  const flagged = GRAMMAR_ITEMS.filter((i) => flags.includes(i.id));

  add(root,
    h('h1', {}, 'Grammar Lab'),
    h('p', { class: 'muted' }, `ไวยากรณ์ระดับ B1–B2 · ${GRAMMAR_ITEMS.length} ข้อ ${GRAMMAR_TOPICS.length} หัวข้อ · ตรวจเฉลยในเครื่อง ไม่ใช้ AI และไม่ใช้เครดิต`),
    notice('', 'ข้อที่ผิดจะถูกบันทึกในคลังข้อผิดพลาดโดยอัตโนมัติ และกลับมาให้ทบทวนตามช่วงเวลา (พรุ่งนี้ → 3 วัน → 1 สัปดาห์ → …)'),

    card('1) วัดระดับไวยากรณ์ (Diagnostic)',
      h('p', {}, 'ทำครั้งแรกก่อนเริ่มฝึก 42 ข้อ (ทุกหัวข้อ) ประมาณ 30–40 นาที ไม่เฉลยทีละข้อ เพื่อดูจุดอ่อนที่แท้จริง'),
      lastDiag
        ? h('p', {}, `ครั้งล่าสุด ${fmtDate(lastDiag.createdAt)}: ${lastDiag.score}/${lastDiag.total} ข้อ · ${lastDiag.estimate || ''}`)
        : h('p', { class: 'muted' }, 'ยังไม่เคยทำ'),
      h('a', { class: 'btn primary', href: '#/grammar/diagnostic' }, lastDiag ? 'ทำ Diagnostic อีกครั้ง' : 'เริ่ม Diagnostic')),

    card(`2) ทบทวนข้อที่ถึงกำหนด (${due})`,
      due ? h('p', {}, 'ข้อที่เคยทำแล้วและถึงเวลาทบทวน (ข้อที่เคยผิดมาก่อน)') : h('p', { class: 'muted' }, 'วันนี้ยังไม่มีข้อที่ถึงกำหนดทบทวน'),
      due ? h('a', { class: 'btn primary', href: '#/grammar/review' }, `ทบทวน (สูงสุด 15 ข้อ)`) : null),

    card('3) ฝึกรายหัวข้อ (ชุดละ 10 ข้อ เฉลยทันที)',
      h('ul', { class: 'list' }, GRAMMAR_TOPICS.map((t, idx) => {
        const s = stats[idx];
        const weak = s.seen >= 6 && s.accuracy < 0.6;
        return h('li', {},
          h('strong', {}, t.th), ' ', weak && badge('ควรฝึก', 'bad'), ' ', s.wrongNow > 0 && badge(`ผิดล่าสุด ${s.wrongNow} ข้อ`, 'warn'),
          h('div', { class: 'muted' }, s.tried ? `ทำแล้ว ${s.tried}/${s.total} ข้อ · ถูกสะสม ${pct(s.right, s.seen)}% (${fmtNum(s.seen)} ครั้ง)` : `ยังไม่เคยทำ · ${s.total} ข้อ`),
          h('details', {}, h('summary', {}, 'สรุปกฎ'), h('p', {}, t.tip)),
          h('a', { class: 'btn small', href: `#/grammar/${t.id}` }, 'ฝึก 10 ข้อ'));
      }))),

    flagged.length ? card(`เฉลยที่แจ้งว่าน่าสงสัย (${flagged.length})`,
      h('p', { class: 'muted' }, 'คัดลอกข้อความด้านล่างส่งให้ผู้พัฒนา (Claude) ตรวจและแก้เฉลย'),
      h('textarea', { readonly: true, style: 'min-height:8rem', lang: 'en' }, flagged.map((i) => `${i.id} | ${i.stem} | key: ${correctSentence(i)}`).join('\n')),
      btn('ล้างรายการ', async () => { await setSetting('grammarFlags', []); refresh(); }, 'small')) : null);
}

/* ───────────── ชุดฝึก ───────────── */
async function session(root, mode) {
  const today = todayISO();
  let progress = await getSetting('grammarProgress', {});
  const sessionTitle = TITLES[mode] || `ฝึก: ${topicById(mode)?.th}`;
  if (!TITLES[mode] && !topicById(mode)) {
    add(root, h('h1', {}, 'ไม่พบหัวข้อนี้'), h('a', { href: '#/grammar' }, '← กลับ'));
    return undefined;
  }
  const items = buildSession({ items: GRAMMAR_ITEMS, topics: GRAMMAR_TOPICS, mode, progress, today });
  add(root, h('p', {}, h('a', { href: '#/grammar' }, '← กลับไปหน้า Grammar')), h('h1', {}, sessionTitle));
  if (!items.length) {
    add(root, card(null, h('p', {}, 'ตอนนี้ไม่มีข้อให้ทบทวน — กลับมาใหม่เมื่อถึงกำหนด หรือลองฝึกรายหัวข้อ')));
    return undefined;
  }

  const immediate = mode !== 'diagnostic';
  const stage = h('div', { tabindex: '-1' });
  root.append(stage);
  const results = [];
  const started = Date.now();
  let i = 0;
  let finished = false;

  async function record(item, response, skipped) {
    const ok = !skipped && isCorrect(item, response);
    results.push({ item, ok, response, skipped });
    progress = updateProgress(progress, item.id, ok, todayISO());
    await setSetting('grammarProgress', progress);
    if (!ok && !skipped) {
      const t = topicById(item.topic);
      await addError({ category: t.cat, wrong: sentenceFor(item, response), correct: correctSentence(item), note: `${t.th}: ${item.why}`, sourceId: item.id });
    }
    return ok;
  }

  function question() {
    if (i >= items.length) { finish(); return; }
    const item = items[i];
    const t = topicById(item.topic);
    const last = i === items.length - 1;
    const feedback = h('div', { role: 'status', tabindex: '-1' });
    const order = item.type === 'mc' ? shuffle(item.options.map((_, k) => k)) : null;
    let getResponse;
    let control;
    let primary;
    let skip;

    const sync = () => { primary.disabled = getResponse() === null; };
    if (item.type === 'mc') {
      const name = `g-${i}`;
      control = h('fieldset', {}, h('legend', { lang: 'en' }, item.stem),
        order.map((k) => h('label', { class: 'choice' }, h('input', { type: 'radio', name, value: String(k), onchange: sync }), h('span', { lang: 'en' }, item.options[k]))));
      getResponse = () => { const c = control.querySelector('input:checked'); return c ? Number(c.value) : null; };
    } else {
      const input = h('input', { type: 'text', id: `g-in-${i}`, lang: 'en', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', oninput: sync,
        onkeydown: (e) => { if (e.key === 'Enter' && getResponse() !== null) { e.preventDefault(); primary.click(); } } });
      control = h('div', {}, h('p', { lang: 'en', class: 'en q-sentence' }, item.stem),
        h('label', { class: 'field', for: input.id }, 'คำตอบของคุณ', h('span', { class: 'hint' }, item.hint), input));
      getResponse = () => (input.value.trim() ? input.value : null);
    }

    async function submit(skipped) {
      const response = skipped ? null : getResponse();
      primary.disabled = true; skip.disabled = true;
      control.querySelectorAll('input').forEach((el) => { el.disabled = true; });
      const ok = await record(item, response, skipped);
      i += 1;
      if (!immediate) { question(); return; }
      const accepted = item.type === 'type' && item.accept.length > 1 ? ` (ยอมรับ: ${item.accept.join(' / ')})` : '';
      fill(feedback,
        badge(skipped ? 'ข้าม' : ok ? 'ถูก' : 'ผิด', ok ? 'good' : 'bad'),
        !ok && h('p', {}, 'คำตอบที่ถูก: ', h('strong', { lang: 'en' }, correctSentence(item)), accepted),
        h('p', { class: 'muted' }, item.why),
        h('div', { class: 'row' },
          btn(last ? 'ดูผลสรุป' : 'ข้อถัดไป', () => question(), 'primary', { id: 'g-next' }),
          !ok && flagButton(item)));
      feedback.focus({ preventScroll: true });
      feedback.scrollIntoView({ block: 'nearest' });
    }

    primary = btn(immediate ? 'ตรวจคำตอบ' : (last ? 'ดูผลสรุป' : 'ข้อถัดไป'), () => submit(false), 'primary', { id: 'g-submit', disabled: true });
    skip = btn('ไม่รู้ (ข้าม)', () => submit(true), 'small', { id: 'g-skip' });

    fill(stage,
      card(null,
        h('div', { class: 'row' }, h('strong', {}, `ข้อ ${i + 1} / ${items.length}`), badge(item.level), immediate && badge(t.th)),
        h('div', { class: 'bar', role: 'progressbar', 'aria-label': 'ความคืบหน้า', 'aria-valuemin': '0', 'aria-valuemax': String(items.length), 'aria-valuenow': String(i) },
          h('span', { style: `width:${pct(i, items.length)}%` })),
        control,
        h('div', { class: 'row' }, primary, skip),
        feedback));
    stage.focus({ preventScroll: true });
  }

  async function finish() {
    finished = true;
    const total = results.length;
    const score = results.filter((r) => r.ok).length;
    const durationSec = Math.round((Date.now() - started) / 1000);
    const est = mode === 'diagnostic' ? estimateLevel(results.map((r) => ({ level: r.item.level, ok: r.ok }))) : null;
    await put('attempts', {
      id: uid(), module: 'grammar', itemId: mode, level: est?.level || '', estimate: est?.code || '', score, total,
      answers: results.map((r) => (r.skipped ? null : r.response)), durationSec, createdAt: new Date().toISOString(),
      detail: results.map((r) => ({ id: r.item.id, ok: r.ok })),
    });
    await logSession({ minutes: Math.max(1, durationSec / 60), skill: 'mixed', module: 'grammar', kind: 'loop', note: sessionTitle });

    const byTopic = GRAMMAR_TOPICS.map((t) => {
      const rs = results.filter((r) => r.item.topic === t.id);
      return { t, n: rs.length, ok: rs.filter((r) => r.ok).length };
    }).filter((x) => x.n);
    const wrong = results.filter((r) => !r.ok);

    fill(stage,
      card('ผลสรุป',
        h('p', { class: 'headline', role: 'status' }, `${score}/${total} ข้อ (${pct(score, total)}%)`),
        est && h('div', {},
          h('p', {}, 'ประมาณระดับไวยากรณ์: ', h('strong', {}, est.code), ` (B1 ถูก ${Math.round(est.b1 * 100)}% · B2 ถูก ${Math.round(est.b2 * 100)}%)`),
          h('p', {}, est.advice),
          notice('', 'นี่เป็นการประมาณจากข้อสอบสั้นของแอปนี้ ไม่ใช่ผลสอบทางการ และไม่ถูกนับเป็นหลักฐานระดับ CEFR ของทักษะใด')),
        h('div', { class: 'table-wrap' }, h('table', {},
          h('thead', {}, h('tr', {}, h('th', {}, 'หัวข้อ'), h('th', {}, 'ถูก / ทั้งหมด'), h('th', {}, '%'))),
          h('tbody', {}, byTopic.map(({ t, n, ok }) => h('tr', {}, h('td', {}, t.th), h('td', {}, `${ok} / ${n}`), h('td', {}, `${pct(ok, n)}%`)))))),
        h('div', { class: 'row' },
          btn(mode === 'diagnostic' ? 'ทำซ้ำอีกชุด' : 'ทำอีกชุด', () => refresh(), 'primary'),
          h('a', { class: 'btn', href: '#/grammar' }, 'กลับหน้า Grammar'))),
      wrong.length ? card(`ข้อที่ผิด (${wrong.length}) — บันทึกในคลังข้อผิดพลาดแล้ว`,
        h('ul', { class: 'list' }, wrong.map(({ item, skipped }) => h('li', {},
          badge(topicById(item.topic).th), skipped && badge('ข้าม'),
          h('div', { lang: 'en' }, 'คำตอบที่ถูก: ', h('strong', {}, correctSentence(item))),
          h('div', { class: 'muted' }, item.why),
          flagButton(item))))) : card(null, h('p', {}, 'ถูกทุกข้อ 👍')));
    stage.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }

  question();
  // ออกจากหน้ากลางคัน: บันทึกเวลาเท่าที่ทำไปแล้ว (ความก้าวหน้ารายข้อบันทึกไปแล้วทุกข้อ)
  return () => {
    if (!finished && results.length) logSession({ minutes: Math.max(1, (Date.now() - started) / 60000), skill: 'mixed', module: 'grammar', kind: 'loop', note: `${sessionTitle} (ทำไม่จบ ${results.length}/${items.length} ข้อ)` });
  };
}

export async function render(root, params) {
  if (params.id) return session(root, params.id);
  await home(root);
  return undefined;
}
