// โมดูล 5b — Listening Lab: แบบฝึกจับเวลา + ปรับความเร็ว + บันทึกชั่วโมงฟังนอกเวลา
import { h, card, btn, field, select, toast, add, fmtNum } from '../ui.js';
import { getAll, del } from '../db.js';
import { createSpeaker, RATE_SLOW } from '../tts.js';
import { assignVoices, lineSequence, topicCoverage } from '../vocab-engine.js';
import { vocabCard, highlighted } from '../vocab-ui.js';
import { LISTENING_ITEMS } from '../data/listening.js';
import { renderQuiz } from '../quiz.js';
import { itemList } from './reading.js';
import { logSession } from '../sessions.js';
import { quizPass } from '../path-engine.js';
import { LISTEN_STEPS } from '../data/daily.js';
import { itemStepper, stepHead, renderListenStep } from '../practice-steps.js';
import { todayISO, fmtDate } from '../dates.js';
import { refresh } from '../router.js';

export const title = 'Listening Lab';
const BASE = '/listening';
const SPEEDS = [['0.75', '0.75×'], ['0.9', '0.9×'], ['1', '1× (ปกติ)'], ['1.15', '1.15×']];

/** เครื่องเล่น: ใช้ไฟล์เสียงถ้ามี audioUrl ไม่เช่นนั้นใช้เสียงสังเคราะห์ของเครื่อง
 *  บทสนทนา (lines) เล่นทีละบรรทัด ผู้พูดแต่ละคนได้เสียงต่างกันเท่าที่เครื่องมี */
export function player(item, speaker) {
  const speed = select(SPEEDS, '1');
  if (item.audioUrl) {
    const audio = h('audio', { controls: true, src: item.audioUrl, style: 'width:100%' });
    speed.addEventListener('change', () => { audio.playbackRate = Number(speed.value); });
    return { el: card('เสียง', audio, field('ความเร็ว', speed)), stop: () => audio.pause(), voiceMap: () => ({}) };
  }
  const speakers = item.speakers || { A: { name: 'Speaker', accent: 'en-GB' } };
  let map = assignVoices(speakers, speaker.voices());
  const cast = h('ul', { class: 'list cast' });
  const drawCast = () => cast.replaceChildren(...Object.entries(speakers).map(([code, sp]) => h('li', { 'data-sp': code },
    h('strong', { lang: 'en' }, sp.name), ` · สำเนียง${sp.accent === 'en-US' ? 'อเมริกัน' : 'อังกฤษ'}`,
    h('small', { class: 'muted' }, map[code]?.voiceName ? ` · เสียง ${map[code].voiceName}${map[code].pitch !== 1 ? ' (ปรับระดับเสียง)' : ''}` : ''))));
  drawCast();
  const offVoices = speaker.onVoicesChanged(() => { map = assignVoices(speakers, speaker.voices()); drawCast(); });
  const status = h('p', { class: 'muted', role: 'status' }, 'ยังไม่ได้เล่น');
  let plays = 0;
  const play = btn('▶ เล่นเสียง', async () => {
    if (!speaker.supported) { toast('เบราว์เซอร์นี้ไม่มีเสียงสังเคราะห์'); return; }
    plays += 1;
    const seq = lineSequence(item, map, Number(speed.value));
    const who = (i) => (item.lines ? speakers[item.lines[i].sp]?.name || '' : '');
    const done = await speaker.sequence(seq, { accent: 'en-GB' }, 450, (i) => { status.textContent = `รอบที่ ${plays} · ${who(i) ? `กำลังพูด: ${who(i)} · ` : ''}ช่วง ${i + 1}/${seq.length}`; });
    if (done) status.textContent = `ฟังจบรอบที่ ${plays} — ข้อสอบจริงมักได้ฟัง 1–2 รอบ`;
  }, 'primary');
  return {
    el: card('เสียง',
      item.situation && h('p', {}, h('strong', {}, 'สถานการณ์: '), item.situation),
      h('p', { class: 'muted' }, 'เสียงสังเคราะห์ของเครื่อง (ไม่ใช่เสียงคนจริง) ผู้พูดแต่ละคนได้เสียงต่างกันถ้าเครื่องมีเสียงภาษาอังกฤษหลายเสียง'),
      h('details', {}, h('summary', {}, 'ผู้พูดในบทนี้'), cast),
      h('div', { class: 'row' }, play, btn('■ หยุด', () => { speaker.stop(); status.textContent = 'หยุดแล้ว'; })),
      status,
      field('ความเร็ว', speed, 'เปลี่ยนความเร็วแล้วกดเล่นใหม่')),
    stop: () => { speaker.stop(); offVoices(); },
    voiceMap: () => map,
  };
}

