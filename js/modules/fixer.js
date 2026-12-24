// ประโยคของฉัน → เจ้าของภาษา: หยิบประโยคที่เขียนผิดหรือฟังเป็น "ภาษาอังกฤษแบบไทย" จากงานของตัวเอง
// แล้วเกลาให้ถูกและเป็นธรรมชาติ พร้อมอธิบายว่าติดนิสัยภาษาไทยตรงไหน เก็บวลีและข้อผิดพลาดเข้าคลังได้
import { h, card, btn, field, notice, toast, uid, add, fill, badge, select } from '../ui.js';
import { getAll, put } from '../db.js';
import { loadConfig } from '../config.js';
import { ai } from '../ai/index.js';
import { tierPicker } from '../ai/tier.js';
import { addCard, addError } from '../vault-api.js';
import { addDrills } from '../drill-api.js';
import { findTask } from '../data/tasks.js';
import { PATTERN_HABIT } from '../data/habits.js';
import { fmtDate } from '../dates.js';
import { splitSentences, verifyItems, patternStats, patternLabel, patternCategory, MAX_ITEMS, MAX_CHARS, NOTHING_TO_FIX } from '../fixer-engine.js';

export const title = 'ประโยคของฉัน';

const SOURCE_MODULES = ['writing', 'speaking', 'mediation', 'ielts', 'short'];
const MODULE_TH = { writing: 'เขียน', speaking: 'พูด', mediation: 'Mediation', ielts: 'IELTS', short: 'เขียนสั้น' };

const subLabel = (s) => {
  const t = findTask(s.taskId);
  return `${fmtDate(s.createdAt)} · ${MODULE_TH[s.module] || s.module} · ${t?.title || s.title || s.taskId || ''} · ฉบับ ${s.version || 1}`;
};

const drillOf = (it, source) => ({ text: it.native || it.fixed, original: it.original, thai: it.thai, cue: it.cue, watch: it.watch || [], source });

function itemCard(it, i, { hide, sourceId, level, drillSource }) {
  const reveal = h('div', { hidden: hide });
  const saved = { chunk: false, err: false };
  reveal.append(
    h('div', { class: 'muted' }, 'แก้ให้ถูก (เปลี่ยนน้อยที่สุด)'), h('blockquote', { lang: 'en' }, it.fixed),
    it.native && it.native !== it.fixed && h('div', {}, h('div', { class: 'muted' }, '✨ แบบเจ้าของภาษา'), h('blockquote', { lang: 'en', class: 'native' }, it.native)),
    it.native === it.fixed && h('p', { class: 'muted' }, 'ประโยคที่แก้แล้วเป็นธรรมชาติอยู่แล้ว'),
    it.thai && h('div', { class: 'notice' }, h('strong', {}, '🇹🇭 ทำไมถึงฟังไม่เป็นธรรมชาติ: '), it.thai),
    (it.watch || []).length > 0 && h('div', {}, h('div', { class: 'muted' }, '🔈 คำที่คนไทยมักออกเสียงพลาด (คำแนะนำทั่วไป ไม่ได้วัดจากเสียงของคุณครู)'),
      h('ul', {}, it.watch.map((w) => h('li', {}, h('strong', { lang: 'en' }, w.word), w.tip ? ' — ' + w.tip : '')))),
    it.chunk && h('p', {}, h('strong', {}, 'โครงสร้างที่ควรเก็บ: '), h('span', { lang: 'en', class: 'en' }, it.chunk), it.cue ? ' — ' + it.cue : '',
      it.example && h('div', { class: 'muted', lang: 'en' }, 'ตัวอย่างใหม่: ' + it.example)),
    h('div', { class: 'row' },
      btn('🗣 ส่งไปฝึกพูด/พิมพ์ตามจนผ่าน', async (ev) => {
        if (saved.drill) return;
        const r = await addDrills([drillOf(it, drillSource)]);
        saved.drill = true; ev.target.disabled = true;
        toast(r.added ? 'ส่งไปฝึกแล้ว — เปิดหน้า "ฝึกพูดจนผ่าน"' : r.duplicate ? 'มีประโยคนี้ในชุดฝึกอยู่แล้ว' : 'ประโยคสั้นหรือยาวเกินไปสำหรับการฝึก');
      }, 'small primary', { 'data-act': 'drill' }),
      it.chunk && btn('ส่งวลีเข้าคลัง', async (ev) => {
        if (saved.chunk) return;
        const { duplicate } = await addCard({ chunk: it.chunk, cue: it.cue || 'ใช้แทน: ' + it.original.slice(0, 60), example: it.example || it.native, level, source: 'fixer' });
        saved.chunk = true; ev.target.disabled = true;
        toast(duplicate ? 'มีวลีนี้ในคลังอยู่แล้ว' : 'ส่งเข้าคลังแล้ว');
      }, 'small'),
      btn('เก็บเป็นข้อผิดพลาดที่ต้องระวัง', async (ev) => {
        if (saved.err) return;
        const { repeated } = await addError({ category: patternCategory(it.pattern), wrong: it.original, correct: it.native || it.fixed, note: `${patternLabel(it.pattern)}${it.thai ? ' — ' + it.thai : ''}`, sourceId }, { habit: PATTERN_HABIT[it.pattern] || '' });
        saved.err = true; ev.target.disabled = true;
        toast(repeated ? 'เคยพบแล้ว นับเพิ่ม 1 ครั้ง' : 'เก็บลงคลังข้อผิดพลาดแล้ว');
      }, 'small'),
      btn('คัดลอกแบบเจ้าของภาษา', async () => {
        try { await navigator.clipboard.writeText(it.native || it.fixed); toast('คัดลอกแล้ว'); } catch { toast('คัดลอกไม่ได้ ลองเลือกข้อความแล้วกด Ctrl+C'); }
      }, 'small')));

  const attempt = h('textarea', { lang: 'en', spellcheck: 'true', style: 'min-height:4rem', placeholder: 'ลองเขียนประโยคนี้ใหม่ด้วยตัวเอง แล้วกดดูเฉลย' });
  const tryBox = hide && h('div', {},
    h('label', { class: 'muted' }, 'ลองแก้เองก่อน'), attempt,
    btn('ดูเฉลย', (ev) => { reveal.hidden = false; ev.target.remove(); }, 'small'));

  return h('li', { class: 'fix-item' },
    h('div', { class: 'row' }, h('strong', {}, `ข้อ ${i + 1}`), badge(patternLabel(it.pattern))),
    h('div', { class: 'muted' }, 'ประโยคเดิม'), h('blockquote', { lang: 'en', class: 'orig' }, it.original),
    tryBox, reveal);
}

