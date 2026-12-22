// หน้าจอขั้นย่อยของบทฟังและบทอ่าน (v20): เขียนตามคำบอก · ฟังแล้วพูดตาม · คำศัพท์จากบทอ่าน — ตรวจในเครื่อง ไม่ใช้เครดิต
import { h, card, btn, link, badge, notice, toast, fill, add, uid } from './ui.js';
import { getAll, put, getSetting } from './db.js';
import { loadConfig } from './config.js';
import { logSession } from './sessions.js';
import { createSpeaker, RATE_SLOW } from './tts.js';
import { assignVoices } from './vocab-engine.js';
import { boldIn } from './vocab-ui.js';
import { addCard } from './vault-api.js';
import { sayBox } from './listen.js';
import { stressed, stressLegend } from './stress-ui.js';
import { scoreAttempt } from './drill-engine.js';
import { localTips, tipText } from './pron-engine.js';
import { loadNames } from './names-api.js';
import { pickLines, scoreDictation, properNouns, vocabQuiz } from './step-engine.js';
import { passes } from './path-engine.js';
import { LISTEN_STEPS, READ_STEPS, DICT_LINES, DICT_PASS, DICT_ACC, VOCAB_QS, VOCAB_PASS } from './data/daily.js';
import { READING_ITEMS } from './data/reading.js';

const hrefOf = (base, id, key) => `#${base}/${id}${key === 'quiz' ? '' : '/' + key}`;

/** แถบขั้นของบท (ฟัง 3 ขั้น / อ่าน 2 ขั้น) */
export async function itemStepper(kind, item, current) {
  const steps = kind === 'listen' ? LISTEN_STEPS : READ_STEPS;
  const base = kind === 'listen' ? '/listening' : '/reading';
  const done = passes({ attempts: await getAll('attempts'), c1log: await getAll('c1log'), submissions: [] });
  return h('ol', { class: 'stepper n' + steps.length, 'aria-label': 'ขั้นของบทนี้' }, steps.map((s) => {
    const ok = done.has(`${kind}:${item.id}:${s.key}`);
    return h('li', { 'data-step': s.key, 'data-state': ok ? 'done' : 'open', 'aria-current': s.key === current ? 'step' : null },
      h('a', { class: 'st', href: hrefOf(base, item.id, s.key) }, h('b', {}, ok ? '✓' : String(s.no)), h('small', {}, s.th)));
  }));
}
export const stepHead = (steps, key) => { const s = steps.find((x) => x.key === key); return h('section', { class: 'step-head' }, h('h2', {}, `ขั้นที่ ${s.no} จาก ${steps.length} · ${s.th}`), h('p', {}, 'เกณฑ์ผ่าน: ', s.rule)); };

/** โครงหน้าร่วม: ทำทีละข้อ แล้วบันทึกผลครั้งเดียวตอนจบ */
async function frame(root, { kind, item, step, steps, base, minSkill, build, passAt, unit }) {
  const t0 = Date.now();
  add(root, h('p', {}, link(kind === 'listen' ? '← กลับไปรายการแบบฝึกฟัง' : '← กลับไปรายการบทอ่าน', '#' + base)), h('h1', { lang: 'en' }, item.title));
  const bar = h('div'); add(root, bar, stepHead(steps, step));
  const drawBar = async () => fill(bar, await itemStepper(kind, item, step));
  await drawBar();
  const round = (await getAll('c1log')).filter((r) => r.kind === 'path' && r.itemId === item.id && r.step === step).length;
  const area = h('div'); add(root, area);
  const next = steps[steps.findIndex((s) => s.key === step) + 1];
  const finish = async ({ score, total, misses = [], extra }) => {
    const ok = score >= Math.min(passAt, total);
    await put('c1log', { id: uid(), kind: 'path', skill: kind, itemId: item.id, step, level: item.level, score, total, ok, misses: misses.slice(0, 20), createdAt: new Date().toISOString() });
    await logSession({ minutes: Math.min(30, Math.max(1, (Date.now() - t0) / 60000)), skill: minSkill, module: kind === 'listen' ? 'listening' : 'reading', kind: 'loop', note: `${item.title} · ${steps.find((s) => s.key === step).th}` });
    await drawBar();
    fill(area, card('ผลขั้นนี้', h('p', { class: 'headline', 'data-score': '' }, `${score}/${total} ${unit}`),
      ok ? notice('good', h('strong', {}, 'ผ่านขั้นนี้แล้ว 🎉 '), next ? `ขั้นต่อไปของบทนี้คือ "${next.th}" ` : 'จบบทนี้ครบทุกขั้นแล้ว ', next && link('ทำต่อเลย →', hrefOf(base, item.id, next.key), 'btn'))
        : notice('warn', `ยังไม่ผ่าน ต้องได้ ${passAt} จาก ${total} ${unit} ลองอีกรอบ `, btn('ทำใหม่', () => { build({ area, finish, round: round + 1 }); }, 'primary', { 'data-again': '' })),
      extra, link('กลับหน้าวันนี้', '#/', 'btn')));
  };
  return build({ area, finish, round });
}