/** transcript หลังส่งคำตอบ: แยกผู้พูด ไฮไลต์คำศัพท์ ฟังซ้ำทีละบรรทัด (ปกติ/ช้า) */
export function transcript(item, speaker, voiceMap) {
  const lines = item.lines || [{ sp: '', text: item.ttsScript || '' }];
  const name = (sp) => item.speakers?.[sp]?.name || '';
  const seen = new Set();
  const say = (l, rate) => speaker.supported ? speaker.say(l.text, { accent: 'en-GB', ...(voiceMap()[l.sp] || {}), rate }) : toast('เครื่องนี้ไม่มีเสียงอ่าน');
  return card('Transcript (ไฮไลต์คำศัพท์ แตะคำเพื่อดูความหมาย)',
    h('ol', { class: 'transcript' }, lines.map((l, i) => h('li', { 'data-sp': l.sp },
      name(l.sp) && h('strong', { lang: 'en' }, name(l.sp) + ': '),
      highlighted(l.text, item.vocab || [], 'span', seen),
      h('div', { class: 'row' },
        btn('🔊', () => say(l, 1), 'small', { 'aria-label': `ฟังบรรทัด ${i + 1}` }),
        btn('ช้า', () => say(l, RATE_SLOW), 'small', { 'aria-label': `ฟังบรรทัด ${i + 1} แบบช้า` }))))),
    h('p', { class: 'muted' }, 'ฝึกต่อ: ฟังทีละบรรทัดแล้วพูดตาม (shadowing) โดยเลียนจังหวะและการเน้นคำ'));
}

function ownAudio() {
  const audio = h('audio', { controls: true, style: 'width:100%', hidden: true });
  const speed = select(SPEEDS, '1');
  speed.addEventListener('change', () => { audio.playbackRate = Number(speed.value); });
  const file = h('input', { type: 'file', accept: 'audio/*' });
  let url;
  file.addEventListener('change', () => {
    if (url) URL.revokeObjectURL(url);
    const f = file.files[0];
    if (!f) return;
    url = URL.createObjectURL(f);
    audio.src = url;
    audio.hidden = false;
    audio.playbackRate = Number(speed.value);
  });
  return card('ฝึกกับไฟล์เสียงของตัวเอง (Shadowing / Dictation)',
    h('p', {}, 'เลือกไฟล์เสียงจากเครื่อง เช่น พอดแคสต์ที่ดาวน์โหลดไว้ แล้วปรับความเร็วเพื่อพูดตามหรือเขียนตามคำบอก ไฟล์ไม่ถูกอัปโหลดไปที่ใด'),
    field('ไฟล์เสียง', file), field('ความเร็ว', speed), audio);
}

async function extensiveLog() {
  const sessions = (await getAll('sessions')).filter((x) => x.kind === 'extensive' && x.skill === 'listening').sort((a, b) => b.date.localeCompare(a.date));
  const hours = sessions.reduce((a, x) => a + x.minutes, 0) / 60;
  const date = h('input', { type: 'date', value: todayISO(), max: todayISO() });
  const minutes = h('input', { type: 'number', min: '1', max: '600', inputmode: 'numeric', value: '30' });
  const source = h('input', { type: 'text', placeholder: 'เช่น ชื่อพอดแคสต์หรือรายการ' });
  return card('บันทึกการฟังนอกเวลา (Extensive listening)',
    h('p', {}, h('strong', {}, `สะสม ${fmtNum(hours, 1)} ชั่วโมง`), ' — C2 ต้องฟังของจริงปริมาณมากนอกเหนือจากแบบฝึก'),
    h('form', { onsubmit: async (e) => {
      e.preventDefault();
      if (!(Number(minutes.value) > 0)) { toast('ใส่จำนวนนาที'); return; }
      await logSession({ date: date.value || todayISO(), minutes: minutes.value, skill: 'listening', module: 'listening', kind: 'extensive', note: source.value.trim() });
      toast('บันทึกแล้ว');
      refresh();
    } },
      h('div', { class: 'grid' }, field('วันที่', date), field('นาที', minutes)),
      field('ฟังอะไร', source),
      h('button', { type: 'submit', class: 'btn primary' }, 'บันทึก')),
    sessions.length > 0 && h('ul', { class: 'list' }, sessions.slice(0, 8).map((x) => h('li', { class: 'row' },
      h('span', {}, `${fmtDate(x.date)} · ${x.minutes} นาที${x.note ? ' · ' + x.note : ''}`),
      btn('ลบ', async () => { await del('sessions', x.id); refresh(); }, 'small', { 'aria-label': `ลบบันทึกวันที่ ${fmtDate(x.date)}` })))));
}

