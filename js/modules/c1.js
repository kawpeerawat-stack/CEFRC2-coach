// ยกระดับเป็น C1 — เรียนรู้ "กลวิธี" การเขียนระดับ C1 จากประโยคของคุณครูเอง
// ขั้นตอน: เห็น (ยกระดับย่อหน้า + ลองเองก่อนเฉลย) → ฝึก (ใช้กลวิธีกับเรื่องใหม่) → ใช้เอง (AI พบในงานเขียนใหม่)
import { h, card, btn, link, badge, notice, toast, uid, add, fill, select, field } from '../ui.js';
import { getAll, get, put } from '../db.js';
import { ai } from '../ai/index.js';
import { tierPicker } from '../ai/tier.js';
import { fmtDate } from '../dates.js';
import { logSession } from '../sessions.js';
import { findTask } from '../data/tasks.js';
import { C1_HINTS } from '../data/c1hints.js';
import { findWriteLesson } from '../data/lessons-write.js';
import { MOVES, findMove } from '../data/c1moves.js';
import {
  STATUS, MAX_ITEMS, paragraphs, paragraphProblem, sanitizeUpgrade, buildUpgraded, diffWords, localCheck,
  sanitizeCheck, sanitizeScan, progress, summary, focus, newThisWeek, nextPractice, isWritingSource, words, NEW_PER_WEEK, trackOf,
} from '../c1-engine.js';

export const title = 'ยกระดับเป็น C1';
const BASE = '/c1';
const OWN = '__own';
const STATUS_TONE = { used: 'good', practised: 'good', seen: '', unseen: '' };
const moveChip = (id) => { const m = findMove(id); return h('span', { class: `move-chip mv-${id}`, title: m?.en || id }, m?.th || id); };
const subTitle = (s) => s.title || findTask(s.taskId)?.title || s.taskId || 'งานเขียน';

let onLeave = null;   // งานที่ต้องทำตอนออกจากหน้า (บันทึกเวลาฝึก)

export async function render(root, params) {
  onLeave = null;
  await draw(root, params);
  return () => { onLeave?.(); onLeave = null; };
}

async function draw(root, params) {
  const info = await ai.info();
  const top = h('p', {}, link('← ยกระดับเป็น C1', '#' + BASE));
  if (params.mode === 'upgrade') return params.id ? viewUpgrade(root, params.id, info, top) : upgrade(root, info, top);
  if (params.mode === 'move' && params.id) return movePage(root, params.id, info, top);
  if (params.mode === 'scan') return scan(root, params.id, info, top);
  if (params.mode) { root.append(h('h1', {}, 'ไม่พบหน้านี้'), link('กลับ', '#' + BASE)); return; }
  return home(root, info);
}

const loadLog = async () => (await getAll('c1log')).filter((r) => trackOf(r) === 'write').sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));

