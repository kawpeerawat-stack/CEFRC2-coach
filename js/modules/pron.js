// ห้องฝึกออกเสียง: กดฟังประโยค/กลุ่มคำ/คำ (เสียงอ่านของเครื่อง) + คู่มือออกเสียงจาก Claude + อัดเสียงตัวเองเทียบ + เก็บคำที่ยาก
// ข้อจำกัด (บอกในหน้าด้วย): แอปและ Claude ฟังเสียงของคุณครูเพื่อตัดสินการออกเสียงไม่ได้ — คุณครูฟังเทียบด้วยหูตัวเอง
import { h, card, btn, notice, toast, fill, field, select, confirmDialog } from '../ui.js';
import { getAll, put, del, getSetting, setSetting } from '../db.js';
import { todayISO } from '../dates.js';
import { logSession } from '../sessions.js';
import { ai } from '../ai/index.js';
import { allDrills } from '../drill-api.js';
import { createSpeaker, RATE_SLOW } from '../tts.js';
import { stressed, stressLegend } from '../stress-ui.js';
import {
  analyse, tokenize, sentenceKey, verifyGuide, tipText, englishVoices, ACCENTS, newPronCard, reviewPron, duePron, pronStats,
  PRON_GRADES, MAX_PRON_WORDS, activeSeconds,
} from '../pron-engine.js';

export const title = 'ห้องฝึกออกเสียง';

const MAX_WORDS = 40;
const GUIDE_CACHE_MAX = 30;
const REVIEW_BATCH = 15;
const MIN_LOG_SECONDS = 45;
const dictUrl = (w) => `https://dictionary.cambridge.org/dictionary/english/${encodeURIComponent(String(w).toLowerCase())}`;

