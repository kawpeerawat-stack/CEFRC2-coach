// ผลประเมินรายวัน (v20): วันนี้ผ่านอะไร พลาดอะไร พรุ่งนี้แก้อะไร
import { h, add, btn, link, badge, card, notice, fill, toast } from '../ui.js';
import { put, get } from '../db.js';
import { ai } from '../ai/index.js';
import { addDays, parseISO, todayISO } from '../dates.js';
import { dayStatus, dayEvidence, hasEvidence } from '../path-engine.js';
import { mainStatus, unitRowsOn, partFacts, withUnit } from '../unit-engine.js';
import { SKILL4 } from '../data/daily.js';
import { loadConfig } from '../config.js';
import { loadToday, nounOf } from '../day-ui.js';
import { historyStrip } from './today.js';
import { summarize, verdictOf, VERDICT, reviewInput, sanitizeReview } from '../day-review.js';

export const title = 'ผลประเมินรายวัน';
const full = (iso) => new Intl.DateTimeFormat('th-TH', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(parseISO(iso));

export async function render(root, params) {
  const o = await loadToday(14); const today = o.day;
  const day = /^\d{4}-\d\d-\d\d$/.test(params.date || '') && params.date <= todayISO() ? params.date : today;
  const st = day === today ? o : mainStatus(o.data, day, { mode: (await loadConfig()).mainPath, today }); const rows = st.unit ? unitRowsOn(o.data.c1log, day) : []; const noun = nounOf(st);
  const ev = dayEvidence(o.data, day); const info = await ai.info();
  const prev = await get('c1log', 'day-' + addDays(day, -1));
  const saved = await get('c1log', 'day-' + day);
  const order = st.unit ? st.skills : ['listen', 'speak', 'read', 'write'].map((id) => st.skills.find((s) => s.id === id));
  const four = ['listen', 'speak', 'read', 'write'].map((id) => SKILL4.find((s) => s.id === id));      // ผลประเมินของ Claude แยกตามทักษะเสมอ
  const missing = order.filter((s) => !s.passed);
  const rest = o.restDays.includes(day);

  add(root,
    h('p', { class: 'row' }, link(`← ${day === today ? 'เมื่อวาน' : 'วันก่อนหน้า'}`, `#/day/${addDays(day, -1)}`), day < today && link('วันถัดไป →', `#/day/${addDays(day, 1)}`)),
    h('h1', {}, `ผลประเมิน${day === today ? 'วันนี้' : ''}`), h('p', { class: 'muted' }, full(day)),
    st.full ? notice('good', h('strong', {}, `ผ่านครบ 4 ${noun} 🎉`)) : rest ? notice('', 'วันพัก ไม่นับว่าขาด')
      : notice(day === today ? 'warn' : 'bad', h('strong', {}, `ผ่าน ${st.passed}/4 `), `${day === today ? 'ยังเหลือ' : 'ขาด'} ${missing.map((s) => s.th).join(' ')} `, day === today && o.next && link(`ไปทำ${noun}${o.next.th} →`, o.next.next?.href || o.next.home, 'btn')),
    st.unit && h('p', { class: 'muted' }, `หน่วย ${st.unit.no} ${st.unit.title} · วันที่ ${st.unit.day} จาก 12`),
    h('div', { class: 'day-grid' }, order.map((s) => {
      const mine = rows.filter((r) => r.part === s.id); const parts = mine.map(partFacts); const all = (k) => [...new Set(parts.flatMap((p) => p[k]))];
      const work = st.unit ? mine.length > 0 : Object.values(ev[s.id]).some((l) => l.length); const v = VERDICT[verdictOf(s, work)]; const sum = st.unit ? { facts: all('facts'), misses: all('misses').slice(0, 6), fixes: all('fixes').slice(0, 3) } : summarize(s.id, ev[s.id]);
      return h('section', { class: 'card', 'data-day-skill': s.id }, h('h2', {}, `${s.icon} ${s.th} `, badge(v[0], v[1])),
        sum.facts.length ? h('ul', {}, sum.facts.map((f) => h('li', {}, f))) : h('p', { class: 'muted' }, 'ไม่มีข้อมูลของวันนี้'),
        sum.misses.length > 0 && h('p', {}, h('strong', {}, 'ที่พลาด: '), h('span', { lang: 'en' }, sum.misses.join(' · '))),
        sum.fixes.length > 0 && h('div', {}, h('strong', {}, 'แก้อย่างไร'), h('ul', {}, sum.fixes.map((f) => h('li', {}, f)))));
    })));

  /* ───────── Claude ประเมิน ───────── */
  const box = h('div');
  const show = (row) => fill(box, row.isMock && notice('warn', 'ผลจำลอง ไม่ใช่การประเมินจริง'),
    row.review.overall && h('p', {}, row.review.overall),
    h('dl', { class: 'rev' }, four.filter((s) => row.review.skills[s.id]).map((s) => { const r = row.review.skills[s.id]; return [h('dt', {}, `${s.icon} ${s.th}`), h('dd', {},
      r.good && h('p', {}, '👍 ', r.good), r.problem && h('p', {}, '⚠️ ', r.problem, r.quote && [' ', h('q', { lang: 'en' }, r.quote)]), r.fix && h('p', {}, '🔧 ', r.fix))]; })),
    row.review.focus && notice('', h('strong', {}, 'พรุ่งนี้แก้เรื่องเดียว: '), row.review.focus),
    h('p', { class: 'muted' }, 'ผลของวันเดียวบอกจุดที่ควรแก้ ไม่ใช่ระดับ CEFR ดูระดับจากแนวโน้มหลายสัปดาห์และข้อสอบจริง'));
  const run = async (b) => {
    b.disabled = true; b.textContent = 'กำลังประเมิน…';
    try {
      const base = reviewInput(st.unit ? dayStatus(o.data, day) : st, ev, prev?.review?.focus || ''); const input = st.unit ? { ...withUnit(base, rows), passed: `${st.passed}/4` } : base;
      const raw = await ai.generate('dayreview', input, {});
      const review = sanitizeReview(raw, input);
      if (!review) throw new Error('ได้ผลประเมินที่ใช้ไม่ได้ ลองอีกครั้ง');
      const row = { id: 'day-' + day, kind: 'day', day, review, isMock: !!raw.isMock, passed: st.passed, createdAt: new Date().toISOString() };
      await put('c1log', row); show(row); b.disabled = false; b.textContent = 'ประเมินใหม่'; b.classList.remove('primary');
    } catch (e) { toast(e.message, 7000); b.disabled = false; b.textContent = 'ลองอีกครั้ง'; }
  };
  if (saved?.review) show(saved);
  const b = btn(saved?.review ? 'ประเมินใหม่' : 'ให้ Claude ประเมินวันนี้', () => run(b), saved?.review ? 'small' : 'primary', { 'data-review-day': '' });
  add(root,
    card('Claude ประเมินตรง ๆ',
      hasEvidence(ev) || rows.length ? [!saved?.review && h('p', { class: 'muted' }, `อ่านผลและสิ่งที่พูด/เขียนของวันนี้ แล้วบอกจุดอ่อนพร้อมเรื่องเดียวที่ควรแก้พรุ่งนี้ · เรียก AI 1 ครั้ง${info.isMock ? ' (ตอนนี้เป็นโหมดจำลอง)' : ''}${st.full ? '' : ' · แนะนำให้ทำครบ 4 ทักษะก่อนค่อยกด'}`), box, b] : h('p', { class: 'muted' }, 'ยังไม่มีการฝึกในวันนี้ให้ประเมิน')),
    card('ย้อนหลัง 14 วัน', historyStrip(o)));
}