/* ───────── ฟังขั้น 2: เขียนตามคำบอก ───────── */
function dictation(item, speaker, ctx) {
  const { area, finish, round } = ctx;
  const lines = pickLines(item, DICT_LINES, round);
  const map = item.speakers ? assignVoices(item.speakers, speaker.voices()) : {};
  let at = 0; let right = 0; const misses = [];
  const ask = () => {
    if (at >= lines.length) { finish({ score: right, total: lines.length, misses, extra: misses.length > 0 && h('p', {}, 'คำที่ฟังไม่ออก: ', h('span', { lang: 'en' }, [...new Set(misses)].join(', '))) }); return; }
    const l = lines[at]; let tries = 0;
    const say = (rate) => (speaker.supported ? speaker.say(l.text, { accent: 'en-GB', ...(map[l.sp] || {}), rate }) : toast('เครื่องนี้ไม่มีเสียงอ่าน'));
    const inp = h('input', { type: 'text', lang: 'en', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', 'data-dict': '', 'aria-label': 'พิมพ์ประโยคที่ได้ยิน', placeholder: 'พิมพ์ประโยคที่ได้ยิน' });
    const out = h('div', { role: 'status', class: 'item-out' });
    const nextBtn = () => { const b = btn(at < lines.length - 1 ? 'ประโยคถัดไป →' : 'ดูผล →', () => { at += 1; ask(); }, 'primary', { 'data-next-item': '' }); setTimeout(() => b.focus?.(), 0); return b; };
    const check = () => {
      if (!inp.value.trim()) { toast('พิมพ์สิ่งที่ได้ยินก่อน ไม่แน่ใจคำไหนเดาได้'); return; }
      tries += 1;
      const r = scoreDictation(l.text, inp.value);
      const ok = r.acc >= DICT_ACC;
      const marks = (hide) => h('p', { class: 'say-line en', lang: 'en' }, r.words.map((w, i) => [i ? ' ' : '', w.ok ? w.t : h('mark', { class: 'gap' }, hide ? '____' : w.t)]));
      if (ok || tries >= 2) {
        inp.readOnly = true; go.disabled = true;
        if (ok) right += 1;
        misses.push(...r.misses);
        fill(out, h('p', {}, ok ? badge('ผ่าน', 'good') : badge('ยังไม่ผ่าน', 'bad'), ` ถูก ${r.right}/${r.total} คำ`), h('p', { class: 'muted' }, 'เฉลย:'), h('p', { class: 'say-line en', lang: 'en' }, stressed(l.text)),
          r.misses.length > 0 && h('p', {}, 'คำที่ไม่ตรง: ', h('strong', { lang: 'en' }, r.misses.join(', '))),
          r.typos.length > 0 && h('p', { class: 'muted' }, 'ฟังออกแต่สะกดพลาด: ', h('span', { lang: 'en' }, r.typos.join(' · '))), nextBtn());
      } else {
        fill(out, h('p', {}, badge('เกือบแล้ว', 'warn'), ` ถูก ${r.right}/${r.total} คำ ฟังซ้ำแล้วเติมช่องว่าง (เหลืออีก 1 ครั้ง)`), marks(true));
        inp.focus();
      }
    };
    const go = btn('ตรวจ', check, 'primary', { 'data-check': '' });
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); check(); } });
    fill(area, card(`ประโยคที่ ${at + 1} จาก ${lines.length}`,
      h('div', { class: 'row' }, btn('▶ ฟัง', () => say(1), 'primary', { 'data-listen': '' }), btn('🐢 ฟังช้า', () => say(RATE_SLOW + 0.1))),
      h('p', { class: 'muted' }, 'ฟังกี่ครั้งก็ได้ แล้วพิมพ์ทุกคำที่ได้ยิน ไม่ต้องสนตัวพิมพ์ใหญ่และเครื่องหมาย ชื่อคนหรือสถานที่ไม่นับผิด'),
      h('div', { class: 'row' }, inp, go), out));
    inp.focus();
  };
  if (!lines.length) { fill(area, notice('warn', 'บทนี้ไม่มีประโยคที่เหมาะกับการเขียนตามคำบอก')); return; }
  ask();
}

