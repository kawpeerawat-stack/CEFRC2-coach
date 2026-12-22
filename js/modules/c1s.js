// ยกระดับคำพูดเป็น C1 — เรียน "กลวิธีพูด" จากคำพูดของคุณครูเอง
// ขั้นตอน: ลองพูดเองก่อน → เปิดฉบับ C1 → ฟัง → พูดตามโดยไม่ดูสคริปต์ (เห็นแค่คำช่วยจำ) → ส่งเข้า "ฝึกพูดจนผ่าน"
//          → ฝึกกลวิธีเดียวกันกับคำถามใหม่ → ตรวจว่าใช้เองในการพูดครั้งต่อ ๆ ไป
import { h, card, btn, link, badge, notice, toast, uid, add, fill, select, field } from '../ui.js';
import { getAll, get, put, getSetting } from '../db.js';
import { loadConfig } from '../config.js';
import { ai } from '../ai/index.js';
import { tierPicker } from '../ai/tier.js';
import { fmtDate } from '../dates.js';
import { logSession } from '../sessions.js';
import { findTask } from '../data/tasks.js';
import { SPOKEN_MOVES, findSpoken } from '../data/c1speak.js';
import { createSpeaker, RATE_SLOW } from '../tts.js';
import { createDictation, dictationSupported } from '../dictation.js';
import { scoreAttempt } from '../drill-engine.js';
import { addDrills } from '../drill-api.js';
import { loadNames } from '../names-api.js';
import {
  STATUS, MAX_ITEMS, paragraphs, paragraphProblem, sanitizeUpgrade, diffWords, localCheckSpeak, trackOf,
  sanitizeCheck, sanitizeScan, progress, summary, focus, newThisWeek, nextPractice, isSpeakingSource, words, NEW_PER_WEEK,
} from '../c1-engine.js';

export const title = 'ยกระดับคำพูดเป็น C1';
const BASE = '/c1s';
const OWN = '__own';
const TRACK = 'speak';
const MOVES = SPOKEN_MOVES;
const STATUS_TONE = { used: 'good', practised: 'good', seen: '', unseen: '' };
const moveChip = (id) => { const m = findSpoken(id); return h('span', { class: `move-chip mv-${id}`, title: m?.en || id }, m?.th || id); };
const subTitle = (s) => s.title || findTask(s.taskId)?.title || s.taskId || 'การพูด';
const loadLog = async () => (await getAll('c1log')).filter((r) => trackOf(r) === TRACK).sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)));

let cleanups = [];
const onLeave = (fn) => cleanups.push(fn);

export async function render(root, params) {
  cleanups = [];
  const info = await ai.info();
  const top = h('p', {}, link('← ยกระดับคำพูดเป็น C1', '#' + BASE));
  if (params.mode === 'upgrade') await (params.id ? viewUpgrade(root, params.id, top) : upgrade(root, info, top));
  else if (params.mode === 'move' && params.id) await movePage(root, params.id, info, top);
  else if (params.mode === 'scan') await scan(root, params.id, info, top);
  else if (params.mode) root.append(top, h('h1', {}, 'ไม่พบหน้านี้'));
  else await home(root, info);
  return () => { cleanups.forEach((f) => { try { f(); } catch { /* ignore */ } }); cleanups = []; };
}

/* ---------- เสียงอ่านและไมค์ (ใช้ร่วมกับห้องออกเสียง) ---------- */
async function voice() {
  const speaker = createSpeaker();
  const accent = await getSetting('pronAccent', 'en-GB');
  const voiceName = (await getSetting('pronVoices', {}))[accent] || '';
  onLeave(() => speaker.stop());
  return {
    supported: speaker.supported,
    listenBtns: (text) => speaker.supported
      ? h('span', { class: 'row' }, btn('🔊 ฟัง', () => speaker.say(text, { accent, voiceName }), '', { 'data-listen': '' }), btn('🐢 ช้า', () => speaker.say(text, { accent, voiceName, rate: RATE_SLOW })))
      : h('small', { class: 'muted' }, 'เบราว์เซอร์นี้ไม่มีเสียงอ่าน'),
  };
}