/* ================= หน้าแรก: แผนที่ไปสู่ C1 ================= */
async function home(root, info) {
  const [log, subs] = await Promise.all([loadLog(), getAll('submissions')]);
  const prog = progress(log);
  const sum = summary(prog);
  const fresh = newThisWeek(prog);
  const scanned = new Set(log.filter((r) => r.kind === 'scan' && !r.isMock).map((r) => r.subId));
  const unscanned = subs.filter((s) => isWritingSource(s) && !scanned.has(s.id)).length;
  const pct = (k) => `${(sum[k] / sum.total) * 100}%`;
  const upgrades = log.filter((r) => r.kind === 'upgrade').reverse();

  add(root,
    h('h1', {}, 'ยกระดับเป็น C1'),
    h('p', {}, link('ฝั่งพูด →', '#/c1s')),
    notice('', 'เรียนรู้ "กลวิธี" ที่ทำให้งานเขียนขึ้นจาก B2 เป็น C1 จากประโยคของคุณครูเอง จำกลวิธี ไม่ต้องท่องประโยคของ AI · คลังกลวิธีนี้ผู้พัฒนาเรียบเรียงเอง ไม่ใช่รายการทางการของ CEFR'),
    info.isMock && notice('warn', 'กำลังใช้โหมดจำลอง — ลองขั้นตอนได้ แต่ผลไม่ใช่การยกระดับจริงและไม่นับในแผนที่ ', link('ไปตั้งค่า AI จริง', '#/settings')),
    card('แผนที่ไปสู่ C1',
      h('p', { class: 'c1-sum' }, h('strong', { 'data-used': sum.used }, `ใช้เองแล้ว ${sum.used}/${sum.total}`), ` · ฝึกแล้ว ${sum.practised} · เห็นแล้ว ${sum.seen} · ยังไม่เคยเห็น ${sum.unseen}`),
      h('div', { class: 'c1-bar', role: 'img', 'aria-label': `ใช้เองแล้ว ${sum.used} ฝึกแล้ว ${sum.practised} เห็นแล้ว ${sum.seen} จาก ${sum.total} กลวิธี` },
        ['used', 'practised', 'seen'].map((k) => h('span', { class: `seg seg-${k}`, style: `width:${pct(k)}` }))),
      h('ul', { class: 'c1-legend muted' }, ['used', 'practised', 'seen', 'unseen'].map((k) => h('li', {}, h('span', { class: `dot seg-${k}` }), STATUS[k].th))),
      h('div', { class: 'move-grid' }, prog.map((p) => {
        const m = findMove(p.id);
        return h('a', { class: `move-card st-${p.status}`, href: `#${BASE}/move/${p.id}`, 'data-move': p.id },
          h('span', { class: 'move-name' }, m.th), h('small', { class: 'muted', lang: 'en' }, `${m.en} · ${m.ielts}`),
          h('span', {}, badge(STATUS[p.status].th, STATUS_TONE[p.status])),
          h('small', { class: 'muted' }, `เห็น ${p.seen} · ฝึกผ่าน ${p.transferOk}/${p.transfers} · ใช้เอง ${p.usedIn} งาน`));
      })),
      h('p', { class: 'muted' }, '"ใช้เองแล้ว" นับเมื่อ AI พบกลวิธีนั้นในงานเขียนของคุณครูเองอย่างเป็นธรรมชาติ (กดตรวจที่การ์ดด้านล่าง) · ไม่นับผลโหมดจำลอง')),
    card('แนะนำต่อไป',
      h('ol', {}, focus(prog).map((id) => { const p = prog.find((x) => x.id === id); return h('li', {}, h('a', { href: `#${BASE}/move/${id}` }, findMove(id).th), ` — ${p.status === 'seen' ? 'เห็นแล้ว ลองฝึกกับเรื่องใหม่' : p.status === 'practised' ? 'ฝึกผ่านแล้ว ตั้งใจใช้ในงานเขียนชิ้นถัดไป' : 'ยังไม่เคยเห็น'}`); })),
      fresh >= NEW_PER_WEEK
        ? notice('warn', `สัปดาห์นี้เริ่มกลวิธีใหม่ไปแล้ว ${fresh} ข้อ แนะนำให้ฝึกและใช้ข้อเดิมให้คล่องก่อนรับข้อใหม่`)
        : h('p', { class: 'muted' }, `แนะนำรับกลวิธีใหม่ไม่เกิน ${NEW_PER_WEEK} ข้อต่อสัปดาห์ (สัปดาห์นี้ ${fresh} ข้อ)`)),
    card('ยกระดับย่อหน้าของฉัน',
      h('p', {}, 'เลือกย่อหน้าจากงานเขียนของคุณครู แล้วดูว่าประโยคเดิมขึ้นเป็น C1 ได้อย่างไร ทุกจุดที่เปลี่ยนมีชื่อกลวิธีกำกับ และให้ลองเองก่อนเปิดฉบับ AI'),
      link('เริ่มยกระดับ', `#${BASE}/upgrade`, 'btn primary')),
    card('ตรวจว่าใช้กลวิธีเองแล้วหรือยัง',
      h('p', {}, unscanned ? `มีงานเขียนที่ยังไม่ได้ตรวจ ${unscanned} ชิ้น` : 'งานเขียนทุกชิ้นตรวจแล้ว'),
      link('เลือกงานเขียนมาตรวจ', `#${BASE}/scan`, 'btn')),
    card('ประวัติการยกระดับ', upgrades.length
      ? h('ul', { class: 'list' }, upgrades.slice(0, 20).map((u) => h('li', {}, h('a', { class: 'item-link', href: `#${BASE}/upgrade/${u.id}` },
        h('strong', {}, u.srcTitle || 'ข้อความของฉัน'), ' ', u.isMock && badge('จำลอง'), h('br'),
        h('small', { class: 'muted' }, `${fmtDate(u.createdAt.slice(0, 10))} · ${u.items.length} จุด · ลองเองแล้ว ${u.items.filter((i) => i.attempt).length}`)))))
      : h('p', { class: 'empty' }, 'ยังไม่มี')));
}

