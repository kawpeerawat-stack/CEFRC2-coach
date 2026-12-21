// โมดูล 9 — Mock Exams: จับเวลาตามรูปแบบข้อสอบจริง (ใช้คู่กับข้อสอบตัวอย่างทางการที่ผู้ใช้เตรียมเอง)
// v11: บันทึกคะแนนเป็นตัวเลข นับสาเหตุข้อผิด (ฟัง/อ่าน) และสรุป 3 ครั้งล่าสุดต่อส่วน
import { h, card, btn, field, notice, toast, uid, add, fill, badge, link } from '../ui.js';
import { getAll, put } from '../db.js';
import { loadConfig } from '../config.js';
import { MOCK_FORMATS } from '../data/mocks.js';
import { createTimer } from '../timer.js';
import { logSession } from '../sessions.js';
import { fmtDate } from '../dates.js';
import { navigate } from '../router.js';
import { SCORE_KINDS, parseScore, causesFor, causeCheck, mockStats, steadyAt } from '../ielts-engine.js';

export const title = 'ข้อสอบจำลอง';
const BASE = '/mock';
const kindOf = (format, section) => section.scoreKind || format.scoreKind || null;
const fmtB = (b) => (Number.isFinite(b) ? b.toFixed(1) : '—');

/** ข้อความคะแนนของหนึ่งครั้ง (รองรับข้อมูลเก่าที่มีแค่ scoreText) */
export function scoreLabel(a) {
  const parts = [];
  if (Number.isFinite(a.score)) parts.push(Number.isFinite(a.total) ? `${a.score}/${a.total}` : String(a.score));
  if (Number.isFinite(a.band)) parts.push(`band ${fmtB(a.band)}`);
  return parts.join(' · ') || a.scoreText || '—';
}

export async function render(root, params) {
  if (params.format && params.section) return run(root, params);
  const cfg = await loadConfig();
  const target = Number(cfg.ieltsTarget) || 7;
  const all = (await getAll('attempts')).filter((a) => a.module === 'mock');
  const attempts = [...all].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const ielts = MOCK_FORMATS.find((f) => f.id === 'ielts-academic');
  const summaryRows = ielts.sections.map((x) => {
    const st = mockStats(all, `${ielts.id}/${x.id}`);
    const steady = steadyAt(st.last.map((l) => l.band), target);
    const top = st.causes.slice(0, 2).map((c) => `${causesFor(x.skill).find((d) => d.id === c.id)?.th || c.id} ${c.count}`).join(' · ');
    return h('tr', { 'data-sec': x.id },
      h('th', { scope: 'row' }, x.name),
      h('td', {}, st.last.length ? st.last.map((l) => scoreLabel({ score: l.score, total: l.total, band: l.band })).join(' | ') : '—'),
      h('td', {}, st.minScore != null ? `${st.minScore}/40` : st.minBand != null ? fmtB(st.minBand) : '—'),
      h('td', {}, steady.met ? badge(`ถึง ${fmtB(target)} ครบ 3 ครั้ง`, 'good') : steady.enough ? badge(`ยังไม่ถึง ${fmtB(target)} ทุกครั้ง`) : h('small', { class: 'muted' }, `มี band ${steady.values.length}/3 ครั้ง`)),
      h('td', {}, top || '—'));
  });
  add(root,
    h('h1', {}, 'ข้อสอบจำลอง'),
    notice('', 'แอปนี้มีเฉพาะรูปแบบและตัวจับเวลา ไม่มีตัวข้อสอบ ให้ใช้ข้อสอบตัวอย่างที่ผู้จัดสอบเผยแพร่อย่างเป็นทางการ แล้วบันทึกคะแนนที่นี่ (Writing/Speaking แบบ IELTS ฝึกพร้อมค่าประมาณ band ได้ใน ', link('โหมด IELTS', '#/ielts'), ')'),
    card('IELTS — 3 ครั้งล่าสุดต่อส่วน',
      h('div', { class: 'table-wrap' }, h('table', { class: 'mock-sum' },
        h('thead', {}, h('tr', {}, ['ส่วน', '3 ครั้งล่าสุด', 'ต่ำสุด', `เป้า ${fmtB(target)}`, 'สาเหตุข้อผิดที่พบบ่อย'].map((t) => h('th', { scope: 'col' }, t)))),
        h('tbody', {}, summaryRows))),
      h('p', { class: 'muted' }, 'ดูความสม่ำเสมอจากข้อสอบชุดใหม่ 3 ครั้งติดกัน ไม่ใช่คะแนนสูงสุดครั้งเดียว · คะแนนดิบเทียบ band ต่างกันตามชุดข้อสอบ ให้ใส่ band จากตารางของชุดนั้นเอง · สาเหตุนับจาก 5 ครั้งล่าสุด')),
    MOCK_FORMATS.map((f) => card(f.name,
      h('p', { class: 'muted' }, f.c2Note, ' · ', h('a', { href: f.official, target: '_blank', rel: 'noopener' }, 'เว็บไซต์ผู้จัดสอบ')),
      h('ul', { class: 'list' }, f.sections.map((x) => h('li', {}, h('a', { class: 'item-link', href: `#${BASE}/${f.id}/${x.id}` },
        h('strong', {}, x.name), h('br'), h('small', { class: 'muted' }, `${x.minutes} นาที · ${x.detail}`))))))),
    card('ผลที่บันทึกไว้', attempts.length
      ? h('div', { class: 'table-wrap' }, h('table', {},
        h('thead', {}, h('tr', {}, ['วันที่', 'ข้อสอบ', 'ส่วน', 'คะแนน', 'สาเหตุข้อผิด', 'หมายเหตุ'].map((t) => h('th', { scope: 'col' }, t)))),
        h('tbody', {}, attempts.map((a) => {
          const skill = String(a.itemId || '').split('/')[1];
          const sk = MOCK_FORMATS.flatMap((f) => f.sections.map((x) => ({ key: `${f.id}/${x.id}`, skill: x.skill }))).find((x) => x.key === a.itemId)?.skill || skill;
          const causes = Object.entries(a.causes || {}).filter(([, v]) => v > 0).map(([k, v]) => `${causesFor(sk).find((d) => d.id === k)?.th || k} ${v}`).join(' · ');
          return h('tr', {}, [fmtDate(a.createdAt), a.formatName, a.sectionName, scoreLabel(a), causes || '—', a.note || ''].map((t) => h('td', {}, t)));
        }))))
      : h('p', { class: 'empty' }, 'ยังไม่มีผลข้อสอบจำลอง')));
}