/** ช่องคำตอบ: กดไมค์แล้วพูด (ข้อความขึ้นในช่อง) หรือพิมพ์เองถ้าเครื่องถอดเสียงไม่ได้ */
async function speakBox(placeholder) {
  const cfg = await loadConfig();
  const ta = h('textarea', { lang: 'en', rows: 3, spellcheck: 'false', placeholder });
  const live = h('p', { class: 'live muted', lang: 'en' });
  if (!dictationSupported()) {
    return { el: h('div', {}, ta, h('small', { class: 'muted' }, 'เครื่องนี้ถอดเสียงไม่ได้: พูดออกเสียงจริงแล้วพิมพ์สิ่งที่พูด')), ta, stop: () => {} };
  }
  const dict = createDictation({ lang: cfg.speechLang || 'en-GB', onUpdate: (fin, interim) => { ta.value = fin; live.textContent = interim; ta.dispatchEvent(new Event('input')); }, onError: () => toast('เข้าถึงไมโครโฟนไม่ได้ — พิมพ์สิ่งที่พูดแทนได้', 5000) });
  const mic = btn('🎙️ เริ่มพูด', () => {
    if (dict.running()) { dict.stop(); ta.readOnly = false; live.textContent = ''; mic.textContent = '🎙️ พูดต่อ'; }
    else { ta.readOnly = true; dict.start(ta.value); mic.textContent = '⏹ หยุด'; }
  }, 'primary', { 'data-mic': '' });
  const stop = () => { if (dict.running()) { dict.stop(); ta.readOnly = false; live.textContent = ''; mic.textContent = '🎙️ พูดต่อ'; } };
  onLeave(stop);
  return { el: h('div', {}, h('div', { class: 'row' }, mic), live, ta, h('small', { class: 'muted' }, 'หยุดแล้วแก้เฉพาะคำที่เครื่องฟังผิดได้')), ta, stop };
}

/* ================= หน้าแรก: แผนที่ฝั่งพูด ================= */
async function home(root, info) {
  const [log, subs] = await Promise.all([loadLog(), getAll('submissions')]);
  const prog = progress(log, MOVES, TRACK);
  const sum = summary(prog);
  const fresh = newThisWeek(prog);
  const scanned = new Set(log.filter((r) => r.kind === 'scan' && !r.isMock).map((r) => r.subId));
  const unscanned = subs.filter((s) => isSpeakingSource(s) && !scanned.has(s.id)).length;
  const pct = (k) => `${(sum[k] / sum.total) * 100}%`;
  const upgrades = log.filter((r) => r.kind === 'upgrade').reverse();
  add(root,
    h('h1', {}, 'ยกระดับคำพูดเป็น C1'),
    h('p', {}, link('ฝั่งเขียน →', '#/c1')),
    notice('', 'เรียน "กลวิธีพูด" ระดับ C1 จากคำพูดของคุณครูเอง: ลองพูดเอง → ฟังฉบับ C1 → พูดตามโดยไม่ดูสคริปต์ → ใช้กลวิธีเดียวกันตอบคำถามใหม่ · จำกลวิธีและคำเปิด ไม่ต้องท่องทั้งประโยค · ภาษาพูดต่างจากภาษาเขียน กลวิธีชุดนี้จึงแยกจากฝั่งเขียน · คลังนี้ผู้พัฒนาเรียบเรียงเอง ไม่ใช่รายการทางการของ CEFR'),
    info.isMock && notice('warn', 'กำลังใช้โหมดจำลอง — ลองขั้นตอนได้ แต่ผลไม่ใช่การยกระดับจริงและไม่นับในแผนที่ ', link('ไปตั้งค่า AI จริง', '#/settings')),
    card('แผนที่ฝั่งพูด',
      h('p', { class: 'c1-sum' }, h('strong', {}, `ใช้เองแล้ว ${sum.used}/${sum.total}`), ` · ฝึกแล้ว ${sum.practised} · เห็นแล้ว ${sum.seen} · ยังไม่เคยเห็น ${sum.unseen}`),
      h('div', { class: 'c1-bar', role: 'img', 'aria-label': `ใช้เองแล้ว ${sum.used} ฝึกแล้ว ${sum.practised} เห็นแล้ว ${sum.seen} จาก ${sum.total} กลวิธี` },
        ['used', 'practised', 'seen'].map((k) => h('span', { class: `seg seg-${k}`, style: `width:${pct(k)}` }))),
      h('ul', { class: 'c1-legend muted' }, ['used', 'practised', 'seen', 'unseen'].map((k) => h('li', {}, h('span', { class: `dot seg-${k}` }), STATUS[k].th))),
      h('div', { class: 'move-grid' }, prog.map((p) => {
        const m = findSpoken(p.id);
        return h('a', { class: `move-card st-${p.status}`, href: `#${BASE}/move/${p.id}`, 'data-move': p.id },
          h('span', { class: 'move-name' }, m.th), h('small', { class: 'muted', lang: 'en' }, `${m.en} · ${m.ielts}`),
          h('span', {}, badge(STATUS[p.status].th, STATUS_TONE[p.status])),
          h('small', { class: 'muted' }, `เห็น ${p.seen} · ฝึกผ่าน ${p.transferOk}/${p.transfers} · ใช้เอง ${p.usedIn} ครั้ง`));
      }))),
    card('แนะนำต่อไป',
      h('ol', {}, focus(prog).map((id) => { const p = prog.find((x) => x.id === id); return h('li', {}, h('a', { href: `#${BASE}/move/${id}` }, findSpoken(id).th), ` — ${p.status === 'seen' ? 'เห็นแล้ว ลองพูดตอบคำถามใหม่' : p.status === 'practised' ? 'ฝึกผ่านแล้ว ตั้งใจใช้ตอนพูดครั้งถัดไป' : 'ยังไม่เคยเห็น'}`); })),
      fresh >= NEW_PER_WEEK ? notice('warn', `สัปดาห์นี้เริ่มกลวิธีใหม่ไปแล้ว ${fresh} ข้อ ฝึกข้อเดิมให้ติดปากก่อน`) : h('p', { class: 'muted' }, `แนะนำรับกลวิธีใหม่ไม่เกิน ${NEW_PER_WEEK} ข้อต่อสัปดาห์ (สัปดาห์นี้ ${fresh} ข้อ)`)),
    card('ยกระดับคำพูดของฉัน', h('p', {}, 'เลือกคำตอบจาก transcript ที่พูดไว้ (หน้าพูด หรือโหมด IELTS Speaking) แล้วดูว่าพูดให้ถึง C1 ได้อย่างไร'),
      link('เริ่มยกระดับ', `#${BASE}/upgrade`, 'btn primary')),
    card('ตรวจว่าใช้กลวิธีเองแล้วหรือยัง', h('p', {}, unscanned ? `มี transcript ที่ยังไม่ได้ตรวจ ${unscanned} ชิ้น` : 'ตรวจครบทุกชิ้นแล้ว'), link('เลือก transcript มาตรวจ', `#${BASE}/scan`, 'btn')),
    card('ประวัติ', upgrades.length
      ? h('ul', { class: 'list' }, upgrades.slice(0, 20).map((u) => h('li', {}, h('a', { class: 'item-link', href: `#${BASE}/upgrade/${u.id}` },
        h('strong', {}, u.srcTitle || 'คำพูดของฉัน'), ' ', u.isMock && badge('จำลอง'), h('br'),
        h('small', { class: 'muted' }, `${fmtDate(u.createdAt.slice(0, 10))} · ${u.items.length} จุด · พูดได้โดยไม่ดูสคริปต์ ${u.items.filter((i) => i.recallPass).length}`)))))
      : h('p', { class: 'empty' }, 'ยังไม่มี')));
}

