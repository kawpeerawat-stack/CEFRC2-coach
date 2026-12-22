// ฝึกพูด/พิมพ์ตามจนผ่าน: ประโยคที่ AI แก้ให้ถูกแล้ว ต้องพูดหรือพิมพ์ตามจากความจำให้ถูกติดกัน 3 ครั้ง
// แล้วค่อยทบทวนที่ 1/3/7/14/30 วัน — ตรวจด้วยระบบถอดเสียงของเบราว์เซอร์ (เป็นตัวชี้ ไม่ใช่คะแนนการออกเสียงจริง)
import { h, card, btn, notice, toast, fill, badge, confirmDialog } from '../ui.js';
import { loadConfig } from '../config.js';
import { getSetting, setSetting } from '../db.js';
import { todayISO, fmtDate } from '../dates.js';
import { logSession } from '../sessions.js';
import { allDrills, saveDrill, removeDrill, addDrills } from '../drill-api.js';
import { scoreAttempt, isNoisy, missesOf, applyAttempt, drillStats, topConfusions, statusOf, STATUS_TH, NEED_STREAK, INTERVALS, firstWords, isDue, tokenize, nameCandidates, nameWords } from '../drill-engine.js';
import { loadNames, addNames, removeName } from '../names-api.js';
import { stressed, stressLegend } from '../stress-ui.js';

export const title = 'ฝึกพูดจนผ่าน';

const SESSION_SIZE = 10;
const SILENCE_MS = 2200;      // เงียบนานเท่านี้หลังเริ่มพูด = ถือว่าพูดจบ
const needOf = (d) => (d.stage === 0 ? NEED_STREAK : 1);

