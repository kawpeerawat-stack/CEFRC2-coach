// แก้เองก่อนเฉลย (v22): บอกแค่ตำแหน่งและชนิดที่ผิด ให้ผู้เรียนแก้ทั้งประโยค แล้วจึงแสดงคำแก้
import { h, btn, badge, link, fill } from './ui.js';
import { splitErrors, sentenceOf, applyFix, fixOk, spanAt } from './habits-engine.js';
import { findHabit } from './data/habits.js';
import { hintLadder } from './hint-ui.js';

/** ประโยคที่ขีดเส้นใต้ตรงจุดผิด */
export function marked(sentence, span) {
  const at = spanAt(sentence, span);
  return at ? [sentence.slice(0, at[0]), h('mark', { class: 'flag' }, sentence.slice(...at)), sentence.slice(at[1])] : [sentence];
}
const shown = (e) => (e.fix ? h('ins', { lang: 'en' }, e.fix) : h('em', {}, '(ตัดออก)'));

/**
 * กล่องแก้หนึ่งประโยค
 * @param e { span, fix, why, type, sentence } @param o { onResult(ok, tries) }
 */
export function fixBox(e, { onResult, attrs = {} } = {}) {
  const hb = findHabit(e.type);
  const ta = h('textarea', { lang: 'en', rows: 2, spellcheck: 'false', autocapitalize: 'off', value: e.sentence, 'aria-label': 'แก้ประโยคนี้' });
  const fb = h('div', { role: 'status', class: 'fb' }); let tries = 0; let done = false;
  const ladder = hintLadder({ form: 'own', habit: e.type, why: e.why, sentence: e.sentence, span: e.span, fix: e.fix, twin: e.twin });
  const answer = () => h('p', {}, h('del', { lang: 'en' }, e.span), ' → ', shown(e), e.why && ` — ${e.why}`, h('br'), h('small', { class: 'muted' }, 'ทั้งประโยค: '), h('span', { lang: 'en' }, applyFix(e.sentence, e.span, e.fix)));
  const finish = (ok) => { done = true; ta.readOnly = true; go.disabled = true; show.disabled = true; ladder.lock(); onResult?.(ok, tries); };
  const go = btn('ตรวจคำแก้', () => {
    if (done) return; tries += 1;
    if (fixOk(ta.value, e)) { fill(fb, badge('แก้ถูก', 'good'), answer()); finish(true); return; }
    ladder.open(1);
    fill(fb, h('p', {}, badge('ยังไม่ตรง', 'warn'), ' ', ta.value.trim() === e.sentence.trim() ? 'ยังไม่ได้แก้ประโยค ดูส่วนที่ขีดไว้' : 'อ่านใบ้ด้านบนแล้วลองอีกครั้ง', tries >= 2 && ' · นึกไม่ออกกด “แก้อย่างไร”'));
  }, 'small primary', { 'data-fix': '' });
  const show = btn('ดูเฉลย', () => { if (done) return; fill(fb, badge('เฉลย'), answer()); finish(false); }, 'small', { 'data-show': '' });
  return h('li', { 'data-habit': e.type || 'other', ...attrs }, h('p', {}, badge(hb?.th || 'อื่น ๆ'), ' ', h('span', { class: 'en', lang: 'en' }, marked(e.sentence, e.span))), ta, h('div', { class: 'row wrap' }, go, ladder.btn, show), ladder.box, fb);
}

/** รายการข้อผิดของงานหนึ่งชิ้น: จุดเน้นและจุดสำคัญให้แก้เองก่อน ที่เหลือพับไว้พร้อมคำแก้ */
export function fixList({ errors, text, focus = [], onResult }) {
  const typed = errors.filter((e) => e.type); if (!errors.length) return null;
  const { fix, rest } = splitErrors(typed.length ? errors : [], focus);
  const more = typed.length ? rest : errors; const selfOk = errors.filter((e) => e.self?.ok).length;
  return h('div', { class: 'fixes' },
    h('h3', {}, fix.length ? 'แก้เองก่อนดูเฉลย' : 'ข้อผิดในงานนี้'),
    !fix.length && typed.length > 0 && h('p', {}, `แก้เองถูก ${selfOk} จาก ${errors.length} จุด`),
    fix.length > 0 && h('p', { class: 'muted' }, `Claude พบ ${errors.length} จุด บอกแค่ตำแหน่งกับชนิดก่อน แก้ทั้งประโยคในช่อง แล้วกด "ตรวจคำแก้"`),
    fix.length > 0 && h('ol', { class: 'practice' }, fix.map((e) => fixBox({ ...e, sentence: sentenceOf(text, e.span) }, { onResult: (ok, tries) => onResult?.(e.i, ok, tries), attrs: { 'data-err': String(e.i) } }))),
    more.length > 0 && h('details', { class: 'more-errors' }, h('summary', {}, `จุดอื่นอีก ${more.length} จุด (มีเฉลย)`), h('ul', {}, more.map((e) => h('li', {}, e.type && badge(findHabit(e.type).th), ' ', h('del', { lang: 'en' }, e.span), ' → ', shown(e), e.why && ` — ${e.why}`)))),
    h('p', { class: 'muted' }, 'ประโยคเหล่านี้จะกลับมาให้แก้ใหม่ใน 1, 3 และ 7 วัน ที่ ', link('ไวยากรณ์ของฉัน', '#/habits'), ' · Claude อาจพลาดหรือทักผิดได้ ถ้าสงสัยให้เทียบกับกฎก่อน'));
}

/**
 * ข้อผิดจากการพูดที่เก็บไว้ทบทวน พร้อมปุ่ม "เครื่องฟังผิด" · kept = [{ id, i, dropped? }] (ข้อเก่ามี span/fix ในตัว)
 * @param o { errors, kept, onDrop(k) }
 */
export function keptBox({ errors = [], kept = [], onDrop }) {
  if (!kept.length) return null;
  return h('div', { class: 'kept', 'data-kept': '' }, h('h4', {}, '🔁 เก็บไว้ทบทวนก่อนบทเรียนครั้งต่อไป'),
    h('ul', { class: 'list' }, kept.map((k, n) => {
      const e = errors[k.i] || k; const state = h('span', { role: 'status' });
      const drop = btn('เครื่องฟังผิด ไม่ต้องเก็บ', async () => { drop.disabled = true; await onDrop(n); fill(state, badge('ไม่เก็บแล้ว')); drop.remove(); }, 'small', { 'data-drop': '' });
      if (k.dropped) fill(state, badge('ไม่เก็บแล้ว'));
      return h('li', { 'data-kept-item': String(n) }, badge(findHabit(e.type)?.th || 'อื่น ๆ'), ' ', h('del', { lang: 'en' }, e.span), ' → ', shown(e), ' ', state, !k.dropped && drop);
    })), h('p', { class: 'muted' }, 'ถูกครบ 3 รอบ (1, 3, 7 วัน) แล้วจะหยุดถาม'));
}