/* ================= ยกระดับย่อหน้า ================= */
async function upgrade(root, info, top) {
  const subs = (await getAll('submissions')).filter(isWritingSource).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const src = select([[OWN, 'พิมพ์/วางข้อความเอง'], ...subs.map((s) => [s.id, `${fmtDate(s.createdAt.slice(0, 10))} · ${subTitle(s)}`])], subs[0]?.id || OWN, { name: 'source' });
  const own = h('textarea', { lang: 'en', rows: 6, placeholder: 'วางย่อหน้าภาษาอังกฤษที่คุณครูเขียนเอง (15–250 คำ)' });
  const paraBox = h('div', { class: 'para-pick' });
  const msg = h('p', { class: 'error', role: 'alert' });
  let chosen = '';
  const paint = () => {
    msg.textContent = '';
    if (src.value === OWN) { own.hidden = false; fill(paraBox); chosen = ''; return; }
    own.hidden = true;
    const s = subs.find((x) => x.id === src.value);
    const ps = paragraphs(s?.text);
    chosen = '';
    fill(paraBox, ps.length ? h('fieldset', {}, h('legend', {}, 'เลือกย่อหน้า'), ps.map((p, i) => {
      const r = h('input', { type: 'radio', name: 'para', value: String(i) });
      r.onchange = () => { chosen = p; };
      if (i === ps.findIndex((x) => !paragraphProblem(x))) { r.checked = true; chosen = p; }
      return h('label', { class: 'para-opt' }, r, h('span', { lang: 'en' }, p.split(' ').slice(0, 18).join(' '), words(p) > 18 ? '…' : ''), ' ', h('small', { class: 'muted' }, `(${words(p)} คำ)`));
    })) : h('p', { class: 'empty' }, 'งานนี้ไม่มีข้อความ'));
  };
  src.onchange = paint;
  const tier = tierPicker(info);
  const go = btn('ยกระดับ (AI)', async () => {
    const paragraph = src.value === OWN ? own.value.replace(/\s+/g, ' ').trim() : chosen;
    const prob = paragraph ? paragraphProblem(paragraph) : 'เลือกหรือพิมพ์ย่อหน้าก่อน';
    if (prob) { msg.textContent = prob; return; }
    go.disabled = true; go.textContent = 'กำลังยกระดับ…';
    try {
      const out = await ai.generate('c1upgrade', { paragraph, moves: MOVES, max: MAX_ITEMS }, { tier: tier.tier() });
      const clean = sanitizeUpgrade(out, paragraph);
      const s = subs.find((x) => x.id === src.value);
      const row = { id: uid(), kind: 'upgrade', srcId: s?.id || null, srcTitle: s ? subTitle(s) : '', paragraph, items: clean.items, dropped: clean.dropped,
        isMock: !!out.isMock, model: out.isMock ? 'mock' : (tier.tier() === 'milestone' ? info.milestoneModel : info.model), createdAt: new Date().toISOString() };
      await put('c1log', row);
      history.replaceState(null, '', `#${BASE}/upgrade/${row.id}`);
      fill(stage, await upgradeView(row));
    } catch (e) { toast(e.message, 7000); go.disabled = false; go.textContent = 'ลองอีกครั้ง'; }
  }, 'primary');
  const stage = h('div', {},
    card('เลือกย่อหน้า', field('งานเขียนต้นทาง', src), own, paraBox,
      h('p', { class: 'muted' }, `AI เลือกประโยคที่ควรยกระดับไม่เกิน ${MAX_ITEMS} จุด ประโยคที่ดีอยู่แล้วจะไม่ถูกแตะ`), tier.el, msg, go));
  add(root, top, h('h1', {}, 'ยกระดับย่อหน้าของฉัน'),
    info.isMock && notice('warn', 'โหมดจำลอง: ผลเป็นตัวอย่างกลไก ไม่ใช่การยกระดับจริง'), stage);
  paint();
}

async function viewUpgrade(root, id, info, top) {
  const row = await get('c1log', id);
  if (!row || row.kind !== 'upgrade' || trackOf(row) !== 'write') { root.append(top, h('h1', {}, 'ไม่พบรายการนี้')); return; }
  add(root, top, h('h1', {}, 'ยกระดับย่อหน้าของฉัน'), await upgradeView(row));
}

