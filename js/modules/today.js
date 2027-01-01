// หน้าแรก "วันนี้" (v20): ตอบคำถามเดียวว่าตอนนี้ต้องทำอะไร · ต้องผ่านครบ ฟัง พูด อ่าน เขียน ทุกวัน
import { h, add, btn, link, badge, card, confirmDialog, fmtNum } from '../ui.js';
import { getAll } from '../db.js';
import { loadConfig } from '../config.js';
import { computePlan } from '../planner.js';
import { todayISO, addDays, parseISO, diffDays } from '../dates.js';
import { isDue } from '../srs.js';
import { refresh } from '../router.js';
import { dueList } from '../review-engine.js';
import { currentFocus } from '../habits-api.js';
import { findHabit } from '../data/habits.js';
import { nextPhrase } from '../phrase-engine.js';
import { loadToday, useRestDay, cancelRestDay, listTh, nounOf, repaintDay } from '../day-ui.js';
import { findUnit } from '../data/units.js';

export const title = 'วันนี้';
const dayName = (iso, o = { weekday: 'long', day: 'numeric', month: 'long' }) => new Intl.DateTimeFormat('th-TH', o).format(parseISO(iso));
const minutesLeft = (s) => (s.passed || !s.next ? 0 : s.next.min * (s.need - s.got));

function hero(o, cfg) {
  if (o.full) return h('section', { class: 'hero done', 'data-hero': 'full' }, h('p', { class: 'hero-k' }, 'วันนี้ครบแล้ว'), h('h2', {}, `ผ่านครบ 4 ${nounOf(o)} 🎉`),
    h('p', {}, 'ดูว่าวันนี้พลาดตรงไหน แล้วพักได้เลย'), link('ดูผลประเมินวันนี้ →', '#/day', 'btn big'));
  if (o.rest) return h('section', { class: 'hero', 'data-hero': 'rest' }, h('p', { class: 'hero-k' }, 'วันพักประจำสัปดาห์'), h('h2', {}, 'วันนี้พักได้ ไม่นับว่าขาด'),
    h('p', {}, 'ถ้าเปลี่ยนใจ ทำบทเรียนได้ตามปกติ'), btn('ยกเลิกวันพัก', async () => { await cancelRestDay(); await repaintDay(); refresh(); }, 'big'));
  const s = o.next; const n = s.next;
  return h('section', { class: 'hero', 'data-hero': s.id },
    h('p', { class: 'hero-k' }, s.carry ? `เริ่มจาก${s.th} เพราะเมื่อวานยังไม่ผ่าน` : o.unit ? `หน่วย ${o.unit.no} ${o.unit.title} · วันที่ ${o.unit.day} จาก 12` : o.passed || s.got ? 'ทำต่อจากตรงนี้' : 'เริ่มตรงนี้'),
    n ? [h('h2', {}, `${s.icon} ${s.th}: ${n.th}`), h('p', {}, h('span', { lang: n.en ? 'en' : null }, n.title), n.of > 1 ? ` · ขั้นที่ ${n.no} จาก ${n.of}` : '', ` · ราว ${n.min} นาที`),
      h('p', { class: 'hero-rule' }, 'ผ่านเมื่อ: ', n.rule), link(o.passed || s.got ? 'ทำต่อเลย →' : 'เริ่มเรียนเลย →', n.href, 'btn big')]
      : [h('h2', {}, `${s.icon} ${s.th}: จบคลังบทเรียนแล้ว`), h('p', {}, 'วันนี้ผ่านได้โดยทำบทเดิมซ้ำให้ได้ 90% หรือส่งงานเต็มรูปแบบที่ตรวจแล้ว 1 ชิ้น'), link('เลือกบท →', s.home, 'btn big')]);
}

