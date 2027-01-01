// หน่วยการเรียน (v30): เรื่องเดียวทั้ง 4 ทักษะ 12 วันเรียน วันละ 4 ช่วง (ทวน → รับเข้า → เขียน → พูด) · เป็นเส้นทางหลักของวันแทนเงื่อนไข 4 ทักษะ
import { h, card, btn, link, badge, notice, toast, add, fill, field } from '../ui.js';
import { getAll, get, put, getSetting, setSetting } from '../db.js';
import { loadConfig } from '../config.js';
import { refresh } from '../router.js';
import { ai } from '../ai/index.js';
import { logSession } from '../sessions.js';
import { todayISO, addDays } from '../dates.js';
import { dayOf } from '../path-engine.js';
import { loadNames } from '../names-api.js';
import { makeVoice } from '../voice.js';
import { addDrills } from '../drill-api.js';
import { UNITS, UNIT_DAYS, UNIT_PLAN, PARTS, GATE, findUnit } from '../data/units.js';
import { factsOf, fillText, guessFacts, coreOf, coreStats, partSteps, partInfo, unitProgress, activeUnit, rowId, runOf, unitNumbers, gateResult, pendingChecks, partFacts } from '../unit-engine.js';
import { coreStep, qaStep, sayStep, errsStep, copyStep, ownStep, joinStep, soundStep, marked } from '../unit-steps.js';
import { quizStep, retellStep, dictStep, clozeStep, textStep, talkStep, checkLate } from '../unit-work.js';

export const title = 'หน่วยการเรียน';
const BASE = '/unit';
const STEP = { baseline: (c, d) => talkStep(c, d, 'baseline'), core: coreStep, errs: errsStep, quiz: quizStep, retell: retellStep, dict: dictStep, cloze: clozeStep, copy: copyStep, own: ownStep, join: joinStep, text: textStep, say: sayStep, sound: soundStep, qa: qaStep, talk: (c, d) => talkStep(c, d, c.day === UNIT_DAYS ? 'gate' : 'talk') };
const SELF_LOG = new Set(['quiz', 'errs']);      // ขั้นที่บันทึกเวลาฝึกเองอยู่แล้ว
const SKILL = { review: 'speaking', write: 'writing', speak: 'speaking' };
const en = (t) => h('span', { lang: 'en', class: 'en' }, t);
const hrefOf = (u, day, part) => `#${BASE}/${u.id}/${day}/${part}`;

/** ข้อมูลของฉัน: เติมชื่อโรงเรียนและเมืองในประโยคแกน · เดาล่วงหน้าจากงานเก่าในเครื่อง */
async function factsForm(unit, saved, onSave) {
  const [subs, log] = await Promise.all([getAll('submissions'), getAll('c1log')]); const guess = saved ? {} : guessFacts([...subs.map((s) => s.text || ''), ...log.map((r) => r.text || '')]); const used = Object.keys(guess).length > 0;
  const inputs = unit.facts.map((f) => [f, h('input', { type: 'text', lang: 'en', autocomplete: 'off', spellcheck: 'false', maxlength: '60', value: saved?.[f.id] || guess[f.id] || '', placeholder: f.ph, 'data-fact': f.id })]);
  return card('ข้อมูลของฉัน (กรอกครั้งเดียว)', h('p', { class: 'muted' }, used ? 'เดาจากงานเก่าของคุณครูในเครื่องนี้ ตรวจตัวสะกดก่อนกดใช้' : 'ใช้เติมในประโยคแกน', ' · เก็บในเครื่องและที่ซิงก์ส่วนตัวเท่านั้น ช่องที่เว้นว่างจะใช้คำกลาง ๆ แทน'),
    inputs.map(([f, el]) => field(f.th, el)), btn('ใช้ข้อมูลนี้', async () => { await setSetting('unitFacts', Object.fromEntries(inputs.map(([f, el]) => [f.id, el.value.trim()]))); toast('บันทึกแล้ว'); onSave(); }, 'primary', { 'data-save-facts': '' }));
}

