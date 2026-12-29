// เขียนสั้นรายวัน — งาน 40–80 คำจากสถานการณ์ของครู วันละชิ้น ตรวจแบบเบา แล้วแก้ส่งใหม่หรือส่งต่อไปยกระดับเป็น C1
import { h, card, btn, link, badge, notice, toast, uid, add, fill } from '../ui.js';
import { getAll, get, put, getSetting, setSetting } from '../db.js';
import { ai } from '../ai/index.js';
import { createTimer } from '../timer.js';
import { logSession } from '../sessions.js';
import { todayISO, addDays, fmtDate } from '../dates.js';
import { createSelfCheck } from '../self-check.js';
import { fixList } from '../fix-ui.js';
import { currentFocus, storeErrors } from '../habits-api.js';
import { withReview } from '../review-gate.js';
import { SHORT_PROMPTS, findShort, REGISTER_TH, TYPE_TH } from '../data/shortwrite.js';
import { MOVES, findMove } from '../data/c1moves.js';
import { wordCount, lengthState, lengthMessage, streak, weekCount, unlockedTier, pickNext, sanitizeShort, SUGGESTED_MINUTES, WEEK_TARGET } from '../short-engine.js';

export const title = 'เขียนสั้นรายวัน';
const BASE = '/short';
const DRAFT_KEY = 'shortDraft';
const titleOf = (p) => `${TYPE_TH[p.type]} ถึง ${p.to}`;

let onLeave = null;
export async function render(root, params) {
  onLeave = null; const extra = [];
  const top = h('p', {}, link('← เขียนสั้นรายวัน', '#' + BASE));
  if (params.mode === 'write' && params.id) await withReview(root, { skill: 'write', onLeave: (fn) => extra.push(fn) }, (el) => write(el, findShort(params.id), null, top));
  else if (params.mode === 'revise' && params.id) { const prev = await get('submissions', params.id); await write(root, prev && findShort(prev.taskId), prev, top); }
  else if (params.mode === 'view' && params.id) await view(root, params.id, top);
  else if (params.mode) root.append(top, h('h1', {}, 'ไม่พบหน้านี้'));
  else await home(root);
  return () => { onLeave?.(); onLeave = null; extra.forEach((f) => f()); };
}

function promptCard(p, extra) {
  return card(titleOf(p),
    h('p', {}, badge(REGISTER_TH[p.register]), ' ', badge(`${p.min}–${p.max} คำ`), ' ', badge(`ระดับ ${p.tier}`)),
    h('p', { class: 'en', lang: 'en' }, p.situation),
    h('p', { class: 'muted' }, 'ต้องมีครบ 3 ประเด็น:'),
    h('ol', { lang: 'en', class: 'en' }, p.points.map((x) => h('li', {}, x))),
    extra);
}

