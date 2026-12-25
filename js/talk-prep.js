// เตรียมก่อนพูดจับเวลา (v24): แอปเลือกวลีของบทให้ 2 วลีต่อหัวข้อ → เขียนประโยคจริงวลีละ 1 ประโยค → จึงเปิดปุ่มพูด
// ตรวจในเครื่อง (ใช้วลี ยาวพอ ไม่ลอกตัวอย่าง) + ตัวเตือนไวยากรณ์แบบไม่บังคับ · บันทึกใน c1log step 'prep' (ไม่นับเป็นขั้นที่ผ่าน)
import { h, btn, badge, uid, fill } from './ui.js';
import { put } from './db.js';
import { OWN_WORDS } from './data/lessons-speak.js';
import { checkOwn, prepText } from './lessons-engine.js';
import { flagText } from './habits-engine.js';

/** ฟอร์มเตรียม: el + ready() · onChange เรียกเมื่อความพร้อมเปลี่ยน */
export function prepBox({ lesson, q, targets, rows, v, onChange }) {
  const items = targets.map((c) => {
    const slot = h('div'); const saved = () => prepText(rows, lesson.id, q, c.en);
    const shown = () => fill(slot, h('p', {}, badge('พร้อม', 'good'), ' ', h('span', { lang: 'en', class: 'en' }, saved()), ' ', v.listen(saved())),
      flags(saved()), btn('แก้ประโยค', () => { li.dataset.ready = '0'; form(saved()); onChange(); }, 'small', { 'data-edit': '' }));
    const flags = (t) => { const f = flagText(t); return f.length > 0 && h('ul', { class: 'flags' }, f.map((x) => h('li', {}, '⚠️ ', h('q', { lang: 'en' }, x.quote), ' — ', x.msg))); };
    const form = (value = '') => {
      const ta = h('textarea', { lang: 'en', rows: 2, spellcheck: 'false', placeholder: c.en, 'aria-label': `เขียนประโยคด้วย ${c.en}`, value }); const fb = h('div', { role: 'status' });
      fill(slot, ta, h('div', { class: 'row' }, btn('ตรวจ', async () => {
        const text = ta.value.trim(); const r = checkOwn(text, c, OWN_WORDS);
        if (!r.ok) {
          fill(fb, badge('ยังไม่ผ่าน', 'warn'), ' ', !r.has ? ['ยังไม่พบวลี ', h('strong', { lang: 'en' }, c.en)] : r.same ? 'เหมือนประโยคตัวอย่าง เปลี่ยนเป็นเรื่องของคุณครูเอง' : `สั้นไป (${r.words} คำ) เขียนอย่างน้อย ${OWN_WORDS} คำ`);
          return;
        }
        const row = { id: uid(), kind: 'lesson', track: 'speak', lessonId: lesson.id, step: 'prep', prompt: q, of: c.en, text, ok: true, createdAt: new Date().toISOString() };
        await put('c1log', row); rows.push(row); li.dataset.ready = '1'; shown(); onChange();
      }, 'small primary', { 'data-prep-check': '' })), fb);
    };
    const li = h('li', { 'data-prep': c.en, 'data-ready': saved() ? '1' : '0' },
      h('p', {}, h('strong', { lang: 'en', class: 'en' }, c.en), h('br'), h('span', { class: 'muted' }, c.th)),
      h('details', {}, h('summary', {}, 'ดูตัวอย่าง'), h('p', {}, h('span', { lang: 'en', class: 'en' }, c.example), ' ', v.listen(c.example))), slot);
    if (saved()) shown(); else form();
    return li;
  });
  const others = lesson.chunks.filter((c) => !targets.includes(c));
  return {
    el: h('div', { class: 'prep' }, h('h4', {}, `เตรียมก่อนพูด: เขียนประโยคด้วย ${targets.length} วลีนี้`), h('ol', { class: 'practice' }, items),
      h('details', {}, h('summary', {}, 'วลีอื่นของบทนี้ (ใช้แทนตอนพูดได้)'), h('ul', { class: 'list' }, others.map((c) => h('li', {}, h('span', { lang: 'en' }, c.en), h('small', { class: 'muted' }, ` ${c.th}`)))))),
    ready: () => items.every((li) => li.dataset.ready === '1'),
  };
}

/** วลีที่ต้องใช้ แสดงค้างระหว่างพูด ขึ้น ✓ เมื่อเครื่องได้ยิน · recall = เคยผ่านแล้ว เห็นแค่ความหมายไทย แตะเพื่อดูวลี */
export function targetBar(targets, { recall = false } = {}) {
  const els = targets.map((c) => {
    const en = h('strong', { lang: 'en', class: 'en', hidden: recall }, c.en);
    const show = recall && btn('ดูวลี', () => { en.hidden = false; show.remove(); }, 'small', { 'data-peek': '' });
    return h('li', { 'data-target': c.en, 'data-hit': '0' }, h('span', { class: 'tick', 'aria-hidden': 'true' }, '○'), h('div', {}, en, h('div', { class: 'muted' }, c.th)), show);
  });
  return { el: h('ul', { class: 'targets', 'aria-label': 'วลีที่ต้องใช้' }, els),
    update: (used) => els.forEach((li) => { const hit = used.includes(li.dataset.target); li.dataset.hit = hit ? '1' : '0'; li.firstChild.textContent = hit ? '✓' : '○'; }) };
}
