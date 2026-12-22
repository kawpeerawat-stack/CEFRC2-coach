// แสดงข้อความภาษาอังกฤษพร้อมขีดเส้นใต้พยางค์ที่เน้น (v19)
import { h } from './ui.js';
import { stressParts, parseSyllables } from './stress.js';

/** ข้อความ → <span lang="en"> ที่ขีดเส้นใต้พยางค์เน้น */
export const stressed = (text, opts = {}) => h(opts.tag || 'span', { lang: 'en', class: opts.class || '' },
  stressParts(text, opts).map((p) => (p.on ? h('u', { class: 'stx' }, p.text) : p.text)));

/** คำของบทเรียนที่ระบุพยางค์ไว้เอง */
export function stressedWord(spec, cls = 'en') {
  const { syl, at } = parseSyllables(spec);
  return h('strong', { lang: 'en', class: cls }, syl.map((x, i) => (i === at ? h('u', { class: 'stx' }, x) : x)));
}

export const stressLegend = () => h('p', { class: 'muted stx-legend' }, h('u', { class: 'stx' }, 'ขีดเส้นใต้'), ' = พยางค์ที่ต้องพูดหนักและยาวกว่าพยางค์อื่นในคำ (คำพยางค์เดียวและชื่อไทยไม่ขีด)');