/* ================= หน้าแรก ================= */
async function home(root) {
  const subs = (await getAll('submissions')).filter((s) => s.module === 'short');
  const today = todayISO();
  const st = streak(subs, today, addDays);
  const wk = weekCount(subs, today, addDays);
  const tier = unlockedTier(subs);
  const passedT1 = new Set(subs.filter((s) => s.short?.check?.ok && !s.short.check.isMock).map((s) => s.taskId));
  const t1done = SHORT_PROMPTS.filter((p) => p.tier === 1 && passedT1.has(p.id)).length;
  let current = pickNext(subs);
  const slot = h('div');
  const paint = () => fill(slot, promptCard(current, h('div', { class: 'row wrap' },
    link('เริ่มเขียน', `#${BASE}/write/${current.id}`, 'btn primary'),
    btn('เปลี่ยนโจทย์', () => { current = pickNext(subs, { exclude: [current.id] }); paint(); }))));
  paint();
  const count = (id) => subs.filter((s) => s.taskId === id).length;
  const list = [...subs].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  add(root,
    h('h1', {}, 'เขียนสั้นรายวัน'),
    notice('', `วันละชิ้น ${SUGGESTED_MINUTES} นาที: เขียนให้ครบ 3 ประเด็นภายในเพดานจำนวนคำ ใช้คำที่แม่นและน้ำเสียงที่เหมาะกับผู้อ่าน แล้วแก้ส่งใหม่หรือส่งต่อไป "ยกระดับเป็น C1" · โจทย์เขียนขึ้นเองจากสถานการณ์ของครู ไม่ใช่ข้อสอบจริง`),
    card('ความต่อเนื่อง',
      h('p', { class: 'c1-sum' }, h('strong', { 'data-streak': st.days }, `เขียนติดกัน ${st.days} วัน`), ` · 7 วันล่าสุด ${wk}/${WEEK_TARGET} วัน · `,
        st.today ? badge('วันนี้เขียนแล้ว', 'good') : badge('วันนี้ยังไม่ได้เขียน')),
      h('p', { class: 'muted' }, tier === 2 ? 'เปิดระดับ 2 (60–80 คำ) แล้ว' : `ระดับ 1 (40–60 คำ): ผ่านแล้ว ${t1done}/10 ข้อ จะเปิดระดับ 2 (60–80 คำ) · นับเฉพาะที่ตรวจด้วย Claude แล้วผ่าน`)),
    h('h2', {}, 'โจทย์วันนี้'), slot,
    card('เลือกโจทย์เอง', h('details', {}, h('summary', {}, `ทั้งหมด ${SHORT_PROMPTS.filter((p) => p.tier <= tier).length} ข้อในระดับที่เปิด`),
      h('ul', { class: 'list' }, SHORT_PROMPTS.filter((p) => p.tier <= tier).map((p) => h('li', {},
        h('a', { href: `#${BASE}/write/${p.id}` }, titleOf(p)), ' ', h('small', { class: 'muted' }, `ระดับ ${p.tier} · เขียนแล้ว ${count(p.id)} ครั้ง`), h('br'),
        h('small', { lang: 'en', class: 'muted' }, p.situation)))))),
    card('ประวัติ', list.length
      ? h('ul', { class: 'list' }, list.slice(0, 30).map((s) => h('li', {}, h('a', { class: 'item-link', href: `#${BASE}/view/${s.id}` },
        h('strong', {}, s.title), s.version > 1 ? ` (ฉบับแก้ ${s.version})` : '', ' ',
        !s.short?.check ? badge('ยังไม่ตรวจ') : s.short.check.ok ? badge('ผ่าน', 'good') : badge('ยังไม่ผ่าน'), s.short?.check?.isMock && badge('จำลอง'), h('br'),
        h('small', { class: 'muted' }, `${fmtDate(s.day)} · ${s.short?.words || 0} คำ`)))))
      : h('p', { class: 'empty' }, 'ยังไม่มี เริ่มจากโจทย์วันนี้ได้เลย')));
}