export async function render(root) {
  const info = await ai.info();
  const speaker = createSpeaker();
  const canRecord = !!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);

  let accent = await getSetting('pronAccent', 'en-GB');
  if (!ACCENTS.some((a) => a.id === accent)) accent = 'en-GB';
  let voiceNames = await getSetting('pronVoices', {});
  let cards = await getAll('pronwords');
  let sentence = '';
  let result = null;          // ผลจาก analyse()
  let guide = null;           // คู่มือจาก AI ที่ผ่านการตรวจแล้ว
  let guideBusy = false;
  let alive = true;
  const stamps = [];
  let recorder = null; let stream = null; let chunks = []; let audioUrl = null; let recording = false;
  const touch = () => stamps.push(Date.now());

  const voiceBox = h('div');
  const inputBox = h('div');
  const resultBox = h('div');
  const reviewBox = h('div');
  const listBox = h('div');
  root.append(h('h1', {}, 'ห้องฝึกออกเสียง'), h('p', { class: 'muted' }, 'พิมพ์ประโยคที่อยากพูด กดฟังเสียงต้นแบบทีละกลุ่มคำ ฝึกตาม แล้วอัดเสียงเทียบด้วยหูของคุณครูเอง'),
    notice('', 'แอปและ Claude ฟังเสียงของคุณครูเพื่อตัดสินว่าออกเสียงถูกหรือผิดไม่ได้ เสียงต้นแบบมาจากเสียงอ่านในเครื่อง (iPad/พีซี) ไม่ใช่เสียงคนจริง ส่วนคำใดที่สำคัญให้เทียบกับพจนานุกรมที่มีเสียงคนจริงด้วย'),
    voiceBox, inputBox, resultBox, reviewBox, listBox);

  const opts = (rate) => ({ accent, voiceName: voiceNames[accent] || '', ...(rate ? { rate } : {}) });
  const say = async (text, rate) => {
    touch();
    if (!speaker.supported) { toast('เบราว์เซอร์นี้ไม่มีเสียงอ่านในตัว'); return false; }
    if (recording) { toast('กำลังอัดเสียงอยู่ — หยุดอัดก่อนจึงจะฟังต้นแบบได้'); return false; }
    return speaker.say(text, opts(rate));
  };

  /* ───────── เลือกสำเนียง/เสียง ───────── */
  function drawVoices() {
    if (!speaker.supported) { fill(voiceBox, notice('bad', 'เบราว์เซอร์นี้ไม่มีเสียงอ่านในตัว หน้านี้จึงใช้ฟังต้นแบบไม่ได้ — ลองเปิดใน Safari (iPad) หรือ Chrome/Edge (พีซี)')); return; }
    const list = englishVoices(speaker.voices(), accent);
    const accentSel = select(ACCENTS.map((a) => [a.id, a.th]), accent, { id: 'pron-accent' });
    accentSel.onchange = async () => { accent = accentSel.value; await setSetting('pronAccent', accent); drawVoices(); };
    const voiceSel = select([['', 'เลือกให้อัตโนมัติ (แนะนำ)'], ...list.map((v) => [v.name, `${v.name} · ${v.lang}`])], voiceNames[accent] || '', { id: 'pron-voice' });
    voiceSel.onchange = async () => { voiceNames = { ...voiceNames, [accent]: voiceSel.value }; await setSetting('pronVoices', voiceNames); };
    fill(voiceBox, card('สำเนียงและเสียงอ่าน',
      !list.length && notice('', 'เครื่องยังไม่แสดงเสียงภาษาอังกฤษ — บางเครื่องโหลดรายการช้า (รอสักครู่แล้วดูใหม่) หรือยังไม่ได้ติดตั้งเสียงอังกฤษ บน iPad ดาวน์โหลดเสียงแบบ Enhanced/Premium ได้ที่ การตั้งค่า > การเข้าถึง > เนื้อหาที่พูด > เสียง (ชื่อเมนูอาจต่างตามเวอร์ชัน) จะฟังชัดกว่าเสียงมาตรฐานมาก'),
      h('div', { class: 'row' }, field('สำเนียง', accentSel), field('เสียง (ค่านี้ใช้เฉพาะเครื่องนี้)', voiceSel),
        btn('ลองฟังเสียงนี้', () => say('Hello. This is how I will read your sentences.'), 'small'))));
  }

  /* ───────── ใส่ประโยค ───────── */
  const ta = h('textarea', { id: 'pron-text', lang: 'en', spellcheck: 'false', placeholder: 'เช่น I would like to invite you to join our English camp.', style: 'min-height:5.5rem' });
  async function drawInput() {
    let drills = [];
    try { drills = (await allDrills()).sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || ''))).slice(0, 30); } catch { /* ไม่มีก็ไม่เป็นไร */ }
    const pickSel = drills.length ? select([['', '— หยิบจากประโยคใน "ฝึกพูดจนผ่าน" —'], ...drills.map((d, i) => [String(i), d.text.length > 70 ? d.text.slice(0, 68) + '…' : d.text])], '', { id: 'pron-pick' }) : null;
    if (pickSel) pickSel.onchange = () => { if (pickSel.value !== '') { ta.value = drills[+pickSel.value].text; analyseNow(); } };
    fill(inputBox, card('ประโยคที่อยากออกเสียง', ta,
      h('div', { class: 'row', style: 'margin-top:.6rem' }, btn('วิเคราะห์และเตรียมปุ่มฟัง', analyseNow, 'primary'), pickSel)));
  }

  function analyseNow() {
    touch();
    const text = ta.value.replace(/\s+/g, ' ').trim();
    const n = tokenize(text).length;
    if (!n) { toast('พิมพ์ประโยคภาษาอังกฤษก่อน'); return; }
    if (n > MAX_WORDS) { toast(`ยาวเกินไป (${n} คำ) — แบ่งเป็นประโยคย่อยไม่เกิน ${MAX_WORDS} คำ`, 4500); return; }
    speaker.stop(); stopRecording(true);
    sentence = text; result = analyse(text); guide = null; guideBusy = false;
    loadCachedGuide().then(() => { if (alive) drawResult(); });
    drawResult();
  }

  /* ───────── คู่มือจาก AI (แคชในเครื่อง ไม่เสียเงินซ้ำ) ───────── */
  const cacheKey = () => `${accent}|${sentenceKey(sentence)}`;
  async function loadCachedGuide() {
    const cache = await getSetting('pronGuides', {});
    const hit = cache[cacheKey()];
    if (hit?.guide) guide = hit.guide;
  }
  async function requestGuide(tier) {
    if (guideBusy) return;
    guideBusy = true; touch(); drawResult();
    const mySentence = sentence;
    try {
      const raw = await ai.generate('pronguide', { sentence: mySentence, accent }, { tier });
      const g = verifyGuide(mySentence, raw);
      if (mySentence !== sentence) return;      // คุณครูเปลี่ยนประโยคระหว่างรอ
      if (!g) { toast('ได้คู่มือที่ใช้ไม่ได้ (ไม่ตรงประโยค) ลองกดอีกครั้ง', 5000); }
      else {
        guide = g;
        const cache = await getSetting('pronGuides', {});
        cache[cacheKey()] = { at: new Date().toISOString(), guide: g };
        const keep = Object.entries(cache).sort((a, b) => b[1].at.localeCompare(a[1].at)).slice(0, GUIDE_CACHE_MAX);
        await setSetting('pronGuides', Object.fromEntries(keep), { auto: true });
        if (g.dropped) toast(`ตัดข้อมูลที่ไม่ตรงกับประโยคออก ${g.dropped} รายการ`, 4000);
      }
    } catch (e) { toast('ขอคู่มือไม่สำเร็จ: ' + String(e.message || e), 6000); }
    finally { guideBusy = false; if (alive) drawResult(); }
  }

  /* ───────── อัดเสียงตัวเอง ───────── */
  function stopRecording(discard = false) {
    try { if (recorder && recorder.state !== 'inactive') { if (discard) recorder.onstop = null; recorder.stop(); } } catch { /* ignore */ }
    try { stream?.getTracks().forEach((t) => t.stop()); } catch { /* ignore */ }
    recorder = null; stream = null; recording = false;
    if (discard && audioUrl) { URL.revokeObjectURL(audioUrl); audioUrl = null; }
  }
  async function startRecording() {
    touch(); speaker.stop();
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch { toast('เข้าถึงไมโครโฟนไม่ได้ — ตรวจสิทธิ์ไมโครโฟนของเบราว์เซอร์', 5000); return; }
    chunks = [];
    const rec = new MediaRecorder(stream);       // เก็บไว้ในตัวแปรของรอบนี้ เพราะ onstop ทำงานหลัง stopRecording() ล้างค่า recorder แล้ว
    recorder = rec;
    rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
    rec.onstop = () => {
      if (audioUrl) URL.revokeObjectURL(audioUrl);
      // Safari บน iPad อัดเป็น audio/mp4 ส่วน Chrome เป็น audio/webm: ต้องใช้ชนิดที่ตัวอัดใช้จริง ไม่เช่นนั้นเล่นกลับไม่ได้
      audioUrl = chunks.length ? URL.createObjectURL(new Blob(chunks, { type: rec.mimeType || 'audio/webm' })) : null;
      recording = false; stream?.getTracks().forEach((t) => t.stop());
      if (alive) drawResult();
    };
    recording = true; rec.start(); drawResult();
  }

  /* ───────── ติดดาวคำยาก ───────── */
  const cardOf = (norm) => cards.find((c) => c.id === norm);
  async function toggleStar(wd) {
    touch();
    const have = cardOf(wd.norm);
    if (have) {
      await del('pronwords', have.id); cards = cards.filter((c) => c.id !== have.id);
      toast(`เอา “${wd.text}” ออกจากรายการคำที่ยากแล้ว`);
    } else {
      if (cards.length >= MAX_PRON_WORDS) { toast(`เก็บได้สูงสุด ${MAX_PRON_WORDS} คำ ลบคำที่คล่องแล้วก่อน`, 5000); return; }
      const c = newPronCard({ word: wd.text, ipa: guide?.words?.[wd.norm]?.ipa || '', sentence });
      await put('pronwords', c); cards = [...cards, c];
      toast(`เก็บ “${wd.text}” ไว้ทบทวนแล้ว`);
    }
    if (alive) { drawResult(); drawReview(); drawList(); }
  }

  /* ───────── ผลวิเคราะห์ + ปุ่มฟัง ───────── */
  function drawResult() {
    if (!result) { fill(resultBox); return; }
    const chunkEls = []; const wordEls = [];
    const playingOn = (els, i) => els.forEach((e, k) => e.classList.toggle('playing', k === i));
    const chunks2 = guide?.chunks || result.chunks;
    const chunkList = chunks2.map((c, i) => {
      const b = h('button', { type: 'button', class: 'btn pron-chunk', onclick: () => say(c.text) },
        h('span', { 'aria-hidden': 'true' }, '▶ '), stressed(c.text, { accent, class: 'en' }));
      chunkEls.push(b);
      return h('li', {}, b, c.ipa && h('div', { class: 'ipa', lang: 'en' }, c.ipa), c.note && h('div', { class: 'muted' }, c.note));
    });
    const wordChips = result.words.map((wd) => {
      const tips = wd.tips.map((t) => tipText(t).label);
      const ipa = guide?.words?.[wd.norm];
      const saved = !!cardOf(wd.norm);
      const play = h('button', { type: 'button', class: 'wchip' + (tips.length ? ' has-tip' : ''), lang: 'en', title: tips.length ? 'จุดควรระวัง: ' + tips.join(' · ') : 'กดฟังคำนี้',
        onclick: () => say(wd.text) }, stressed(wd.text, { accent }), ipa && h('small', { class: 'ipa' }, ipa.ipa + (ipa.unsure ? ' ?' : '')));
      wordEls.push(play);
      const star = h('button', { type: 'button', class: 'wstar', 'aria-pressed': saved ? 'true' : 'false', 'aria-label': (saved ? 'เอาออกจากคำที่ยาก: ' : 'ติดดาวคำที่ยาก: ') + wd.text, onclick: () => toggleStar(wd) }, saved ? '⭐' : '☆');
      return h('span', { class: 'wunit' }, play, star);
    });

    const seqChunks = () => { touch(); if (!speaker.supported) return toast('เบราว์เซอร์นี้ไม่มีเสียงอ่านในตัว'); if (recording) return toast('หยุดอัดก่อน');
      speaker.sequence(chunks2.map((c) => ({ text: c.text })), opts(), 700, (i) => playingOn(chunkEls, i)).then(() => playingOn(chunkEls, -1)); };
    const seqWords = () => { touch(); if (!speaker.supported) return toast('เบราว์เซอร์นี้ไม่มีเสียงอ่านในตัว'); if (recording) return toast('หยุดอัดก่อน');
      speaker.sequence(result.words.map((w) => ({ text: w.text })), opts(RATE_SLOW), 450, (i) => playingOn(wordEls, i)).then(() => playingOn(wordEls, -1)); };

    const guideCard = info.isMock
      ? notice('', 'อยู่ในโหมดจำลอง จึงยังไม่มี IPA และคำอธิบายเฉพาะประโยค (ผมไม่แต่ง IPA ปลอมในโหมดจำลอง เพราะจะสอนเสียงผิด) — เชื่อมต่อ Claude ในหน้าตั้งค่าเพื่อขอคู่มือ ส่วนปุ่มฟังและ "จุดควรระวัง" ด้านล่างใช้ได้ตามปกติ')
      : !info.ready
        ? notice('', 'ยังไม่ได้ใส่ API key ในหน้าตั้งค่า จึงขอคู่มือจาก Claude ไม่ได้ (ปุ่มฟังและ "จุดควรระวัง" ใช้ได้ตามปกติ)')
        : h('div', {}, h('div', { class: 'row' },
        btn(guide ? 'ขอคู่มือใหม่จาก Claude' : 'ขอคู่มือออกเสียงจาก Claude (IPA, เน้นเสียง, จุดที่คนไทยพลาด)', () => requestGuide('daily'), guide ? '' : 'primary', guideBusy ? { disabled: true } : {}),
        guideBusy && h('span', { class: 'muted', role: 'status' }, 'กำลังขอคู่มือ…')),
      h('p', { class: 'muted' }, 'AI เขียนจากความรู้ ไม่ได้ฟังเสียงของคุณครู IPA อาจผิดได้ (ชื่อเฉพาะและคำแปลกมีเครื่องหมาย ?) คำสำคัญควรเทียบกับพจนานุกรมที่มีเสียงคนจริง เช่น Cambridge Dictionary'));

    const aiDetails = guide && h('div', {},
      guide.sentenceStress.length > 0 && h('p', {}, h('strong', {}, 'คำที่ควรเน้นเสียง: '), guide.sentenceStress.map((n, i) => [i ? ' · ' : '', h('span', { lang: 'en', class: 'en' }, result.words.find((w) => w.norm === n)?.text || n)])),
      guide.intonation && h('p', {}, h('strong', {}, 'น้ำเสียง: '), guide.intonation),
      guide.linking.length > 0 && h('div', {}, h('h3', {}, 'การเชื่อม/ลดเสียง'), h('ul', {}, guide.linking.map((l) => h('li', {}, h('span', { lang: 'en', class: 'en' }, l.text), ' — ', l.how)))),
      guide.traps.length > 0 && h('div', {}, h('h3', {}, 'จุดที่คนไทยมักพลาดในประโยคนี้ (จาก Claude)'),
        h('ul', {}, guide.traps.map((t) => h('li', {}, h('strong', { lang: 'en', class: 'en' }, t.word), ': ', t.issue, ' — ', t.tip)))));

    const tipGroups = result.groups.length
      ? h('ul', { class: 'tip-list' }, result.groups.map((g) => h('li', {},
        h('strong', {}, g.label), ': ', g.words.map((w, i) => [i ? ', ' : '', h('button', { type: 'button', class: 'linkish', lang: 'en', onclick: () => say(w) }, w)]),
        h('div', { class: 'muted' }, g.id === 'ed' || g.id === 'stress' ? g.how : g.how))))
      : h('p', { class: 'muted' }, 'ไม่พบจุดเสี่ยงจากกฎอย่างง่าย (ไม่ได้แปลว่าไม่มีจุดผิด)');

    const recCard = canRecord
      ? h('div', {}, h('div', { class: 'row' },
        recording ? btn('⏹ หยุดอัด', () => { touch(); stopRecording(); }, 'primary') : btn('🎙️ อัดเสียงของฉัน', startRecording),
        recording && h('span', { class: 'muted', role: 'status' }, 'กำลังอัด… พูดประโยคนี้ตามต้นแบบ')),
      audioUrl && !recording && h('div', {},
        h('audio', { controls: true, src: audioUrl, style: 'width:100%;margin-top:.6rem' }),
        h('div', { class: 'row', style: 'margin-top:.4rem' },
          btn('เล่นเทียบ: ต้นแบบ → เสียงฉัน', async () => { const ok = await say(sentence); if (ok && alive) { const a = resultBox.querySelector('audio'); try { await a?.play(); } catch { /* ignore */ } } }),
          btn('ลบเสียงที่อัด', () => { if (audioUrl) { URL.revokeObjectURL(audioUrl); audioUrl = null; drawResult(); } }, 'small')),
        h('p', { class: 'muted' }, 'ไฟล์เสียงอยู่ชั่วคราวในหน้านี้เท่านั้น (ไม่ถูกบันทึกและไม่ซิงก์) ฟังเทียบแล้วลองใหม่จนใกล้เคียง')))
      : notice('', 'เบราว์เซอร์นี้อัดเสียงไม่ได้ จึงไม่มีปุ่มอัดเทียบ');

    fill(resultBox,
      card('ฟังและฝึกประโยคนี้',
        h('p', { lang: 'en', class: 'en pron-sentence' }, sentence),
        h('div', { class: 'row' },
          btn('▶ ฟังทั้งประโยค', () => say(sentence), 'primary'), btn('🐢 ช้า', () => say(sentence, RATE_SLOW)),
          btn('▶▶ ทีละกลุ่มคำ', seqChunks), btn('ทีละคำ (ช้า)', seqWords), btn('⏹ หยุด', () => speaker.stop(), 'small')),
        h('h3', {}, 'กลุ่มคำ (กดฟังทีละส่วน)'), h('ul', { class: 'pron-chunks' }, chunkList),
        h('h3', {}, 'ทีละคำ'), h('div', { class: 'wchips', role: 'group', 'aria-label': 'คำในประโยค' }, wordChips),
        stressLegend(), h('p', { class: 'muted' }, 'เส้นประใต้คำ = มีจุดที่คนไทยมักพลาด (วางเมาส์/แตะค้างดูชนิด) · ☆ = ติดดาวเก็บไว้ทบทวน · เสียงคำเดี่ยวจะต่างจากตอนอยู่ในประโยค ให้ใช้ปุ่มกลุ่มคำเป็นหลัก')),
      card('คู่มือออกเสียงของประโยคนี้', guideCard, aiDetails),
      card('จุดที่ควรระวัง (กฎอย่างง่ายจากตัวสะกด)', h('p', { class: 'muted' }, 'เดาจากตัวสะกดเท่านั้น ไม่ได้วิเคราะห์เสียงของคุณครู และอาจเตือนเกินหรือพลาดบางคำ'), tipGroups),
      card('อัดเสียงของฉันเทียบกับต้นแบบ', recCard));
  }

  /* ───────── ทบทวนคำที่ยาก ───────── */
  let reviewState = null;
  function drawReview() {
    const today = todayISO();
    const st = pronStats(cards, today);
    if (reviewState) { drawReviewStage(); return; }
    if (!cards.length) { fill(reviewBox); return; }
    fill(reviewBox, card('ทบทวนคำที่ยังออกเสียงยาก',
      h('p', {}, `ติดดาวไว้ ${st.total} คำ · ถึงกำหนดทบทวน ${st.due} · คล่องแล้ว ${st.fluent}`),
      h('div', { class: 'row' }, btn(st.due ? `ทบทวนตอนนี้ (${Math.min(st.due, REVIEW_BATCH)} คำ)` : 'ยังไม่มีคำถึงกำหนด', startReview, 'primary', st.due ? {} : { disabled: true })),
      h('p', { class: 'muted' }, 'ผลทบทวนเป็นการประเมินตัวเองจากการฟังเทียบต้นแบบ — ฟังต้นแบบ ลองพูดตาม แล้วเลือกว่าคล่องแค่ไหน')));
  }
  function startReview() {
    touch();
    const queue = duePron(cards, todayISO()).slice(0, REVIEW_BATCH);
    if (!queue.length) return;
    reviewState = { queue, at: 0, shown: false, done: 0 };
    drawReviewStage();
  }
  async function grade(q) {
    touch();
    const c = reviewState.queue[reviewState.at];
    const upd = reviewPron(c, q, todayISO());
    await put('pronwords', upd);
    cards = cards.map((x) => (x.id === upd.id ? upd : x));
    reviewState.done += 1; reviewState.at += 1; reviewState.shown = false;
    if (reviewState.at >= reviewState.queue.length) { const n = reviewState.done; reviewState = null; toast(`ทบทวนครบ ${n} คำ`); }
    if (alive) { drawReview(); drawList(); }
  }
  function drawReviewStage() {
    const c = reviewState.queue[reviewState.at];
    fill(reviewBox, card(`ทบทวน ${reviewState.at + 1}/${reviewState.queue.length}`,
      h('p', { lang: 'en', class: 'en pron-word' }, c.word),
      h('div', { class: 'row' }, btn('▶ ฟังคำ', () => say(c.word), 'primary'), btn('🐢 ช้า', () => say(c.word, RATE_SLOW)),
        c.sentence && btn('▶ ฟังในประโยค', () => say(c.sentence))),
      c.sentence && h('p', { lang: 'en', class: 'en muted' }, c.sentence),
      c.ipa && (reviewState.shown ? h('p', { class: 'ipa', lang: 'en' }, c.ipa) : btn('ดู IPA', () => { reviewState.shown = true; drawReviewStage(); }, 'small')),
      h('p', { class: 'muted' }, 'ฟังต้นแบบ พูดตาม แล้วเลือกว่าตอนนี้คล่องแค่ไหน'),
      h('div', { class: 'row' }, PRON_GRADES.map((g) => btn(g.label, () => grade(g.q), g.q === 1 ? '' : 'primary', { title: g.hint }))),
      h('div', { class: 'row', style: 'margin-top:.6rem' }, h('a', { href: dictUrl(c.word), target: '_blank', rel: 'noopener noreferrer' }, 'เปิดใน Cambridge Dictionary (ฟังเสียงคนจริง)'),
        btn('หยุดทบทวน', () => { reviewState = null; drawReview(); }, 'small'))));
  }

  /* ───────── รายการคำที่ติดดาว ───────── */
  function drawList() {
    if (!cards.length) { fill(listBox); return; }
    const shown = [...cards].sort((a, b) => a.due.localeCompare(b.due) || a.word.localeCompare(b.word)).slice(0, 60);
    fill(listBox, card(`คำที่ติดดาว (${cards.length})`,
      h('ul', { class: 'pron-list' }, shown.map((c) => h('li', {},
        h('button', { type: 'button', class: 'wchip', lang: 'en', onclick: () => say(c.word) }, '▶ ' + c.word, c.ipa && h('small', { class: 'ipa' }, c.ipa)),
        h('small', { class: 'muted' }, c.due <= todayISO() ? ' ถึงกำหนดทบทวน' : ` ทบทวนครั้งต่อไป ${c.due}`),
        ' ', btn('ลบ', async () => { if (!(await confirmDialog(`ลบ “${c.word}” ออกจากรายการ?`, 'ลบ'))) return; await del('pronwords', c.id); cards = cards.filter((x) => x.id !== c.id); drawReview(); drawList(); drawResult(); }, 'small danger')))),
      cards.length > shown.length && h('p', { class: 'muted' }, `แสดง ${shown.length} คำแรกตามกำหนดทบทวน`)));
  }

  drawVoices(); await drawInput(); drawResult(); drawReview(); drawList();
  const offVoices = speaker.onVoicesChanged(() => { if (alive) drawVoices(); });
  // เสียงบางเครื่องโหลดช้า: ถามอีกครั้งหลังเปิดหน้าไม่นาน
  const retry = setTimeout(() => { if (alive) drawVoices(); }, 1200);

  return () => {
    alive = false; clearTimeout(retry); offVoices(); speaker.stop(); stopRecording(true);
    const sec = activeSeconds(stamps);
    if (sec >= MIN_LOG_SECONDS) logSession({ minutes: Math.round(sec / 60), skill: 'speaking', module: 'pron', kind: 'loop', note: 'ห้องฝึกออกเสียง' }).catch(() => {});
  };
}