function skillCard(s, doneHref = '#/day') {
  const n = s.next; const state = s.passed ? 'done' : s.got ? 'part' : 'todo';
  const pct = Math.round((s.pathDone / s.pathTotal) * 100);
  return h('li', { class: 'sk ' + state, 'data-skill': s.id, 'data-passed': s.passed ? '1' : '0' },
    h('a', { href: s.passed ? doneHref : n?.href || s.home },
      h('span', { class: 'sk-top' }, h('span', { class: 'sk-ico', 'aria-hidden': 'true' }, s.passed ? '✓' : s.icon), h('strong', {}, s.th),
        s.passed ? badge('ผ่านแล้ว', 'good') : s.need > 1 && s.got ? badge(`${s.got}/${s.need} ขั้น`, 'warn') : s.carry ? badge('ค้างจากเมื่อวาน', 'bad') : badge(s.home === '#/unit' ? 'ยังไม่ได้ทำ' : 'ยังไม่ผ่าน')),
      h('span', { class: 'sk-what' }, s.passed ? (s.steps.length ? `วันนี้ผ่าน: ${s.steps.map((x) => x.th).join(', ')}` : 'ผ่านด้วยงานเต็มรูปแบบ') : n ? [n.th, h('small', { lang: n.en ? 'en' : null }, n.title)] : 'จบคลังแล้ว ทำซ้ำได้'),
      h('span', { class: 'sk-min' }, s.passed ? '' : `ราว ${minutesLeft(s) || 15} นาที${s.need > 1 ? ` (${s.need - s.got} ขั้น)` : ''}`),
      h('span', { class: 'bar', role: 'img', 'aria-label': `เส้นทาง${s.th} ผ่านแล้ว ${s.pathDone} จาก ${s.pathTotal} ขั้น` }, h('span', { style: `width:${pct}%` })),
      h('small', { class: 'sk-path' }, s.home === '#/unit' ? `ทั้งหน่วย ${s.pathDone}/${s.pathTotal} วัน` : `ทั้งเส้นทาง ${s.pathDone}/${s.pathTotal} ขั้น`)));
}

export function historyStrip(o) {
  return h('ol', { class: 'hist', 'aria-label': 'ย้อนหลัง 14 วัน' }, o.history.map((d) => {
    const cls = d.before ? 'none' : d.rest ? 'rest' : d.full ? 'full' : '';
    const label = `${dayName(d.day)}: ${d.before ? 'ก่อนเริ่มระบบ' : d.rest ? 'วันพัก' : `ผ่าน ${d.passed}/4`}`;
    return h('li', { class: cls + (d.day === o.day ? ' now' : ''), 'data-day': d.day, title: label },
      h(d.before ? 'span' : 'a', { href: d.before ? null : `#/day/${d.day}`, 'aria-label': label }, h('b', {}, String(parseISO(d.day).getDate())),
        h('span', { class: 'cells', 'aria-hidden': 'true' }, d.skills.map((s) => h('i', { class: s.passed ? 'on' : '' })))));
  }));
}

