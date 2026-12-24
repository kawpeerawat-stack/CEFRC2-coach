// ด่านตรวจเอง 5 จุดก่อนส่งงานเขียน (v22): ดูทีละเรื่อง แก้ในช่องเขียนได้ทันที แอปชี้ตำแหน่งที่น่าสงสัยแต่ไม่บอกคำตอบ
import { h, btn, badge, fill } from './ui.js';
import { CHECKS, pieces, flagText, countBy } from './habits-engine.js';
import { findHabit } from './data/habits.js';

/**
 * @param o { textarea, focus: string[], onDone(self) } — self = { found: {ชนิด: จำนวนที่แอปเตือนก่อนแก้}, left: {…หลังแก้}, changed, secs }
 * @returns { el, open(), reset() }
 */
export function createSelfCheck({ textarea, focus = [], onDone }) {
  const el = h('div', { class: 'selfcheck', hidden: true });
  let i = 0; let first = ''; let found = {}; let t0 = 0; let timer = 0;
  const view = h('p', { class: 'marked en pre', lang: 'en', 'aria-live': 'off' });
  const warn = h('div', { role: 'status' });
  const paint = () => {
    const c = CHECKS[i];
    fill(view, pieces(textarea.value, c.id).map((p) => (p.flag ? h('mark', { class: 'flag' }, p.t) : p.mark ? h('mark', {}, p.t) : p.t)));
    const flags = flagText(textarea.value).filter((f) => f.h === c.id);
    fill(warn, flags.length ? h('ul', { class: 'flags' }, flags.map((f) => h('li', { 'data-flag': f.h }, '⚠️ ', h('q', { lang: 'en' }, f.quote), ' — ', f.msg))) : null);
  };
  const onInput = () => { clearTimeout(timer); timer = setTimeout(paint, 250); };
  function draw() {
    const c = CHECKS[i]; const last = i === CHECKS.length - 1;
    fill(el,
      h('h3', { tabindex: '-1' }, `ตรวจเองก่อนส่ง ${i + 1}/${CHECKS.length}: ${c.th} `, focus.includes(c.id) && badge('จุดเน้นสัปดาห์นี้', 'warn')),
      h('p', {}, c.ask), warn, view,
      h('p', { class: 'muted' }, 'แถบสีคือคำที่ควรมอง ไม่ได้แปลว่าผิด · ⚠️ คือจุดที่แอปสงสัย · กด "แก้งาน" เพื่อกลับไปที่ช่องเขียน · แอปจับได้ไม่ครบทุกจุด จึงต้องอ่านเองด้วย'),
      h('div', { class: 'row wrap' },
        btn('✏️ แก้งาน', () => { textarea.scrollIntoView({ block: 'center' }); textarea.focus({ preventScroll: true }); }, 'small', { 'data-edit': '' }),
        i > 0 && btn('← ย้อน', () => { i -= 1; draw(); }, 'small', { 'data-back': '' }),
        btn(last ? 'ตรวจครบแล้ว ส่งงาน' : 'ดูแล้ว ข้อต่อไป →', () => { if (!last) { i += 1; draw(); el.querySelector('h3').focus(); return; } finish(); }, 'primary', { 'data-next': String(i + 1) })));
    paint();
  }
  function finish() {
    clearTimeout(timer); textarea.removeEventListener('input', onInput);
    onDone({ found, left: countBy(flagText(textarea.value)), changed: textarea.value.trim() !== first, secs: Math.round((Date.now() - t0) / 1000) });
  }
  return {
    el,
    isOpen: () => !el.hidden,
    open() {
      i = 0; first = textarea.value.trim(); found = countBy(flagText(first)); t0 = Date.now();
      el.hidden = false; textarea.addEventListener('input', onInput); draw();
      el.scrollIntoView({ block: 'nearest' }); el.querySelector('h3').focus({ preventScroll: true });
    },
    close() { clearTimeout(timer); textarea.removeEventListener('input', onInput); el.hidden = true; },
  };
}
export const habitName = (id) => findHabit(id)?.th || 'อื่น ๆ';