/* ================= ยกระดับคำพูด ================= */
async function upgrade(root, info, top) {
  const subs = (await getAll('submissions')).filter(isSpeakingSource).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const src = select([[OWN, 'พิมพ์/วาง transcript เอง'], ...subs.map((s) => [s.id, `${fmtDate(s.createdAt.slice(0, 10))} · ${subTitle(s)}`])], subs[0]?.id || OWN, { name: 'source' });
  const own = h('textarea', { lang: 'en', rows: 5, placeholder: 'วางสิ่งที่พูด (15–250 คำ) — แก้เฉพาะคำที่เครื่องฟังผิด ไม่ต้องเกลา' });
  const paraBox = h('div', { class: 'para-pick' });
  const msg = h('p', { class: 'error', role: 'alert' });
  let chosen = '';
  const paint = () => {
    msg.textContent = '';
    if (src.value === OWN) { own.hidden = false; fill(paraBox); chosen = ''; return; }
    own.hidden = true;
    const ps = paragraphs(subs.find((x) => x.id === src.value)?.text);
    chosen = '';
    fill(paraBox, ps.length ? h('fieldset', {}, h('legend', {}, 'เลือกช่วงคำตอบ'), ps.map((p, i) => {
      const r = h('input', { type: 'radio', name: 'para', value: String(i) });
      r.onchange = () => { chosen = p; };
      if (i === ps.findIndex((x) => !paragraphProblem(x))) { r.checked = true; chosen = p; }
      return h('label', { class: 'para-opt' }, r, h('span', { lang: 'en' }, p.split(' ').slice(0, 18).join(' '), words(p) > 18 ? '…' : ''), ' ', h('small', { class: 'muted' }, `(${words(p)} คำ)`));
    })) : h('p', { class: 'empty' }, 'ไม่มีข้อความ'));
  };
  src.onchange = paint;
  const tier = tierPicker(info);
  const go = btn('ยกระดับ (AI)', async () => {
    const paragraph = src.value === OWN ? own.value.replace(/\s+/g, ' ').trim() : chosen;
    const prob = paragraph ? paragraphProblem(paragraph) : 'เลือกหรือวาง transcript ก่อน';
    if (prob) { msg.textContent = prob; return; }
    go.disabled = true; go.textContent = 'กำลังยกระดับ…';
    try {
      const out = await ai.generate('c1upgrade', { paragraph, moves: MOVES, max: MAX_ITEMS, spoken: true }, { tier: tier.tier() });
      const clean = sanitizeUpgrade(out, paragraph, MOVES);
      const s = subs.find((x) => x.id === src.value);
      const row = { id: uid(), kind: 'upgrade', track: TRACK, srcId: s?.id || null, srcTitle: s ? subTitle(s) : '', paragraph, items: clean.items, dropped: clean.dropped,
        isMock: !!out.isMock, model: out.isMock ? 'mock' : (tier.tier() === 'milestone' ? info.milestoneModel : info.model), createdAt: new Date().toISOString() };
      await put('c1log', row);
      history.replaceState(null, '', `#${BASE}/upgrade/${row.id}`);
      fill(stage, await upgradeView(row));
    } catch (e) { toast(e.message, 7000); go.disabled = false; go.textContent = 'ลองอีกครั้ง'; }
  }, 'primary');
  const stage = h('div', {}, card('เลือกคำตอบที่พูดไว้', field('transcript ต้นทาง', src), own, paraBox,
    h('p', { class: 'muted' }, `AI เลือกช่วงที่ควรยกระดับไม่เกิน ${MAX_ITEMS} จุด และให้คำช่วยจำสำหรับพูดโดยไม่ดูสคริปต์`), tier.el, msg, go));
  add(root, top, h('h1', {}, 'ยกระดับคำพูดของฉัน'), info.isMock && notice('warn', 'โหมดจำลอง: ผลเป็นตัวอย่างกลไก ไม่ใช่การยกระดับจริง'), stage);
  paint();
}