function results(out, ctx) {
  const items = out.items || [];
  const wrap = h('div');
  wrap.append(card('ผลการวิเคราะห์',
    out.isMock && notice('warn', 'โหมดจำลอง: ใช้กฎตัวอย่างไม่กี่ข้อ ยังไม่ใช่การวิเคราะห์จริง ไปที่ ตั้งค่า เพื่อเชื่อมต่อ Claude'),
    out.summary && h('div', { class: 'notice good' }, h('strong', {}, 'สรุป: '), out.summary),
    out.dropped > 0 && h('p', { class: 'muted' }, `ตัดออก ${out.dropped} รายการ เพราะอ้างประโยคที่ไม่อยู่ในงานจริง ซ้ำ หรือไม่มีอะไรต้องแก้`),
    items.length === 0 ? h('p', {}, NOTHING_TO_FIX)
      : h('ol', { class: 'list' }, items.map((it, i) => itemCard(it, i, ctx))),
    items.length > 0 && h('p', {}, btn('🗣 ส่งทุกประโยคไปฝึกพูด/พิมพ์ตามจนผ่าน', async (ev) => {
      const r = await addDrills(items.map((it) => drillOf(it, ctx.drillSource)));
      ev.target.disabled = true;
      toast(`ส่งไปฝึกแล้ว ${r.added} ประโยค (ซ้ำ ${r.duplicate} · ข้าม ${r.rejected})`);
    }, 'primary', { 'data-act': 'drill-all' }), ' ', h('a', { href: '#/drill', class: 'btn small' }, 'เปิดหน้าฝึก')),
    items.length > 1 && btn('เก็บทั้งหมดลงคลัง (วลี + ข้อผิดพลาด)', async (ev) => {
      let c = 0; let e = 0;
      for (const it of items) {
        if (it.chunk) { const r = await addCard({ chunk: it.chunk, cue: it.cue || 'ใช้แทน: ' + it.original.slice(0, 60), example: it.example || it.native, level: ctx.level, source: 'fixer' }); if (!r.duplicate) c += 1; }
        await addError({ category: patternCategory(it.pattern), wrong: it.original, correct: it.native || it.fixed, note: `${patternLabel(it.pattern)}${it.thai ? ' — ' + it.thai : ''}`, sourceId: ctx.sourceId }, { habit: PATTERN_HABIT[it.pattern] || '' }); e += 1;
      }
      ev.target.disabled = true;
      toast(`เก็บแล้ว: วลีใหม่ ${c} · ข้อผิดพลาด ${e}`);
    }, 'primary')));
  return wrap;
}