/* ───────── ฟังขั้น 3: พูดตาม ───────── */
function shadow(item, speaker, ctx, { cfg, names, onBox }) {
  const { area, finish, round } = ctx;
  const lines = pickLines(item, DICT_LINES, round + 1);
  const map = item.speakers ? assignVoices(item.speakers, speaker.voices()) : {};
  let at = 0; let right = 0; const misses = [];
  const ask = () => {
    if (at >= lines.length) { finish({ score: right, total: lines.length, misses, extra: misses.length > 0 && h('p', {}, 'คำที่เครื่องฟังไม่ออก: ', h('span', { lang: 'en' }, [...new Set(misses)].join(', '))) }); return; }
    const l = lines[at]; let tries = 0; let done = false;
    const say = (rate) => (speaker.supported ? speaker.say(l.text, { accent: 'en-GB', ...(map[l.sp] || {}), rate }) : toast('เครื่องนี้ไม่มีเสียงอ่าน'));
    const out = h('div', { role: 'status', class: 'item-out' });
    const nextBtn = () => btn(at < lines.length - 1 ? 'ประโยคถัดไป →' : 'ดูผล →', () => { box.stop(); at += 1; ask(); }, 'primary', { 'data-next-item': '' });
    const box = sayBox({ lang: cfg.speechLang || 'en-GB', label: '🎙️ พูดตาม', beforeListen: () => speaker.stop(), onText: (text) => {
      tries += 1;
      const sc = scoreAttempt(l.text, text, { names: [...names, ...properNouns(l.text)] });
      const ok = sc.errors <= Math.max(1, Math.floor(sc.total * 0.2));
      const bad = [...sc.pairs.map((p) => p.target), ...sc.missed];
      if (ok && !done) { done = true; right += 1; }
      if (!ok && tries === 3) misses.push(...bad);
      const tip = bad.map((w) => ({ w, t: localTips(w).find((t) => t.id !== 'stress') })).find((x) => x.t);
      fill(out, h('p', {}, ok ? badge('ผ่าน', 'good') : badge('ลองอีกครั้ง', 'warn'), ' ระบบได้ยิน: ', h('span', { lang: 'en' }, text)),
        bad.length > 0 && h('p', {}, 'คำที่ไม่ตรง: ', bad.slice(0, 5).map((w, i) => [i ? ', ' : '', h('strong', {}, stressed(w))])),
        tip && h('p', { class: 'muted' }, h('strong', { lang: 'en' }, tip.w), ` · ${tipText(tip.t).label}: ${tipText(tip.t).how}`),
        (ok || tries >= 3) && nextBtn());
    } });
    onBox(box);
    fill(area, card(`ประโยคที่ ${at + 1} จาก ${lines.length}`, stressLegend(), h('p', { class: 'say-line' }, stressed(l.text, { class: 'en' })),
      h('div', { class: 'row' }, btn('▶ ฟัง', () => say(1), '', { 'data-listen': '' }), btn('🐢 ฟังช้า', () => say(RATE_SLOW))),
      h('p', { class: 'muted' }, 'ฟัง 2 ครั้ง แล้วพูดตามให้จังหวะและการเน้นเหมือนต้นแบบ'), box.el, out));
  };
  if (!lines.length) { fill(area, notice('warn', 'บทนี้ไม่มีประโยคที่เหมาะกับการพูดตาม')); return; }
  ask();
}

