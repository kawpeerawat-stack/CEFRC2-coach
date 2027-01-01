// เตรียมก่อนพูดจับเวลา (v24, v29): แอปเลือกวลีของบทให้ 2 วลีต่อหัวข้อ → เขียนประโยคจริงวลีละ 1 ประโยค
//  → เครื่องดูว่าใช้วลีและยาวพอ → Claude ตรวจไวยากรณ์ทั้งสองประโยคใน 1 คำขอ → ประโยคที่ผิดพิมพ์ฉบับถูก 1 ครั้ง → จึงเปิดปุ่มพูด
// โหมดจำลองหรือเชื่อมต่อไม่ได้: พูดได้ แต่บอกว่ายังไม่ได้ตรวจ · บันทึกใน c1log step 'prep' (ไม่นับเป็นขั้นที่ผ่าน)
import { h, btn, badge, uid, fill, toast } from './ui.js';
import { put } from './db.js';
import { OWN_WORDS } from './data/lessons-speak.js';
import { checkOwn, prepRow } from './lessons-engine.js';
import { flagText } from './habits-engine.js';
import { sameLine } from './sentence-engine.js';
import { checkLines, NOT_CHECKED, notCheckedNote } from './sentence-ui.js';

/** ฟอร์มเตรียม: el + ready() + message() · onChange เรียกเมื่อความพร้อมเปลี่ยน · mock = ไม่มี Claude จริง */
export function prepBox({ lesson, q, targets, rows, v, onChange, mock = false }) {
  let skip = false;      // ตรวจไม่สำเร็จ ผู้เรียนเลือกพูดไปก่อน
  const rowOf = (c) => prepRow(rows, lesson.id, q, c.en);
  const save = async (c, text, g) => {
    const row = { id: uid(), kind: 'lesson', track: 'speak', lessonId: lesson.id, step: 'prep', prompt: q, of: c.en, text, ok: true, ...(g ? { g } : {}), createdAt: new Date().toISOString() };
    await put('c1log', row); rows.push(row);
  };
  const items = targets.map((c) => {
    const slot = h('div');
    const flags = (t) => { const f = flagText(t); return f.length > 0 && h('ul', { class: 'flags' }, f.map((x) => h('li', {}, '⚠️ ', h('q', { lang: 'en' }, x.quote), ' — ', x.msg))); };
    const edit = (text) => btn('แก้ประโยค', () => { li.dataset.ready = '0'; form(text); changed(); }, 'small', { 'data-edit': '' });
    const shown = () => {
      const r = rowOf(c); const bad = r.g && !r.g.ok; li.dataset.ready = '1'; li.dataset.g = !r.g ? '' : bad ? '0' : '1';
      if (bad) { fill(slot, retype(r)); return; }
      fill(slot, h('p', {}, r.g ? badge(r.g.from ? 'แก้ถูกแล้ว' : 'ถูก', 'good') : badge(NOT_CHECKED, 'good'), ' ', h('span', { lang: 'en', class: 'en' }, r.text), ' ', v.listen(r.text), !r.g && notCheckedNote()), !r.g && flags(r.text), edit(r.text));
    };
    /** Claude พบจุดผิด: เห็นฉบับแก้กับเหตุผล แล้วพิมพ์ฉบับถูกเองหนึ่งครั้ง (ไม่พูดซ้ำทั้งที่ยังผิด) */
    const retype = (r) => {
      const ta = h('textarea', { lang: 'en', rows: 2, spellcheck: 'false', 'aria-label': 'พิมพ์ประโยคที่ถูก' }); const fb = h('div', { role: 'status' });
      return h('div', { class: 'retype' }, h('p', {}, badge('ต้องแก้', 'warn'), ' ', h('del', { lang: 'en' }, r.text)), h('p', {}, '✓ ', h('ins', { lang: 'en', class: 'en' }, r.g.fixed), ' ', v.listen(r.g.fixed)), r.g.why && h('p', { class: 'muted' }, r.g.why),
        h('p', {}, h('strong', {}, 'พิมพ์ประโยคที่ถูก 1 ครั้ง')), ta, h('div', { class: 'row wrap' }, btn('ตรวจ', async () => {
          if (!sameLine(ta.value, r.g.fixed)) { fill(fb, badge('ยังไม่ตรง', 'warn'), ' เทียบกับบรรทัดที่มี ✓ ทีละคำ'); return; }
          await save(c, r.g.fixed, { ok: true, fixed: '', why: '', from: r.text }); shown(); changed();
        }, 'small primary', { 'data-retype': '' }), edit(r.text)), fb);
    };
    const form = (value = '') => {
      const ta = h('textarea', { lang: 'en', rows: 2, spellcheck: 'false', placeholder: c.en, 'aria-label': `เขียนประโยคด้วย ${c.en}`, value }); const fb = h('div', { role: 'status' });
      fill(slot, ta, h('div', { class: 'row' }, btn('ตรวจ', async () => {
        const text = ta.value.trim(); const r = checkOwn(text, c, OWN_WORDS);
        if (!r.ok) {
          fill(fb, badge('ยังไม่ผ่าน', 'warn'), ' ', !r.has ? ['ยังไม่พบวลี ', h('strong', { lang: 'en' }, c.en)] : r.same ? 'เหมือนประโยคตัวอย่าง เปลี่ยนเป็นเรื่องของคุณครูเอง' : `สั้นไป (${r.words} คำ) เขียนอย่างน้อย ${OWN_WORDS} คำ`);
          return;
        }
        const old = rowOf(c); await save(c, text, old?.g?.ok && sameLine(old.text, text) ? old.g : null); shown(); changed();
      }, 'small primary', { 'data-prep-check': '' })), fb);
    };
    const li = h('li', { 'data-prep': c.en, 'data-ready': rowOf(c) ? '1' : '0' },
      h('p', {}, h('strong', { lang: 'en', class: 'en' }, c.en), h('br'), h('span', { class: 'muted' }, c.th)),
      h('details', {}, h('summary', {}, 'ดูตัวอย่าง'), h('p', {}, h('span', { lang: 'en', class: 'en' }, c.example), ' ', v.listen(c.example))), slot);
    if (rowOf(c)) shown(); else form();
    return { li, shown };
  });
  const written = () => items.every((x) => x.li.dataset.ready === '1'); const todo = () => targets.map(rowOf).filter((r) => r && !r.g);
  const ready = () => written() && (mock || skip || targets.every((c) => rowOf(c)?.g?.ok));
  const bar = h('div', { class: 'prep-bar', role: 'status' }); let busy = false; let failed = false;
  function drawBar() {
    const list = written() ? todo() : [];
    if (!list.length) { fill(bar); return; }
    if (mock) { fill(bar, h('p', { class: 'muted', 'data-unchecked': '' }, 'โหมดจำลองตรวจไวยากรณ์ไม่ได้ พูดได้เลย แต่ประโยคที่เขียนอาจยังผิดอยู่')); return; }
    const go = btn(`ให้ Claude ตรวจ ${list.length} ประโยคก่อนพูด (1 คำขอ)`, async () => {
      if (busy) return; busy = true; go.disabled = true; go.textContent = 'กำลังตรวจ…';
      try {
        const r = await checkLines(list.map((x) => x.text), { question: q, keep: 'speak', sourceId: list[0].id }); failed = r.lines.some((x) => !x);
        for (const [i, x] of list.entries()) if (r.lines[i]) { x.g = r.lines[i]; await put('c1log', x); }
        items.forEach((x) => x.shown());
      } catch (e) { failed = true; toast(e.message, 7000); }
      busy = false; changed();
    }, 'primary', { 'data-check-prep': '' });
    fill(bar, h('div', { class: 'row wrap' }, go, failed && !skip && btn('พูดเลยโดยยังไม่ตรวจ', () => { skip = true; changed(); }, 'small', { 'data-skip-check': '' })));
  }
  function changed() { drawBar(); onChange(); }
  drawBar();
  const others = lesson.chunks.filter((c) => !targets.includes(c));
  return {
    el: h('div', { class: 'prep' }, h('h4', {}, `เตรียมก่อนพูด: เขียนประโยคด้วย ${targets.length} วลีนี้`), h('ol', { class: 'practice' }, items.map((x) => x.li)), bar,
      h('details', {}, h('summary', {}, 'วลีอื่นของบทนี้ (ใช้แทนตอนพูดได้)'), h('ul', { class: 'list' }, others.map((c) => h('li', {}, h('span', { lang: 'en' }, c.en), h('small', { class: 'muted' }, ` ${c.th}`)))))),
    ready,
    message: () => (ready() ? 'ระหว่างพูดจะเห็นวลี แต่ไม่เห็นประโยคที่เขียน' : !written() ? 'เขียนให้ครบทั้ง 2 วลีก่อน ปุ่มพูดจึงเปิด' : todo().length ? 'ให้ Claude ตรวจก่อน จะได้ไม่พูดซ้ำประโยคที่ผิด' : 'พิมพ์ประโยคที่ถูกก่อน ปุ่มพูดจึงเปิด'),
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
