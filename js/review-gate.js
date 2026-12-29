// ด่านทบทวนก่อนบทเรียน (v25): 3 ข้อจากข้อผิดของผู้เรียน ก่อนเริ่มบทเขียนหรือบทพูดครั้งแรกของวัน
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
import { currentFocus, importOldTalks } from './habits-api.js';
import { redoNext } from './habits-engine.js';
import { pickReview, reviewOk, copyOk, reviewId, FORM_TH, PASS_TRIES } from './review-engine.js';

/**
 * กล่องโจทย์หนึ่งข้อ
 * @param item จาก buildItem/pickReview @param o { spoken, v, lang, onLeave, onDone(ok, tries), tag }
 */
export function reviewBox(item, { spoken = false, v, lang = 'en-GB', onLeave = () => {}, onDone, tag = 'div', attrs = {} }) {
  const hb = findHabit(item.habit); const isNew = item.form === 'new' || item.form === 'ok'; let tries = 0; let done = false; let copying = false; let missed = 0;
  const fb = h('div', { class: 'fb', role: 'status' }); const copyBox = h('div'); const hintBox = h('div');
  const right = item.right[0];
  const answer = (lead) => [lead, ' ', h('span', { class: 'en', lang: 'en' }, h('ins', {}, right)), ' ', v?.listen(right), item.why && h('p', { class: 'muted' }, item.why)];
  const hint = () => fill(hintBox, h('p', { class: 'muted' }, '💡 ', h('strong', {}, hb?.th || ''), hb?.ask ? ` — ${hb.ask}` : ''));
  const close = (ok) => { done = true; lock(); onDone?.(ok, tries); };
  const judge = (text) => {
    if (done) return;
    if (copying) {
      if (copyOk(item, text, { spoken })) { fill(copyBox, h('p', {}, badge('ครบแล้ว', 'good'), ' ', h('span', { lang: 'en', class: 'en' }, text))); close(false); return; }
      missed += 1; fill(cfb, h('p', {}, badge('ยังไม่ตรง', 'warn'), spoken && [' ได้ยินว่า: ', h('span', { lang: 'en' }, text)]), missed >= 2 && btn('ไปต่อ', () => close(false), 'small', { 'data-pass-copy': '' })); return;
    }
    tries += 1; const heard = spoken && h('p', {}, 'ได้ยินว่า: ', h('span', { lang: 'en', class: 'en' }, text));
    if (reviewOk(item, text, { spoken })) { fill(fb, heard, h('p', {}, answer(badge('ถูก', 'good')))); close(tries <= PASS_TRIES); return; }
    if (item.form === 'ok') { fill(fb, heard, h('p', {}, answer(badge('ประโยคเดิมถูกอยู่แล้ว ไม่ต้องแก้', 'warn')))); close(false); return; }
    if (tries >= 1 && isNew) hint();
    fill(fb, heard, h('p', {}, badge('ยังไม่ตรง', 'warn'), ' ', !spoken && text.trim() === item.sentence ? 'ประโยคนี้มีจุดผิด ลองหาอีกครั้ง' : isNew ? 'ยังมีจุดผิดอยู่' : hb?.ask || 'ดูอีกครั้ง', tries >= PASS_TRIES && ' · อาจมีวิธีอื่นที่ถูกได้ กดดูเฉลยเพื่อเทียบ'));
  };
  const asIs = isNew && btn('ถูกอยู่แล้ว', () => {
    if (done || copying) return;
    if (item.form === 'ok') { tries += 1; fill(fb, h('p', {}, answer(badge('ใช่ ประโยคนี้ถูกอยู่แล้ว', 'good')))); close(tries <= PASS_TRIES); return; }
    tries += 1; hint(); fill(fb, h('p', {}, badge('ยังไม่ใช่', 'warn'), ' ประโยคนี้มีจุดผิด ลองหาและแก้'));
  }, 'small', { 'data-asis': '' });
  const cfb = h('div', { role: 'status' });
  const reveal = btn('ดูเฉลย', () => {
    if (done || copying) return; copying = true; fill(fb, h('p', {}, answer(badge(item.form === 'ok' ? 'ถูกอยู่แล้ว' : 'เฉลย')))); lock();
    const again = input(spoken ? '🎙️ พูดประโยคที่ถูก 1 ครั้ง' : 'เขียนประโยคที่ถูก 1 ครั้ง', '');
    fill(copyBox, h('p', {}, h('strong', {}, spoken ? 'พูดประโยคที่ถูกออกเสียง 1 ครั้ง' : 'เขียนประโยคที่ถูกทั้งประโยค 1 ครั้ง')), again.el, cfb);
  }, 'small', { 'data-show': '' });
  const boxes = [];
  function input(label, value) {
    if (spoken) { const b = sayBox({ lang, label, silenceMs: 2600, beforeListen: () => v?.stop(), onText: judge }); boxes.push(b); onLeave(() => b.stop()); return { el: b.el, lock: () => { b.stop(); b.el.hidden = true; } }; }
    const ta = h('textarea', { lang: 'en', rows: 2, spellcheck: 'false', autocapitalize: 'off', value, 'aria-label': label }); const go = btn('ตรวจ', () => judge(ta.value), 'small primary', { 'data-fix': '' });
    const el = h('div', {}, ta, h('div', { class: 'row' }, go)); boxes.push({ stop: () => { ta.readOnly = true; go.disabled = true; } }); return { el, lock: () => { ta.readOnly = true; go.disabled = true; } };
  }
  const main = input(spoken ? '🎙️ พูดประโยคที่ถูก' : 'แก้ประโยคนี้', item.sentence);
  const hintBtn = isNew && btn('💡 ใบ้', () => { hint(); hintBtn.disabled = true; }, 'small', { 'data-hint': '' });
  function lock() { main.lock(); if (done) boxes.forEach((b) => b.stop()); [asIs, reveal, hintBtn].forEach((b) => { if (b) b.disabled = true; }); }
  // รอบ 3 ในโหมดพูด: เห็นแค่ความหมายไทย (ถ้ามี) นึกประโยคเอง
  const line = h('span', { class: 'en', lang: 'en', 'data-line': '' }, item.form === 'own' ? marked(item.sentence, item.span) : item.sentence);
  const hide = spoken && item.form === 'find' && item.th;
  return h(tag, { class: 'review-item', 'data-form': item.form, 'data-key': item.key, 'data-habit': item.habit, ...attrs },
    h('p', {}, badge(FORM_TH[item.form]), !isNew && hb && [' ', badge(hb.th)]),
    item.th && h('p', { class: 'thai-thought' }, '💭 ', item.th),
    hide ? h('details', {}, h('summary', {}, 'ดูประโยคเดิมที่มีจุดผิด'), h('p', {}, line)) : h('p', {}, line),
    main.el, h('div', { class: 'row wrap' }, asIs, hintBtn, reveal), hintBox, fb, copyBox);
}