export async function renderListenStep(root, item, step) {
  const speaker = createSpeaker(); const [cfg, names] = await Promise.all([loadConfig(), loadNames()]);
  let box = null;
  await frame(root, { kind: 'listen', item, step, steps: LISTEN_STEPS, base: '/listening', minSkill: 'listening', passAt: DICT_PASS, unit: 'ประโยค',
    build: (ctx) => (step === 'dictation' ? dictation(item, speaker, ctx) : shadow(item, speaker, ctx, { cfg, names, onBox: (b) => { box = b; } })) });
  return () => { box?.stop(); speaker.stop(); };
}

/* ───────── อ่านขั้น 2: คำศัพท์ ───────── */
export async function renderReadStep(root, item) {
  const speaker = createSpeaker(); const accent = await getSetting('pronAccent', 'en-GB');
  const say = (t) => (speaker.supported ? speaker.say(t, { accent }) : toast('เครื่องนี้ไม่มีเสียงอ่าน'));
  await frame(root, { kind: 'read', item, step: 'vocab', steps: READ_STEPS, base: '/reading', minSkill: 'reading', passAt: VOCAB_PASS, unit: 'คำ (ถูกตั้งแต่ครั้งแรก)', build: ({ area, finish }) => {
    const all = vocabQuiz(item, READING_ITEMS, VOCAB_QS); const queue = [...all]; const missed = new Map(); let right = 0;
    const ask = () => {
      const q = queue[0];
      if (!q) {
        const list = [...missed.values()];
        const send = btn(`ส่งคำที่พลาดเข้าคลัง (${list.length})`, async () => { send.disabled = true; for (const v of list) await addCard({ chunk: v.w, cue: v.th, example: v.sentence, level: v.lv, source: `reading:${item.id}` }); send.textContent = 'ส่งแล้ว'; }, 'small');
        finish({ score: right, total: all.length, misses: list.map((v) => v.w), extra: list.length > 0 && h('div', {}, h('ul', { class: 'list' }, list.map((v) => h('li', {}, h('strong', {}, stressed(v.w)), ' ', badge(v.lv), ' — ', v.th))), send) });
        return;
      }
      const out = h('div', { role: 'status', class: 'item-out' });
      const bs = q.options.map((o, i) => h('button', { type: 'button', class: 'opt4', lang: q.type === 'cloze' ? 'en' : null, 'data-opt': String(i), onclick: () => pick(i) }, o));
      const pick = (i) => {
        const ok = i === q.answer; const again = missed.has(q.v.w);
        bs.forEach((b, k) => { b.disabled = true; if (k === q.answer) b.classList.add('ok'); else if (k === i) b.classList.add('no'); });
        queue.shift();
        if (ok) { if (!again) right += 1; } else { missed.set(q.v.w, q.v); const right4 = q.options[q.answer]; const options = [...q.options].sort(() => Math.random() - 0.5); queue.push({ ...q, options, answer: options.indexOf(right4) }); }
        fill(out, h('p', {}, ok ? badge('ถูก', 'good') : badge('ยังไม่ใช่', 'bad'), ' ', h('strong', {}, stressed(q.v.w)), ` (${q.v.pos}) — ${q.v.th} `, btn('🔊', () => say(q.v.w), 'small', { 'aria-label': `ฟัง ${q.v.w}` }), ok ? '' : ' · จะถามคำนี้อีกครั้ง'),
          q.type === 'cloze' && h('p', { class: 'en' }, boldIn(q.v.sentence, q.v.w)), btn('ต่อไป →', ask, 'primary', { 'data-next-item': '' }));
      };
      const blank = () => { const b = boldIn(q.v.sentence, q.v.w); const s = b.querySelector('strong'); if (s) s.textContent = '______'; return b; };
      fill(area, card(q.type === 'cloze' ? 'เติมคำในช่องว่าง' : 'คำที่เน้นแปลว่าอะไรในประโยคนี้', h('p', { class: 'muted' }, `ถูกตั้งแต่ครั้งแรก ${right}/${all.length} · เหลือ ${queue.length} ข้อ`),
        h('p', { class: 'say-line en' }, q.type === 'cloze' ? blank() : boldIn(q.v.sentence, q.v.w)), q.type === 'cloze' && h('p', { class: 'muted' }, 'ตัวเลือกเป็นรูปพื้นฐานของคำ'),
        h('div', { class: 'opts4', role: 'group', 'aria-label': 'ตัวเลือก' }, bs), out));
    };
    ask();
  } });
  return () => speaker.stop();
}
