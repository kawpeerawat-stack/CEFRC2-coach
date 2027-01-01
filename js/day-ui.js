// สถานะ "วันนี้กี่ทักษะแล้ว" ที่เห็นได้ทุกหน้า + โหมดบังคับ (v20)
import { h, btn, link, fill } from './ui.js';
import { getAll, getSetting, setSetting } from './db.js';
import { loadConfig } from './config.js';
import { todayISO } from './dates.js';
import { canRest } from './path-engine.js';
import { mainOverview } from './unit-engine.js';
import { EXTRA, setGuard, refresh, NAV, currentPath } from './router.js';

export async function loadProgress() {
  const [attempts, c1log, submissions] = await Promise.all([getAll('attempts'), getAll('c1log'), getAll('submissions')]);
  return { attempts, c1log, submissions };
}
/** ภาพรวมของวันนี้ (อ่านข้อมูลล่าสุดทุกครั้ง) */
export async function loadToday(days = 14) {
  const today = todayISO();
  let start = await getSetting('dailyStart', null);
  if (!start) { start = today; await setSetting('dailyStart', today, { auto: true }); }
  const restDays = await getSetting('restDays', []);
  const data = await loadProgress(); const { mainPath } = await loadConfig();
  return { data, start, restDays, canRest: canRest(restDays, today), ...mainOverview(data, today, { mode: mainPath, start, restDays, days }) };
}
export async function useRestDay() { const r = await getSetting('restDays', []); const t = todayISO(); if (!canRest(r, t)) return false; await setSetting('restDays', [...r, t].slice(-60)); return true; }
export async function cancelRestDay() { const r = await getSetting('restDays', []); await setSetting('restDays', r.filter((d) => d !== todayISO())); }

export const listTh = (skills) => skills.map((s) => s.th).join(' ');
/** คำเรียกหนึ่งใน 4 ส่วนของวัน: หน่วยการเรียนใช้ "ช่วง" เส้นทางเดิมใช้ "ทักษะ" */
export const nounOf = (o) => (o.unit ? 'ช่วง' : 'ทักษะ');
const hrefNext = (s) => s?.next?.href || s?.home || '#/';

/* ───────── ป้ายบนแถบบน + แถบ "ไปต่อ" เมื่อเพิ่งผ่านทักษะ ───────── */
let before = null; let day = null; let timer = 0;
function paintBadge(o) {
  const b = document.getElementById('day-badge'); if (!b) return;
  b.hidden = false;
  b.textContent = o.rest && !o.full ? 'วันนี้: วันพัก' : o.full ? 'วันนี้ครบ 4/4 ✓' : `วันนี้ ${o.passed}/4`;
  b.classList.toggle('full', o.full);
  b.title = o.full ? `ผ่านครบ 4 ${nounOf(o)}แล้ว` : `ยังเหลือ: ${listTh(o.pending)}`;
}
function showBar(o, passedNow) {
  const el = document.getElementById('daybar'); if (!el || currentPath().startsWith('/unit/')) return;      // หน้าหน่วยมีปุ่ม "ต่อไป" ของตัวเอง
  const close = btn('✕', () => { el.hidden = true; }, 'small', { 'aria-label': 'ปิดแถบนี้' });
  const go = (label, href) => { const a = link(label, href, 'btn primary'); a.addEventListener('click', () => { el.hidden = true; }); return a; };
  fill(el, h('span', {}, h('strong', {}, `✅ ผ่าน${nounOf(o)}${passedNow.map((s) => s.th).join('และ')}ของวันนี้แล้ว `), o.full ? `ครบ 4 ${nounOf(o)} 🎉` : `(${o.passed}/4) ต่อไป: ${o.next.th}`),
    o.full ? go('ดูผลประเมินวันนี้ →', '#/day') : go('ไปต่อ →', hrefNext(o.next)), close);
  el.hidden = false;
}
async function check(first = false) {
  try {
    const o = await loadToday(1);
    paintBadge(o);
    const now = o.skills.filter((s) => s.passed);
    if (!first && before && day === o.day) { const fresh = now.filter((s) => !before.has(s.id)); if (fresh.length) showBar(o, fresh); }
    before = new Set(now.map((s) => s.id)); day = o.day;
  } catch (e) { console.warn('day status', e); }
}

/* ───────── โหมดบังคับ: กั้นหน้าฝึกเสริมจนกว่าจะครบ 4 ทักษะ ───────── */
const allowed = new Set();     // หน้าที่ผู้ใช้ยืนยันเข้าเองแล้วในรอบเปิดแอปนี้
async function guard(path) {
  const section = path.split('/')[1] || '';
  if (!EXTRA.has(section) || allowed.has(section + todayISO())) return null;
  if (!(await loadConfig()).forceDaily) return null;
  const o = await loadToday(1);
  if (o.full || o.rest) return null;
  const n = NAV.find((x) => x.href === '#/' + section);
  return h('section', { class: 'card gate', 'data-gate': section },
    h('h1', {}, `วันนี้ยังไม่ครบ ผ่านแล้ว ${o.passed}/4`),
    h('p', {}, `ยังเหลือ `, h('strong', {}, listTh(o.pending)), ` ทำให้ครบก่อน แล้ว "${n.label}" จะเปิดให้เองโดยไม่ต้องถาม`),
    link(`ไปทำ${nounOf(o)}${o.next.th} →`, hrefNext(o.next), 'btn primary'),
    h('p', { class: 'muted' }, 'จำเป็นต้องใช้หน้านี้ตอนนี้จริง ๆ เช่น เตรียมสอนหรือเปิดดูงานเก่า'),
    btn('ขอเข้าหน้านี้ก่อน', () => { allowed.add(section + todayISO()); refresh(); }, 'small', { 'data-gate-pass': '' }));
}

export function startDay() {
  setGuard(guard);
  check(true);
  window.addEventListener('c2:progress', () => { clearTimeout(timer); timer = setTimeout(check, 350); });
  window.addEventListener('hashchange', () => { const el = document.getElementById('daybar'); if (el) el.hidden = true; });
  window.addEventListener('c2:pulled', () => check(true));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) check(day === todayISO() ? false : true); });
}
export const repaintDay = () => check(true);
