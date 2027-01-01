// ด่านทบทวนก่อนบทเรียน (v25, v28): 3 ข้อจากข้อผิดของผู้เรียน ก่อนเริ่มบทเขียนหรือบทพูดครั้งแรกของวัน
// ตรวจในเครื่อง ไม่ใช้เครดิต · ทุกข้อจบที่ประโยคที่ถูก (ดูเฉลยแล้วต้องเขียน/พูดฉบับถูกหนึ่งครั้ง)
import { h, card, btn, badge, notice, fill, link } from './ui.js';
import { getAll, get, put } from './db.js';
import { loadConfig } from './config.js';
import { todayISO, addDays } from './dates.js';
import { logSession } from './sessions.js';
import { findHabit } from './data/habits.js';
import { marked } from './fix-ui.js';
import { sayBox } from './listen.js';
import { makeVoice } from './voice.js';
import { currentFocus, readyQueue } from './habits-api.js';
import { redoNext, REDO_DAYS } from './habits-engine.js';
import { pickReview, reviewCheck, copyOk, reviewId, dueList, FORM_TH, PASS_TRIES, MAX_REPEAT, HARD_FAILS } from './review-engine.js';
import { hintLadder } from './hint-ui.js';

/**
 * กล่องโจทย์หนึ่งข้อ · ผล: 'ok' นึกได้เอง | 'hold' ถูกแต่ดูวิธีแก้หรือลองเกิน 2 ครั้ง (อยู่รอบเดิม) | 'miss' ดูเฉลย
 * @param item จาก buildItem/pickReview @param o { spoken, v, lang, onLeave, onDone(res, tries), tag, repeat }
 */
