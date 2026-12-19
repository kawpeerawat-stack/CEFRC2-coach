// โมดูล 5a — Reading Lab (จับเวลา + ตรวจด้วยเฉลยในเครื่อง + เก็บวลีเข้าคลัง)
import { h, card, add, btn, badge, field, toast } from '../ui.js';
import { getAll } from '../db.js';
import { READING_ITEMS } from '../data/reading.js';
import { renderQuiz } from '../quiz.js';
import { addCard } from '../vault-api.js';

export const title = 'Reading Lab';
const BASE = '/reading';
const PASS = 0.7;

export async function itemList(items, base, module) {
  const latest = new Map();
  (await getAll('attempts')).filter((a) => a.module === module).sort((a, b) => a.createdAt.localeCompare(b.createdAt)).forEach((a) => latest.set(a.itemId, a));
  return h('ul', { class: 'list' }, items.map((it) => {
    const last = latest.get(it.id);
    const passed = last && last.total && last.score / last.total >= PASS;
    return h('li', {}, h('a', { class: 'item-link', href: `#${base}/${it.id}` },
      h('strong', { lang: 'en' }, it.title), ' ', passed && badge('ผ่านแล้ว', 'good'), h('br'),
      h('small', { class: 'muted' }, `ระดับ ${it.level} · ${it.questions.length} ข้อ · ${it.minutes} นาที`),
      last && h('div', {}, h('small', {}, `ล่าสุด: ${last.score}/${last.total}`))));
  }));
}

/** วลีเด่นของบทอ่าน + ฟอร์มเพิ่มวลีเอง — แสดงหลังส่งคำตอบ */
function phrasesCard(item) {
  const send = async (p, button) => {
    const { duplicate } = await addCard({ chunk: p.chunk, cue: p.cue, example: p.example, level: item.level, source: `reading:${item.id}` });
    toast(duplicate ? 'มีวลีนี้ในคลังอยู่แล้ว' : 'ส่งเข้าคลังแล้ว');
    if (button) { button.disabled = true; button.textContent = duplicate ? 'มีอยู่แล้ว' : 'ส่งแล้ว'; }
  };
  const rows = (item.phrases || []).map((p) => {
    const b = btn('ส่งเข้าคลัง', () => send(p, b), 'small');
    return h('li', {}, h('strong', { lang: 'en', class: 'en' }, p.chunk), h('div', { class: 'muted' }, p.cue), h('div', { lang: 'en', class: 'en' }, p.example), b);
  });
  const chunk = h('input', { type: 'text', lang: 'en', required: true, placeholder: 'วลีที่เจอในบทอ่าน' });
  const cue = h('input', { type: 'text', required: true, placeholder: 'ความหมาย / คำใบ้' });
  const form = h('form', { onsubmit: async (e) => {
    e.preventDefault();
    await send({ chunk: chunk.value, cue: cue.value, example: '' });
    chunk.value = ''; cue.value = '';
  } }, field('เพิ่มวลีอื่นจากบทนี้', chunk), field('ความหมาย / คำใบ้', cue), h('button', { type: 'submit', class: 'btn' }, 'เพิ่มเข้าคลัง'));
  return card('เก็บวลีเข้าคลัง',
    h('p', { class: 'muted' }, 'เลือกเฉพาะวลีที่อยากนำไปใช้เขียนหรือพูดจริง วันละ 1–2 วลีก็พอ'),
    rows.length ? h('ul', { class: 'list' }, rows) : null, form);
}

export async function render(root, params) {
  if (params.id) {
    const item = READING_ITEMS.find((x) => x.id === params.id);
    if (!item) { root.append(h('h1', {}, 'ไม่พบบทอ่านนี้'), h('a', { href: '#' + BASE }, 'กลับ')); return undefined; }
    add(root, h('p', {}, h('a', { href: '#' + BASE }, '← กลับไปรายการบทอ่าน')), h('h1', { lang: 'en' }, item.title));
    const passage = card('บทอ่าน', h('div', { class: 'passage', lang: 'en' }, item.passage.map((p) => h('p', {}, p))));
    return renderQuiz(root, { item, module: 'reading', skill: 'reading', stimulus: passage, afterSubmit: phrasesCard(item) });
  }

  const latest = new Map();
  (await getAll('attempts')).filter((a) => a.module === 'reading').sort((a, b) => a.createdAt.localeCompare(b.createdAt)).forEach((a) => latest.set(a.itemId, a));
  const passed = (it) => { const a = latest.get(it.id); return Boolean(a && a.total && a.score / a.total >= PASS); };
  const next = READING_ITEMS.find((it) => !passed(it));
  const levels = [...new Set(READING_ITEMS.map((x) => x.level))];

  add(root,
    h('h1', {}, 'Reading Lab'),
    h('p', { class: 'muted' }, 'อ่านแบบจับเวลา ตรวจเฉลยในเครื่อง (ไม่ใช้ AI ไม่ใช้เครดิต) เรียงจากระดับง่ายไปยาก'),
    card('ขั้นถัดไปที่แนะนำ',
      next
        ? h('div', {}, h('p', {}, h('a', { class: 'btn primary', href: `#${BASE}/${next.id}` }, `${next.title} (${next.level})`)),
          h('p', { class: 'muted' }, 'ผ่านเมื่อได้ ≥ 70% — ทำ 2–3 บทต่อระดับจึงเริ่มเชื่อถือได้ว่าอ่านระดับนั้นไหว'))
        : h('p', {}, 'ผ่านครบทุกบทในคลังแล้ว 👍 ขอเพิ่มบทอ่านระดับสูงขึ้นได้'),
      h('details', {}, h('summary', {}, 'วิธีอ่านให้ได้ประโยชน์สูงสุด'),
        h('ol', {},
          h('li', {}, 'ทำแบบจับเวลา 1 รอบ โดยไม่เปิดพจนานุกรม'),
          h('li', {}, 'ดูเฉลยและเหตุผล ข้อที่ผิดให้กลับไปหาประโยคในบทอ่านที่เป็นหลักฐาน'),
          h('li', {}, 'อ่านทวนโดยไม่จับเวลา แล้วเก็บวลี 1–2 วลีที่อยากใช้เข้าคลัง'),
          h('li', {}, 'อีก 2–3 วันต่อมา อ่านซ้ำเร็ว ๆ เพื่อดูว่าจำวลีได้หรือไม่')))),
    ...await Promise.all(levels.map(async (lv) => card(`ระดับ ${lv}`, await itemList(READING_ITEMS.filter((x) => x.level === lv), BASE, 'reading')))),
    card('อ่านนอกเวลา (Extensive reading)',
      h('p', {}, 'การอ่านปริมาณมากนอกแอปนับเป็นชั่วโมงฝึกด้วย บันทึกเวลาได้ที่หน้าแดชบอร์ด หัวข้อ "บันทึกเวลาฝึก"'),
      h('a', { class: 'btn', href: '#/' }, 'ไปหน้าแดชบอร์ด')));
  return undefined;
}
