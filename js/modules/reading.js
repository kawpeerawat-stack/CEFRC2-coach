// โมดูล 5a — Reading Lab (จับเวลา + ตรวจด้วยเฉลยในเครื่อง + เก็บวลีเข้าคลัง)
import { h, card, add, btn, badge, field, toast, select } from '../ui.js';
import { getAll, getSetting } from '../db.js';
import { READING_ITEMS } from '../data/reading.js';
import { renderQuiz } from '../quiz.js';
import { addCard } from '../vault-api.js';
import { TOPICS, topicCoverage } from '../vocab-engine.js';
import { vocabCard, highlighted } from '../vocab-ui.js';
import { createSpeaker } from '../tts.js';
import { quizPass, passes } from '../path-engine.js';
import { LISTEN_STEPS, READ_STEPS } from '../data/daily.js';
import { itemStepper, stepHead, renderReadStep } from '../practice-steps.js';

export const title = 'Reading Lab';
const BASE = '/reading';

export async function itemList(items, base, module) {
  const latest = new Map();
  const attempts = (await getAll('attempts')).filter((a) => a.module === module).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  attempts.forEach((a) => latest.set(a.itemId, a));
  const kind = module === 'listening' ? 'listen' : 'read'; const steps = kind === 'listen' ? LISTEN_STEPS : READ_STEPS;
  const done = passes({ attempts, c1log: await getAll('c1log') });
  return h('ul', { class: 'list' }, items.map((it) => {
    const last = latest.get(it.id);
    const n = steps.filter((s) => done.has(`${kind}:${it.id}:${s.key}`)).length;
    return h('li', {}, h('a', { class: 'item-link', href: `#${base}/${it.id}` },
      h('strong', { lang: 'en' }, it.title), ' ', n === steps.length ? badge('ครบทุกขั้น', 'good') : n > 0 && badge(`ผ่าน ${n}/${steps.length} ขั้น`, 'warn'), h('br'),
      h('small', { class: 'muted' }, `ระดับ ${it.level}${it.topic ? ' · ' + (TOPICS[it.topic] || it.topic) : ''}${it.passage ? ` · ${it.passage.join(' ').trim().split(/\s+/).length} คำ` : ''} · ${it.questions.length} ข้อ · ${it.minutes} นาที${it.vocab ? ` · คำศัพท์ ${it.vocab.length} คำ` : ''}`),
      it.situation && h('div', {}, h('small', {}, it.situation)),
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
    if (params.step === 'vocab') return renderReadStep(root, item);
    add(root, h('p', {}, h('a', { href: '#' + BASE }, '← กลับไปรายการบทอ่าน')), h('h1', { lang: 'en' }, item.title), await itemStepper('read', item, 'quiz'), stepHead(READ_STEPS, 'quiz'));
    const body = h('div', { class: 'passage', lang: 'en' }, item.passage.map((p) => h('p', {}, p)));
    const words = item.passage.join(' ').trim().split(/\s+/).length;
    const passage = card(`บทอ่าน · ${words} คำ`, body);
    const speaker = createSpeaker();
    const accent = await getSetting('pronAccent', 'en-GB');
    const voiceOpts = { accent, voiceName: (await getSetting('pronVoices', {}))[accent] || '' };
    const after = h('div', {}, vocabCard(item, { source: `reading:${item.id}`, speaker, voiceOpts }), phrasesCard(item));
    // หลังส่งคำตอบ: ไฮไลต์คำศัพท์ในบทอ่าน (แตะคำเพื่อดูความหมาย)
    const onSubmit = () => { const seen = new Set(); if (item.vocab?.length) body.replaceChildren(...item.passage.map((p) => highlighted(p, item.vocab, 'p', seen))); };
    const off = renderQuiz(root, { item, module: 'reading', skill: 'reading', stimulus: passage, afterSubmit: after, onSubmit, split: true, next: { href: `#${BASE}/${item.id}/vocab`, th: 'คำศัพท์จากบทอ่าน' } });
    return () => { speaker.stop(); off(); };
  }

  const attempts = (await getAll('attempts')).filter((a) => a.module === 'reading');
  const passed = (it) => Boolean(quizPass(attempts.filter((a) => a.itemId === it.id)));
  const next = READING_ITEMS.find((it) => !passed(it));
  const levels = [...new Set(READING_ITEMS.map((x) => x.level))];
  const cover = topicCoverage(READING_ITEMS, new Set(READING_ITEMS.filter(passed).map((x) => x.id)));
  const topicSel = select([['', `ทุกหัวข้อ (${READING_ITEMS.length} บท)`], ...cover.map((c) => [c.topic, `${c.th} (${c.total})`])], '', { 'aria-label': 'กรองตามหัวข้อ' });
  const lists = h('div');
  const drawLists = async () => {
    const pick = READING_ITEMS.filter((x) => !topicSel.value || x.topic === topicSel.value);
    lists.replaceChildren(...await Promise.all(levels.filter((lv) => pick.some((x) => x.level === lv))
      .map(async (lv) => card(`ระดับ ${lv}`, await itemList(pick.filter((x) => x.level === lv), BASE, 'reading')))));
  };
  topicSel.addEventListener('change', drawLists);
  await drawLists();
  const totalVocab = READING_ITEMS.reduce((a, x) => a + (x.vocab?.length || 0), 0);

  add(root,
    h('h1', {}, 'Reading Lab'),
    h('p', { class: 'muted' }, 'อ่านแบบจับเวลา ตรวจเฉลยในเครื่อง (ไม่ใช้ AI ไม่ใช้เครดิต) เรียงจากระดับง่ายไปยาก · ความยาวไต่ตามระดับ: B1 ราว 400–450 คำ, B2 ราว 600–700 คำ, C1–C2 ราว 800–900 คำ (เท่าบทหนึ่งของ IELTS Academic) · จอกว้างจะแบ่งบทอ่านกับคำถามเป็นสองฝั่ง'),
    card('ขั้นถัดไปที่แนะนำ',
      next
        ? h('div', {}, h('p', {}, h('a', { class: 'btn primary', href: `#${BASE}/${next.id}` }, `${next.title} (${next.level})`)),
          h('p', { class: 'muted' }, 'ผ่านเมื่อได้ ≥ 70% — ทำ 2–3 บทต่อระดับจึงเริ่มเชื่อถือได้ว่าอ่านระดับนั้นไหว'))
        : h('p', {}, 'ผ่านครบทุกบทในคลังแล้ว 👍 ขอเพิ่มบทอ่านระดับสูงขึ้นได้'),
      h('details', {}, h('summary', {}, 'วิธีอ่านให้ได้ประโยชน์สูงสุด'),
        h('ol', {},
          h('li', {}, 'ทำแบบจับเวลา 1 รอบ โดยไม่เปิดพจนานุกรม'),
          h('li', {}, 'ดูเฉลยและเหตุผล ข้อที่ผิดให้กลับไปหาประโยคในบทอ่านที่เป็นหลักฐาน'),
          h('li', {}, 'ดูคำศัพท์ B1–C2 ที่ดึงออกมาให้ (แตะคำที่ไฮไลต์ในบทเพื่อดูความหมาย) แล้วส่งคำที่ยังไม่คล่องเข้าคลัง'),
          h('li', {}, 'อีก 2–3 วันต่อมา อ่านซ้ำเร็ว ๆ เพื่อดูว่าจำวลีได้หรือไม่')))),
    card('หัวข้อในคลัง',
      h('p', { class: 'muted' }, `${READING_ITEMS.length} บท ${cover.length} หัวข้อ · คำศัพท์ B1–C2 รวม ${totalVocab} คำ แสดงหลังส่งคำตอบ`),
      h('ul', { class: 'chips', 'aria-label': 'ความครอบคลุมหัวข้อ' }, cover.map((c) => h('li', { class: 'chip', 'data-topic': c.topic }, `${c.th} ${c.passed}/${c.total}`))),
      field('แสดงเฉพาะหัวข้อ', topicSel)),
    lists,
    card('อ่านนอกเวลา (Extensive reading)',
      h('p', {}, 'การอ่านปริมาณมากนอกแอปนับเป็นชั่วโมงฝึกด้วย บันทึกเวลาได้ที่หน้า "กราฟและสถิติ" หัวข้อ "บันทึกเวลาฝึก"'),
      h('a', { class: 'btn', href: '#/stats' }, 'ไปบันทึกเวลาฝึก')));
  return undefined;
}
