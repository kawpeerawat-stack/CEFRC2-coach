// ปุ่มใบ้ 2 ขั้น (v28) ใช้ในด่านทบทวน หน้าแก้ประโยคที่เคยผิด และผลตรวจของบทเรียน
import { h, btn, fill } from './ui.js';
import { hintWhy, hintHow } from './hints.js';

/** คำใบ้ 2 ขั้น: ① ผิดอย่างไร (ไม่มีผล) ② แก้อย่างไร (ข้อนี้กลับมาพรุ่งนี้อีกครั้ง) · open(n) เปิดเองจากโค้ดได้ */
export function hintLadder(item, { onLevel } = {}) {
  const box = h('div', { class: 'hints', role: 'status' }); let level = 0; const W = hintWhy(item); const isEx = !!item.hints;
  const en = (t) => h('span', { lang: 'en', class: 'en' }, t);
  const view = () => {
    const H = level >= 2 && hintHow(item);
    fill(box, level >= 1 && h('div', { class: 'hint1', 'data-hint-level': '1' }, h('p', {}, '💡 ', h('strong', {}, W.title), W.type && ` · ${W.type}`), W.exact && h('p', {}, W.exact), W.rule && h('p', { class: W.exact ? 'muted' : null }, isEx ? en(W.rule) : W.rule), W.ask && h('p', { class: 'muted' }, W.ask),
      W.eg && h('p', { class: 'eg' }, h('small', { class: 'muted' }, W.egLabel + ': '), h('del', { lang: 'en' }, W.eg[0]), ' → ', h('ins', { lang: 'en' }, W.eg[1]))),
    H && h('div', { class: 'hint2', 'data-hint-level': '2' }, h('p', {}, '🔧 ', h('strong', {}, isEx ? 'ใบ้เพิ่ม' : 'แก้อย่างไร')), isEx ? h('p', {}, en(H.steps[0])) : h('ul', {}, H.steps.map((x) => h('li', {}, x))), H.blank && h('p', { lang: 'en', class: 'en blank' }, H.blank)));
    b.textContent = level === 0 ? `💡 ${isEx ? 'ขอใบ้' : W.title}` : '🔧 แก้อย่างไร'; if (isEx && level === 1) b.textContent = '💡 ใบ้เพิ่ม'; b.hidden = level >= 2;
  };
  const b = btn('', () => { open(level + 1); onLevel?.(level); }, 'small', { 'data-hint': '' });
  function open(n) { if (n > level) { level = Math.min(2, n); view(); } }
  view(); return { btn: b, box, open, level: () => level, lock: () => { b.hidden = true; } };
}