export async function render(root, params) {
  const log = await getAll('c1log'); const unit = params.id ? findUnit(params.id) : activeUnit(log) || UNITS[UNITS.length - 1];
  if (!unit) { add(root, h('h1', {}, 'ไม่พบหน่วยนี้'), link('← หน่วยการเรียน', '#' + BASE)); return undefined; }
  const day = Number(params.day); if (params.part && PARTS.some((p) => p.id === params.part) && day >= 1 && day <= UNIT_DAYS) return partPage(root, unit, day, params.part, log);
  return home(root, unit, log);
}

/* ───────── หน้าหน่วย ───────── */
function partCard(unit, day, part, p) {
  const info = partInfo(unit, day, part.id, p.run); const ok = p.isDone(day, part.id);
  return h('li', { class: 'sk ' + (ok ? 'done' : 'todo'), 'data-part': part.id, 'data-passed': ok ? '1' : '0' }, h('a', { href: hrefOf(unit, day, part.id) },
    h('span', { class: 'sk-top' }, h('span', { class: 'sk-ico', 'aria-hidden': 'true' }, ok ? '✓' : part.icon), h('strong', {}, part.th), ok ? badge('เสร็จแล้ว', 'good') : badge(`ราว ${info.min} นาที`)), h('span', { class: 'sk-what' }, info.th, h('small', { lang: 'en' }, info.title))));
}
function numbersCard(log, unit, p) {
  const n = unitNumbers(log, unit, p.run); const pc = (x) => (x ? `${x.clean}/${x.total}` : '–'); if (!n.before && !n.core && !n.core6) return null;
  return card('ตัวเลขของหน่วยนี้', h('table', { class: 'nums' }, h('thead', {}, h('tr', {}, h('th', {}, 'วัด'), h('th', {}, 'ก่อน'), h('th', {}, 'วันจบหน่วย'), h('th', {}, 'เป้า'))), h('tbody', {},
    h('tr', {}, h('td', {}, 'ประโยคแกนที่นึกเองได้'), h('td', {}, n.core6 ? `${n.core6.ok}/20 (วัน 6)` : '–'), h('td', {}, n.core ? `${n.core.ok}/20` : '–'), h('td', {}, `${GATE.core}/20`)),
    h('tr', {}, h('td', {}, 'พูด 1 นาทีไม่เตรียม: ประโยคที่ถูก'), h('td', {}, pc(n.before)), h('td', {}, pc(n.speak)), h('td', {}, 'ครึ่งหนึ่ง')),
    h('tr', {}, h('td', {}, 'งานเขียน: ประโยคที่ถูก'), h('td', {}, pc(n.writeBefore)), h('td', {}, pc(n.write)), h('td', {}, 'ครึ่งหนึ่ง')))), h('p', { class: 'muted' }, 'นับเฉพาะที่ Claude ตรวจจริง งานชิ้นเดียวแกว่งได้ ให้ดูทิศทาง'));
}
async function gateCard(log, unit, p, core) {
  const g = gateResult(log, unit, p.run); const again = btn('ทำสัปดาห์ที่ 2 อีกครั้งด้วยคำถามใหม่', async () => { const run = runOf(log, unit) + 1; const today = todayISO(); const gateToday = log.some((r) => r.kind === 'unit' && r.unitDay === UNIT_DAYS && r.done && dayOf(r.doneAt) === today); await put('c1log', { id: `unit:${unit.id}:run:${run}`, kind: 'unit', unitId: unit.id, part: 'run', run, on: gateToday ? addDays(today, 1) : today, createdAt: new Date().toISOString() }); refresh(); }, g.pass ? 'small' : 'primary', { 'data-rerun': '' });
  const keep = btn('เก็บ 20 ประโยคไว้ทวนระยะยาว', async () => { const r = await addDrills(core.map((c) => ({ text: c.en, thai: c.th, cue: c.key.join(' · '), source: { module: 'unit', id: unit.id } }))); keep.disabled = true; keep.textContent = r.added ? `ส่งเข้า "ฝึกพูดจนผ่าน" แล้ว ${r.added} ประโยค` : 'มีอยู่ใน "ฝึกพูดจนผ่าน" แล้ว'; }, 'small', { 'data-keep-core': '' });
  return card('ผลด่านจบหน่วย', g.pass ? notice('good', h('strong', {}, 'ผ่านด่านแล้ว 🎉 '), 'หน่วยถัดไปกำลังเตรียม ระหว่างนี้เส้นทางหลักกลับไปเป็น 4 ทักษะ') : notice('warn', h('strong', {}, g.checked ? 'ยังไม่ผ่านด่าน ' : 'ยังตัดสินไม่ได้ '), g.checked ? 'ทำสัปดาห์ที่ 2 ซ้ำด้วยคำถามใหม่ ดีกว่าข้ามไป' : 'อีเมลหรือคำถามใหม่ยังไม่ได้ตรวจด้วย Claude'),
    h('ul', { class: 'list', 'data-gate-result': g.pass ? '1' : '0' }, g.list.map((x) => h('li', {}, x.ok ? badge('ผ่าน', 'good') : badge('ยังไม่ถึง', 'warn'), ` ${x.th}: ${x.got} (เป้า ${x.need}${x.before && x.before !== '–' ? ` · ก่อนเรียน ${x.before}` : ''})`))), h('div', { class: 'row wrap' }, again, keep));
}
/** งานที่ใช้วัดผลแต่วันนั้นตรวจไม่ได้ */
async function lateCard(log, unit, p) {
  const list = pendingChecks(log, unit, p.run); if (!list.length || (await ai.info()).isMock) return null;
  const b = btn(`ให้ Claude ตรวจ ${list.length} ชิ้นที่ค้าง (${list.length} คำขอ)`, async () => { b.disabled = true; b.textContent = 'กำลังตรวจ…'; try { for (const x of list) await checkLate(unit, x.row, x.question); toast('ตรวจแล้ว'); refresh(); } catch (e) { toast(e.message, 7000); b.disabled = false; b.textContent = 'ลองตรวจอีกครั้ง'; } }, 'primary', { 'data-late-check': '' });
  return card('ยังมีงานที่ยังไม่ได้ตรวจ', h('p', { class: 'muted' }, 'ตัวเลขวัดผลของหน่วยใช้งานเหล่านี้: ', list.map((x, i) => [i > 0 && ' · ', `วันที่ ${x.row.unitDay} ${PARTS.find((q) => q.id === x.row.part).th}`])), b);
}
async function home(root, unit, log) {
  const facts = await getSetting('unitFacts', null); const p = unitProgress(log, unit); const today = todayISO(); const core = coreOf(unit, factsOf(unit, facts), log); const stats = coreStats(log, unit); const v = await makeVoice(() => {});
  const doneToday = log.filter((r) => r.kind === 'unit' && r.unitId === unit.id && r.done && r.unitDay && dayOf(r.doneAt) === today); const closed = !p.finished && p.day > 1 && PARTS.every((x) => p.isDone(p.day - 1, x.id)) && doneToday.some((r) => r.unitDay === p.day - 1) && !PARTS.some((x) => p.isDone(p.day, x.id));
  const list = h('ul', { class: 'skills4' }, PARTS.map((x) => partCard(unit, p.day, x, p)));
  add(root, h('h1', {}, `หน่วย ${unit.no}: ${unit.title}`), h('p', { class: 'muted' }, `เป้าหมาย: ${unit.goal}`),
    h('ol', { class: 'pips', 'aria-label': '12 วันเรียน' }, p.doneParts.map((n, i) => h('li', {}, h('span', { class: 'pip' + (n === 4 ? ' done' : ''), 'aria-current': !p.finished && i + 1 === p.day ? 'step' : null, title: `วันที่ ${i + 1}: ${n}/4 ช่วง` }, n === 4 ? '✓' : String(i + 1))))),
    !facts && await factsForm(unit, null, refresh),
    p.finished ? await gateCard(log, unit, p, core) : closed ? card(null, notice('good', h('strong', {}, `วันที่ ${p.day - 1} ครบแล้ว `), 'พักได้เลย พรุ่งนี้ทำวันถัดไป'), h('details', { 'data-next-day': '' }, h('summary', {}, `ยังมีแรง? ทำวันที่ ${p.day} ต่อ`), list))
      : [h('h2', {}, `วันที่ ${p.day} จาก ${UNIT_DAYS}${p.run > 1 ? ` (รอบ ${p.run})` : ''}`), list],
    await lateCard(log, unit, p), !p.finished && numbersCard(log, unit, p),
    card('20 ประโยคแกน', h('p', { class: 'muted' }, 'โครงละ 4 ประโยค ประโยคที่ 3–4 เปลี่ยนเป็นเรื่องของคุณครูในช่วงเขียน'), unit.frames.map((f) => h('details', { 'data-frame': f.id }, h('summary', {}, `โครง ${f.id}: ${f.th}`), h('p', { class: 'muted' }, f.rule), h('ol', { class: 'list' }, core.filter((c) => c.frame === f.id).map((c) => { const s = stats.get(c.id); return h('li', { 'data-core': c.id }, en(marked(c.en, c.frame)), ' ', v.listen(c.en), ' ', c.own && badge('ของฉัน', 'good'), s && badge(`นึกเองได้ ${s.ok}/${s.n}`, s.last ? 'good' : 'warn'), h('div', { class: 'muted' }, c.th)); }))))),
    facts && h('details', { class: 'card' }, h('summary', {}, 'แก้ข้อมูลของฉัน (ชื่อโรงเรียน เมือง)'), await factsForm(unit, facts, refresh)),
    card('ทั้งหมด', h('p', {}, `หน่วยละ ${UNIT_DAYS} วันเรียน วันละ 45–60 นาที สัปดาห์ละ 6 วัน`), h('ol', {}, h('li', {}, h('strong', {}, unit.title)), UNIT_PLAN.map((t) => h('li', { class: 'muted' }, `${t} (กำลังเตรียม)`))), h('p', { class: 'muted' }, 'บทเรียนเดิมยังอยู่ครบในเมนู "เรียน" ใช้ฝึกเพิ่มได้ · เปลี่ยนเส้นทางหลักได้ที่ ', link('ตั้งค่า', '#/settings'))));
  return () => v.stop();
}

