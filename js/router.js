// Hash router: #/writing/w-b2-01  → modules/writing.js render(view, {id})
import { h } from './ui.js';

/** เมนู 5 หมวด (v20) · extra = หน้าฝึกเสริม: โหมดบังคับจะเตือนก่อนเข้าถ้าวันนี้ยังไม่ครบ 4 ทักษะ */
export const GROUPS = [
  { id: 'today', href: '#/', label: 'วันนี้', icon: '☀️', items: [] },
  { id: 'learn', href: '#/hub/learn', label: 'เรียน', icon: '📚', intro: 'บทเรียนที่สอนทีละขั้น', items: [
    { href: '#/unit', label: 'หน่วยการเรียน', icon: '📘', desc: 'เส้นทางหลัก: เรื่องเดียว 12 วัน 20 ประโยคแกน' },
    { href: '#/lessons', label: 'บทเรียนพูดและเขียน', icon: '📚', desc: 'บทพูด 12 บท และบทเขียนคำ C1 เรียนทีละขั้น' },
    { href: '#/phrases', label: 'วลี C1', icon: '💎', desc: 'เริ่มจากเจตนา เลือกโครง C1 แล้วเติมคำของตัวเอง' },
    { href: '#/habits', label: 'ไวยากรณ์ของฉัน', icon: '🧐', desc: 'จุดเน้นประจำสัปดาห์จากงานเขียนจริง และประโยคที่เคยผิด' },
    { href: '#/grammar', label: 'ไวยากรณ์', icon: '🧩', desc: 'สรุปและแบบฝึกไวยากรณ์ตามระดับ' },
    { href: '#/frames', label: 'Frame Lab', icon: '🧱', desc: 'ฝึกโครงประโยคที่ใช้บ่อย', extra: true },
    { href: '#/c1', label: 'ยกระดับงานเขียนเป็น C1', icon: '🪜', desc: 'กลวิธีเขียน C1 จากงานของคุณครูเอง', extra: true },
    { href: '#/c1s', label: 'ยกระดับคำพูดเป็น C1', icon: '🎤', desc: 'กลวิธีพูด C1 จากคำพูดของคุณครูเอง', extra: true },
  ] },
  { id: 'practice', href: '#/hub/practice', label: 'ฝึก 4 ทักษะ', tab: 'ฝึก', icon: '🎯', intro: 'ฝึกแยกทักษะ เลือกเองได้', items: [
    { href: '#/listening', label: 'ฟัง', icon: '🎧', desc: 'ฟังจับใจความ เขียนตามคำบอก พูดตาม' },
    { href: '#/speaking', label: 'พูดเต็มรูปแบบ', icon: '🎙️', desc: 'พูดยาวแล้วรับคะแนนตามเกณฑ์', extra: true },
    { href: '#/pron', label: 'ออกเสียง', icon: '🔊', desc: 'ฟังและเทียบเสียงทีละคำ' },
    { href: '#/reading', label: 'อ่าน', icon: '📖', desc: 'บทอ่านจับเวลา และคำศัพท์จากบท' },
    { href: '#/short', label: 'เขียนสั้นรายวัน', icon: '✏️', desc: 'งาน 40–80 คำจากสถานการณ์ครู' },
    { href: '#/writing', label: 'เขียนเต็มรูปแบบ', icon: '✍️', desc: 'งานเขียนยาวแล้วรับคะแนนตามเกณฑ์', extra: true },
    { href: '#/fixer', label: 'ประโยคของฉัน', icon: '🪄', desc: 'ให้ AI แก้ประโยคที่พูดหรือเขียนให้เป็นธรรมชาติ' },
    { href: '#/reformulator', label: 'เกลาประโยค', icon: '🔧', desc: 'เปลี่ยนสำนวนและระดับภาษา', extra: true },
    { href: '#/mediation', label: 'Mediation', icon: '🔁', desc: 'ถ่ายทอดสารจากแหล่งหนึ่งไปอีกคน', extra: true },
  ] },
  { id: 'review', href: '#/hub/review', label: 'ทบทวน', icon: '🔄', intro: 'ทวนของเก่าก่อนลืม', items: [
    { href: '#/drill', label: 'ฝึกพูดจนผ่าน', icon: '🗣️', desc: 'ประโยคที่ถูกนัดให้พูดซ้ำจากความจำ' },
    { href: '#/vault', label: 'คลังวลีและข้อผิด', icon: '🗂️', desc: 'วลีที่เก็บไว้ และข้อผิดพลาดที่ทำซ้ำ' },
  ] },
  { id: 'exam', href: '#/hub/exam', label: 'สอบและผล', tab: 'ผล', icon: '📊', intro: 'ดูความก้าวหน้าและซ้อมสอบ', items: [
    { href: '#/day', label: 'ผลประเมินรายวัน', icon: '📝', desc: 'วันนี้พลาดอะไร พรุ่งนี้แก้อะไร' },
    { href: '#/stats', label: 'กราฟและสถิติ', icon: '📈', desc: 'ชั่วโมงสะสม ระดับรายทักษะ บันทึกผลสอบ' },
    { href: '#/diagnostic', label: 'วัดระดับ', icon: '🧭', desc: 'ประเมินตนเองตาม Can-do' },
    { href: '#/ielts', label: 'โหมด IELTS', icon: '🎯', desc: 'ซ้อมตามรูปแบบ IELTS', extra: true },
    { href: '#/cambridge', label: 'Cambridge', icon: '🎓', desc: 'ซ้อมตามรูปแบบ B2 First ขึ้นไป', extra: true },
    { href: '#/mock', label: 'ข้อสอบจำลอง', icon: '⏱️', desc: 'ทำทั้งชุดแบบจับเวลา', extra: true },
  ] },
];
const SETTINGS = { href: '#/settings', label: 'ตั้งค่า', icon: '⚙️' };
/** ทุกหน้าเรียงตามหมวด (หน้าเมนูรวม) */
export const NAV = [...GROUPS.flatMap((g) => (g.items.length ? g.items : [g])), SETTINGS];
export const EXTRA = new Set(NAV.filter((n) => n.extra).map((n) => n.href.slice(2)));
const sectionOf = (path) => path.split('/')[1] || '';
export const groupOf = (path) => { const s = sectionOf(path); if (s === 'hub') return GROUPS.find((g) => g.id === path.split('/')[2]); return s === '' ? GROUPS[0] : GROUPS.find((g) => g.items.some((n) => n.href === '#/' + s)); };