function run(root, params) {
  const format = MOCK_FORMATS.find((f) => f.id === params.format);
  const section = format?.sections.find((x) => x.id === params.section);
  if (!section) { root.append(h('h1', {}, 'ไม่พบข้อสอบส่วนนี้'), h('a', { href: '#' + BASE }, 'กลับ')); return; }
  const kind = kindOf(format, section);

  const timer = createTimer({ mode: 'down', seconds: section.minutes * 60, onEnd: () => { toast('หมดเวลา — วางปากกา', 6000); finish(); } });
  const stage = h('div');
  const toggle = btn('เริ่มจับเวลา', () => {
    if (timer.running()) { timer.pause(); toggle.textContent = 'ทำต่อ'; } else { timer.start(); toggle.textContent = 'หยุดชั่วคราว'; }
  }, 'primary');

  function finish() {
    timer.pause();
    const err = h('p', { class: 'error', role: 'alert' });
    const scoreIn = h('input', { type: 'text', inputmode: 'decimal', name: 'score', placeholder: kind ? SCORE_KINDS[kind].label : format.scoreLabel });
    // IELTS ฟัง/อ่าน: ใส่ band จากตารางแปลงคะแนนของชุดข้อสอบนั้นได้ (ไม่บังคับ)
    const bandIn = kind === 'raw40' ? h('input', { type: 'text', inputmode: 'decimal', name: 'band', placeholder: 'เช่น 7.0' }) : null;
    const note = h('input', { type: 'text', name: 'note', placeholder: 'เช่น ชุดข้อสอบที่ใช้ จุดที่พลาด' });
    const causeDefs = kind === 'raw40' || ['listening', 'reading'].includes(section.skill) ? causesFor(section.skill) : [];
    const counts = Object.fromEntries(causeDefs.map((c) => [c.id, 0]));
    const sumOut = h('small', { class: 'muted' });
    const total = kind === 'raw40' ? 40 : null;
    const paintSum = () => {
      const p = parseScore(kind, scoreIn.value);
      const chk = causeCheck(counts, p.ok ? p.value : null, total);
      sumOut.textContent = chk.wrong != null ? `ระบุสาเหตุแล้ว ${chk.sum} จาก ${chk.wrong} ข้อที่ผิด` : `ระบุสาเหตุแล้ว ${chk.sum} ข้อ`;
      sumOut.classList.toggle('error', chk.over);
    };
    scoreIn.oninput = paintSum;
    const causeRows = causeDefs.map((c) => {
      const n = h('output', { 'data-cause': c.id }, '0');
      const set = (d) => { counts[c.id] = Math.max(0, counts[c.id] + d); n.textContent = String(counts[c.id]); paintSum(); };
      return h('li', { class: 'cause-row' },
        h('span', {}, c.th, h('br'), h('small', { class: 'muted' }, c.fix)),
        h('span', { class: 'row' }, btn('−', () => set(-1), '', { 'aria-label': `ลด ${c.th}` }), n, btn('+', () => set(1), '', { 'aria-label': `เพิ่ม ${c.th}`, 'data-add': c.id })));
    });
    paintSum();
    fill(stage, card('บันทึกผล',
      h('p', {}, `ใช้เวลา ${Math.round(timer.elapsed() / 60)} นาที จาก ${section.minutes} นาที`),
      field(kind ? SCORE_KINDS[kind].label : `คะแนน (${format.scoreLabel})`, scoreIn, kind === 'band' ? 'Writing/Speaking: ใช้ผลจากผู้ตรวจจริงถ้ามี หรือค่าประมาณจากโหมด IELTS' : 'ตรวจด้วยเฉลยทางการของชุดนั้น'),
      bandIn && field('Band จากตารางของชุดข้อสอบนั้น (ถ้ามี)', bandIn, 'คะแนนดิบเทียบ band ต่างกันตามชุดข้อสอบ แอปจึงไม่แปลงให้เอง'),
      causeDefs.length > 0 && h('fieldset', {}, h('legend', {}, 'สาเหตุของข้อที่ผิด (กดนับทีละข้อ)'), h('ul', { class: 'list causes' }, causeRows), sumOut),
      field('หมายเหตุ', note),
      err,
      btn('บันทึก', async () => {
        const sc = parseScore(kind, scoreIn.value);
        const bd = bandIn ? parseScore('band', bandIn.value) : { ok: true, value: kind === 'band' ? sc.value : null };
        if (kind && !sc.ok) { err.textContent = `คะแนน: ${sc.error}`; return; }
        if (!bd.ok) { err.textContent = `Band: ${bd.error}`; return; }
        if (causeCheck(counts, sc.value, total).over) { err.textContent = 'จำนวนสาเหตุรวมมากกว่าจำนวนข้อที่ผิด'; return; }
        const score = kind === 'band' ? null : sc.value;
        const band = kind === 'band' ? sc.value : bd.value;
        const causes = Object.fromEntries(Object.entries(counts).filter(([, v]) => v > 0));
        const rec = { id: uid(), module: 'mock', itemId: `${format.id}/${section.id}`, formatName: format.name, sectionName: section.name, level: 'C2',
          score, total: score == null ? null : total, band, causes, note: note.value.trim(), durationSec: timer.elapsed(), createdAt: new Date().toISOString() };
        rec.scoreText = scoreLabel(rec) === '—' ? '' : scoreLabel(rec);
        await put('attempts', rec);
        await logSession({ minutes: Math.max(1, timer.elapsed() / 60), skill: section.skill, module: 'mock', kind: 'mock', note: `${format.name} — ${section.name}` });
        toast('บันทึกผลแล้ว');
        navigate(BASE);
      }, 'primary')));
  }

  stage.append(card('โหมดสอบ',
    h('p', {}, 'เตรียมข้อสอบตัวอย่างทางการให้พร้อม ปิดพจนานุกรมและเครื่องมือช่วยทั้งหมด แล้วเริ่มจับเวลา'),
    section.ieltsMode && notice('', 'ถ้าต้องการพิมพ์คำตอบ/พูดในแอปและรับค่าประมาณ band ใช้ ', link('โหมด IELTS', `#/ielts/${section.ieltsMode}`), ' แทนหน้านี้'),
    h('div', { class: 'row' }, h('strong', {}, 'เวลาที่เหลือ'), timer.el),
    h('div', { class: 'row' }, toggle, btn('ส่งข้อสอบ / จบ', finish))));
  add(root,
    h('p', {}, h('a', { href: '#' + BASE }, '← กลับ')),
    h('h1', {}, `${format.name} — ${section.name}`),
    h('p', { class: 'muted' }, `${section.minutes} นาที · ${section.detail}`),
    stage);
  return () => timer.destroy();
}
