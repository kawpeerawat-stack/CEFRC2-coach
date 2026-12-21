// ภาพประกอบโจทย์ Writing Task 1 (SVG) — เส้น / แท่งกลุ่ม / ตาราง / แผนภาพขั้นตอน
// สี: --series-1..3 (ผ่านตัวตรวจสีสำหรับตาบอดสีแล้วทั้งโหมดสว่างและมืด) และใช้รูปทรงจุด/ป้ายชื่อเป็นตัวแยกซ้ำอีกชั้น
// มีตารางข้อมูลให้เปิดดูทุกกราฟ (ข้อสอบจริงไม่มีตาราง — ให้ลองอ่านจากกราฟก่อน)
import { h, s } from './ui.js';

// วาดตามความกว้างจริงบนจอ (ตัวอักษร 12px ไม่ถูกย่อ) — ค่า W/H/PAD ถูกตั้งก่อนวาดแต่ละครั้ง
let W = 640; let H = 300;
let PAD = { l: 44, r: 132, t: 16, b: 34 };
function size(width, endLabels) {
  W = Math.max(280, Math.round(width));
  H = Math.round(Math.min(320, Math.max(220, W * 0.55)));
  PAD = { l: 40, r: endLabels ? 132 : 14, t: 14, b: 32 };
}
const COLORS = ['var(--series-1)', 'var(--series-2)', 'var(--series-3)'];

function niceMax(v) {
  if (v <= 0) return 10;
  const p = 10 ** Math.floor(Math.log10(v));
  for (const m of [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (m * p >= v) return m * p;
  return 10 * p;
}
const fmt = (n) => (Math.abs(n) >= 10000 ? `${Math.round(n / 1000)}K` : n.toLocaleString('en-US'));

function marker(shape, x, y, color, title) {
  const ring = { stroke: 'var(--surface)', 'stroke-width': 2, fill: color };
  let el;
  if (shape === 1) el = s('rect', { x: x - 4.5, y: y - 4.5, width: 9, height: 9, ...ring });
  else if (shape === 2) el = s('path', { d: `M${x} ${y - 5.5}L${x + 5.5} ${y + 4.5}L${x - 5.5} ${y + 4.5}Z`, ...ring });
  else el = s('circle', { cx: x, cy: y, r: 4.5, ...ring });
  el.append(s('title', {}, title));
  return el;
}

function legend(series) {
  return h('ul', { class: 'chart-legend', 'aria-hidden': 'true' }, series.map((x, i) => h('li', {},
    s('svg', { width: 14, height: 14, viewBox: '0 0 14 14' }, marker(i, 7, 7, COLORS[i], '')), x.name)));
}

function axes(max, ticks, plotW, plotH) {
  const g = s('g', { class: 'axis' });
  for (let i = 0; i <= ticks; i++) {
    const v = (max / ticks) * i;
    const y = PAD.t + plotH - (v / max) * plotH;
    g.append(s('line', { x1: PAD.l, x2: PAD.l + plotW, y1: y, y2: y, class: 'grid' }),
      s('text', { x: PAD.l - 6, y: y + 4, 'text-anchor': 'end' }, fmt(v)));
  }
  return g;
}

function lineChart(t) {
  const plotW = W - PAD.l - PAD.r; const plotH = H - PAD.t - PAD.b;
  const max = niceMax(Math.max(...t.series.flatMap((x) => x.values)));
  const xs = (i) => PAD.l + (plotW * i) / (t.categories.length - 1);
  const ys = (v) => PAD.t + plotH - (v / max) * plotH;
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': `${t.title}. ดูตัวเลขได้ในตารางด้านล่าง` }, axes(max, 5, plotW, plotH));
  t.categories.forEach((c, i) => svg.append(s('text', { x: xs(i), y: H - 12, 'text-anchor': 'middle', class: 'tick' }, c)));
  // ป้ายชื่อปลายเส้น: เรียงตามความสูง แล้วดันให้ห่างกันอย่างน้อย 15px
  const ends = t.series.map((x, i) => ({ i, name: x.name, y: ys(x.values[x.values.length - 1]) })).sort((a, b) => a.y - b.y);
  ends.forEach((e, k) => { if (k && e.y - ends[k - 1].y < 15) e.y = ends[k - 1].y + 15; });
  t.series.forEach((x, i) => {
    svg.append(s('polyline', { points: x.values.map((v, j) => `${xs(j)},${ys(v)}`).join(' '), fill: 'none', stroke: COLORS[i], 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
    x.values.forEach((v, j) => svg.append(marker(i, xs(j), ys(v), COLORS[i], `${x.name}, ${t.categories[j]}: ${v} ${t.unit}`)));
  });
  if (PAD.r > 20) ends.forEach((e) => svg.append(s('text', { x: W - PAD.r + 10, y: e.y + 4, class: 'end-label' }, e.name)));
  return svg;
}

function barChart(t) {
  const plotW = W - PAD.l - 16; const plotH = H - PAD.t - PAD.b;
  const max = niceMax(Math.max(...t.series.flatMap((x) => x.values)));
  const slot = plotW / t.categories.length;
  const n = t.series.length;
  const bw = Math.min(24, (slot * 0.7 - (n - 1) * 2) / n);
  const groupW = n * bw + (n - 1) * 2;
  const base = PAD.t + plotH;
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'img', 'aria-label': `${t.title}. ดูตัวเลขได้ในตารางด้านล่าง` }, axes(max, 5, plotW, plotH));
  t.categories.forEach((c, ci) => {
    const x0 = PAD.l + slot * ci + (slot - groupW) / 2;
    t.series.forEach((x, si) => {
      const v = x.values[ci];
      const hgt = (v / max) * plotH;
      const r = Math.min(4, hgt / 2, bw / 2);
      const x1 = x0 + si * (bw + 2); const top = base - hgt;
      // ปลายบนมนรัศมี 4px ฐานเป็นมุมฉาก
      const d = `M${x1} ${base}V${top + r}Q${x1} ${top} ${x1 + r} ${top}H${x1 + bw - r}Q${x1 + bw} ${top} ${x1 + bw} ${top + r}V${base}Z`;
      const bar = s('path', { d, fill: COLORS[si] });
      bar.append(s('title', {}, `${x.name}, ${c}: ${v} ${t.unit}`));
      svg.append(bar);
    });
    svg.append(s('text', { x: PAD.l + slot * ci + slot / 2, y: H - 12, 'text-anchor': 'middle', class: 'tick' }, c));
  });
  return svg;
}

function dataTable(t) {
  if (t.kind === 'table') {
    return h('table', { class: 'data' }, h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, ''), t.columns.map((c) => h('th', { scope: 'col' }, c)))),
      h('tbody', {}, t.rows.map((r) => h('tr', {}, h('th', { scope: 'row' }, r.name), r.values.map((v) => h('td', {}, v))))));
  }
  return h('table', { class: 'data' }, h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, ''), t.categories.map((c) => h('th', { scope: 'col' }, c)))),
    h('tbody', {}, t.series.map((x) => h('tr', {}, h('th', { scope: 'row' }, x.name), x.values.map((v) => h('td', {}, v))))));
}

