// หน้ารวมของแต่ละหมวดเมนู (v20)
import { h, add } from '../ui.js';
import { GROUPS } from '../router.js';

export const title = 'เมนู';
export async function render(root, params) {
  const g = GROUPS.find((x) => x.id === params.id && x.items.length);
  if (!g) { add(root, h('h1', {}, 'ไม่พบหน้านี้'), h('a', { href: '#/' }, 'กลับหน้าวันนี้')); return; }
  add(root, h('h1', {}, g.label), h('p', { class: 'muted' }, g.intro),
    h('ul', { class: 'hub' }, g.items.map((n) => h('li', {}, h('a', { href: n.href }, h('span', { class: 'ico', 'aria-hidden': 'true' }, n.icon),
      h('span', {}, h('strong', {}, n.label), h('small', {}, n.desc)))))));
}