/* ================= เขียน ================= */
async function write(root, p, prev, top) {
  if (!p) { root.append(top, h('h1', {}, 'ไม่พบโจทย์นี้')); return; }
  const draft = await getSetting(DRAFT_KEY, null);
  const sameDraft = draft && draft.taskId === p.id && (draft.prevId || null) === (prev?.id || null) ? draft : null;
  const ta = h('textarea', { class: 'short-input', lang: 'en', rows: 7, spellcheck: 'false', autocapitalize: 'sentences', 'aria-label': 'งานเขียน', value: sameDraft?.text ?? prev?.text ?? '' });
  const wc = h('strong', { class: 'wc' });
  const lm = h('span', { class: 'muted' });
  const msg = h('p', { class: 'error', role: 'alert' });
  const timer = createTimer({ mode: 'down', seconds: SUGGESTED_MINUTES * 60, onEnd: () => toast(`ครบ ${SUGGESTED_MINUTES} นาทีที่แนะนำแล้ว — เขียนต่อได้ แต่ลองตัดให้กระชับ`, 6000) });
  let saveT = 0; let sent = false;
  const paint = () => {
    const n = wordCount(ta.value);
    wc.textContent = `${n}/${p.max} คำ`;
    lm.textContent = ` ${lengthMessage(n, p)}`;
    wc.dataset.state = lengthState(n, p);
  };
  ta.oninput = () => {
    if (!timer.running() && ta.value.trim()) timer.start();
    paint(); msg.textContent = '';
    clearTimeout(saveT);
    saveT = setTimeout(() => setSetting(DRAFT_KEY, { taskId: p.id, prevId: prev?.id || null, text: ta.value }, { auto: true }), 500);
  };
  paint();
  if (sameDraft?.text?.trim()) timer.start();   // ทำต่อจากร่าง: นับเวลาต่อทันที
  const focus = await currentFocus();
  let self = null;
  // ฉบับแรกต้องผ่านด่านตรวจเองก่อน (ฉบับแก้มีผลตรวจให้ดูแล้ว)
  const gate = createSelfCheck({ textarea: ta, focus: focus.ids, onDone: (r) => { self = r; gate.close(); submit.hidden = false; submit.click(); } });
  const submit = btn(prev ? 'ส่ง' : 'ตรวจเองแล้วส่ง', async () => {
    const n = wordCount(ta.value);
    if (lengthState(n, p) !== 'ok') { msg.textContent = lengthMessage(n, p); return; }
    if (!prev && !self) { submit.hidden = true; gate.open(); return; }
    if (sent) return;
    sent = true; clearTimeout(saveT); timer.pause();
    const id = uid();
    const secs = timer.elapsed();
    const sub = { id, rootId: prev?.rootId || prev?.id || id, version: (prev?.version || 1) + (prev ? 1 : 0), module: 'short', skill: 'writing', taskId: p.id, title: titleOf(p), level: p.tier === 1 ? 'B1' : 'B2',
      text: ta.value.trim(), day: todayISO(), result: null, short: { words: n, seconds: secs, check: null, ...(self ? { self } : {}) }, createdAt: new Date().toISOString() };
    await put('submissions', sub);
    await setSetting(DRAFT_KEY, null, { auto: true });
    await logSession({ minutes: Math.max(1, secs / 60), skill: 'writing', module: 'short', kind: 'loop', note: titleOf(p) });
    timer.destroy();
    history.replaceState(null, '', `#${BASE}/view/${id}`);
    root.replaceChildren();
    await view(root, id, top);
  }, 'primary');
  onLeave = () => { if (!sent) { clearTimeout(saveT); setSetting(DRAFT_KEY, { taskId: p.id, prevId: prev?.id || null, text: ta.value }, { auto: true }); } timer.destroy(); };
  add(root, top,
    h('h1', {}, prev ? 'แก้แล้วส่งใหม่' : 'เขียนสั้น'),
    promptCard(p),
    prev?.short?.check && card('ผลตรวจฉบับก่อน', checkSummary(prev.short.check, true)),
    card('งานของคุณครู',
      h('div', { class: 'row' }, h('span', {}, 'เวลาที่แนะนำ '), timer.el),
      ta, h('p', { class: 'wc-row' }, wc, lm),
      h('p', { class: 'muted' }, 'ไม่มีตัวตรวจคำสะกด · เวลาเริ่มนับเมื่อพิมพ์ตัวแรก ครบ 10 นาทีแล้วเขียนต่อได้'),
      msg, submit, gate.el));
}

/* ================= ผลตรวจ ================= */
function checkSummary(c, compact = false) {
  const tick = (v) => (v ? '✓' : '✗');
  return h('div', { class: 'short-check' },
    h('p', {}, c.ok ? badge('ผ่าน', 'good') : badge('ยังไม่ผ่าน'), ' ', c.isMock && badge('จำลอง ไม่นับ')),
    h('ul', { class: 'list checks' },
      c.points.map((x, i) => h('li', { 'data-point': i + 1 }, `${tick(x.covered)} ประเด็น ${i + 1}`, x.quote ? h('span', {}, ' — ', h('q', { lang: 'en' }, x.quote)) : '')),
      h('li', { 'data-register': '' }, `${tick(c.register.ok)} น้ำเสียงเหมาะกับผู้อ่าน`, c.register.note ? ` — ${c.register.note}` : ''),
      h('li', {}, `${tick(c.lengthOk)} อยู่ในช่วงจำนวนคำ`)),
    !compact && !c.typed && c.errors.length > 0 && h('div', {}, h('h3', {}, 'ข้อผิด'), h('ul', { class: 'changes' }, c.errors.map((e) => h('li', {}, h('del', { lang: 'en' }, e.span), ' → ', h('ins', { lang: 'en' }, e.fix), e.why ? ` — ${e.why}` : '')))),
    !compact && c.precise.length > 0 && h('div', {}, h('h3', {}, 'คำที่แม่นกว่า'), h('ul', { class: 'changes' }, c.precise.map((e) => h('li', {}, h('span', { lang: 'en' }, e.span), ' → ', h('ins', { lang: 'en' }, e.better), e.why ? ` — ${e.why}` : '')))),
    c.overall && h('p', {}, h('strong', {}, 'ครั้งหน้า: '), c.overall),
    !compact && c.move && h('p', { class: 'to-next' }, h('strong', {}, 'กลวิธี C1 ที่ควรลอง: '), link(findMove(c.move.id).th, `#/c1/move/${c.move.id}`), ' ตรง ', h('q', { lang: 'en' }, c.move.span)));
}