export function reviewBox(item, { spoken = false, v, lang = 'en-GB', onLeave = () => {}, onDone, tag = 'div', attrs = {}, repeat = false }) {
  const hb = findHabit(item.habit); const isNew = item.form === 'new' || item.form === 'ok'; const isEx = item.form === 'ex'; let tries = 0; let done = false; let copying = false; let missed = 0;
  const fb = h('div', { class: 'fb', role: 'status' }); const copyBox = h('div'); const ladder = hintLadder(item);
  const right = item.right[0];
  const answer = (lead) => [lead, ' ', h('span', { class: 'en', lang: 'en' }, h('ins', {}, right)), ' ', v?.listen(right), item.why && !isEx && h('p', { class: 'muted' }, item.why)];
  const close = (res) => { done = true; lock(); onDone?.(res, tries); };
  const win = () => (tries <= PASS_TRIES && ladder.level() < 2 ? 'ok' : 'hold');
  const judge = (text) => {
    if (done) return;
    if (copying) {
      if (copyOk(item, text, { spoken })) { fill(copyBox, h('p', {}, badge('ครบแล้ว', 'good'), ' ', h('span', { lang: 'en', class: 'en' }, text))); close('miss'); return; }
      missed += 1; fill(cfb, h('p', {}, badge('ยังไม่ตรง', 'warn'), spoken && [' ได้ยินว่า: ', h('span', { lang: 'en' }, text)]), missed >= 2 && btn('ไปต่อ', () => close('miss'), 'small', { 'data-pass-copy': '' })); return;
    }
    tries += 1; const heard = spoken && h('p', {}, 'ได้ยินว่า: ', h('span', { lang: 'en', class: 'en' }, text)); const r = reviewCheck(item, text, { spoken });
    if (r.ok) { const res = win(); fill(fb, heard, h('p', {}, answer(badge('ถูก', 'good'))), res === 'hold' && !repeat && h('p', { class: 'muted', 'data-hold': '' }, 'ถูกแล้ว แต่ยังต้องดูวิธีแก้หรือลองหลายครั้ง ข้อนี้จะให้ทำซ้ำโดยไม่ดูใบ้')); close(res); return; }
    if (item.form === 'ok') { fill(fb, heard, h('p', {}, answer(badge('ประโยคเดิมถูกอยู่แล้ว ไม่ต้องแก้', 'warn')))); close('miss'); return; }
    ladder.open(1);
    fill(fb, heard, h('p', {}, badge('ยังไม่ตรง', 'warn'), ' ', !isEx && !spoken && text.trim() === item.sentence ? 'ยังไม่ได้แก้ประโยค' : isEx ? '' : 'ยังมีจุดผิดอยู่ อ่านใบ้ด้านบนแล้วลองอีกครั้ง', tries >= PASS_TRIES && !isEx && ' · ถ้ายังนึกไม่ออก กด “แก้อย่างไร”'), r.msgs.length > 0 && h('ul', {}, r.msgs.map((m) => h('li', {}, m))));
  };
  const asIs = isNew && btn('ถูกอยู่แล้ว', () => {
    if (done || copying) return; tries += 1;
    if (item.form === 'ok') { fill(fb, h('p', {}, answer(badge('ใช่ ประโยคนี้ถูกอยู่แล้ว', 'good')))); close(tries <= PASS_TRIES ? 'ok' : 'hold'); return; }
    ladder.open(1); fill(fb, h('p', {}, badge('ยังไม่ใช่', 'warn'), ' ประโยคนี้มีจุดผิด ลองหาและแก้'));
  }, 'small', { 'data-asis': '' });
  const cfb = h('div', { role: 'status' });
  const reveal = btn('ดูเฉลย', () => {
    if (done || copying) return; copying = true; ladder.open(1); fill(fb, h('p', {}, answer(badge(item.form === 'ok' ? 'ถูกอยู่แล้ว' : 'เฉลย')))); lock();
    const again = input(spoken ? '🎙️ พูดประโยคที่ถูก 1 ครั้ง' : 'เขียนประโยคที่ถูก 1 ครั้ง', '');
    fill(copyBox, h('p', {}, h('strong', {}, spoken ? 'พูดประโยคที่ถูกออกเสียง 1 ครั้ง' : 'เขียนประโยคที่ถูกทั้งประโยค 1 ครั้ง')), again.el, cfb);
  }, 'small', { 'data-show': '' });
  const boxes = [];
  function input(label, value) {
    if (spoken) { const b = sayBox({ lang, label, silenceMs: 2600, beforeListen: () => v?.stop(), onText: judge }); boxes.push(b); onLeave(() => b.stop()); return { el: b.el, lock: () => { b.stop(); b.el.hidden = true; } }; }
    const ta = h('textarea', { lang: 'en', rows: 2, spellcheck: 'false', autocapitalize: 'off', value, 'aria-label': label, placeholder: isEx ? 'เขียนทั้งประโยค' : null }); const go = btn('ตรวจ', () => judge(ta.value), 'small primary', { 'data-fix': '' });
    const el = h('div', {}, ta, h('div', { class: 'row' }, go)); boxes.push({ stop: () => { ta.readOnly = true; go.disabled = true; } }); return { el, lock: () => { ta.readOnly = true; go.disabled = true; } };
  }
  const main = input(spoken ? '🎙️ พูดประโยคที่ถูก' : isEx ? 'เขียนประโยคนี้ใหม่' : 'แก้ประโยคนี้', isEx ? '' : item.sentence);
  function lock() { main.lock(); if (done) boxes.forEach((b) => b.stop()); [asIs, reveal].forEach((b) => { if (b) b.disabled = true; }); ladder.lock(); }
  // รอบ 3 ในโหมดพูด: เห็นแค่ความหมายไทย (ถ้ามี) นึกประโยคเอง
  const line = h('span', { class: 'en', lang: 'en', 'data-line': '' }, item.form === 'own' ? marked(item.sentence, item.span) : item.sentence);
  const hide = spoken && item.form === 'find' && item.th;
  if (!repeat && item.fails >= HARD_FAILS) ladder.open(1);      // ข้อที่ดูเฉลยมาหลายครั้ง: ทวนกฎก่อนลงมือ
  return h(tag, { class: 'review-item', 'data-form': item.form, 'data-key': item.key, 'data-habit': item.habit, ...(repeat ? { 'data-repeat': '' } : {}), ...attrs },
    h('p', {}, repeat && [badge('ทำซ้ำ: คราวนี้ไม่ดูเฉลย', 'warn'), ' '], badge(isEx ? `${FORM_TH.ex} · ${item.from}` : FORM_TH[item.form]), !isNew && !isEx && hb && [' ', badge(hb.th)],
      !repeat && item.id && h('small', { class: 'muted', 'data-progress': '' }, ` รอบ ${(item.box || 0) + 1} จาก ${REDO_DAYS.length}${item.count > 1 ? ` · เคยผิด ${item.count} ครั้ง` : ''}`)),
    item.th && h('p', { class: 'thai-thought' }, '💭 ', item.th), item.task && h('p', { class: 'intent' }, '🎯 ', item.task),
    !item.sentence ? null : hide ? h('details', {}, h('summary', {}, 'ดูประโยคเดิมที่มีจุดผิด'), h('p', {}, line)) : h('p', {}, line),
    main.el, h('div', { class: 'row wrap' }, asIs, ladder.btn, reveal), ladder.box, fb, copyBox);
}