let guard = null;
/** fn(path) → Node ที่แสดงแทนหน้านั้น หรือ null = เข้าได้ */
export const setGuard = (fn) => { guard = fn; };

const routes = [];
let mainEl;
let cleanup = null;
let token = 0;

export function route(pattern, mod) {
  const keys = [];
  const re = new RegExp('^' + pattern.replace(/:[^/]+/g, (m) => { keys.push(m.slice(1)); return '([^/]+)'; }) + '$');
  routes.push({ re, keys, mod });
}

export const navigate = (path) => { location.hash = '#' + path; };
export const currentPath = () => (location.hash.replace(/^#/, '') || '/').split('?')[0];
/** วาดหน้าปัจจุบันใหม่ (ใช้หลังบันทึกข้อมูล) */
export const refresh = () => handle(false);

function markActive(path) {
  const section = '#/' + sectionOf(path); const g = groupOf(path);
  const side = document.getElementById('sidenav');
  if (side && side.dataset.group !== (g?.id || '')) { side.dataset.group = g?.id || ''; drawSide(g); }
  document.querySelectorAll('#sidenav a, #tabbar a').forEach((a) => {
    const href = a.getAttribute('href');
    const on = href === section || (href === g?.href && (a.closest('#tabbar') || path.startsWith('/hub/')));
    on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
    a.classList.toggle('in', href === g?.href);
  });
}

async function handle(moveFocus = true) {
  const path = currentPath();
  const my = ++token;
  if (typeof cleanup === 'function') { try { cleanup(); } catch (e) { console.warn(e); } }
  cleanup = null;

  // แต่ละครั้งวาดลง view ใหม่ เพื่อไม่ให้ render ที่ค้างอยู่เขียนทับหน้าปัจจุบัน
  const view = h('div', { class: 'view' });
  mainEl.replaceChildren(view);
  markActive(path);

  let found = null;
  for (const r of routes) {
    const m = path.match(r.re);
    if (m) { found = { mod: r.mod, params: Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])])) }; break; }
  }
  if (!found) {
    view.append(h('h1', {}, 'ไม่พบหน้านี้'), h('p', {}, h('a', { href: '#/' }, 'กลับหน้าวันนี้')));
    return;
  }
  try {
    const block = await guard?.(path);
    if (my !== token) return;
    if (block) { view.append(block); document.title = 'C2 Coach'; return; }
    const c = await found.mod.render(view, found.params);
    if (my !== token) { if (typeof c === 'function') c(); return; }
    cleanup = c;
    document.title = (found.mod.title ? found.mod.title + ' · ' : '') + 'C2 Coach';
  } catch (err) {
    console.error(err);
    view.replaceChildren(h('h1', {}, 'เกิดข้อผิดพลาด'), h('div', { class: 'notice bad' }, String(err?.message || err)));
  }
  if (moveFocus) { mainEl.focus({ preventScroll: true }); window.scrollTo(0, 0); }
}

export function startRouter(main) {
  mainEl = main;
  window.addEventListener('hashchange', () => handle(true));
  handle(false);
}

const item = (n, cls = '') => h('a', { href: n.href, class: cls }, h('span', { class: 'ico', 'aria-hidden': 'true' }, n.icon), h('span', {}, n.label));
function drawSide(active) {
  document.getElementById('sidenav').replaceChildren(
    ...GROUPS.flatMap((g) => [item(g, 'grp'), ...(g === active && g.items.length ? [h('div', { class: 'sub' }, g.items.map((n) => item(n)))] : [])]),
    h('div', { class: 'side-end' }, item(SETTINGS)));
}
export function buildNav() {
  drawSide(null);
  document.getElementById('tabbar').replaceChildren(...GROUPS.map((g) => item({ ...g, label: g.tab || g.label })));
}