/** แสดงผลเทียบคำ: คำที่เปลี่ยนติดกันรวมเป็นช่วงเดียว (อ่านง่ายกว่าไฮไลต์ทีละคำ) */
function diffLine(parts, cls) {
  const runs = [];
  for (const x of parts) {
    const last = runs[runs.length - 1];
    if (last && last.same === x.same) last.w += ' ' + x.w; else runs.push({ same: x.same, w: x.w });
  }
  return h('p', { class: 'diff', lang: 'en' }, runs.flatMap((r, i) => [i ? ' ' : '', r.same ? r.w : h(cls, {}, r.w)]));
}

async function upgradeView(row) {
  const started = Date.now();
  const save = () => put('c1log', row);
  const body = h('div');
  const whole = h('div');
  const paintWhole = () => {
    const allOpen = row.items.every((it) => it.revealed);
    fill(whole, allOpen && row.items.length ? card('ย่อหน้าฉบับยกระดับ', h('p', { class: 'en', lang: 'en' }, buildUpgraded(row.paragraph, row.items)),
      h('p', { class: 'muted' }, 'อ่านเทียบทั้งย่อหน้าเพื่อดูว่าความต่อเนื่องดีขึ้นอย่างไร ไม่ต้องท่องจำ')) : null);
  };
  const itemCard = (it, i) => {
    const box = h('div');
    const paint = () => {
      if (!it.revealed) {
        const ta = h('textarea', { lang: 'en', rows: 3, placeholder: 'ลองเขียนประโยคนี้ใหม่ด้วยกลวิธีที่บอกไว้', value: it.attempt || '' });
        fill(box,
          h('p', { class: 'en orig', lang: 'en' }, it.original),
          h('p', {}, 'กลวิธีที่ใช้ได้: ', it.moves.map(moveChip)),
          h('details', {}, h('summary', {}, 'ดูคำอธิบายกลวิธี'), h('ul', {}, it.moves.map((id) => { const m = findMove(id); return h('li', {}, h('strong', {}, m.th), ' — ', m.what, h('br'), h('small', { lang: 'en' }, `${m.b2} → ${m.c1}`)); }))),
          field('ลองเองก่อน', ta),
          h('div', { class: 'row' },
            btn('เปิดฉบับ AI', async () => { it.attempt = ta.value.trim(); it.revealed = true; await save(); paint(); paintWhole(); }, 'primary'),
            !it.attempt && h('small', { class: 'muted' }, 'ถ้ายังคิดไม่ออก กดเปิดได้เลย')));
        return;
      }
      const d = diffWords(it.original, it.rewrite);
      const rate = (v) => async () => { it.selfRate = v; await save(); paint(); };
      fill(box,
        h('p', { class: 'muted' }, 'เดิม'), diffLine(d.a, 'del'),
        h('p', { class: 'muted' }, 'ระดับ C1'), diffLine(d.b, 'ins'),
        it.attempt && h('div', { class: 'mine' }, h('p', { class: 'muted' }, 'ของคุณครู'), h('p', { class: 'en', lang: 'en' }, it.attempt),
          h('div', { class: 'row' }, h('small', {}, 'เทียบแล้ว:'),
            btn('ใกล้เคียง', rate('close'), it.selfRate === 'close' ? 'primary' : ''), btn('ยังห่าง', rate('far'), it.selfRate === 'far' ? 'primary' : ''))),
        it.changes.length > 0 && h('ul', { class: 'changes' }, it.changes.map((c) => h('li', {},
          moveChip(c.move), ' ', c.from ? h('span', { lang: 'en' }, h('del', {}, c.from), ' → ') : h('span', {}, 'เพิ่ม '), h('ins', { lang: 'en' }, c.to), c.why ? h('span', {}, ` — ${c.why}`) : ''))),
        it.tip && h('p', { class: 'to-next' }, h('strong', {}, 'ใช้ที่อื่น: '), it.tip),
        h('div', { class: 'row wrap' }, it.moves.map((id) => link(`ฝึก "${findMove(id).th}" กับเรื่องใหม่`, `#${BASE}/move/${id}`, 'btn'))));
    };
    paint();
    return card(`จุดที่ ${i + 1}`, box);
  };
  fill(body, row.items.map(itemCard));
  paintWhole();
  // นับเวลาฝึกเมื่อออกจากหน้า (อยู่อย่างน้อย 1 นาที)
  onLeave = () => {
    const min = (Date.now() - started) / 60000;
    if (min >= 1) logSession({ minutes: Math.min(min, 60), skill: 'writing', module: 'c1', kind: 'loop', note: 'ยกระดับเป็น C1' });
  };
  return h('div', { class: 'c1-upgrade' },
    row.isMock && notice('warn', 'ผลจำลอง ไม่นับในแผนที่'),
    card('ย่อหน้าต้นฉบับ', h('p', { class: 'en', lang: 'en' }, row.paragraph),
      h('p', { class: 'muted' }, `${row.srcTitle || 'ข้อความของฉัน'} · ${fmtDate(row.createdAt.slice(0, 10))} · ${row.model || ''}`),
      row.dropped > 0 && h('p', { class: 'muted' }, `ตัดข้อเสนอที่อ้างประโยคที่ไม่มีในงานจริง หรือเปลี่ยนเกินจำเป็น ${row.dropped} รายการ`)),
    row.items.length ? body : notice('good', 'AI ไม่พบประโยคที่ควรยกระดับในย่อหน้านี้ ลองย่อหน้าอื่น'),
    whole);
}

