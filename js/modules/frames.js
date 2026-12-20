// Frame Lab: จำ "โครงประโยค" (มีช่อง ___) แล้วเติมช่องด้วยคำของตัวเองในสถานการณ์ของครู ไม่ท่องประโยคเต็ม
// ตัวตรวจในเครื่องตรวจได้เฉพาะโครงสร้าง (ใช้โครงจริงไหม ช่องถูกเติมไหม ลอกตัวอย่างไหม ใช้โครงเดิมซ้ำไหม)
// ความถูกต้องของคำที่เติมให้ AI ตรวจแยกต่างหาก (ไม่บังคับ) — ทั้งสองอย่างเป็นตัวช่วยฝึก ไม่ใช่คะแนนสอบ
import { h, card, btn, notice, toast, uid, fill, badge, select, confirmDialog } from '../ui.js';
import { loadConfig } from '../config.js';
import { getAll, put, del, getSetting, setSetting } from '../db.js';
import { todayISO, fmtDate } from '../dates.js';
import { logSession } from '../sessions.js';
import { ai } from '../ai/index.js';
import { addDrills } from '../drill-api.js';
import { FUNCTIONS, SCENARIOS, fnById, frameById, framesOf } from '../data/frames.js';
import {
  analyse, planRound, overuse, fillerHistory, frameStats, frameStatus, FRAME_STATUS_TH, labStats, verifyFrameCheck, ROUND_SIZE, RECALL_NEED,
} from '../frames-engine.js';

export const title = 'Frame Lab';

const MIN_WORDS = 4;

/** แสดงโครงโดยทำให้ช่อง ___ เด่น */
const frameNode = (f) => h('span', { lang: 'en', class: 'en frame-text' },
  ...f.text.split('___').flatMap((part, i, arr) => (i < arr.length - 1 ? [part, h('span', { class: 'slot-mark', 'aria-label': 'ช่องให้เติม' }, '___')] : [part])));

const warnLines = (warnings) => warnings.map((w) => {
  if (w.kind === 'frame') {
    const f = frameById(w.frameId); const fn = fnById(w.fn);
    const others = framesOf(w.fn).filter((x) => x.id !== w.frameId);
    return h('li', {}, `หน้าที่ “${fn.th}”: เลือกโครง `, frameNode(f), ` ถึง ${w.count} จาก ${w.of} ครั้งล่าสุด — สลับไปลองโครงอื่นของหน้าที่เดียวกัน: `, others.map((o, i) => [i ? ' / ' : '', frameNode(o)]));
  }
  return h('li', {}, 'เติมช่องด้วย “', h('span', { lang: 'en', class: 'en' }, w.text), `” ซ้ำ ${w.count} ครั้งแล้ว — ลองเปลี่ยนเนื้อหา หรือหาคำ/สำนวนอื่นมาเติม`);
});