export async function render(root) {
  const [o, cfg, sessions, vault, drills, pron, errors, focus] = await Promise.all([loadToday(14), loadConfig(), getAll('sessions'), getAll('vault'), getAll('drills'), getAll('pronwords'), getAll('errors'), currentFocus()]);
  const phrase = nextPhrase(await getAll('c1log'));
  const today = todayISO();
  const due = [[dueList(errors, today, 'write').length, 'ประโยคที่เคยผิด', '#/habits/redo'], [drills.filter((d) => d.due <= today).length, 'ประโยคฝึกพูด', '#/drill'], [vault.filter((c) => isDue(c)).length, 'วลีในคลัง', '#/vault'], [pron.filter((c) => c.due <= today).length, 'คำออกเสียงยาก', '#/pron']].filter((x) => x[0]);
  const weekFrom = addDays(today, -6);
  const weekH = sessions.filter((x) => x.date >= weekFrom && x.date <= today).reduce((a, x) => a + x.minutes, 0) / 60;
  const left = o.pending.reduce((a, s) => a + (minutesLeft(s) || 15), 0);
  const plan = computePlan(cfg, sessions);
  const backupAge = cfg.lastBackupAt ? diffDays(cfg.lastBackupAt.slice(0, 10), today) : null;
  const order = o.unit ? ['review', 'input', 'write', 'speak'] : ['listen', 'speak', 'read', 'write'];
  const start = o.unitNext && findUnit(o.unitNext); const ended = o.unitDone && findUnit(o.unitDone);

  add(root,
    h('div', { class: 'today-head' }, h('div', {}, h('h1', {}, dayName(today)), h('p', { class: 'muted' }, o.full ? 'งานของวันนี้เสร็จแล้ว' : o.rest ? 'วันพัก' : `ต้องผ่านให้ครบ 4 ${nounOf(o)} · เหลือ${o.pending.length === 4 ? 'ทั้งหมด' : ' ' + listTh(o.pending)} · ราว ${left} นาที`)),
      h('div', { class: 'ring', style: `--p:${o.passed * 25}`, role: 'img', 'aria-label': `ผ่านแล้ว ${o.passed} จาก 4 ${nounOf(o)}`, 'data-ring': String(o.passed) }, h('b', {}, `${o.passed}/4`))),
    start && h('p', { class: 'notice', 'data-unit-next': start.id }, h('strong', {}, `📘 หน่วย ${start.no}: ${start.title} `), 'พรุ่งนี้เป็นเส้นทางหลักให้เอง หรือ ', link('เริ่มวันนี้เลย →', '#/unit')),
    ended && h('p', { class: 'notice', 'data-unit-done': ended.id }, h('strong', {}, `📘 หน่วย ${ended.no} จบแล้ว `), link('ดูผลด่านจบหน่วย →', '#/unit')),
    hero(o, cfg),
    h('ul', { class: 'skills4' }, order.map((id) => skillCard(o.skills.find((s) => s.id === id), o.unit ? '#/unit' : '#/day'))),
    due.length > 0 && card(null, h('p', { class: 'due' }, h('strong', {}, '🔄 ถึงกำหนดทบทวน '), due.map(([n, th, href], i) => [i ? ' · ' : '', link(`${th} ${n}`, href)]), h('small', { class: 'muted' }, ' · ทวน 5–10 นาทีก่อนเริ่มเรียนจะจำได้นานกว่า'))),
    phrase && !o.rest && !o.unit && h('p', { class: 'focus-line', 'data-phraseline': '' }, '💎 ใช้แทนทักษะเขียนหรือพูดวันนี้ได้: ', link(`วลี C1 บท ${phrase.lesson.no} ${phrase.lesson.title} · ขั้น ${phrase.step.no} ${phrase.step.th}`, phrase.href)),
    h('p', { class: 'focus-line', 'data-focusline': '' }, '🎯 จุดเน้นไวยากรณ์สัปดาห์นี้: ', link(focus.ids.map((id) => findHabit(id).th).join(' และ '), '#/habits')),
    card('14 วันล่าสุด', historyStrip(o),
      h('p', { class: 'muted' }, h('strong', {}, `ครบ 4 ${nounOf(o)}ติดกัน ${o.streak} วัน`), ` · 7 วันล่าสุดฝึก ${fmtNum(weekH, 1)} ชม. · แต่ละวันมี 4 ช่อง: ${o.unit ? 'ทวน รับเข้า เขียน พูด' : 'ฟัง พูด อ่าน เขียน'} กดดูผลของวันนั้นได้`),
      !o.full && !o.rest && h('details', {}, h('summary', {}, 'วันนี้ไม่ไหวจริง ๆ?'),
        h('p', { class: 'muted' }, 'ใช้วันพักได้ 1 วันในทุก 7 วัน วันพักไม่ทำให้จำนวนวันที่ครบติดกันขาด ถ้าไม่ใช้วันพัก ', o.unit ? 'พรุ่งนี้ทำช่วงที่เหลือต่อ' : 'ทักษะที่ขาดจะขึ้นเป็นข้อแรกของพรุ่งนี้'),
        o.canRest ? btn('ใช้วันพักวันนี้', async () => { if (await confirmDialog('ใช้วันพักของสัปดาห์นี้วันนี้เลยหรือไม่?', 'ใช้วันพัก')) { await useRestDay(); await repaintDay(); refresh(); } }, 'small', { 'data-rest': '' }) : h('p', {}, 'ใช้วันพักของ 7 วันนี้ไปแล้ว'))),
    (o.full || o.rest) && plan.todayTemplate && card('ยังมีแรง? ชุดเสริมของวันนี้', h('p', { class: 'muted' }, 'ไม่บังคับ'), h('ol', {}, plan.todayTemplate.steps.map((st) => h('li', {}, link(st.label, st.href), ` (${st.min} นาที)`)))),
    cfg.provider !== 'claude' && h('p', { class: 'muted small-note' }, 'โหมดจำลอง: การตรวจงานเขียนและพูดยังไม่ใช่ของจริง ', link('เชื่อมต่อ Claude', '#/settings')),
    sessions.length > 0 && (backupAge == null || backupAge >= 7) && h('p', { class: 'muted small-note' }, backupAge == null ? 'ยังไม่เคยสำรองข้อมูล ' : `สำรองข้อมูลล่าสุดเมื่อ ${backupAge} วันก่อน `, link('ไปสำรองข้อมูล', '#/settings')));
}