/** v17 คำใบ้ของข้อฝึก: บอก "จาก → เป็น" ของข้อนั้นโดยตรง เพราะตัวอย่างของกลวิธีใช้คำคนละชุดกับข้อฝึก */
function hintFor(moveId, idx) {
  const hint = C1_HINTS[moveId]?.[idx];
  if (!hint) return null;
  const lesson = hint.lesson && findWriteLesson(hint.lesson);
  return h('details', { class: 'c1-hint', 'data-hint': '' }, h('summary', {}, '💡 ขอคำใบ้ (คำที่ใช้ได้ในข้อนี้)'),
    h('p', {}, h('span', { lang: 'en' }, hint.from), ' → ', h('strong', { lang: 'en' }, hint.to.join(' / '))),
    h('p', { class: 'muted' }, hint.th),
    lesson && h('p', {}, 'ยังไม่คุ้นคำชุดนี้? เรียนเป็นบทได้ที่ ', link(`บทเขียน ${lesson.no}: ${lesson.title}`, `#/lessons/w/${lesson.id}`)));
}

/* ================= หน้ากลวิธี + ฝึกกับเรื่องใหม่ ================= */
async function movePage(root, id, info, top) {
  const m = MOVES.find((x) => x.id === id);
  if (!m) { root.append(top, h('h1', {}, 'ไม่พบกลวิธีนี้')); return; }
  const log = await loadLog();
  const p = progress(log).find((x) => x.id === id);
  const ex = diffWords(m.b2, m.c1);
  const prompt = nextPractice(id, log);
  const ans = h('textarea', { lang: 'en', rows: 3, spellcheck: 'false', placeholder: 'เขียนประโยคนี้ใหม่ด้วยกลวิธีนี้' });
  const msg = h('p', { class: 'error', role: 'alert' });
  const result = h('div');
  const tier = tierPicker(info);
  const check = btn('ตรวจ (AI)', async () => {
    const prob = localCheck(ans.value, prompt);
    if (prob) { msg.textContent = prob; return; }
    msg.textContent = '';
    check.disabled = true; check.textContent = 'กำลังตรวจ…';
    try {
      const out = await ai.generate('c1check', { move: m, original: prompt, answer: ans.value.trim() }, { tier: tier.tier() });
      const c = sanitizeCheck(out, ans.value);
      await put('c1log', { id: uid(), kind: 'transfer', move: id, prompt, answer: ans.value.trim(), ...c, isMock: !!out.isMock, createdAt: new Date().toISOString() });
      fill(result, card('ผลตรวจ',
        h('p', {}, c.ok ? badge('ผ่าน', 'good') : badge('ยังไม่ผ่าน'), ' ', out.isMock && badge('จำลอง ไม่นับ')),
        h('ul', { class: 'list checks' },
          h('li', {}, c.applied ? '✓' : '✗', ' ใช้กลวิธีนี้จริง'), h('li', {}, c.natural ? '✓' : '✗', ' เป็นธรรมชาติ ไม่ประดิษฐ์'), h('li', {}, c.meaning ? '✓' : '✗', ' ความหมายเท่าเดิม')),
        c.issues.length > 0 && h('ul', {}, c.issues.map((x) => h('li', {}, h('q', { lang: 'en' }, x.span), ` — ${x.why}`))),
        c.thai && h('p', {}, c.thai),
        c.better && h('p', {}, h('strong', {}, 'ฉบับที่ใกล้คำของคุณครู: '), h('span', { lang: 'en' }, c.better)),
        h('div', { class: 'row' }, btn('ประโยคถัดไป', () => { root.replaceChildren(); draw(root, { mode: 'move', id }); }, 'primary'))));
      check.remove(); tier.el?.remove();
    } catch (e) { toast(e.message, 7000); check.disabled = false; check.textContent = 'ลองอีกครั้ง'; }
  }, 'primary');
  const mine = log.filter((r) => r.kind === 'upgrade' && !r.isMock).flatMap((r) => r.items.filter((it) => it.moves.includes(id) && it.revealed).map((it) => ({ ...it, at: r.createdAt }))).slice(-5).reverse();
  const uses = log.filter((r) => r.kind === 'scan' && !r.isMock).flatMap((r) => r.uses.filter((u) => u.move === id && u.natural).map((u) => ({ ...u, title: r.subTitle, at: r.createdAt }))).slice(-5).reverse();
  const past = log.filter((r) => r.kind === 'transfer' && r.move === id).slice(-5).reverse();
  add(root, top,
    h('h1', {}, m.th),
    h('p', { class: 'muted', lang: 'en' }, `${m.en} · ช่วยเกณฑ์ IELTS: ${m.ielts}`),
    card('กลวิธีนี้คืออะไร', h('p', {}, m.what),
      h('p', { class: 'muted' }, 'B2'), diffLine(ex.a, 'del'), h('p', { class: 'muted' }, 'C1'), diffLine(ex.b, 'ins'),
      notice('warn', `ระวังใช้เกิน: ${m.overuse}`),
      h('p', {}, 'สถานะ: ', badge(STATUS[p.status].th, STATUS_TONE[p.status]), ` · เห็น ${p.seen} ครั้ง · ฝึกผ่าน ${p.transferOk}/${p.transfers} · ใช้เองใน ${p.usedIn} งาน`)),
    card('ฝึกกับเรื่องใหม่',
      h('p', {}, 'เขียนประโยคนี้ใหม่โดยใช้กลวิธีนี้ เปลี่ยนเท่าที่จำเป็น ไม่ต้องใช้ศัพท์หรู'),
      h('p', { class: 'en orig', lang: 'en', 'data-prompt': '' }, prompt),
      hintFor(id, m.practice.indexOf(prompt)),
      field('ของคุณครู', ans), tier.el, msg, check),
    result,
    mine.length > 0 && card('จากงานของคุณครู', h('ul', { class: 'list' }, mine.map((it) => h('li', { lang: 'en' }, h('del', {}, it.original), h('br'), h('ins', {}, it.rewrite))))),
    uses.length > 0 && card('ที่คุณครูใช้เองแล้ว', h('ul', { class: 'list' }, uses.map((u) => h('li', {}, h('q', { lang: 'en' }, u.quote), h('br'), h('small', { class: 'muted' }, `${u.title || ''} · ${fmtDate(u.at.slice(0, 10))}${u.note ? ` · ${u.note}` : ''}`))))),
    past.length > 0 && card('การฝึกครั้งก่อน', h('ul', { class: 'list' }, past.map((r) => h('li', {}, r.ok ? badge('ผ่าน', 'good') : badge('ยังไม่ผ่าน'), r.isMock ? badge('จำลอง') : '', ' ', h('span', { lang: 'en' }, r.answer))))));
}