/* ───────── หน้าช่วงหนึ่ง ───────── */
async function partPage(root, unit, day, part, log) {
  const pt = PARTS.find((x) => x.id === part); const p = unitProgress(log, unit); const info = partInfo(unit, day, part, p.run); const head = [h('p', {}, link('← หน่วยการเรียน', '#' + BASE)), h('h1', {}, `${pt.icon} ${pt.th} · วันที่ ${day}`), h('p', { class: 'muted' }, `หน่วย ${unit.no} ${unit.title} · ราว ${info.min} นาที`)];
  const stop = (kind, ...kids) => { add(root, head, notice(kind, ...kids)); return undefined; };
  if (!p.finished && day > p.day) return stop('warn', `ทำวันที่ ${p.day} ให้ครบก่อน `, link(`ไปวันที่ ${p.day} →`, '#' + BASE, 'btn primary'));
  const id = rowId(unit, p.run, day, part); const saved = await get('c1log', id);
  if (part === 'speak' && !saved?.done && !p.isDone(day, 'write') && day !== 6 && day !== UNIT_DAYS) return stop('warn', 'ทำช่วงเขียนก่อน ช่วงพูดใช้ประโยคที่ตรวจแล้วจากช่วงเขียน ', link('ไปช่วงเขียน →', hrefOf(unit, day, 'write'), 'btn primary'));
  const facts = await getSetting('unitFacts', null);
  if (!facts && !(day === 1 && part === 'review')) { add(root, head, await factsForm(unit, null, refresh)); return undefined; }
  const cleanups = []; const onLeave = (fn) => cleanups.push(fn); const full = factsOf(unit, facts); const [cfg, mine, info_, v] = await Promise.all([loadConfig(), loadNames(), ai.info(), makeVoice(onLeave)]);
  const own = ['school', 'city', 'sight', 'place'].map((k) => facts?.[k]).filter((x) => /^[A-Z]/.test(x || '')); const names = [...new Set([...mine, ...own, ...own.flatMap((x) => x.replace(/\b(School|Museum|Market|Temple|Dam|Lake|Park|River)\b/g, '').trim()).filter(Boolean)])];
  const practice = !!saved?.done; const row = practice ? { id, unitDay: day, part } : saved || { id, kind: 'unit', unitId: unit.id, run: p.run, unitDay: day, part, steps: {}, createdAt: new Date().toISOString() };
  const ctx = { unit, day, run: p.run, part, row, facts: full, core: coreOf(unit, full, log), log, v, cfg, names, mock: info_.isMock, onLeave, fillTh: (s) => fillText(s, full), save: async (patch) => { Object.assign(row, patch); if (!practice) await put('c1log', row); } };
  const spent = async (extra = 0) => { const minutes = Math.min(45, Math.round((ms + extra) / 60000)); ms = 0; if (!practice && minutes >= 1) await logSession({ minutes, skill: SKILL[part] || (['read', 'cloze'].includes(unit.input[day - 1].k) ? 'reading' : 'listening'), module: 'unit', kind: 'loop', note: `หน่วย ${unit.no} วัน ${day} ${pt.th}` }); };
  const steps = partSteps(unit, day, part); const bar = h('div'); const body = h('div'); let t0 = Date.now(); let ms = 0; let now = ''; let ended = false; const isDone = (k) => !!row.steps?.[k];
  const drawBar = (now) => fill(bar, steps.length > 1 && h('ol', { class: 'stepper n' + steps.length, 'aria-label': 'ขั้นของช่วงนี้' }, steps.map((s, i) => h('li', { 'data-step': s.key, 'data-state': isDone(s.key) ? 'done' : s.key === now ? 'open' : 'locked', 'aria-current': s.key === now ? 'step' : null }, h('span', { class: 'st' }, h('b', {}, isDone(s.key) ? '✓' : String(i + 1)), h('small', {}, s.th))))));
  const nextLink = (log2) => { const q = unitProgress(log2, unit); const left = PARTS.find((x) => !q.isDone(day, x.id)); return left ? link(`ต่อไป: ${left.icon} ${left.th} →`, hrefOf(unit, day, left.id), 'btn primary') : link(day === UNIT_DAYS ? 'ดูผลด่านจบหน่วย →' : 'ครบวันนี้แล้ว กลับหน้าวันนี้', day === UNIT_DAYS ? '#' + BASE : '#/', 'btn primary'); };
  async function finish() {
    if (!practice) {
      ended = true; Object.assign(row, { done: true, doneAt: new Date().toISOString() }); await put('c1log', row); await spent();
    }
    drawBar(''); const f = partFacts(row); fill(body, card(null, notice('good', h('strong', { 'data-part-done': '' }, practice ? 'จบรอบฝึกเพิ่ม' : `ช่วง${pt.th}เสร็จแล้ว 🎉`)), f.facts.length > 0 && h('ul', {}, f.facts.map((x) => h('li', {}, x))), h('div', { class: 'row wrap' }, nextLink(await getAll('c1log')), link('ดูภาพรวมหน่วย', '#' + BASE, 'btn')))); window.scrollTo(0, 0);
  }
  async function show() {
    const s = steps.find((x) => !isDone(x.key)); if (!s) { await finish(); return; } drawBar(s.key); now = s.key; t0 = Date.now(); let once = false;
    const el = await STEP[s.key](ctx, async (patch) => { if (once) return; once = true; v.stop(); if (!SELF_LOG.has(s.key)) ms += Math.min(30 * 60000, Date.now() - t0); await ctx.save({ ...patch, steps: { ...(row.steps || {}), [s.key]: true } }); window.scrollTo(0, 0); await show(); }); fill(body, el);
  }
  add(root, head, practice && notice('', 'ช่วงนี้เสร็จแล้ว ทำซ้ำเพื่อฝึกได้ (ไม่บันทึกทับผลเดิม) ', link('กลับหน้าหน่วย', '#' + BASE, 'btn')), bar, body); await show();
  return () => { cleanups.forEach((fn) => { try { fn(); } catch (e) { console.warn(e); } }); if (!ended) spent(SELF_LOG.has(now) ? 0 : Math.min(30 * 60000, Date.now() - t0)).catch(() => {}); };      // ออกกลางทาง: เก็บเวลาที่ฝึกไปแล้ว
}