export async function render(root) {
  const cfg = await loadConfig();
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const synth = window.speechSynthesis;
  let log = await getAll('framelog');
  let mode = (await getSetting('framesMode', SR ? 'speak' : 'type')) === 'type' || !SR ? 'type' : 'speak';
  let hiddenMode = (await getSetting('framesLevel', 'visible')) === 'hidden';
  let session = null;
  let active = null;
  let alive = true;

  const home = h('div', { id: 'fr-home-view' });
  const stage = h('div', { id: 'fr-stage', hidden: true });
  root.append(home, stage);

  const stopAll = () => { try { active?.stop(); } catch { /* ignore */ } active = null; try { synth?.cancel(); } catch { /* ignore */ } };
  const say = (text) => {
    if (!synth) { toast('เบราว์เซอร์นี้ไม่มีเสียงสังเคราะห์'); return; }
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = cfg.speechLang || 'en-GB';
    synth.speak(u);
  };

  /* ───────── หน้าหลัก ───────── */
  function drawHome() {
    stopAll();
    home.hidden = false; stage.hidden = true;
    const st = labStats(log);
    const fs = frameStats(log);
    const warns = overuse(log);

    const modeType = h('input', { type: 'radio', name: 'fr-mode', checked: mode === 'type' });
    const modeSpeak = h('input', { type: 'radio', name: 'fr-mode', checked: mode === 'speak', disabled: !SR });
    modeType.addEventListener('change', async () => { mode = 'type'; try { await setSetting('framesMode', 'type'); } catch { /* ignore */ } });
    modeSpeak.addEventListener('change', async () => { mode = 'speak'; try { await setSetting('framesMode', 'speak'); } catch { /* ignore */ } });
    const lvVisible = h('input', { type: 'radio', name: 'fr-level', checked: !hiddenMode });
    const lvHidden = h('input', { type: 'radio', name: 'fr-level', checked: hiddenMode });
    lvVisible.addEventListener('change', async () => { hiddenMode = false; try { await setSetting('framesLevel', 'visible'); } catch { /* ignore */ } });
    lvHidden.addEventListener('change', async () => { hiddenMode = true; try { await setSetting('framesLevel', 'hidden'); } catch { /* ignore */ } });
    const scSel = select([['', 'สุ่ม (เลี่ยง 3 เรื่องที่เพิ่งฝึก)'], ...SCENARIOS.map((s) => [s.id, `${s.th} · ${s.level}`])], '', { id: 'fr-scenario' });

    const recent = [...log].sort((a, b) => (a.at < b.at ? 1 : -1)).slice(0, 8);

    fill(home,
      h('h1', {}, 'Frame Lab: จำโครง เติมช่องเอง'),
      notice('', h('strong', {}, 'วิธีทำงาน: '), 'จำ "โครงประโยค" ที่มีช่อง ___ (เช่น ', h('span', { lang: 'en', class: 'en' }, 'The main reason for ___ is that ___'), ') แล้วเติมช่องด้วยคำของคุณครูเองให้เข้ากับสถานการณ์ใหม่ทุกครั้ง ไม่ท่องประโยคเต็ม ',
        `แต่ละรอบมี 1 สถานการณ์ ${ROUND_SIZE} หน้าที่ภาษา (อธิบายสาเหตุ ปฏิเสธนุ่มนวล ฯลฯ) แต่ละหน้าที่มี 3 โครงให้สลับใช้ แอปจะเตือนถ้าใช้โครงเดิมหรือเติมคำเดิมซ้ำ`),
      notice('warn', 'ตัวตรวจในเครื่องตรวจได้เฉพาะโครงสร้าง: ใช้โครงจริงไหม เติมช่องไหม ลอกตัวอย่างไหม ใช้ซ้ำไหม ส่วน "คำที่เติมถูกและเป็นธรรมชาติไหม" ตัดสินด้วยโค้ดไม่ได้ ต้องกด "ตรวจเนื้อหาด้วย AI" หรือให้ครูภาษาอังกฤษอีกคนดู ',
        'โครงและสถานการณ์ในหน้านี้ผมเขียนขึ้นเองจากหน้าที่ภาษาทั่วไป ไม่ได้มาจากข้อสอบจริง (ยังไม่ทราบชื่อข้อสอบของต้นสังกัด) จึงเป็นการฝึกพื้นฐานการพูด/เขียนโต้ตอบ ไม่ใช่การเดาข้อสอบ'),
      warns.length > 0 && notice('bad', h('strong', {}, 'ระวังนิสัยซ้ำ: '), h('ul', { id: 'fr-warns' }, warnLines(warns))),
      card('เริ่มรอบใหม่',
        st.attempts > 0 && h('dl', { class: 'tiles' },
          h('div', { class: 'tile' }, h('dt', {}, 'โครงที่จำได้แล้ว'), h('dd', {}, `${st.learned}/${st.total}`)),
          h('div', { class: 'tile' }, h('dt', {}, 'เคยใช้แต่ยังไม่แม่น'), h('dd', {}, String(st.seen))),
          h('div', { class: 'tile' }, h('dt', {}, 'รอบที่ฝึกแล้ว'), h('dd', {}, String(st.rounds))),
          h('div', { class: 'tile' }, h('dt', {}, `ผ่าน ${st.recentN} ครั้งล่าสุด`), h('dd', {}, st.recentN ? `${st.recentOk}/${st.recentN}` : '—'))),
        h('fieldset', { class: 'row' }, h('legend', {}, 'ตอบด้วย'),
          h('label', { class: 'opt' }, modeType, h('span', {}, '⌨️ พิมพ์')),
          h('label', { class: 'opt' }, modeSpeak, h('span', {}, SR ? '🎙 พูด (ระบบถอดเสียง แก้คำที่ระบบฟังผิดได้ก่อนตรวจ)' : '🎙 พูด (เบราว์เซอร์นี้ไม่รองรับ)'))),
        h('fieldset', { class: 'row' }, h('legend', {}, 'ระดับความยาก'),
          h('label', { class: 'opt' }, lvVisible, h('span', {}, 'เห็นโครง 3 แบบของหน้าที่นั้น (เริ่มต้น)')),
          h('label', { class: 'opt' }, lvHidden, h('span', {}, `จำโครงเอง: ซ่อนโครง เห็นแค่ชื่อหน้าที่ (ใช้โครงถูกแบบซ่อนใน ${RECALL_NEED} รอบต่างกัน = "จำโครงได้แล้ว")`))),
        h('label', { class: 'field', for: 'fr-scenario' }, 'สถานการณ์', scSel),
        h('div', { class: 'row' }, btn('เริ่มรอบนี้', () => startRound(scSel.value || null), 'primary', { id: 'fr-start' }), h('span', { class: 'muted' }, 'ประมาณ 10–15 นาทีต่อรอบ'))),
      card('คลังโครงประโยค (12 หน้าที่ × 3 โครง)',
        h('p', { class: 'muted' }, 'เปิดอ่านก่อนฝึกได้ ในแต่ละโครงมี "จุดที่คนไทยมักพลาดในช่องที่เติม" ตัวอย่างใช้เพื่อดูจังหวะของโครง ห้ามลอกเนื้อหาไปใส่ตอนฝึก (ตัวตรวจจับได้)'),
        FUNCTIONS.map((fn) => {
          const learned = framesOf(fn.id).filter((f) => frameStatus(fs[f.id]) === 'learned').length;
          return h('details', { class: 'fn-bank' },
            h('summary', {}, h('strong', {}, fn.th), ' ', h('span', { class: 'muted', lang: 'en' }, fn.en), ' ', badge(`จำได้ ${learned}/3`, learned === 3 ? 'good' : '')),
            h('ul', { class: 'list' }, framesOf(fn.id).map((f) => {
              const s = frameStatus(fs[f.id]);
              return h('li', {},
                h('div', {}, frameNode(f), ' ', badge(f.level), ' ', badge(FRAME_STATUS_TH[s], s === 'learned' ? 'good' : s === 'seen' ? 'warn' : '')),
                h('ul', { class: 'slot-labels' }, f.slots.map((l, i) => h('li', {}, `ช่อง ${i + 1}: ${l}`))),
                h('p', { class: 'muted' }, '⚠️ ', f.note),
                h('details', {}, h('summary', {}, 'ดูตัวอย่าง'), h('blockquote', { lang: 'en' }, f.example),
                  h('div', { class: 'row' },
                    btn('🔊 ฟัง', () => say(f.example), 'small'),
                    btn('ส่งตัวอย่างไปฝึกพูด/พิมพ์ตามจนผ่าน', async (ev) => {
                      const r = await addDrills([{ text: f.example, cue: `${fn.th}: ${f.text}`, source: { kind: 'frames', id: f.id } }]);
                      ev.target.disabled = true;
                      toast(r.added ? 'ส่งไปฝึกแล้ว' : r.duplicate ? 'มีประโยคนี้ในชุดฝึกอยู่แล้ว' : 'ประโยคสั้นหรือยาวเกินไป');
                    }, 'small'))));
            })));
        })),
      recent.length > 0 && card('ประวัติล่าสุด',
        h('ul', { class: 'list' }, recent.map((r) => h('li', {},
          h('div', {}, r.ok ? '✅ ' : r.frame ? '⚠️ ' : '❌ ', fmtDate(r.day), ' · ', fnById(r.fn)?.th || r.fn, r.frame && frameById(r.frame) ? [' · ', frameNode(frameById(r.frame))] : ' · ไม่พบโครง', r.hidden ? ' · ซ่อนโครง' : ''),
          h('div', { class: 'muted', lang: 'en' }, r.text)))),
        btn('ล้างประวัติ Frame Lab ทั้งหมด', async () => {
          if (!(await confirmDialog('ล้างประวัติ Frame Lab ทั้งหมด? (สถานะ "จำโครงได้แล้ว" จะเริ่มนับใหม่ ประโยคในชุดฝึกพูดจนผ่านไม่ถูกลบ)', 'ล้าง'))) return;
          for (const r of log) await del('framelog', r.id);
          log = [];
          drawHome();
        }, 'small')));
  }

  /* ───────── รอบฝึก ───────── */
  function startRound(scenarioId) {
    const plan = planRound(log, { scenarioId });
    session = { id: uid(), scenario: plan.scenario, prompts: plan.prompts, idx: 0, results: [], mode, hiddenMode, startedAt: Date.now(), attempts: 0, logged: false };
    home.hidden = true; stage.hidden = false;
    showPrompt();
  }

  async function logIt() {
    if (!session || session.logged || session.attempts === 0) return;
    session.logged = true;
    const minutes = Math.max(1, (Date.now() - session.startedAt) / 60000);
    try { await logSession({ minutes, skill: session.mode === 'speak' ? 'speaking' : 'writing', module: 'frames', kind: 'loop', note: `Frame Lab: ${session.scenario.th}` }); } catch { /* ไม่ให้การบันทึกเวลาขัดการฝึก */ }
  }

  const scenarioCard = (sc, extra) => card(`${sc.th}`,
    h('p', { lang: 'en', class: 'en' }, sc.brief),
    h('p', { class: 'muted' }, `ผู้ฟัง: ${sc.audience} · ระดับ ${sc.level}`),
    h('details', {}, h('summary', {}, 'คลังคำชวนคิด (ลองนึกเองก่อนค่อยเปิด)'),
      h('ul', { class: 'chips' }, sc.vocab.map((v) => h('li', {}, h('span', { class: 'chip', lang: 'en' }, v.en), ' ', h('span', { class: 'muted' }, v.th))))),
    extra);

  function showPrompt() {
    stopAll();
    const sc = session.scenario;
    if (session.idx >= session.prompts.length) { showSummary(); return; }
    const p = session.prompts[session.idx];
    const fn = fnById(p.fn);
    let revealed = !session.hiddenMode;
    let revealedAtCheck = false;

    const framesBox = h('div', { id: 'fr-frames' });
    const drawFrames = () => {
      if (!revealed) {
        fill(framesBox, notice('', 'ซ่อนโครงอยู่: ใช้โครงที่จำได้สำหรับหน้าที่นี้ ถ้านึกไม่ออกกด "ดูโครง" (ครั้งนี้จะไม่นับเป็น "จำได้เอง")'),
          btn('👁 ดูโครง', () => { revealed = true; revealedAtCheck = true; drawFrames(); }, 'small', { id: 'fr-reveal' }));
        return;
      }
      fill(framesBox, h('ul', { class: 'list', id: 'fr-frame-list' }, framesOf(p.fn).map((f) => h('li', {},
        frameNode(f), ' ', badge(f.level), p.suggested === f.id && badge('⭐ ลองโครงนี้รอบนี้ (ใช้น้อยที่สุด)', 'good'),
        h('ul', { class: 'slot-labels' }, f.slots.map((l, i) => h('li', {}, `ช่อง ${i + 1}: ${l}`)))))));
    };
    drawFrames();

    const box = h('textarea', { lang: 'en', id: 'fr-text', spellcheck: 'false', autocapitalize: 'off', autocorrect: 'off', style: 'min-height:5.5rem', placeholder: session.mode === 'speak' ? 'ข้อความที่ระบบได้ยินจะมาอยู่ที่นี่ (แก้คำที่ระบบฟังผิดได้)' : 'พิมพ์ 1 ประโยคโดยใช้โครง แล้วเติมช่องด้วยเรื่องของคุณครูเอง', hidden: session.mode === 'speak' });
    const live = h('div', { class: 'muted', lang: 'en', id: 'fr-live' });
    const out = h('div', { 'aria-live': 'polite' });
    const controls = h('div', { class: 'row' });

    function listen() {
      if (!SR) return;
      stopAll();
      const rec = new SR();
      rec.lang = cfg.speechLang || 'en-GB';
      rec.continuous = true; rec.interimResults = true; rec.maxAlternatives = 1;
      let finalText = ''; let interim = ''; let timer = null; let err = ''; let done = false;
      const finishNow = () => {
        if (done) return; done = true; clearTimeout(timer); active = null; if (!alive) return;
        if (err === 'not-allowed' || err === 'service-not-allowed') { toast('เข้าถึงไมโครโฟนหรือระบบถอดเสียงไม่ได้ — อนุญาตไมโครโฟน หรือเปลี่ยนเป็นโหมดพิมพ์', 6000); drawControls(); return; }
        const heard = (finalText + ' ' + interim).trim();
        live.textContent = '';
        if (!heard) { toast('ไม่ได้ยินเสียง ลองอีกครั้ง'); drawControls(); return; }
        box.value = heard; box.hidden = false; drawControls(); box.focus?.();
      };
      rec.onresult = (e) => {
        finalText = ''; interim = '';
        for (let i = 0; i < e.results.length; i++) { if (e.results[i].isFinal) finalText += e.results[i][0].transcript + ' '; else interim += e.results[i][0].transcript; }
        live.textContent = (finalText + interim).trim();
        clearTimeout(timer); timer = setTimeout(() => { try { rec.stop(); } catch { finishNow(); } }, 2200);
      };
      rec.onerror = (e) => { err = e.error || 'error'; };
      rec.onend = finishNow;
      active = { stop: () => { try { rec.abort ? rec.abort() : rec.stop(); } catch { /* ignore */ } done = true; clearTimeout(timer); } };
      try { rec.start(); } catch { toast('เริ่มฟังไม่ได้ ลองกดอีกครั้ง'); active = null; return; }
      live.textContent = '🎙 กำลังฟัง… พูด 1 ประโยค (เงียบสักครู่ระบบจะหยุดเอง)';
      fill(controls, btn('■ หยุด', () => { try { rec.stop(); } catch { finishNow(); } }, 'primary', { id: 'fr-stop' }), btn('ยกเลิก', () => { stopAll(); live.textContent = ''; drawControls(); }, 'small'));
    }

    async function check() {
      stopAll();
      const text = box.value.trim();
      if ((text.match(/\S+/g) || []).length < MIN_WORDS) { toast(`เขียน/พูดให้เป็นประโยคก่อน (อย่างน้อย ${MIN_WORDS} คำ)`); return; }
      const a = analyse(text, { fnId: p.fn, mode: session.mode, scenario: sc });
      const habit = a.primary ? fillerHistory(log, a.primary.slots) : [];
      const hiddenNow = session.hiddenMode && !revealedAtCheck;
      const row = { id: uid(), at: new Date().toISOString(), day: todayISO(), session: session.id, scenario: sc.id, fn: p.fn, suggested: p.suggested, frame: a.primary?.frameId || null, onTarget: a.onTarget, ok: a.ok, hidden: hiddenNow, mode: session.mode, text, slots: a.primary?.slots || [], issues: a.issues.map((i) => i.code), words: a.words };
      try { await put('framelog', row); log = [...log, row]; } catch (e) { toast('บันทึกผลไม่สำเร็จ: ' + e.message, 6000); }
      session.attempts += 1;
      session.results[session.idx] = { i: session.idx, fn: p.fn, text, analysis: a, row };
      showResult(a, habit);
    }

    function showResult(a, habit) {
      const f = a.primary ? frameById(a.primary.frameId) : null;
      const fails = a.issues.filter((i) => i.severity === 'fail');
      const warns = a.issues.filter((i) => i.severity === 'warn');
      const head = !a.primary ? ['bad', `❌ ไม่พบโครงของหน้าที่ “${fn.th}” ในคำตอบ`]
        : !a.onTarget ? ['bad', `↔️ ใช้โครงของหน้าที่อื่น (“${fnById(a.primary.fn).th}”) แต่โจทย์ข้อนี้ต้องการ “${fn.th}”`]
          : fails.length ? ['bad', '⚠️ ใช้โครงแล้ว แต่ช่องที่เติมยังไม่ผ่าน']
            : ['good', '✅ ใช้โครงถูกและเติมช่องครบ'];
      fill(out, h('div', { class: 'notice ' + head[0], id: 'fr-result' },
        h('strong', {}, head[1]),
        f && h('div', {}, 'โครงที่ใช้: ', frameNode(f), ' ', badge(f.level)),
        a.primary && h('ul', { class: 'slot-labels' }, f.slots.map((l, i) => h('li', {}, `ช่อง ${i + 1} (${l}): `, h('span', { lang: 'en', class: 'chip' }, a.primary.slots[i] || '—')))),
        a.primary?.fuzzy && h('div', { class: 'muted', id: 'fr-fuzzy' }, 'ระบบจับโครงแบบประมาณ (ตอนพูดยอมให้ระบบฟังคำในโครงคลาดได้เล็กน้อย): ', a.primary.diffs.map((d) => `ตั้งใจ “${d.target}” ได้ยินเป็น “${d.heard}”`).join(' · '), ' — ถ้าตั้งใจพูดคำอื่น แปลว่ายังจำโครงไม่แม่น'),
        a.issues.length > 0 && h('ul', { id: 'fr-issues' }, a.issues.map((i) => h('li', { class: i.severity }, (i.severity === 'fail' ? '✗ ' : '△ ') + i.th))),
        habit.length > 0 && h('ul', { id: 'fr-habit' }, habit.map((x) => h('li', {}, '🔁 เคยเติมช่องด้วย “', h('span', { lang: 'en', class: 'en' }, x.text), `” มาแล้ว ${x.before} ครั้ง — ลองเรื่องหรือคำอื่น`))),
        a.vocab.length > 0 && h('div', { class: 'muted' }, 'ใช้คำจากคลังคำของสถานการณ์: ', a.vocab.map((v) => h('span', { class: 'chip', lang: 'en' }, v))),
        f && h('div', { class: 'muted' }, '⚠️ จุดที่คนไทยมักพลาดในโครงนี้: ', f.note),
        !a.primary && h('div', { class: 'muted' }, 'ลองใหม่โดยใช้หนึ่งในโครงเหล่านี้ (ดูได้ด้านบน) แล้วเติมช่องด้วยเรื่องของคุณครู'),
        warns.length === 0 && fails.length === 0 && a.primary && h('div', { class: 'muted' }, 'ผ่านด้านโครงสร้างเท่านั้น: ความถูก/ธรรมชาติของคำที่เติม ให้ตรวจด้วย AI ตอนจบรอบ')));
      if (!a.primary && !revealed) { revealed = true; revealedAtCheck = true; drawFrames(); }
      drawControls(a);
    }

    function drawControls(a) {
      const last = session.idx === session.prompts.length - 1;
      const done = a && a.ok;
      fill(controls,
        session.mode === 'speak' && SR && btn(box.hidden ? '🎙 กดแล้วพูด 1 ประโยค' : '🎙 พูดใหม่', listen, box.hidden ? 'primary' : '', { id: 'fr-speak' }),
        !box.hidden && btn('ตรวจโครง', check, done ? '' : 'primary', { id: 'fr-check' }),
        session.mode === 'speak' && !SR && notice('warn', 'เบราว์เซอร์นี้ไม่มีระบบถอดเสียง — เปลี่ยนเป็นโหมดพิมพ์ในหน้าหลัก'),
        done ? btn(last ? 'ดูสรุปรอบนี้' : 'ข้อถัดไป', () => { session.idx += 1; showPrompt(); }, 'primary', { id: 'fr-next' })
          : btn(last ? 'ข้ามและดูสรุป' : 'ข้ามข้อนี้', () => { session.idx += 1; showPrompt(); }, 'small', { id: 'fr-skip' }),
        btn('จบรอบ', () => { session.idx = session.prompts.length; showPrompt(); }, 'small', { id: 'fr-end' }));
    }

    fill(stage,
      scenarioCard(sc, h('p', { class: 'muted' }, `ข้อ ${session.idx + 1} จาก ${session.prompts.length}`)),
      card(`หน้าที่ภาษา: ${fn.th}`,
        h('p', { lang: 'en', class: 'en' }, fn.en),
        h('p', {}, 'ตอบสถานการณ์ข้างบนด้วย ', h('strong', {}, '1 ประโยค'), ` โดยใช้โครงของหน้าที่นี้ ${session.mode === 'speak' ? '(พูดออกเสียง)' : '(พิมพ์)'} แล้วเติมช่องด้วยเรื่องของคุณครูเอง ห้ามคัดลอกตัวอย่าง`),
        framesBox, box, live, controls, out));
    drawControls();
    if (session.mode === 'type') setTimeout(() => { try { box.focus(); } catch { /* ignore */ } }, 0);
  }

  /* ───────── สรุปรอบ ───────── */
  async function showSummary() {
    stopAll();
    await logIt();
    const s = session;
    const answered = s.results.filter(Boolean);
    const warns = overuse(log);
    const aiBox = h('div', { id: 'fr-ai-box' });
    const info = await ai.info();

    const doAi = async (ev) => {
      const items = answered.filter((r) => (r.text || '').trim()).map((r) => ({ i: r.i, fn: fnById(r.fn).en, frame: r.analysis.primary ? frameById(r.analysis.primary.frameId).text : '(learner did not use a listed frame)', text: r.text }));
      if (!items.length) { toast('ยังไม่มีคำตอบให้ตรวจ'); return; }
      ev.target.disabled = true; fill(aiBox, h('p', { class: 'muted', role: 'status' }, 'กำลังตรวจ…'));
      try {
        const res = await ai.generate('framecheck', { scenario: s.scenario.id, brief: s.scenario.brief, audience: s.scenario.audience, items, level: cfg.startLevel, speech: s.mode === 'speak' });
        const v = verifyFrameCheck(res, items);
        fill(aiBox,
          res.isMock && notice('warn', 'โหมดจำลอง: ตรวจได้เพียงกฎตัวอย่างไม่กี่ข้อ ยังไม่ใช่การตรวจจริง ไปที่ ตั้งค่า เพื่อเชื่อมต่อ Claude'),
          v.summary && notice('good', h('strong', {}, 'สรุป: '), v.summary),
          v.dropped > 0 && h('p', { class: 'muted' }, `ตัดออก ${v.dropped} รายการ เพราะอ้างข้อความที่ไม่อยู่ในคำตอบจริง หรือไม่ตรงข้อที่ส่งไป`),
          v.items.length === 0 ? h('p', {}, 'AI ไม่พบอะไรให้รายงาน')
            : h('ol', { class: 'list' }, v.items.map((it) => {
              const r = answered.find((x) => x.i === it.i);
              return h('li', { class: 'fix-item' },
                h('div', { class: 'row' }, h('strong', {}, `ข้อ ${it.i + 1}`), badge(it.ok ? 'เป็นธรรมชาติ' : 'ควรแก้', it.ok ? 'good' : 'warn')),
                h('blockquote', { lang: 'en', class: it.ok ? '' : 'orig' }, r.text),
                it.issues.length > 0 && h('ul', {}, it.issues.map((x) => h('li', {}, x.span && [h('span', { class: 'chip bad', lang: 'en' }, x.span), ' '], x.why))),
                it.fixed && h('div', {}, h('div', { class: 'muted' }, 'แก้ให้ถูก (เปลี่ยนน้อยที่สุด)'), h('blockquote', { lang: 'en' }, it.fixed)),
                it.native && h('div', {}, h('div', { class: 'muted' }, '✨ แบบเจ้าของภาษา (โครงเดิม)'), h('blockquote', { lang: 'en', class: 'native' }, it.native)),
                it.thai && h('div', { class: 'notice' }, h('strong', {}, '🇹🇭 '), it.thai),
                btn('🗣 ส่งประโยคนี้ไปฝึกพูด/พิมพ์ตามจนผ่าน', async (e2) => {
                  const text = it.native || it.fixed || r.text;
                  const d = await addDrills([{ text, original: it.ok ? '' : r.text, thai: it.thai, cue: `${fnById(r.fn).th} — ${s.scenario.th}`, source: { kind: 'frames', id: s.scenario.id } }]);
                  e2.target.disabled = true;
                  toast(d.added ? 'ส่งไปฝึกแล้ว — เปิดหน้า "ฝึกพูดจนผ่าน"' : d.duplicate ? 'มีประโยคนี้ในชุดฝึกอยู่แล้ว' : 'ประโยคสั้นหรือยาวเกินไปสำหรับการฝึก');
                }, 'small', { 'data-act': 'drill' }));
            })));
      } catch (e) { fill(aiBox, notice('bad', e.message)); ev.target.disabled = false; }
    };

    fill(stage, card('สรุปรอบนี้',
      h('p', {}, h('strong', {}, s.scenario.th), ' · ', answered.length ? `ตอบ ${answered.length} จาก ${s.prompts.length} ข้อ` : 'ยังไม่ได้ตอบข้อไหน'),
      h('ol', { class: 'list', id: 'fr-sum' }, s.prompts.map((p, i) => {
        const r = s.results[i]; const fn = fnById(p.fn);
        const f = r?.analysis.primary ? frameById(r.analysis.primary.frameId) : null;
        return h('li', {},
          h('div', {}, h('strong', {}, fn.th), ' ', r ? (r.analysis.ok ? badge('ผ่านโครงสร้าง', 'good') : badge(r.analysis.primary ? 'ต้องแก้' : 'ไม่พบโครง', 'warn')) : badge('ข้าม')),
          f && h('div', {}, frameNode(f)),
          r && h('div', { class: 'muted', lang: 'en' }, r.text));
      })),
      warns.length > 0 && notice('bad', h('strong', {}, 'ระวังนิสัยซ้ำ: '), h('ul', {}, warnLines(warns))),
      answered.length > 0 && h('div', {},
        h('p', { class: 'muted' }, 'ขั้นต่อไป (ไม่บังคับ): ให้ AI ตรวจว่าคำที่เติมในช่องถูกและเป็นธรรมชาติไหม เรียก AI 1 ครั้งต่อรอบ ข้อความถูกส่งไปที่ Anthropic ตามที่ตั้งค่า'),
        info.isMock && notice('warn', 'ตอนนี้ใช้โหมดจำลอง ', h('a', { href: '#/settings' }, 'ไปตั้งค่า AI จริง')),
        btn('🪄 ตรวจเนื้อหาในช่องด้วย AI', doAi, 'primary', { id: 'fr-ai' }), aiBox),
      h('div', { class: 'row' },
        btn('รอบใหม่', () => startRound(null), 'primary', { id: 'fr-again' }),
        btn('กลับหน้าหลัก', () => { session = null; drawHome(); }, '', { id: 'fr-home' }),
        h('a', { href: '#/drill', class: 'btn small' }, 'ไปหน้าฝึกพูดจนผ่าน'))));
    stage.hidden = false; home.hidden = true;
  }

  drawHome();
  return () => { alive = false; stopAll(); logIt(); };
}