async function viewUpgrade(root, id, top) {
  const row = await get('c1log', id);
  if (!row || row.kind !== 'upgrade' || trackOf(row) !== TRACK) { root.append(top, h('h1', {}, 'ไม่พบรายการนี้')); return; }
  add(root, top, h('h1', {}, 'ยกระดับคำพูดของฉัน'), await upgradeView(row));
}

function diffLine(parts, cls) {
  const runs = [];
  for (const x of parts) { const last = runs[runs.length - 1]; if (last && last.same === x.same) last.w += ' ' + x.w; else runs.push({ same: x.same, w: x.w }); }
  return h('p', { class: 'diff', lang: 'en' }, runs.flatMap((r, i) => [i ? ' ' : '', r.same ? r.w : h(cls, {}, r.w)]));
}

/** คำช่วยจำ: ใช้ของ AI ถ้ามี ไม่งั้นใช้ 2 คำแรก + คำยาวที่สุด 2 คำ */
function cueOf(it) {
  if (it.cue?.length) return it.cue;
  const ws = it.rewrite.replace(/[^\p{L}\p{N}'\s-]/gu, '').split(/\s+/).filter(Boolean);
  const long = [...ws].sort((a, b) => b.length - a.length).slice(0, 2);
  return [...new Set([ws.slice(0, 2).join(' '), ...long])];
}

async function upgradeView(row) {
  const started = Date.now();
  onLeave(() => { const min = (Date.now() - started) / 60000; if (min >= 1) logSession({ minutes: Math.min(min, 60), skill: 'spoken-production', module: 'c1s', kind: 'loop', note: 'ยกระดับคำพูดเป็น C1' }); });
  const v = await voice();
  const save = () => put('c1log', row);
  const itemCard = async (it, i) => {
    const box = h('div');
    const paint = async () => {
      if (!it.revealed) {
        const sb = await speakBox('ลองพูดช่วงนี้ใหม่ด้วยกลวิธีที่บอกไว้ (กดไมค์แล้วพูด)');
        sb.ta.value = it.attempt || '';
        fill(box,
          h('p', { class: 'en orig', lang: 'en' }, it.original),
          h('p', {}, 'กลวิธีที่ใช้ได้: ', it.moves.map(moveChip)),
          h('details', {}, h('summary', {}, 'ดูคำอธิบายและบริบท'), h('ul', {}, it.moves.map((id) => { const m = findSpoken(id); return h('li', {}, h('strong', {}, m.th), ' — ', m.what, h('br'), h('small', {}, `บริบท: ${m.context}`), h('br'), h('small', { lang: 'en' }, `${m.b1} → ${m.c1}`)); }))),
          field('ลองพูดเองก่อน', sb.el),
          h('div', { class: 'row' }, btn('เปิดฉบับ C1', async () => { sb.stop(); it.attempt = sb.ta.value.trim(); it.revealed = true; await save(); await paint(); }, 'primary'),
            !it.attempt && h('small', { class: 'muted' }, 'ยังพูดไม่ออก กดเปิดได้เลย')));
        return;
      }
      const d = diffWords(it.original, it.rewrite);
      const rate = (val) => async () => { it.selfRate = val; await save(); await paint(); };
      const recall = h('div', { class: 'recall' });
      const paintRecall = async (open) => {
        if (!open) {
          fill(recall, h('div', { class: 'row wrap' },
            btn('พูดตามโดยไม่ดูสคริปต์', () => paintRecall(true), 'primary', { 'data-recall': '' }),
            btn('ส่งเข้า "ฝึกพูดจนผ่าน"', async () => {
              const r = await addDrills([{ text: it.rewrite, original: it.original, thai: it.changes.map((c) => c.why).filter(Boolean).join(' · ').slice(0, 300), cue: cueOf(it).join(' · '), source: { module: 'c1s', id: row.id } }]);
              toast(r.added ? 'เพิ่มเข้าชุด "ฝึกพูดจนผ่าน" แล้ว' : r.duplicate ? 'ประโยคนี้อยู่ในชุดฝึกแล้ว' : 'ประโยคยาวหรือสั้นเกินไปสำหรับชุดฝึก');
            }, '', { 'data-drill': '' })),
            it.recallTries ? h('p', { class: 'muted' }, `พูดโดยไม่ดูสคริปต์แล้ว ${it.recallTries} ครั้ง · ดีที่สุด ${Math.round((it.recallBest || 0) * 100)}%`, it.recallPass ? ' ' : '', it.recallPass ? badge('ผ่าน', 'good') : '') : '');
          return;
        }
        const sb = await speakBox('พูดจากความจำ แล้วกด "เทียบ"');
        const res = h('div');
        fill(recall,
          notice('', 'ซ่อนสคริปต์แล้ว ดูแค่คำช่วยจำ: ', h('strong', { lang: 'en', 'data-cue': '' }, cueOf(it).join(' · '))),
          sb.el,
          h('div', { class: 'row' }, btn('เทียบ', async () => {
            sb.stop();
            const sc = scoreAttempt(it.rewrite, sb.ta.value, { mode: 'speak', names: await loadNames() });
            it.recallTries = (it.recallTries || 0) + 1;
            it.recallBest = Math.max(it.recallBest || 0, sc.accuracy);
            it.recallPass = !!(it.recallPass || sc.pass);
            await save();
            fill(res, h('p', {}, sc.pass ? badge('ผ่าน', 'good') : badge('ยังไม่ผ่าน'), ` ตรง ${Math.round(sc.accuracy * 100)}% (ผิดได้ไม่เกิน ${sc.allowed} คำ จาก ${sc.total})`),
              (sc.missed.length + sc.pairs.length) > 0 && h('p', { class: 'muted' }, 'คำที่หลุด/ต่างไป: ', h('span', { lang: 'en' }, [...sc.missed, ...sc.pairs.map((p) => `${p.target}→${p.heard}`)].slice(0, 10).join(', '))),
              h('p', { class: 'muted' }, 'ต่างจากต้นแบบเล็กน้อยไม่เป็นไร ถ้าความหมายและกลวิธียังอยู่ เป้าหมายคือพูดได้ลื่น ไม่ใช่ท่องคำต่อคำ'),
              h('div', { class: 'row' }, btn('ดูสคริปต์', () => paintRecall(false)), btn('ลองอีกครั้ง', () => paintRecall(true))));
          }, 'primary', { 'data-compare': '' })), res);
      };
      fill(box,
        h('p', { class: 'muted' }, 'เดิม'), diffLine(d.a, 'del'),
        h('p', { class: 'muted' }, 'ระดับ C1'), diffLine(d.b, 'ins'), v.listenBtns(it.rewrite),
        it.attempt && h('div', { class: 'mine' }, h('p', { class: 'muted' }, 'ที่คุณครูลองพูด'), h('p', { class: 'en', lang: 'en' }, it.attempt),
          h('div', { class: 'row' }, h('small', {}, 'เทียบแล้ว:'), btn('ใกล้เคียง', rate('close'), it.selfRate === 'close' ? 'primary' : ''), btn('ยังห่าง', rate('far'), it.selfRate === 'far' ? 'primary' : ''))),
        it.changes.length > 0 && h('ul', { class: 'changes' }, it.changes.map((c) => h('li', {}, moveChip(c.move), ' ', c.from ? h('span', { lang: 'en' }, h('del', {}, c.from), ' → ') : h('span', {}, 'เพิ่ม '), h('ins', { lang: 'en' }, c.to), c.why ? h('span', {}, ` — ${c.why}`) : ''))),
        it.tip && h('p', { class: 'to-next' }, h('strong', {}, 'ใช้กับคำถามอื่น: '), it.tip),
        recall,
        h('div', { class: 'row wrap' }, it.moves.map((id) => link(`ฝึก "${findSpoken(id).th}" กับคำถามใหม่`, `#${BASE}/move/${id}`, 'btn'))));
      await paintRecall(false);
    };
    await paint();
    return card(`จุดที่ ${i + 1}`, box);
  };
  const cards = [];
  for (let i = 0; i < row.items.length; i++) cards.push(await itemCard(row.items[i], i));
  return h('div', { class: 'c1-upgrade' },
    row.isMock && notice('warn', 'ผลจำลอง ไม่นับในแผนที่'),
    card('สิ่งที่พูด (transcript)', h('p', { class: 'en', lang: 'en' }, row.paragraph),
      h('p', { class: 'muted' }, `${row.srcTitle || 'คำพูดของฉัน'} · ${fmtDate(row.createdAt.slice(0, 10))} · ${row.model || ''}`),
      row.dropped > 0 && h('p', { class: 'muted' }, `ตัดข้อเสนอที่อ้างคำพูดที่ไม่มีใน transcript หรือเปลี่ยนเกินจำเป็น ${row.dropped} รายการ`)),
    row.items.length ? h('div', {}, cards) : notice('good', 'AI ไม่พบช่วงที่ควรยกระดับ ลองคำตอบอื่น'),
    card('วิธีฝึกที่แนะนำ', h('ol', {},
      h('li', {}, 'ฟังฉบับ C1 แล้วพูดตาม 2–3 รอบ (ดูสคริปต์ได้)'),
      h('li', {}, 'กด "พูดตามโดยไม่ดูสคริปต์" ดูแค่คำช่วยจำ'),
      h('li', {}, 'วันรุ่งขึ้นพูดอีกครั้ง (ส่งเข้า "ฝึกพูดจนผ่าน" ระบบจะนัดทบทวนให้)'),
      h('li', {}, 'สำคัญที่สุด: ใช้กลวิธีเดียวกันตอบ "คำถามใหม่" ในหน้ากลวิธี ไม่ใช่ท่องประโยคเดิมไปใช้'))));
}

/* ================= หน้ากลวิธี + ฝึกกับคำถามใหม่ ================= */
async function movePage(root, id, info, top) {
  const m = SPOKEN_MOVES.find((x) => x.id === id);
  if (!m) { root.append(top, h('h1', {}, 'ไม่พบกลวิธีนี้')); return; }
  const log = await loadLog();
  const p = progress(log, MOVES, TRACK).find((x) => x.id === id);
  const v = await voice();
  const ex = diffWords(m.b1, m.c1);
  const question = nextPractice(id, log, MOVES);
  const sb = await speakBox('กดไมค์แล้วพูดตอบ (หรือพิมพ์สิ่งที่พูด)');
  const msg = h('p', { class: 'error', role: 'alert' });
  const result = h('div');
  const tier = tierPicker(info);
  const check = btn('ตรวจ (AI)', async () => {
    sb.stop();
    const prob = localCheckSpeak(sb.ta.value);
    if (prob) { msg.textContent = prob; return; }
    msg.textContent = '';
    check.disabled = true; check.textContent = 'กำลังตรวจ…';
    try {
      const out = await ai.generate('c1check', { move: m, original: question, answer: sb.ta.value.trim(), spoken: true }, { tier: tier.tier() });
      const c = sanitizeCheck(out, sb.ta.value);
      await put('c1log', { id: uid(), kind: 'transfer', track: TRACK, move: id, prompt: question, answer: sb.ta.value.trim(), ...c, isMock: !!out.isMock, createdAt: new Date().toISOString() });
      fill(result, card('ผลตรวจ',
        h('p', {}, c.ok ? badge('ผ่าน', 'good') : badge('ยังไม่ผ่าน'), ' ', out.isMock && badge('จำลอง ไม่นับ')),
        h('ul', { class: 'list checks' }, h('li', {}, c.applied ? '✓' : '✗', ' ใช้กลวิธีนี้จริง'), h('li', {}, c.natural ? '✓' : '✗', ' เป็นภาษาพูดที่เป็นธรรมชาติ'), h('li', {}, c.meaning ? '✓' : '✗', ' ตอบตรงคำถาม')),
        c.issues.length > 0 && h('ul', {}, c.issues.map((x) => h('li', {}, h('q', { lang: 'en' }, x.span), ` — ${x.why}`))),
        c.thai && h('p', {}, c.thai),
        c.better && h('div', {}, h('p', {}, h('strong', {}, 'พูดแบบนี้ได้: '), h('span', { lang: 'en' }, c.better)), v.listenBtns(c.better)),
        h('div', { class: 'row' }, btn('คำถามถัดไป', () => { cleanups.forEach((f) => f()); cleanups = []; root.replaceChildren(); movePage(root, id, info, top); }, 'primary'))));
      check.remove(); tier.el?.remove();
    } catch (e) { toast(e.message, 7000); check.disabled = false; check.textContent = 'ลองอีกครั้ง'; }
  }, 'primary');
  const past = log.filter((r) => r.kind === 'transfer' && r.move === id).slice(-5).reverse();
  const uses = log.filter((r) => r.kind === 'scan' && !r.isMock).flatMap((r) => r.uses.filter((u) => u.move === id && u.natural).map((u) => ({ ...u, title: r.subTitle, at: r.createdAt }))).slice(-5).reverse();
  add(root, top,
    h('h1', {}, m.th), h('p', { class: 'muted', lang: 'en' }, `${m.en} · ช่วยเกณฑ์ IELTS: ${m.ielts}`),
    card('กลวิธีนี้คืออะไร', h('p', {}, m.what), h('p', {}, h('strong', {}, 'บริบท: '), m.context),
      h('p', { class: 'muted' }, 'B1'), diffLine(ex.a, 'del'), h('p', { class: 'muted' }, 'C1'), diffLine(ex.b, 'ins'), v.listenBtns(m.c1),
      notice('warn', `ระวังใช้เกิน: ${m.overuse}`),
      h('p', {}, 'สถานะ: ', badge(STATUS[p.status].th, STATUS_TONE[p.status]), ` · เห็น ${p.seen} ครั้ง · ฝึกผ่าน ${p.transferOk}/${p.transfers} · ใช้เอง ${p.usedIn} ครั้ง`)),
    card('ฝึกกับคำถามใหม่', h('p', {}, 'พูดตอบคำถามนี้โดยใช้กลวิธีนี้ (ตอบ 2–4 ประโยค พูดจริงออกเสียง ไม่ต้องเขียนก่อน)'),
      h('p', { class: 'en orig', lang: 'en', 'data-prompt': '' }, question), v.listenBtns(question),
      field('คำตอบของคุณครู', sb.el), tier.el, msg, check),
    result,
    uses.length > 0 && card('ที่คุณครูใช้เองแล้ว', h('ul', { class: 'list' }, uses.map((u) => h('li', {}, h('q', { lang: 'en' }, u.quote), h('br'), h('small', { class: 'muted' }, `${u.title || ''} · ${fmtDate(u.at.slice(0, 10))}${u.note ? ` · ${u.note}` : ''}`))))),
    past.length > 0 && card('การฝึกครั้งก่อน', h('ul', { class: 'list' }, past.map((r) => h('li', {}, r.ok ? badge('ผ่าน', 'good') : badge('ยังไม่ผ่าน'), r.isMock ? badge('จำลอง') : '', ' ', h('span', { lang: 'en' }, r.answer))))));
}

/* ================= ตรวจว่าใช้กลวิธีเองแล้วหรือยัง ================= */
async function scan(root, subId, info, top) {
  const [log, subsAll] = await Promise.all([loadLog(), getAll('submissions')]);
  const subs = subsAll.filter(isSpeakingSource).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const lastScan = (id) => log.filter((r) => r.kind === 'scan' && r.subId === id).pop();
  const stage = h('div');
  const run = async (s, b) => {
    b.disabled = true; b.textContent = 'กำลังตรวจ…';
    try {
      const out = await ai.generate('c1scan', { text: s.text, moves: MOVES, spoken: true }, {});
      const c = sanitizeScan(out, s.text, MOVES);
      const row = { id: uid(), kind: 'scan', track: TRACK, subId: s.id, subTitle: subTitle(s), uses: c.uses, isMock: !!out.isMock, createdAt: new Date().toISOString() };
      await put('c1log', row);
      history.replaceState(null, '', `#${BASE}/scan/${s.id}`);
      show(s, row);
    } catch (e) { toast(e.message, 7000); b.disabled = false; b.textContent = 'ลองอีกครั้ง'; }
  };
  const show = (s, row) => {
    const good = row.uses.filter((u) => u.natural); const weak = row.uses.filter((u) => !u.natural);
    fill(stage, card(`ผลตรวจ: ${subTitle(s)}`,
      row.isMock && notice('warn', 'ผลจำลอง ไม่นับในแผนที่'),
      h('p', {}, good.length ? `พบกลวิธีพูดที่ใช้เองอย่างเป็นธรรมชาติ ${good.length} จุด` : 'ยังไม่พบกลวิธีพูดที่ใช้เองอย่างเป็นธรรมชาติใน transcript นี้'),
      good.length > 0 && h('ul', { class: 'list' }, good.map((u) => h('li', { 'data-use': u.move }, moveChip(u.move), ' ', h('q', { lang: 'en' }, u.quote), u.note ? h('br') : '', u.note ? h('small', { class: 'muted' }, u.note) : ''))),
      weak.length > 0 && h('details', {}, h('summary', {}, `ใช้แล้วแต่ยังไม่เป็นธรรมชาติ ${weak.length} จุด (ไม่นับ)`), h('ul', { class: 'list' }, weak.map((u) => h('li', {}, moveChip(u.move), ' ', h('q', { lang: 'en' }, u.quote), u.note ? ` — ${u.note}` : '')))),
      h('p', { class: 'muted' }, 'ตรวจจาก transcript จึงดูได้เฉพาะคำและรูปประโยค ไม่ใช่ความคล่องหรือการออกเสียง · AI อาจพลาดได้'),
      h('div', { class: 'row wrap' }, link('กลับแผนที่', '#' + BASE, 'btn'), link('ตรวจชิ้นอื่น', `#${BASE}/scan`, 'btn'))));
  };
  add(root, top, h('h1', {}, 'ตรวจว่าใช้กลวิธีพูดเองแล้วหรือยัง'), info.isMock && notice('warn', 'โหมดจำลอง: ค้นจากคำเท่านั้น และไม่นับในแผนที่'), stage);
  if (subId) {
    const s = subs.find((x) => x.id === subId);
    if (!s) { fill(stage, h('p', { class: 'empty' }, 'ไม่พบ transcript นี้')); return; }
    const prev = lastScan(s.id);
    if (prev) { show(s, prev); return; }
    const b = btn('ตรวจ (AI)', () => run(s, b), 'primary');
    fill(stage, card(subTitle(s), h('p', { class: 'en', lang: 'en' }, s.text.slice(0, 400), s.text.length > 400 ? '…' : ''), b));
    return;
  }
  fill(stage, card('transcript ของคุณครู',
    h('p', { class: 'muted' }, 'เลือกการพูดครั้งที่พูด "เอง" หลังจากฝึกกลวิธีแล้ว (หนึ่งชิ้นหนึ่งครั้ง ใช้รุ่นประจำวัน)'),
    subs.length ? h('ul', { class: 'list' }, subs.slice(0, 30).map((s) => {
      const prev = lastScan(s.id);
      const b = btn('ตรวจ', () => run(s, b), '', { 'data-scan': s.id });
      return h('li', { class: 'row wrap' }, h('span', {}, h('strong', {}, subTitle(s)), h('br'), h('small', { class: 'muted' }, `${fmtDate(s.createdAt.slice(0, 10))} · ${words(s.text)} คำ`)),
        prev && !prev.isMock ? link(`ตรวจแล้ว: ${prev.uses.filter((u) => u.natural).length} จุด`, `#${BASE}/scan/${s.id}`) : b);
    })) : h('p', { class: 'empty' }, 'ยังไม่มี transcript การพูด')));
}