export async function render(root, params) {
  if (params.id) {
    const item = LISTENING_ITEMS.find((x) => x.id === params.id);
    if (!item) { root.append(h('h1', {}, 'ไม่พบรายการนี้'), h('a', { href: '#' + BASE }, 'กลับ')); return undefined; }
    if (params.step === 'dictation' || params.step === 'shadow') return renderListenStep(root, item, params.step);
    add(root, h('p', {}, h('a', { href: '#' + BASE }, '← กลับไปรายการแบบฝึกฟัง')), h('h1', { lang: 'en' }, item.title), await itemStepper('listen', item, 'quiz'), stepHead(LISTEN_STEPS, 'quiz'));
    const speaker = createSpeaker();
    const p = player(item, speaker);
    const after = h('div', {},
      (item.lines || item.ttsScript) && transcript(item, speaker, p.voiceMap),
      vocabCard(item, { source: `listening:${item.id}`, speaker, voiceOpts: { accent: 'en-GB' } }));
    const off = renderQuiz(root, { item, module: 'listening', skill: 'listening', stimulus: p.el, afterSubmit: after, onSubmit: () => speaker.stop(), next: { href: `#${BASE}/${item.id}/dictation`, th: 'เขียนตามคำบอก' } });
    return () => { p.stop(); off(); };
  }
  const attempts = (await getAll('attempts')).filter((a) => a.module === 'listening');
  const passedIds = new Set(LISTENING_ITEMS.filter((it) => quizPass(attempts.filter((a) => a.itemId === it.id))).map((it) => it.id));
  const cover = topicCoverage(LISTENING_ITEMS, passedIds);
  const levels = [...new Set(LISTENING_ITEMS.map((x) => x.level))];
  add(root,
    h('h1', {}, 'Listening Lab'),
    h('p', { class: 'muted' }, 'แบบฝึกจับเวลาหลายสถานการณ์ (โทรศัพท์ ประกาศ สัมภาษณ์ บรรยาย อภิปราย) ปรับความเร็วได้ หลังส่งคำตอบดู transcript และคำศัพท์ B1–C2 ในบริบท'),
    card('สถานการณ์ในคลัง',
      h('p', { class: 'muted' }, `${LISTENING_ITEMS.length} รายการ ${cover.length} หัวข้อ`),
      h('ul', { class: 'chips', 'aria-label': 'ความครอบคลุมหัวข้อ' }, cover.map((c) => h('li', { class: 'chip', 'data-topic': c.topic }, `${c.th} ${c.passed}/${c.total}`))),
      h('details', {}, h('summary', {}, 'วิธีฟังให้ได้คำศัพท์'),
        h('ol', {},
          h('li', {}, 'อ่านสถานการณ์และคำถามก่อน แล้วฟัง 1–2 รอบ (เหมือนข้อสอบ) โดยไม่ดู transcript'),
          h('li', {}, 'ส่งคำตอบ แล้วเปิด transcript ฟังทีละบรรทัดตรงที่ตอบผิด'),
          h('li', {}, 'ดูคำศัพท์ที่ไฮไลต์ ฟังประโยคจริงของคำนั้น แล้วส่งคำที่ยังไม่คล่องเข้าคลัง'),
          h('li', {}, 'อีก 2–3 วัน ฟังซ้ำโดยไม่ดูบท ดูว่าจับคำเหล่านั้นได้หรือยัง')))),
    ...await Promise.all(levels.map(async (lv) => card(`ระดับ ${lv}`, await itemList(LISTENING_ITEMS.filter((x) => x.level === lv), BASE, 'listening')))),
    ownAudio(),
    await extensiveLog());
  return undefined;
}
