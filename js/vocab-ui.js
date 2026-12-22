// ส่วนแสดงผลคำศัพท์หลังส่งคำตอบ (v15) — ใช้ร่วมกันโดย Reading Lab และ Listening Lab
// แสดงคำ B1–C2 จัดกลุ่มตามระดับ พร้อมประโยคจริงจากบท ปุ่มฟัง ส่งเข้าคลัง และถาม Claude เรื่องคำอื่นในบท
import { h, card, btn, badge, notice, toast, field } from './ui.js';
import { addCard } from './vault-api.js';
import { ai } from './ai/index.js';
import { vocabOf, groupByLevel, highlightSegments, checkGlossQuery, sanitizeGloss, phraseRegex } from './vocab-engine.js';
import { RATE_SLOW } from './tts.js';

const LV_TH = { B1: 'B1 · พื้นฐานที่ต้องคล่อง', B2: 'B2 · ระดับใช้งานได้ดี', C1: 'C1 · ระดับสูง', C2: 'C2 · ระดับเชี่ยวชาญ' };

/** ประโยคที่ทำตัวหนาคำเป้าหมาย */
export function boldIn(sentence, w) {
  const m = phraseRegex(w).exec(sentence);
  if (!m) return h('span', { lang: 'en' }, sentence);
  return h('span', { lang: 'en' }, sentence.slice(0, m.index), h('strong', {}, m[0]), sentence.slice(m.index + m[0].length));
}

/** ข้อความที่ไฮไลต์คำศัพท์ — แตะคำเพื่อดูความหมาย */
export function highlighted(text, vocab, tag = 'span', seen = new Set()) {
  return h(tag, { lang: 'en' }, highlightSegments(text, vocab, { seen }).map((seg) => (seg.vocab
    ? h('mark', { class: 'vmark', tabindex: '0', role: 'button', title: seg.vocab.th, 'data-lv': seg.vocab.lv,
      onclick: () => toast(`${seg.vocab.head || seg.vocab.w} (${seg.vocab.lv}) — ${seg.vocab.th}`, 4000),
      onkeydown: (e) => { if (e.key === 'Enter') e.currentTarget.click(); } }, seg.text)
    : seg.text)));
}

async function send(fields, button) {
  const { duplicate } = await addCard(fields);
  toast(duplicate ? 'มีคำนี้ในคลังอยู่แล้ว' : 'ส่งเข้าคลังแล้ว');
  if (button) { button.disabled = true; button.textContent = duplicate ? 'มีอยู่แล้ว' : 'ส่งแล้ว'; }
  return !duplicate;
}