async function view(root, id, top) {
  const sub = await get('submissions', id);
  if (!sub || sub.module !== 'short') { root.append(top, h('h1', {}, 'ไม่พบงานนี้')); return; }
  const p = findShort(sub.taskId);
  const info = await ai.info();
  const out = h('div');
  const actions = () => h('div', { class: 'row wrap' },
    link('แก้แล้วส่งใหม่', `#${BASE}/revise/${sub.id}`, 'btn'),
    link('ยกระดับเป็น C1', '#/c1/upgrade', 'btn'),
    link('โจทย์ถัดไป', '#' + BASE, 'btn primary'));
  const focus = await currentFocus();
  const showCheck = () => fill(out, card('ผลตรวจ', checkSummary(sub.short.check),
    sub.short.check.typed && fixList({ errors: sub.short.check.errors, text: sub.text, focus: focus.ids, onResult: async (i, ok, tries) => { sub.short.check.errors[i].self = { ok, tries }; await put('submissions', sub); } }),
    actions()));
  add(root, top,
    h('h1', {}, sub.version > 1 ? `ฉบับแก้ ${sub.version}` : 'งานเขียนสั้น'),
    p && promptCard(p),
    card('งานของคุณครู', h('p', { class: 'en pre', lang: 'en' }, sub.text), h('p', { class: 'muted' }, `${fmtDate(sub.day)} · ${sub.short.words} คำ · ${Math.round((sub.short.seconds || 0) / 60)} นาที`)),
    out);
  if (sub.short.check) { showCheck(); return; }
  const go = btn('ตรวจ (AI)', async () => {
    go.disabled = true; go.textContent = 'กำลังตรวจ…';
    try {
      const raw = await ai.generate('shortcheck', { task: p, text: sub.text, moves: MOVES }, {});
      sub.short.check = { ...sanitizeShort(raw, sub.text, p, sub.short.words), isMock: !!raw.isMock, model: raw.isMock ? 'mock' : info.model, at: new Date().toISOString() };
      await put('submissions', sub);
      if (!sub.short.check.isMock) await storeErrors(sub.short.check.errors, sub.text, sub.id);
      showCheck();
    } catch (e) {
      toast(e.message, 7000); go.disabled = false; go.textContent = 'ลองอีกครั้ง';
      if (!sub.short.noAi) { sub.short.noAi = true; await put('submissions', sub); }   // AI ใช้ไม่ได้: นับว่าทำแล้ว (ถ้าตรวจทีหลังแล้วไม่ผ่าน จะกลับเป็นยังไม่ผ่าน)
    }
  }, 'primary');
  fill(out, card('ตรวจแบบเบา',
    info.isMock && notice('warn', 'โหมดจำลอง: ผลตรวจไม่ใช่ของจริงและไม่นับ'),
    h('p', {}, 'ดูว่าครบ 3 ประเด็นไหม น้ำเสียงเหมาะไหม ข้อผิดสำคัญ และคำที่แม่นกว่า (ใช้รุ่นประจำวัน)'), go,
    h('p', { class: 'muted' }, 'ทักษะเขียนของวันนี้จะผ่านเมื่อผลตรวจ "ผ่าน" ถ้ายังไม่ผ่านให้กด "แก้แล้วส่งใหม่"'), actions()));
}