export async function render(root, params = {}) {
  const cfg = await loadConfig();
  const all = await getAll('submissions');
  const sources = all.filter((s) => SOURCE_MODULES.includes(s.module) && s.text).sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 40);
  const runs = all.filter((s) => s.module === 'fixer').sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const info = await ai.info();
  const tier = tierPicker(info);

  const pick = params.id && sources.find((s) => s.id === params.id);
  const sel = select([['__paste', 'วางข้อความเอง'], ...sources.map((s) => [s.id, subLabel(s)])], pick ? pick.id : (sources[0]?.id || '__paste'));
  const paste = h('textarea', { lang: 'en', spellcheck: 'false', style: 'min-height:8rem', placeholder: 'วางงานเขียนหรือ transcript ภาษาอังกฤษที่นี่' });
  const preview = h('div');
  const picker = h('div');
  const hideBox = h('input', { type: 'checkbox', checked: true });
  const speechBox = h('input', { type: 'checkbox', checked: !!pick && (pick.module === 'speaking' || pick.skill === 'spoken-production') });
  const modeAuto = h('input', { type: 'radio', name: 'fx-mode', checked: true });
  const modeSel = h('input', { type: 'radio', name: 'fx-mode' });
  const out = h('div');
  const status = h('span', { role: 'status', class: 'muted' });
  let checks = [];

  const current = () => (sel.value === '__paste' ? { text: paste.value.trim(), sub: null } : { text: sources.find((s) => s.id === sel.value)?.text || '', sub: sources.find((s) => s.id === sel.value) });

  function paintSource() {
    const { text, sub } = current();
    paste.hidden = sel.value !== '__paste';
    speechBox.checked = !!sub && sub.module === 'speaking';
    fill(preview, sub && h('details', {}, h('summary', {}, `ดูข้อความต้นฉบับ (${text.split(/\s+/).filter(Boolean).length} คำ)`), h('blockquote', { lang: 'en', style: 'white-space:pre-wrap' }, text)));
    paintPicker();
  }
  function paintPicker() {
    checks = [];
    if (!modeSel.checked) { fill(picker); return; }
    const sents = splitSentences(current().text).filter((x) => x.split(/\s+/).length >= 3);
    fill(picker, sents.length === 0 ? h('p', { class: 'muted' }, 'ยังไม่มีประโยคให้เลือก') : h('div', {},
      h('p', { class: 'muted' }, `ติ๊กประโยคที่อยากให้แก้ (ไม่เกิน ${MAX_ITEMS} ประโยค)`),
      h('ul', { class: 'list' }, sents.map((s) => {
        const cb = h('input', { type: 'checkbox' });
        checks.push([cb, s]);
        cb.addEventListener('change', () => {
          if (checks.filter(([c]) => c.checked).length > MAX_ITEMS) { cb.checked = false; toast(`เลือกได้ไม่เกิน ${MAX_ITEMS} ประโยค`); }
        });
        return h('li', {}, h('label', { class: 'opt' }, cb, h('span', { lang: 'en' }, s)));
      }))));
  }
  sel.addEventListener('change', paintSource);
  paste.addEventListener('input', paintPicker);
  modeAuto.addEventListener('change', paintPicker);
  modeSel.addEventListener('change', paintPicker);

  const go = btn('วิเคราะห์และแก้ประโยค', async () => {
    const { text, sub } = current();
    if (text.split(/\s+/).filter(Boolean).length < 8) { toast('ข้อความสั้นเกินไป (อย่างน้อย 8 คำ)'); return; }
    const only = modeSel.checked ? checks.filter(([c]) => c.checked).map(([, s]) => s) : [];
    if (modeSel.checked && only.length === 0) { toast('ติ๊กเลือกอย่างน้อย 1 ประโยค'); return; }
    if (text.length > MAX_CHARS) toast(`ข้อความยาวเกิน ${MAX_CHARS} ตัวอักษร จะตรวจเฉพาะส่วนแรก`, 4000);
    const task = sub ? findTask(sub.taskId) : null;
    const context = task ? `${task.type} (${task.level}): ${task.prompt}` : '';
    go.disabled = true; status.textContent = 'กำลังวิเคราะห์…';
    try {
      const speech = speechBox.checked;
      const res = await ai.generate('nativize', { text, only, max: MAX_ITEMS, level: cfg.startLevel, context: speech && !context ? 'a transcript of the learner\'s own speech' : context, speech }, { tier: tier.tier() });
      const v = verifyItems(res.items, text.slice(0, MAX_CHARS), MAX_ITEMS);
      const output = { summary: String(res.summary || ''), items: v.items, dropped: v.dropped, isMock: !!res.isMock };
      await put('submissions', { id: uid(), rootId: null, version: 1, module: 'fixer', skill: speech ? 'speaking' : 'writing', taskId: sub ? sub.id : null, taskType: 'sentence-fix', level: '', text, output, speech, result: null, createdAt: new Date().toISOString() });
      const tickBox = tier.el?.querySelector('input'); if (tickBox) tickBox.checked = false;   // ครั้งถัดไปกลับเป็นรุ่นประจำวัน
      fill(out, results(output, { hide: hideBox.checked, sourceId: sub ? sub.id : null, level: cfg.startLevel, drillSource: { kind: 'fixer', id: sub ? sub.id : '' } }));
      out.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    } catch (err) { toast(err.message, 7000); }
    go.disabled = false; status.textContent = '';
  }, 'primary');

  const stats = patternStats(runs);
  paintSource();

  add(root,
    h('h1', {}, 'ประโยคของฉัน → เจ้าของภาษา'),
    h('p', { class: 'muted' }, 'หยิบประโยคที่คุณครูเขียนแล้วฟังเป็น "ภาษาอังกฤษแบบไทย" มาเกลาให้ถูกและเป็นธรรมชาติ พร้อมบอกว่าติดนิสัยภาษาไทยตรงไหน เป้าหมายคือสำนวนที่ใช้ได้จริง ไม่ใช่ศัพท์หรู'),
    info.isMock && notice('warn', 'กำลังใช้โหมดจำลอง ผลยังไม่ใช่การวิเคราะห์จริง ', h('a', { href: '#/settings' }, 'ไปตั้งค่า AI จริง')),
    card('1) เลือกงานของคุณครู',
      field('แหล่งข้อความ', sel),
      paste, preview),
    card('2) เลือกวิธี',
      h('label', { class: 'opt' }, modeAuto, h('span', {}, 'ให้ AI หยิบประโยคที่ต้องแก้ให้ (แนะนำ) ไม่เกิน ' + MAX_ITEMS + ' ประโยค')),
      h('label', { class: 'opt' }, modeSel, h('span', {}, 'ฉันเลือกประโยคเอง')),
      picker,
      h('label', { class: 'opt' }, hideBox, h('span', {}, 'ซ่อนเฉลยจนกว่าจะลองแก้เอง (ช่วยให้จำได้ดีกว่า)')),
      h('label', { class: 'opt' }, speechBox, h('span', {}, 'ข้อความนี้คือสิ่งที่ฉันพูด (แก้เป็นสำนวนภาษาพูดที่สั้นพอจำได้ และแนะนำคำที่ควรระวังเรื่องเสียง)')),
      tier.el,
      h('div', { class: 'row' }, go, status),
      h('p', { class: 'muted' }, 'เรียก AI 1 ครั้งต่อการวิเคราะห์ ข้อความถูกส่งไปที่ Anthropic ตามที่ตั้งค่า')),
    out,
    stats.length > 0 && card('รูปแบบที่พบบ่อยจากทุกครั้งที่วิเคราะห์',
      h('ul', { class: 'list' }, stats.map((x) => h('li', {}, h('strong', {}, x.label), ` — ${x.count} ประโยค`))),
      h('p', { class: 'muted' }, 'ใช้ดูว่านิสัยภาษาไทยแบบไหนควรฝึกก่อน (ข้อมูลจริงเมื่อใช้ AI จริงเท่านั้น)')),
    runs.length > 0 && card('ประวัติล่าสุด', runs.slice(0, 5).map((x) => h('details', {},
      h('summary', {}, `${fmtDate(x.createdAt)} · ${(x.output?.items || []).length} ประโยค${x.output?.isMock ? ' (จำลอง)' : ''}`),
      x.output?.summary && h('p', {}, x.output.summary),
      h('ul', { class: 'list' }, (x.output?.items || []).map((it) => h('li', {},
        h('div', { lang: 'en', class: 'orig' }, '✗ ' + it.original), h('div', { lang: 'en' }, '✓ ' + (it.native || it.fixed)))))))));
}