/* ================= ตรวจว่าใช้กลวิธีเองแล้วหรือยัง ================= */
async function scan(root, subId, info, top) {
  const [log, subsAll] = await Promise.all([loadLog(), getAll('submissions')]);
  const subs = subsAll.filter(isWritingSource).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const lastScan = (id) => log.filter((r) => r.kind === 'scan' && r.subId === id).pop();
  const stage = h('div');
  const run = async (s, b) => {
    b.disabled = true; b.textContent = 'กำลังตรวจ…';
    try {
      const out = await ai.generate('c1scan', { text: s.text, moves: MOVES }, {});
      const c = sanitizeScan(out, s.text);
      const row = { id: uid(), kind: 'scan', subId: s.id, subTitle: subTitle(s), uses: c.uses, isMock: !!out.isMock, createdAt: new Date().toISOString() };
      await put('c1log', row);
      history.replaceState(null, '', `#${BASE}/scan/${s.id}`);
      showResult(s, row);
    } catch (e) { toast(e.message, 7000); b.disabled = false; b.textContent = 'ลองอีกครั้ง'; }
  };
  const showResult = (s, row) => {
    const good = row.uses.filter((u) => u.natural);
    const weak = row.uses.filter((u) => !u.natural);
    fill(stage,
      card(`ผลตรวจ: ${subTitle(s)}`,
        row.isMock && notice('warn', 'ผลจำลอง ไม่นับในแผนที่'),
        h('p', {}, good.length ? `พบกลวิธีที่ใช้เองอย่างเป็นธรรมชาติ ${good.length} จุด (${new Set(good.map((u) => u.move)).size} กลวิธี)` : 'ยังไม่พบกลวิธีที่ใช้เองอย่างเป็นธรรมชาติในงานนี้'),
        good.length > 0 && h('ul', { class: 'list' }, good.map((u) => h('li', { 'data-use': u.move }, moveChip(u.move), ' ', h('q', { lang: 'en' }, u.quote), u.note ? h('br') : '', u.note ? h('small', { class: 'muted' }, u.note) : ''))),
        weak.length > 0 && h('details', {}, h('summary', {}, `ใช้แล้วแต่ยังไม่เป็นธรรมชาติ ${weak.length} จุด (ไม่นับ)`),
          h('ul', { class: 'list' }, weak.map((u) => h('li', {}, moveChip(u.move), ' ', h('q', { lang: 'en' }, u.quote), u.note ? ` — ${u.note}` : '')))),
        h('p', { class: 'muted' }, 'AI อาจพลาดหรือมองข้ามได้ ใช้เป็นสัญญาณคร่าว ๆ ว่ากลวิธีเริ่มติดมือหรือยัง'),
        h('div', { class: 'row wrap' }, link('กลับแผนที่', '#' + BASE, 'btn'), link('ตรวจงานอื่น', `#${BASE}/scan`, 'btn'))));
  };
  add(root, top, h('h1', {}, 'ตรวจว่าใช้กลวิธีเองแล้วหรือยัง'),
    info.isMock && notice('warn', 'โหมดจำลอง: ค้นจากคำเท่านั้น ไม่ใช่การอ่านจริง และไม่นับในแผนที่'), stage);
  if (subId) {
    const s = subs.find((x) => x.id === subId);
    if (!s) { fill(stage, h('p', { class: 'empty' }, 'ไม่พบงานเขียนนี้')); return; }
    const prev = lastScan(s.id);
    if (prev) { showResult(s, prev); return; }
    const b = btn('ตรวจ (AI)', () => run(s, b), 'primary');
    fill(stage, card(subTitle(s), h('p', { class: 'en', lang: 'en' }, s.text.slice(0, 400), s.text.length > 400 ? '…' : ''), b));
    return;
  }
  fill(stage, card('งานเขียนของคุณครู',
    h('p', { class: 'muted' }, 'เลือกงานที่เขียน "เอง" หลังจากเรียนกลวิธีแล้ว เพื่อดูว่ากลวิธีไหนเริ่มติดมือ (หนึ่งงานหนึ่งครั้ง ใช้รุ่นประจำวัน)'),
    subs.length ? h('ul', { class: 'list' }, subs.slice(0, 30).map((s) => {
      const prev = lastScan(s.id);
      const b = btn('ตรวจ', () => run(s, b), '', { 'data-scan': s.id });
      return h('li', { class: 'row wrap' }, h('span', {}, h('strong', {}, subTitle(s)), h('br'), h('small', { class: 'muted' }, `${fmtDate(s.createdAt.slice(0, 10))} · ${words(s.text)} คำ`)),
        prev && !prev.isMock ? link(`ตรวจแล้ว: ${prev.uses.filter((u) => u.natural).length} จุด`, `#${BASE}/scan/${s.id}`) : b);
    })) : h('p', { class: 'empty' }, 'ยังไม่มีงานเขียน')));
}