/** บันทึกผลหนึ่งข้อลงคลังข้อผิด (เฉพาะข้อที่มาจากคลัง) */
export async function saveResult(item, res, today = todayISO()) {
  if (!item.id) return; const e = await get('errors', item.id); if (e) await put('errors', redoNext(e, res, today));
}

/**
 * ด่านของวัน: คืน { el } หรือ null ถ้าทำแล้ว/ข้ามแล้ว/ปิดไว้ · onOpen เรียกเมื่อเริ่มบทเรียนได้
 * ข้อที่ยังทำเองไม่ได้ต่อท้ายคิวให้ทำซ้ำในด่านเดียวกัน (ไม่เกิน MAX_REPEAT ครั้ง) แล้วกลับมาพรุ่งนี้ก่อนข้ออื่น
 * @param o { skill: 'write'|'speak', onLeave(fn), onOpen(), label: ข้อความปุ่มไปต่อ (หน่วยการเรียน) }
 */
export async function reviewGate({ skill, onLeave, onOpen, label = '' }) {
  const cfg = await loadConfig(); const size = Number(cfg.reviewCount) || 0; if (!size) return null;
  const today = todayISO(); const id = reviewId(today, skill);
  const row = (await get('c1log', id)) || { id, kind: 'review', skill, day: today, total: size, answers: [], createdAt: new Date().toISOString() };
  if (row.done || row.skipped) return null;
  await readyQueue(today);
  const [errors, focus, log] = await Promise.all([getAll('errors'), currentFocus(), getAll('c1log')]);
  const used = log.filter((r) => r.kind === 'review' && r.day >= addDays(today, -7)).flatMap((r) => (r.answers || []).map((a) => a.key));
  const first = row.answers.filter((a) => !a.r).length;
  const items = pickReview({ errors, today, skill, size: Math.max(1, size - first), focus: focus.ids, used, salt: String(first) });
  if (!items.length) return null;
  const v = await makeVoice(onLeave); const spoken = skill === 'speak'; const t0 = Date.now(); let total = first + items.length; let seen = first;
  const queue = items.map((it) => ({ it, n: 0 }));
  const head = h('p', { class: 'muted', role: 'status', 'data-count': '' }); const stage = h('div'); const next = h('div', { class: 'row wrap' });
  const el = card(label ? '🔁 ข้อที่เคยผิด' : `🔁 ทบทวนข้อผิดก่อนเริ่ม${spoken ? 'บทพูด' : 'งานเขียน'}`,
    h('p', { class: 'muted' }, spoken ? 'พูดประโยคที่ถูกทั้งประโยค' : 'เขียนให้ถูกทั้งประโยค', ' · ลองเองก่อน นึกไม่ออกกด 💡 (ใบ้ขั้นแรกไม่มีผล)'),
    head, stage, next);
  el.dataset.gate = skill;
  const open = () => { el.remove(); window.scrollTo(0, 0); onOpen(); };
  const skip = btn('ข้ามวันนี้', async () => { row.skipped = true; await put('c1log', row); open(); }, 'small', { 'data-skip-gate': '' });
  const go = (label, fn, attr) => btn(label, () => { fn(); el.scrollIntoView({ block: 'start' }); }, 'primary', { [attr]: '' });
  function show() {
    const { it, n } = queue.shift(); if (!n) seen += 1;
    head.textContent = n ? `ทำซ้ำข้อที่ยังไม่ได้ · เหลือ ${queue.length + 1} ข้อ` : `ข้อ ${seen} จาก ${total}`;
    fill(next, row.done ? btn(label ? `พอแล้ว ${label}` : spoken ? 'พอแล้ว เริ่มบทพูด' : 'พอแล้ว เริ่มเขียน', open, 'small', { 'data-enough': '' }) : skip);
    fill(stage, reviewBox(it, { spoken, v, lang: cfg.speechLang || 'en-GB', onLeave, repeat: n > 0, onDone: async (res) => {
      row.answers.push({ key: it.key, form: it.form, habit: it.habit, ok: res === 'ok', ...(n ? { r: true } : {}) });
      if (!n) await saveResult(it, res, today);
      if (res !== 'ok' && it.form !== 'ok' && n < MAX_REPEAT) queue.push({ it, n: n + 1 });
      const fresh = queue.some((x) => !x.n); if (!fresh) row.done = true;      // ตอบครบทุกข้อแล้ว ส่วนทำซ้ำเป็นของแถม ออกกลางทางได้
      await put('c1log', row);
      if (queue.length) { fill(next, go(queue[0].n ? 'ทำซ้ำข้อที่ยังไม่ได้ →' : 'ข้อต่อไป →', show, 'data-next')); return; }
      await logSession({ minutes: Math.max(1, Math.min(15, (Date.now() - t0) / 60000)), skill: spoken ? 'speaking' : 'writing', module: 'habits', kind: 'loop', note: 'ทบทวนข้อผิดก่อนบทเรียน' });
      await finish();
    } }));
  }
  async function finish() {
    const a = row.answers.filter((x) => !x.r); const good = a.filter((x) => x.ok).length; const now = await getAll('errors'); const left = dueList(now, today, skill);
    const more = left.length ? pickReview({ errors: now, today, skill, size, focus: [], used: row.answers.map((x) => x.key), filler: false }) : [];
    fill(next, h('div', {}, notice(good === a.length ? 'good' : '', h('strong', {}, `นึกเองได้ ${good}/${a.length} `), good < a.length && 'ข้อที่ยังนึกเองไม่ได้จะกลับมาพรุ่งนี้ก่อนข้ออื่น', left.length > 0 && h('span', { 'data-left': String(left.length) }, ` · ยังรอทบทวนอีก ${left.length} ข้อ`)),
      h('div', { class: 'row wrap' }, btn(label ? `${label} →` : spoken ? 'เริ่มบทพูด →' : 'เริ่มเขียน →', open, 'primary', { 'data-open': '' }),
        more.length > 0 && btn(`ทำต่ออีก ${more.length} ข้อ`, () => { total += more.length; queue.push(...more.map((it) => ({ it, n: 0 }))); show(); el.scrollIntoView({ block: 'start' }); }, '', { 'data-more': '' }), link('ดูข้อผิดทั้งหมด', '#/habits', 'btn'))));
  }
  show();
  return { el };
}

/** ครอบหน้าเรียน: แสดงด่านก่อน แล้วจึงเปิดเนื้อหา · draw(root) วาดหน้าเดิม */
export async function withReview(root, { skill, onLeave }, draw) {
  const body = h('div', { class: 'gated' });
  const gate = await reviewGate({ skill, onLeave, onOpen: () => { body.hidden = false; } });
  if (!gate) { await draw(root); return; }
  body.hidden = true; root.append(gate.el, body); await draw(body);
}