/** บันทึกผลหนึ่งข้อลงคลังข้อผิด (เฉพาะข้อที่มาจากคลัง) */
export async function saveResult(item, ok, today = todayISO()) {
  if (!item.id) return; const e = await get('errors', item.id); if (e) await put('errors', redoNext(e, ok, today));
}

/**
 * ด่านของวัน: คืน { el } หรือ null ถ้าทำแล้ว/ข้ามแล้ว/ปิดไว้ · onOpen เรียกเมื่อเริ่มบทเรียนได้
 * @param o { skill: 'write'|'speak', onLeave(fn), onOpen() }
 */
export async function reviewGate({ skill, onLeave, onOpen }) {
  const cfg = await loadConfig(); const size = Number(cfg.reviewCount) || 0; if (!size) return null;
  const today = todayISO(); const id = reviewId(today, skill);
  const row = (await get('c1log', id)) || { id, kind: 'review', skill, day: today, total: size, answers: [], createdAt: new Date().toISOString() };
  if (row.done || row.skipped) return null;
  await importOldTalks(today);
  const [errors, focus, log] = await Promise.all([getAll('errors'), currentFocus(), getAll('c1log')]);
  const used = log.filter((r) => r.kind === 'review' && r.day >= addDays(today, -7)).flatMap((r) => (r.answers || []).map((a) => a.key));
  const items = pickReview({ errors, today, skill, size: Math.max(1, size - row.answers.length), focus: focus.ids, used, salt: String(row.answers.length) });
  if (!items.length) return null;
  const v = await makeVoice(onLeave); const spoken = skill === 'speak'; const t0 = Date.now(); const base = row.answers.length; const total = base + items.length;
  const head = h('p', { class: 'muted', role: 'status', 'data-count': '' }); const stage = h('div'); const next = h('div', { class: 'row' });
  const el = card(`🔁 ทบทวนข้อผิดก่อนเริ่ม${spoken ? 'บทพูด' : 'งานเขียน'}`,
    h('p', { class: 'muted' }, spoken ? 'พูดประโยคที่ถูกทั้งประโยค ถ้าเห็นว่าถูกอยู่แล้วให้กด “ถูกอยู่แล้ว”' : 'แก้ให้ถูกทั้งประโยค ถ้าเห็นว่าถูกอยู่แล้วให้กด “ถูกอยู่แล้ว”'),
    head, stage, next);
  el.dataset.gate = skill;
  const open = () => { el.remove(); window.scrollTo(0, 0); onOpen(); };
  const skip = btn('ข้ามวันนี้', async () => { row.skipped = true; await put('c1log', row); open(); }, 'small', { 'data-skip-gate': '' });
  function show(k) {
    const it = items[k]; head.textContent = `ข้อ ${base + k + 1} จาก ${total}`;
    fill(next, skip);
    fill(stage, reviewBox(it, { spoken, v, lang: cfg.speechLang || 'en-GB', onLeave, onDone: async (ok) => {
      const last = k === items.length - 1;
      row.answers.push({ key: it.key, form: it.form, habit: it.habit, ok }); if (last) row.done = true;
      await put('c1log', row); await saveResult(it, ok, today);
      if (last) await logSession({ minutes: Math.max(1, Math.min(15, (Date.now() - t0) / 60000)), skill: spoken ? 'speaking' : 'writing', module: 'habits', kind: 'loop', note: 'ทบทวนข้อผิดก่อนบทเรียน' });
      if (!last) { fill(next, btn('ข้อต่อไป →', () => { show(k + 1); el.scrollIntoView({ block: 'start' }); }, 'primary', { 'data-next': '' })); return; }
      const good = row.answers.filter((a) => a.ok).length;
      fill(next, h('div', {}, notice(good === row.answers.length ? 'good' : '', h('strong', {}, `ถูก ${good}/${row.answers.length} `), good < row.answers.length && 'ข้อที่ยังผิดจะกลับมาพรุ่งนี้'),
        h('div', { class: 'row wrap' }, btn(spoken ? 'เริ่มบทพูด →' : 'เริ่มเขียน →', open, 'primary', { 'data-open': '' }), link('ดูข้อผิดทั้งหมด', '#/habits', 'btn'))));
    } }));
  }
  show(0);
  return { el };
}

/** ครอบหน้าเรียน: แสดงด่านก่อน แล้วจึงเปิดเนื้อหา · draw(root) วาดหน้าเดิม */
export async function withReview(root, { skill, onLeave }, draw) {
  const body = h('div', { class: 'gated' });
  const gate = await reviewGate({ skill, onLeave, onOpen: () => { body.hidden = false; } });
  if (!gate) { await draw(root); return; }
  body.hidden = true; root.append(gate.el, body); await draw(body);
}