export async function render(root, params = {}) {
  const cfg = await loadConfig();
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const synth = window.speechSynthesis;
  let drills = await allDrills();
  const accent = await getSetting('pronAccent', 'en-GB');
  let names = await loadNames();   // ชื่อเฉพาะไทยที่คุณครูเพิ่มเอง (จังหวัด ฯลฯ มีในแอปแล้ว)
  let mode = (await getSetting('drillMode', SR ? 'speak' : 'type')) === 'type' || !SR ? 'type' : 'speak';
  let session = null;
  let active = null;          // { stop() } การฟังที่กำลังทำอยู่
  let alive = true;

  const home = h('div');
  const stage = h('div', { hidden: true });
  root.append(home, stage);

  const byId = (id) => drills.find((d) => d.id === id);
  const replace = (nd) => { drills = drills.map((d) => (d.id === nd.id ? nd : d)); };
  const stopAll = () => { try { active?.stop(); } catch { /* ignore */ } active = null; try { synth?.cancel(); } catch { /* ignore */ } };
  const say = (text, rate = 1) => {
    if (!synth) { toast('เบราว์เซอร์นี้ไม่มีเสียงสังเคราะห์ — ใช้โหมดพิมพ์ตามได้'); return; }
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = cfg.speechLang || 'en-GB'; u.rate = rate;
    synth.speak(u);
  };

  /* ───────────── หน้าหลัก ───────────── */
  function drawHome() {
    stopAll();
    home.hidden = false; stage.hidden = true;
    const today = todayISO();
    const st = drillStats(drills, today, names);
    const due = drills.filter((d) => isDue(d, today)).sort((a, b) => a.stage - b.stage || a.due.localeCompare(b.due));
    const conf = topConfusions(drills, 8, names);

    const modeSpeak = h('input', { type: 'radio', name: 'dr-mode', checked: mode === 'speak', disabled: !SR });
    const modeType = h('input', { type: 'radio', name: 'dr-mode', checked: mode === 'type' });
    const setMode = async (m) => { mode = m; try { await setSetting('drillMode', m); } catch { /* ignore */ } };
    modeSpeak.addEventListener('change', () => setMode('speak'));
    modeType.addEventListener('change', () => setMode('type'));

    const lines = h('textarea', { lang: 'en', spellcheck: 'false', style: 'min-height:6rem', placeholder: 'พิมพ์ประโยคที่ถูกต้องที่อยากฝึก (หนึ่งประโยคต่อหนึ่งบรรทัด)' });

    const nameBox = h('input', { type: 'text', lang: 'en', id: 'dr-name', autocomplete: 'off', spellcheck: 'false', placeholder: 'เช่น Somsri, Ban Nong Waeng', 'aria-label': 'ชื่อเฉพาะไทยที่จะเพิ่ม' });
    const nameCard = card('ชื่อเฉพาะไทย (ไม่หักคะแนน)',
      h('p', { class: 'muted' }, 'ชื่อไทยออกเสียงแบบไทยได้เลย ระบบจะไม่นับว่าผิดแม้เครื่องถอดเป็นคำอื่น แอปรู้จักชื่อจังหวัด เทศกาล และชื่อโรงเรียนหลายแบบอยู่แล้ว เพิ่มชื่อคน/โรงเรียน/หมู่บ้านอื่นได้ที่นี่ (คั่นด้วยจุลภาค) ในประโยคฝึกต้องเขียนขึ้นต้นด้วยตัวพิมพ์ใหญ่'),
      h('div', { class: 'row' }, nameBox, btn('เพิ่มชื่อ', async () => {
        const n0 = names.length;
        names = await addNames(nameBox.value.split(/[,\n]/));
        toast(names.length > n0 ? `เพิ่ม ${names.length - n0} ชื่อ` : 'ไม่มีชื่อใหม่ให้เพิ่ม');
        drawHome();
      }, 'small', { id: 'dr-name-add' })),
      names.length > 0 && h('ul', { class: 'chips', id: 'dr-names' }, names.map((n) => h('li', {}, h('span', { class: 'chip', lang: 'en' }, n), ' ',
        btn('ลบ', async () => { names = await removeName(n); drawHome(); }, 'small', { 'aria-label': `ลบชื่อ ${n}` })))));

    fill(home,
      h('h1', {}, 'ฝึกพูด/พิมพ์ตามจนผ่าน'),
      notice('', h('strong', {}, 'วิธีทำงาน: '), 'เอาประโยคที่ถูกและเป็นธรรมชาติ (จาก ',
        h('a', { href: '#/fixer' }, 'ประโยคของฉัน'), ' หรือหน้าผลการพูด) มาฝึกพูดหรือพิมพ์ตาม ครั้งแรกดูประโยคได้ ครั้งที่ 2–3 ประโยคจะถูกซ่อน ต้องพูดจากความจำ ',
        `ถูกติดกัน ${NEED_STREAK} ครั้งถึงจะผ่าน แล้วระบบจะนัดทบทวนใน ${INTERVALS.slice(1).join('/')} วัน ถ้าพลาดตอนทบทวนจะกลับไปเรียนใหม่`),
      notice('warn', 'โหมดพูดตรวจด้วยระบบถอดเสียงของเบราว์เซอร์ ไม่ใช่ครูออกเสียง: ถ้าระบบฟังเป็นอีกคำ แปลว่าเสียงยังไม่ชัดพอสำหรับเครื่อง (มักตรงกับจุดที่คนฟังสับสนได้ด้วย) แต่ไม่ใช่การรับประกัน และเครื่องอาจเดาคำให้ถูกเองจนมองไม่เห็นข้อผิด จึงควรฟังเสียงตัวอย่างเทียบเสมอ'),
      drills.length === 0
        ? card('ยังไม่มีประโยคฝึก', h('p', {}, 'เริ่มได้สองทาง: (1) พูดในโมดูล ', h('a', { href: '#/speaking' }, 'พูด'), ' แล้วกด "🪄 หยิบประโยคจากงานนี้" เพื่อให้ AI แก้เป็นประโยคพูดที่ถูก แล้วกดส่งมาฝึก (2) พิมพ์ประโยคที่ถูกเองด้านล่าง'))
        : card('ภาพรวม',
          h('dl', { class: 'tiles' },
            h('div', { class: 'tile' }, h('dt', {}, 'ถึงกำหนดวันนี้'), h('dd', {}, String(st.due))),
            h('div', { class: 'tile' }, h('dt', {}, 'กำลังเรียน'), h('dd', {}, String(st.learning))),
            h('div', { class: 'tile' }, h('dt', {}, 'ผ่านแล้ว'), h('dd', {}, String(st.passed))),
            h('div', { class: 'tile' }, h('dt', {}, 'ทั้งหมด'), h('dd', {}, String(st.total)))),
          h('fieldset', { class: 'row' }, h('legend', {}, 'วิธีฝึก'),
            h('label', { class: 'opt' }, modeSpeak, h('span', {}, SR ? '🎙 พูด (ระบบถอดเสียง)' : '🎙 พูด (เบราว์เซอร์นี้ไม่รองรับ)')),
            h('label', { class: 'opt' }, modeType, h('span', {}, '⌨️ พิมพ์ตามจากความจำ (ฝึกเขียนด้วย)'))),
          h('div', { class: 'row' },
            btn(due.length ? `เริ่มฝึก (ถึงกำหนด ${due.length} ประโยค)` : 'วันนี้ไม่มีประโยคถึงกำหนด', () => start(due.slice(0, SESSION_SIZE).map((d) => d.id)), 'primary', { disabled: !due.length, id: 'dr-start' }),
            h('span', { class: 'muted' }, `รอบละไม่เกิน ${SESSION_SIZE} ประโยค`))),
      (st.topMisses.length > 0 || conf.length > 0) && card('คำที่พลาดบ่อย',
        conf.length > 0 && h('div', {}, h('div', { class: 'muted' }, 'คำที่ตั้งใจพูด → ระบบฟังเป็น (จำนวนครั้ง)'),
          h('ul', { class: 'chips' }, conf.map((c) => h('li', {}, h('span', { class: 'chip bad', lang: 'en' }, `${c.target} → ${c.heard}`), ` ×${c.count}`)))),
        st.topMisses.length > 0 && h('div', {}, h('div', { class: 'muted' }, 'คำเป้าหมายที่พลาด'),
          h('ul', { class: 'chips' }, st.topMisses.map((m) => h('li', {}, h('span', { class: 'chip', lang: 'en' }, m.word), ` ×${m.count}`))))),
      card('เพิ่มประโยคเอง',
        h('p', { class: 'muted' }, `ใส่ประโยคที่ถูกต้องแล้ว (3–40 คำ) ระบบข้ามประโยคที่ซ้ำให้อัตโนมัติ`),
        lines,
        btn('เพิ่มเข้าชุดฝึก', async (ev) => {
          const items = lines.value.split('\n').map((x) => x.trim()).filter(Boolean).map((text) => ({ text, source: { kind: 'manual', id: '' } }));
          if (!items.length) { toast('ยังไม่ได้พิมพ์ประโยค'); return; }
          ev.target.disabled = true;
          const r = await addDrills(items);
          drills = await allDrills();
          toast(`เพิ่ม ${r.added} · ซ้ำ ${r.duplicate} · ข้าม ${r.rejected} (สั้นหรือยาวเกินไป)`);
          drawHome();
        }, 'small')),
      nameCard,
      drills.length > 0 && card(`ประโยคทั้งหมด (${drills.length})`,
        h('ul', { class: 'list' }, [...drills].sort((a, b) => a.due.localeCompare(b.due)).map((d) => {
          const s = statusOf(d);
          return h('li', {},
            h('details', {},
              h('summary', {}, h('span', { lang: 'en', class: 'en' }, d.text), ' ', badge(STATUS_TH[s], s === 'passed' ? 'good' : s === 'learning' ? 'warn' : '')),
              h('p', { class: 'muted' }, `ถึงกำหนด ${fmtDate(d.due)} · ฝึก ${d.tries} ครั้ง ผ่าน ${d.passes} · ติดกัน ${d.streak}/${needOf(d)}`),
              d.original && h('p', { class: 'muted' }, 'เดิมพูดว่า: ', h('span', { lang: 'en' }, d.original)),
              d.thai && h('p', {}, d.thai),
              (d.watch || []).length > 0 && h('ul', {}, d.watch.map((w) => h('li', {}, h('strong', { lang: 'en' }, w.word), w.tip ? ' — ' + w.tip : ''))),
              h('div', { class: 'row' },
                btn('ฝึกประโยคนี้เลย', () => start([d.id]), 'small'),
                btn('ลบ', async () => { if (await confirmDialog('ลบประโยคนี้ออกจากชุดฝึก?', 'ลบ')) { await removeDrill(d.id); drills = await allDrills(); drawHome(); } }, 'small'))));
        }))));
  }

  /* ───────────── รอบฝึก ───────────── */
  function start(ids) {
    if (!ids.length) return;
    session = { queue: [...ids], total: ids.length, startedAt: Date.now(), attempts: 0, passes: 0, graduated: 0, logged: false, mode };
    home.hidden = true; stage.hidden = false;
    next();
  }

  function next() {
    stopAll();
    if (!session) return;
    let d;
    while (session.queue.length && !(d = byId(session.queue[0]))) session.queue.shift();
    if (!d) { finish(); return; }
    practice(d);
  }

  async function logIt() {
    if (!session || session.logged || session.attempts === 0) return;
    session.logged = true;
    const minutes = Math.max(1, (Date.now() - session.startedAt) / 60000);
    try { await logSession({ minutes, skill: session.mode === 'type' ? 'writing' : 'speaking', module: 'drill', kind: 'loop', note: `ฝึกประโยคจนผ่าน ${session.passes}/${session.attempts} ครั้งที่ผ่าน` }); } catch { /* ไม่ให้การบันทึกเวลาขัดการฝึก */ }
  }

  async function finish() {
    stopAll();
    await logIt();
    const s = session; session = null;
    const st = drillStats(drills, todayISO(), names);
    fill(stage, card('จบรอบนี้',
      s && s.attempts > 0
        ? h('p', {}, `ฝึก ${s.attempts} ครั้ง ผ่าน ${s.passes} ครั้ง · ประโยคที่ผ่านขั้นในรอบนี้ ${s.graduated} ประโยค`)
        : h('p', {}, 'ยังไม่ได้ฝึกครั้งไหนในรอบนี้'),
      h('p', { class: 'muted' }, `ตอนนี้: กำลังเรียน ${st.learning} · ผ่านแล้ว ${st.passed} · ถึงกำหนด ${st.due}`),
      h('div', { class: 'row' }, btn('กลับหน้าหลัก', () => drawHome(), 'primary', { id: 'dr-back' }))));
    stage.hidden = false; home.hidden = true;
  }

  function dots(d) {
    const need = needOf(d);
    return h('span', { class: 'dots', role: 'img', 'aria-label': `ผ่านติดกัน ${d.streak} จาก ${need} ครั้ง` },
      Array.from({ length: need }, (_, i) => h('span', { class: 'dot' + (i < d.streak ? ' on' : '') })));
  }

  function practice(d) {
    stopAll();
    const hidden = d.stage > 0 || d.streak > 0;
    let peeked = false;
    const words = tokenize(d.text).length;
    const posNow = session.total - session.queue.length + 1;

    const target = h('blockquote', { lang: 'en', class: 'native', hidden }, stressed(d.text, { accent, names }));
    const hint = h('div', { hidden: !hidden },
      d.cue && h('p', {}, h('strong', {}, 'ความหมาย/สถานการณ์: '), d.cue),
      d.original && h('p', { class: 'muted' }, 'เดิมคุณครูพูดว่า: ', h('span', { lang: 'en' }, d.original)),
      h('p', { class: 'muted' }, `ขึ้นต้นด้วย “${firstWords(d.text)} …” · ${words} คำ`));
    const watch = h('ul', { hidden }, (d.watch || []).filter((w) => !nameWords(d.text, names).has(String(w.word).toLowerCase())).map((w) => h('li', {}, '🔈 ระวังเสียง ', h('strong', {}, stressed(w.word, { accent })), w.tip ? ' — ' + w.tip : '')));
    const peekBtn = hidden && btn('👁 ดูประโยค (ครั้งนี้ไม่นับ)', () => { peeked = true; target.hidden = false; watch.hidden = false; peekBtn.remove(); }, 'small', { id: 'dr-peek' });
    const out = h('div', { 'aria-live': 'polite' });
    const live = h('div', { class: 'muted', lang: 'en', id: 'dr-live' });
    const controls = h('div', { class: 'row' });

    let last = null;      // ผลครั้งล่าสุดที่นับไปแล้ว ใช้ถอนออกเมื่อตรวจข้อความเดิมใหม่หลังเพิ่มชื่อเฉพาะ
    const evaluate = async (heard, { again = false } = {}) => {
      stopAll();
      if (again && last) {
        session.attempts -= 1;
        if (last.pass) session.passes -= 1;
        if (last.advanced) session.graduated -= 1;
      }
      last = null;
      const text = String(heard || '').trim();
      if (!text) { fill(out, notice('warn', 'ไม่ได้ยินเสียงหรือไม่ได้พิมพ์อะไร ลองอีกครั้ง (ไม่นับครั้งนี้)')); drawControls(); return; }
      const m = mode;
      const sc = scoreAttempt(d.text, text, { mode: m, names });
      let nd = d;
      if (!peeked) {
        const noisy = isNoisy(sc);
        nd = applyAttempt(d, { passed: sc.pass, misses: noisy ? [] : missesOf(sc), pairs: m === 'speak' && !noisy ? sc.pairs : [] }, todayISO());
        replace(nd);
        try { await saveDrill(nd); } catch (e) { toast('บันทึกผลไม่สำเร็จ: ' + e.message, 6000); }
        session.attempts += 1;
        if (sc.pass) session.passes += 1;
        const advanced = nd.stage > d.stage;
        last = { pass: sc.pass, advanced };
        if (advanced) { session.graduated += 1; session.queue = session.queue.filter((x) => x !== d.id); }
        else { session.queue = session.queue.filter((x) => x !== d.id); session.queue.push(d.id); }
      }
      showResult(d, nd, sc, text, m, peeked);
    };

    function showResult(before, after, sc, heardText, m, wasPeek) {
      target.hidden = false; hint.hidden = true; watch.hidden = false; peekBtn?.remove?.();
      const advanced = after.stage > before.stage;
      const noisy = isNoisy(sc);
      const issues = noisy ? [] : [
        ...sc.pairs.map((p) => h('li', {}, h('span', { class: 'chip bad', lang: 'en' }, stressed(p.target, { accent })), m === 'speak' ? ' ระบบได้ยินเป็น ' : ' คุณครูพิมพ์เป็น ', h('strong', { lang: 'en' }, p.heard))),
        ...sc.missed.map((w) => h('li', {}, h('span', { class: 'chip bad', lang: 'en' }, stressed(w, { accent })), ' ตกหล่น/ไม่ได้ยิน')),
        ...sc.extra.map((w) => h('li', {}, h('span', { class: 'chip', lang: 'en' }, w), ' เป็นคำเกิน')),
      ];
      const candidates = m === 'speak' ? nameCandidates(before.text, sc) : [];
      const tips = (before.watch || []).filter((w) => sc.pairs.some((p) => p.target === w.word.toLowerCase()) || sc.missed.includes(w.word.toLowerCase()));
      fill(out, h('div', { class: 'notice ' + (sc.pass ? 'good' : 'bad'), id: 'dr-result' },
        h('strong', {}, sc.pass ? '✅ ผ่านครั้งนี้' : '❌ ยังไม่ผ่าน'),
        ` — ถูก ${sc.total - Math.min(sc.total, sc.errors)}/${sc.total} คำ${sc.pass ? '' : ` (ยอมให้ผิดได้ ${sc.allowed} คำ)`}`,
        wasPeek && h('div', { class: 'muted' }, 'ครั้งนี้ดูประโยคอยู่ จึงไม่นับเป็นผลฝึก'),
        !wasPeek && sc.pass && !advanced && h('div', {}, `ผ่านติดกัน ${after.streak}/${needOf(after)} ครั้ง ` + (after.stage === 0 ? '— ครั้งต่อไปประโยคจะถูกซ่อน' : ''), ' ', dots(after)),
        !wasPeek && advanced && h('div', {}, `🎉 ผ่านขั้นนี้แล้ว — ทบทวนอีกครั้ง ${fmtDate(after.due)}`),
        !wasPeek && !sc.pass && before.stage > 0 && h('div', {}, 'พลาดตอนทบทวน: กลับไปเรียนใหม่ ต้องถูกติดกันอีก ' + NEED_STREAK + ' ครั้ง')),
        h('div', { class: 'muted' }, m === 'speak' ? 'ระบบได้ยิน:' : 'คุณครูพิมพ์:'), h('blockquote', { lang: 'en' }, heardText),
        noisy && h('p', { class: 'muted', id: 'dr-noisy' }, `ที่ได้ยินต่างจากประโยคนี้เกือบทั้งหมด (ผิด ${sc.errors}/${sc.total} คำ) อาจพูดคนละประโยค พูดเบาเกินไป หรือเครื่องฟังไม่รู้เรื่อง จึงไม่แจกแจงรายคำและไม่นับเป็นสถิติคำที่พลาด — ฟังตัวอย่างแล้วลองอีกครั้ง`),
        issues.length > 0 && h('ul', { class: 'chips' }, issues.slice(0, 8)),
        issues.length > 8 && h('p', { class: 'muted' }, `…และอีก ${issues.length - 8} จุด`),
        sc.named.length > 0 && h('ul', { class: 'chips', id: 'dr-named' }, sc.named.map((p) => h('li', {}, h('span', { class: 'chip', lang: 'en' }, p.target), ' ชื่อไทย ไม่หักคะแนน (ระบบได้ยินเป็น ', h('span', { lang: 'en' }, p.heard), ')'))),
        candidates.length > 0 && h('div', { class: 'row', id: 'dr-cand' }, h('span', { class: 'muted' }, 'เป็นชื่อเฉพาะไทยหรือไม่? กดแล้วระบบจะตรวจครั้งนี้ใหม่โดยไม่หักคะแนนชื่อนั้น:'),
          candidates.slice(0, 5).map((n) => btn(`“${n}” เป็นชื่อไทย`, async (ev) => {
            ev.target.disabled = true;
            names = await addNames([n]);
            await evaluate(heardText, { again: true });
          }, 'small', { 'data-name': n }))),
        tips.length > 0 && h('ul', {}, tips.map((w) => h('li', {}, '🔈 ', h('strong', { lang: 'en' }, w.word), w.tip ? ' — ' + w.tip : ''))),
        !sc.pass && m === 'speak' && sc.pairs.length > 0 && h('p', { class: 'muted' }, 'เคล็ดลับ: กด 🐢 ฟังช้า ๆ แล้วพูดตามทีละวลี เน้นเสียงท้ายคำและพยางค์เน้น ถ้าคำเดิมโดนฟังผิดซ้ำ ๆ ลองพิมพ์ตามเพื่อจำสะกดก่อน แล้วกลับมาพูด'));
      fill(controls,
        !sc.pass || wasPeek ? btn('ลองประโยคนี้อีกครั้ง', () => practice(byId(d.id) || d), 'primary', { id: 'dr-retry' }) : null,
        btn(sc.pass && !wasPeek ? 'ข้อถัดไป' : 'ข้ามไปข้อถัดไป', () => next(), sc.pass && !wasPeek ? 'primary' : '', { id: 'dr-next' }),
        btn('จบรอบ', () => finish(), 'small', { id: 'dr-end' }));
    }

    function listen() {
      if (!SR) return;
      stopAll();
      const rec = new SR();
      rec.lang = cfg.speechLang || 'en-GB';
      rec.continuous = true; rec.interimResults = true; rec.maxAlternatives = 1;
      let finalText = ''; let interim = ''; let timer = null; let err = ''; let done = false;
      const finishNow = () => { if (done) return; done = true; clearTimeout(timer); active = null; if (!alive) return; if (err === 'not-allowed' || err === 'service-not-allowed') { toast('เข้าถึงไมโครโฟนหรือระบบถอดเสียงไม่ได้ — อนุญาตไมโครโฟน หรือเปลี่ยนเป็นโหมดพิมพ์', 6000); drawControls(); return; } evaluate((finalText + ' ' + interim).trim()); };
      rec.onresult = (e) => {
        finalText = ''; interim = '';
        for (let i = 0; i < e.results.length; i++) { if (e.results[i].isFinal) finalText += e.results[i][0].transcript + ' '; else interim += e.results[i][0].transcript; }
        live.textContent = (finalText + interim).trim();
        clearTimeout(timer); timer = setTimeout(() => { try { rec.stop(); } catch { finishNow(); } }, SILENCE_MS);
      };
      rec.onerror = (e) => { err = e.error || 'error'; };
      rec.onend = finishNow;
      active = { stop: () => { try { rec.abort ? rec.abort() : rec.stop(); } catch { /* ignore */ } done = true; clearTimeout(timer); } };
      try { rec.start(); } catch { toast('เริ่มฟังไม่ได้ ลองกดอีกครั้ง'); active = null; return; }
      live.textContent = '🎙 กำลังฟัง… พูดประโยคนี้ได้เลย (เงียบสักครู่ระบบจะตรวจให้ หรือกด “หยุดและตรวจ”)';
      fill(controls,
        btn('■ หยุดและตรวจ', () => { try { rec.stop(); } catch { finishNow(); } }, 'primary', { id: 'dr-stop' }),
        btn('ยกเลิก', () => { stopAll(); live.textContent = ''; drawControls(); }, 'small'));
    }

    function drawControls() {
      const typeBox = h('input', { type: 'text', lang: 'en', id: 'dr-type', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', placeholder: 'พิมพ์ประโยคจากความจำ', style: 'width:100%' });
      const submit = () => evaluate(typeBox.value);
      typeBox.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') { ev.preventDefault(); submit(); } });
      fill(controls,
        mode === 'speak' && SR && btn('🎙 กดแล้วพูดประโยคนี้', listen, 'primary', { id: 'dr-speak' }),
        mode === 'type' && typeBox,
        mode === 'type' && btn('ตรวจ', submit, 'primary', { id: 'dr-check' }),
        mode === 'speak' && !SR && notice('warn', 'เบราว์เซอร์นี้ไม่มีระบบถอดเสียง — เปลี่ยนเป็นโหมดพิมพ์'),
        btn('ข้าม', () => { session.queue.push(session.queue.shift()); next(); }, 'small', { id: 'dr-skip' }),
        btn('จบรอบ', () => finish(), 'small'));
      if (mode === 'type') setTimeout(() => { try { typeBox.focus(); } catch { /* ignore */ } }, 0);
    }

    fill(stage, card(`ข้อ ${Math.min(posNow, session.total)} / ${session.total}`,
      h('div', { class: 'row' }, badge(STATUS_TH[statusOf(d)]), dots(d), h('span', { class: 'muted' }, hidden ? 'ครั้งนี้พูด/พิมพ์จากความจำ' : (d.stage === 0 ? 'ครั้งแรก: ดูประโยคแล้วพูด/พิมพ์ตามได้' : ''))),
      hint, target, !hidden && stressLegend(), watch,
      h('div', { class: 'row' },
        btn('🔊 ฟังตัวอย่าง', () => say(d.text, 1), 'small', { id: 'dr-listen' }),
        btn('🐢 ฟังช้า', () => say(d.text, 0.6), 'small'),
        peekBtn),
      live, controls, out));
    drawControls();
  }

  drawHome();
  if (params.id) {
    const d = byId(params.id);
    if (d) start([d.id]);
  }
  return () => { alive = false; stopAll(); logIt(); };
}