/** ช่องถาม Claude เรื่องคำ/วลีอื่นในบท */
function glossBox(item, source) {
  const input = h('input', { type: 'text', lang: 'en', maxlength: '80', placeholder: 'คัดลอกคำหรือวลีจากบท เช่น take for granted', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false' });
  const out = h('div', { role: 'status' });
  const go = btn('ถามความหมาย', async () => {
    const q = checkGlossQuery(input.value, item);
    if (!q.ok) { toast(q.why); return; }
    go.disabled = true; out.replaceChildren(h('p', { class: 'muted' }, 'กำลังถาม Claude…'));
    try {
      const raw = await ai.generate('wordgloss', { phrase: q.phrase, sentence: q.sentence, level: item.level }, {});
      const g = sanitizeGloss(raw, q.phrase);
      if (!g) {
        out.replaceChildren(notice(raw.isMock ? 'warn' : 'bad', raw.isMock
          ? 'โหมดจำลองไม่แปลคำ (ไม่อยากเดาความหมายผิด) — เชื่อมต่อ Claude ในหน้าตั้งค่าเพื่อใช้ปุ่มนี้'
          : 'Claude ไม่ได้ส่งความหมายกลับมา ลองอีกครั้ง'));
        return;
      }
      const add = btn('ส่งเข้าคลัง', () => send({ chunk: g.head, cue: g.th, example: q.sentence, level: g.lv || item.level, source }, add), 'small');
      out.replaceChildren(h('div', { class: 'vgloss' },
        h('p', {}, h('strong', { lang: 'en' }, g.head), ' ', g.pos && h('span', { class: 'muted' }, g.pos), ' ', g.lvRaw && badge(`${g.lvRaw} (ประมาณ)`)),
        h('p', {}, g.th),
        h('p', { class: 'muted' }, 'ในบท: ', boldIn(q.sentence, q.phrase)),
        g.note && h('p', {}, g.note),
        g.collocations.length > 0 && h('p', {}, 'มักใช้คู่กับ: ', h('span', { lang: 'en' }, g.collocations.join(' · '))),
        g.example && h('p', {}, 'ตัวอย่างใหม่: ', h('span', { lang: 'en' }, g.example)),
        add));
    } catch (e) { out.replaceChildren(notice('bad', e.message)); } finally { go.disabled = false; }
  }, 'primary');
  return h('details', { class: 'vask' },
    h('summary', {}, 'อยากรู้คำอื่นในบท? ถาม Claude'),
    h('p', { class: 'muted' }, 'Claude อธิบายความหมายตามบริบทของประโยคในบทนี้ (ใช้เครดิตเล็กน้อยต่อครั้ง)'),
    field('คำหรือวลี', input), go, out);
}

/**
 * การ์ดคำศัพท์หลังส่งคำตอบ
 * @param opts { source: 'reading:id', speaker?: createSpeaker(), voiceOpts?: { accent, voiceName } }
 */
export function vocabCard(item, { source, speaker, voiceOpts = {} }) {
  const list = vocabOf(item).filter((v) => v.found);
  if (!list.length) return null;
  const say = (text, rate = 1) => speaker?.supported ? speaker.say(text, { ...voiceOpts, rate }) : toast('เครื่องนี้ไม่มีเสียงอ่าน');
  const groups = groupByLevel(list).map((g) => {
    const rows = g.items.map((v) => {
      const b = btn('ส่งเข้าคลัง', () => send({ chunk: v.head || v.w, cue: v.th, example: v.sentence, level: v.lv, source }, b), 'small');
      return { v, b, el: h('li', { class: 'vrow' },
        h('div', {}, h('strong', { lang: 'en', class: 'en' }, v.w), v.head && v.head.toLowerCase() !== v.w.toLowerCase() && h('span', { class: 'muted', lang: 'en' }, ` (${v.head})`),
          ' ', h('small', { class: 'muted' }, v.pos), ' — ', h('span', {}, v.th)),
        h('div', { class: 'muted' }, boldIn(v.sentence, v.w)),
        h('div', { class: 'row' },
          btn('🔊 คำ', () => say(v.head || v.w, 0.8), 'small', { 'aria-label': `ฟังคำ ${v.w}` }),
          btn('🔊 ประโยค', () => say(v.sentence), 'small', { 'aria-label': `ฟังประโยคของ ${v.w}` }),
          btn('ช้า', () => say(v.sentence, RATE_SLOW), 'small', { 'aria-label': `ฟังประโยคช้าของ ${v.w}` }),
          b)) };
    });
    const all = btn(`ส่งทุกคำ ${g.level} เข้าคลัง`, async () => {
      all.disabled = true; let n = 0;
      for (const r of rows) { if (!r.b.disabled && await send({ chunk: r.v.head || r.v.w, cue: r.v.th, example: r.v.sentence, level: r.v.lv, source }, r.b)) n += 1; }
      toast(`ส่งเข้าคลัง ${n} คำ`);
    }, 'small');
    return h('section', { class: 'vgroup', 'data-level': g.level },
      h('h3', {}, LV_TH[g.level] || g.level, ' ', h('small', { class: 'muted' }, `${g.items.length} คำ`)), h('ul', { class: 'list' }, rows.map((r) => r.el)), all);
  });
  return card(`คำศัพท์น่าสนใจจากบทนี้ (${list.length} คำ)`,
    h('p', { class: 'muted' }, 'ระดับ B1–C2 เป็นค่าประมาณของผู้พัฒนา (ไม่ได้เทียบรายการทางการทีละคำ) — เลือกส่งเข้าคลังเฉพาะคำที่ยังไม่คล่อง แล้วไปทบทวนที่หน้า "คลัง"'),
    ...groups, glossBox(item, source));
}