/** ภาพประกอบของโจทย์ Task 1 */
export function task1Visual(t) {
  const title = h('p', { class: 'chart-title', lang: 'en' }, t.title, t.unit ? h('small', {}, ` (${t.unit})`) : null);
  if (t.kind === 'process') {
    return h('figure', { class: 'ielts-fig', lang: 'en' }, title,
      h('ol', { class: 'process-flow' }, t.steps.map((x) => h('li', {}, x))));
  }
  if (t.kind === 'table') return h('figure', { class: 'ielts-fig table-wrap', lang: 'en' }, title, dataTable(t));
  const box = h('div', { class: 'chart-box' });
  let drawnAt = 0;
  const draw = (width) => {
    if (!width || Math.abs(width - drawnAt) < 8) return;
    drawnAt = width;
    size(width, t.kind === 'line' && width >= 480);   // จอแคบ: ไม่ใส่ป้ายปลายเส้น (มี legend และตารางแทน)
    box.replaceChildren(t.kind === 'line' ? lineChart(t) : barChart(t));
  };
  draw(640);   // ค่าตั้งต้นก่อนรู้ความกว้างจริง
  drawnAt = 0;
  if (typeof ResizeObserver === 'function') new ResizeObserver((es) => draw(Math.floor(es[0].contentRect.width))).observe(box);
  return h('figure', { class: 'ielts-fig', lang: 'en' }, title, legend(t.series), box,
    h('details', { class: 'chart-data' }, h('summary', {}, 'ดูตัวเลขเป็นตาราง (ลองอ่านจากกราฟก่อน ข้อสอบจริงไม่มีตารางนี้)'), h('div', { class: 'table-wrap' }, dataTable(t))));
}
