// ห้องฝึกออกเสียง (ไม่แตะ DOM — ทดสอบด้วย node ได้)
// แอปนี้ "ฟังเสียงของคุณครูเพื่อตัดสินการออกเสียง" ไม่ได้ และ Claude ก็ฟังเสียงไม่ได้ ที่ทำได้คือ
//   ① แบ่งประโยคเป็นกลุ่มคำให้กดฟังทีละส่วน ② ชี้ "จุดที่คนไทยมักพลาด" ด้วยกฎอย่างง่าย (เดาจากตัวสะกด ไม่ใช่ผลวิเคราะห์เสียง)
//   ③ ตรวจคู่มือออกเสียงที่ AI เขียนมาว่าไม่อ้างคำที่ไม่มีในประโยค ④ เลือกเสียงอ่านของเครื่องที่ดีที่สุด ⑤ จัดตารางทบทวนคำที่ยาก
import { review, isDue } from './srs.js';
import { todayISO } from './dates.js';

/* ───────── แยกคำ ───────── */
const WORD_SRC = "[A-Za-z]+(?:['’][A-Za-z]+)*(?:-[A-Za-z]+(?:['’][A-Za-z]+)*)*";
export const normWord = (w) => String(w || '').toLowerCase().replace(/’/g, "'");

/** คำภาษาอังกฤษในประโยค (ข้ามตัวเลขและเครื่องหมาย) พร้อมตำแหน่งตัวอักษร */
export function tokenize(sentence) {
  const s = String(sentence || '');
  const re = new RegExp(WORD_SRC, 'g');
  const out = []; let m;
  while ((m = re.exec(s))) out.push({ i: out.length, text: m[0], norm: normWord(m[0]), start: m.index, end: m.index + m[0].length });
  return out;
}
/** กุญแจเทียบประโยค: คำล้วน ตัวพิมพ์เล็ก (ใช้เป็นกุญแจแคช) */
export const sentenceKey = (sentence) => tokenize(sentence).map((t) => t.norm).join(' ');

/* ───────── แบ่งกลุ่มคำ (thought groups) ───────── */
const BREAK_BEFORE = new Set(('and but or so because that which who whom whose when while where although though if unless since after before until as whereas whether then '
  + 'for with in on at by from about during through without between among under over into onto').split(' '));
export const MAX_CHUNK_WORDS = 7;

function splitSeg(w, a, b, max, out) {
  const len = b - a + 1;
  if (len <= max) { out.push([a, b]); return; }
  let best = -1; let bestD = Infinity;
  for (let k = a + 3; k <= b - 1; k++) {                    // ฝั่งซ้ายอย่างน้อย 3 คำ ฝั่งขวาอย่างน้อย 2 คำ
    if (!BREAK_BEFORE.has(w[k].norm)) continue;
    const d = Math.abs((k - a) - len / 2);
    if (d < bestD) { best = k; bestD = d; }
  }
  if (best < 0 && len > max + 3) best = a + Math.ceil(len / 2);   // ไม่มีจุดตัดธรรมชาติและยาวเกินไปมาก: ตัดกลาง
  if (best < 0) { out.push([a, b]); return; }
  splitSeg(w, a, best - 1, max, out);
  splitSeg(w, best, b, max, out);
}

/**
 * แบ่งประโยคเป็นกลุ่มคำ: ตัดที่เครื่องหมายวรรคตอนเสมอ แล้วตัดช่วงที่ยาวเกิน max คำก่อนคำเชื่อม/บุพบท
 * @returns {{from:number,to:number,text:string}[]} from/to = ดัชนีคำ (รวมปลาย) ต่อเนื่องกันครบทุกคำ
 */
export function chunkSentence(sentence, { max = MAX_CHUNK_WORDS } = {}) {
  const s = String(sentence || '');
  const w = tokenize(s);
  if (!w.length) return [];
  const segs = []; let from = 0;
  for (let k = 0; k < w.length - 1; k++) {
    if (/[,;:.!?—–()…]|\s-\s/.test(s.slice(w[k].end, w[k + 1].start))) { segs.push([from, k]); from = k + 1; }
  }
  segs.push([from, w.length - 1]);
  const out = [];
  for (const [a, b] of segs) splitSeg(w, a, b, max, out);
  return out.map(([a, b]) => ({ from: a, to: b, text: s.slice(w[a].start, w[b].end) }));
}

/* ───────── จำนวนพยางค์ (ประมาณ) ───────── */
export function syllableCount(word) {
  const w = normWord(word).replace(/[^a-z]/g, '');
  if (!w) return 0;
  let n = (w.match(/[aeiouy]+/g) || []).length;
  if (n > 1 && /[^aeiouy]e$/.test(w) && !/[^aeiouy]le$/.test(w)) n -= 1;               // e เงียบท้ายคำ (make) แต่ไม่ใช่ -le (table)
  if (n > 1 && /[^aeiouytd]ed$/.test(w)) n -= 1;                                      // worked ไม่ใช่ wanted
  else if (n > 1 && /[^aeiouysxzcgh]es$/.test(w)) n -= 1;                             // makes ไม่ใช่ changes/teaches
  return Math.max(1, n);
}

/* ───────── จุดที่ควรระวัง (กฎอย่างง่ายจากตัวสะกด) ───────── */
const TH_VOICED = new Set(('the this that these those they them their theirs then than there though thus although either neither rather whether '
  + 'mother father brother other others another together weather further gather bother breathe smooth without within').split(' '));
const TH_AS_T = new Set(['thai', 'thailand', 'thomas', 'thames', 'thyme', 'thai-english']);
const ED_EXCEPT = new Set(['hundred', 'sacred', 'naked', 'wicked', 'kindred', 'hatred', 'beloved', 'crooked', 'rugged', 'ragged', 'learned']);
const END_DIGRAPH = new Set(['ch', 'sh', 'th', 'ck', 'ng', 'ph', 'gh', 'tch', 'ght']);

/** เสียง -ed ที่น่าจะเป็น: '/ɪd/' | '/t/' | '/d/' | null (ไม่แน่ใจ เช่น ลงท้าย -sed) */
export function edSound(word) {
  const last = normWord(word).split('-').pop().replace(/'/g, '');
  const stem = last.slice(0, -2);
  const c = stem.slice(-1); const c2 = stem.slice(-2);
  if (c === 't' || c === 'd') return '/ɪd/';
  if (/(ch|sh|ss|ck|gh)$/.test(c2) || 'pkfxc'.includes(c)) return '/t/';
  if (c2 === 'th') return '/d/';
  if (c === 's') return null;
  return '/d/';
}

/** เด็กจุดควรระวังของคำหนึ่งคำ: [{ id, sound?, syl? }] ตามลำดับความสำคัญ */
export function localTips(word) {
  const norm = normWord(word).replace(/'/g, '');
  const parts = norm.split('-');
  const last = parts[parts.length - 1];
  const tips = [];
  if (norm.includes('th') && !parts.some((p) => TH_AS_T.has(p))) tips.push({ id: parts.some((p) => TH_VOICED.has(p)) ? 'th-voiced' : 'th-voiceless' });
  if (norm.includes('v')) tips.push({ id: 'v' });
  if (/^(?:s(?:[ptkmnlw])|sch|sc(?=[aorlu]))/.test(last)) tips.push({ id: 'cluster-start' });
  const isEd = last.length >= 5 && last.endsWith('ed') && !last.endsWith('eed') && !ED_EXCEPT.has(last);
  if (isEd) tips.push({ id: 'ed', sound: edSound(last) });
  else if (last.length >= 4 && last.endsWith('s') && !last.endsWith('ss')) tips.push({ id: 'final-s' });
  if (/l+e?$/.test(last) && last.length >= 3) tips.push({ id: 'final-l' });
  let run = (last.match(/[bcdfghjklmnpqrstvwxz]+$/) || [''])[0];
  if (run.length >= 2 && run[0] === 'r') run = run.slice(1);                      // r หลังสระไม่ออกเสียงในสำเนียงอังกฤษ
  if (run.length >= 2 && !END_DIGRAPH.has(run) && !/^(.)\1$/.test(run) && !isEd) tips.push({ id: 'final-cluster' });
  const syl = syllableCount(norm);
  if (syl >= 3) tips.push({ id: 'stress', syl });
  return tips;
}

export const TIP_ORDER = ['th-voiced', 'th-voiceless', 'v', 'cluster-start', 'ed', 'final-s', 'final-l', 'final-cluster', 'stress'];
const EX = (a) => a.join(' · ');
export const TIP_INFO = {
  'th-voiced': { label: 'th เสียงก้อง /ð/', how: 'วางปลายลิ้นแตะฟันบนเบา ๆ แล้วให้เสียงสั่นในลำคอ (the, this, that, they) ไม่ใช่เสียง ด /d/' },
  'th-voiceless': { label: 'th เสียงไม่ก้อง /θ/', how: 'วางปลายลิ้นแนบฟันบนแล้วปล่อยลมออก ไม่ใช้เสียงในลำคอ (think, three, month) ไม่ใช่ ท /t/ หรือ ซ /s/' },
  v: { label: 'v /v/', how: 'ฟันบนแตะริมฝีปากล่างแล้วมีเสียงก้อง ไม่ใช่ริมฝีปากห่อกลมแบบ /w/ (very, have, visit)' },
  'cluster-start': { label: 'เริ่มด้วย s + พยัญชนะ', how: `ออกเสียงติดกันโดยไม่แทรกสระ ${EX(['school = /skuːl/', 'stop = /stɒp/'])} ไม่ใช่ สะ-กูล / สะ-ต็อป` },
  ed: { label: 'ลงท้าย -ed', how: 'ถ้าเป็นรูปอดีตหรือกริยาช่องที่ 3 อย่าตัดเสียงท้ายทิ้ง: /t/ หลังเสียงไม่ก้อง (worked) · /d/ หลังเสียงก้อง (played) · /ɪd/ หลัง t, d (wanted)' },
  'final-s': { label: 'เสียง -s/-es ท้ายคำ', how: 'ต้องออกเสียงให้ได้ยินเสมอ (/s/ /z/ หรือ /ɪz/) พหูพจน์และกริยาของ he/she/it ตกเสียงนี้บ่อยมาก' },
  'final-l': { label: 'l ท้ายคำ', how: 'ยกปลายลิ้นแตะเหงือกบนค้างไว้ ไม่เปลี่ยนเป็น /n/ หรือ /w/ (school, will, people)' },
  'final-cluster': { label: 'พยัญชนะท้ายคำควบกัน', how: 'ออกเสียงให้ครบทุกเสียงท้ายคำ (friends, next, months) อย่าตัดเสียงสุดท้ายทิ้ง' },
  stress: { label: 'คำยาว เน้นพยางค์ให้ถูก', how: 'ตำแหน่งพยางค์ที่เน้นมีผลต่อความเป็นธรรมชาติมาก ดูเครื่องหมาย ˈ ใน IPA จากคู่มือ AI หรือพจนานุกรมที่มีเสียง' },
};
/** ข้อความอธิบายของจุดหนึ่ง (บางจุดใส่รายละเอียดเฉพาะคำ) */
export function tipText(tip) {
  const base = TIP_INFO[tip.id];
  if (tip.id === 'ed') return { label: base.label, how: tip.sound ? `${base.how} — ในคำนี้น่าจะเป็น ${tip.sound}` : `${base.how} — คำนี้ลงท้าย -sed ให้ดูพจนานุกรมว่าเป็น /t/ หรือ /d/` };
  if (tip.id === 'stress') return { label: base.label, how: `คำนี้ประมาณ ${tip.syl} พยางค์ ${base.how}` };
  return base;
}

/**
 * วิเคราะห์ประโยคด้วยกฎในเครื่อง
 * @returns {{ words: {i,text,norm,tips}[], chunks, groups: {id,label,how,words:string[]}[] }}
 */
export function analyse(sentence) {
  const words = tokenize(sentence).map((t) => ({ i: t.i, text: t.text, norm: t.norm, tips: localTips(t.norm) }));
  const groups = [];
  for (const id of TIP_ORDER) {
    const seen = new Set(); const list = [];
    for (const wd of words) if (wd.tips.some((t) => t.id === id) && !seen.has(wd.norm)) { seen.add(wd.norm); list.push(wd.text); }
    if (list.length) groups.push({ id, ...TIP_INFO[id], words: list });
  }
  return { words, chunks: chunkSentence(sentence), groups };
}

/* ───────── ตรวจคู่มือที่ AI เขียน ───────── */
const str = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const cleanIpa = (v) => {
  const s = str(v, 90).replace(/^[/[\]\s]+|[/[\]\s]+$/g, '');
  return s ? `/${s}/` : '';
};

/**
 * ตรวจ JSON ที่ AI ตอบ: ตัดสิ่งที่อ้างคำ/วลีที่ไม่มีในประโยค และไม่ยอมให้กลุ่มคำเปลี่ยนตัวคำของประโยค
 * @returns {null | { chunks: ({from,to,text,ipa,note})[] | null, words: Record<string,{ipa:string,stress:string,unsure:boolean}>,
 *   sentenceStress: string[], linking: {text,how}[], traps: {word,issue,tip}[], intonation: string, dropped: number }}
 */
export function verifyGuide(sentence, raw) {
  if (!raw || typeof raw !== 'object') return null;
  const toks = tokenize(sentence);
  if (!toks.length) return null;
  const set = new Set(toks.map((t) => t.norm));
  const flat = ' ' + toks.map((t) => t.norm).join(' ') + ' ';
  let dropped = 0;

  let chunks = null;
  if (Array.isArray(raw.chunks) && raw.chunks.length) {
    const seq = []; const mapped = []; let ok = true; let at = 0;
    for (const c of raw.chunks) {
      const ct = tokenize(c?.text);
      if (!ct.length) { ok = false; break; }
      mapped.push({ from: at, to: at + ct.length - 1, text: str(c.text, 200), ipa: cleanIpa(c.ipa), note: str(c.note, 160) });
      at += ct.length; seq.push(...ct.map((t) => t.norm));
    }
    if (ok && seq.length === toks.length && seq.every((n, i) => n === toks[i].norm)) {
      // ใช้ข้อความต้นฉบับของประโยคแทนข้อความที่ AI ส่ง เพื่อให้ตรงตัวสะกดและเครื่องหมายจริง
      chunks = mapped.map((m) => ({ ...m, text: sentence.slice(toks[m.from].start, toks[m.to].end) }));
    } else dropped += raw.chunks.length;
  }

  const words = {};
  for (const x of Array.isArray(raw.words) ? raw.words : []) {
    const n = normWord(tokenize(x?.word)[0]?.norm || '');
    const ipa = cleanIpa(x?.ipa);
    if (!n || !set.has(n) || !ipa || words[n]) { dropped += 1; continue; }
    words[n] = { ipa, stress: str(x.stress, 80), unsure: x.unsure === true };
  }
  const sentenceStress = [];
  for (const w of Array.isArray(raw.sentenceStress) ? raw.sentenceStress : []) {
    const n = normWord(tokenize(w)[0]?.norm || '');
    if (n && set.has(n) && !sentenceStress.includes(n)) sentenceStress.push(n); else dropped += 1;
  }
  const linking = [];
  for (const x of Array.isArray(raw.linking) ? raw.linking : []) {
    const t = tokenize(x?.text).map((k) => k.norm).join(' ');
    const how = str(x?.how, 200);
    if (t && how && flat.includes(' ' + t + ' ')) linking.push({ text: str(x.text, 80), how }); else dropped += 1;
  }
  const traps = [];
  for (const x of Array.isArray(raw.traps) ? raw.traps : []) {
    const n = normWord(tokenize(x?.word)[0]?.norm || '');
    const issue = str(x?.issue, 160); const tip = str(x?.tip, 220);
    if (n && set.has(n) && issue && tip) traps.push({ word: str(x.word, 40), issue, tip }); else dropped += 1;
  }
  const out = { chunks, words, sentenceStress, linking: linking.slice(0, 4), traps: traps.slice(0, 6), intonation: str(raw.intonation, 300), dropped };
  const empty = !chunks && !Object.keys(words).length && !linking.length && !traps.length && !out.intonation && !sentenceStress.length;
  return empty ? null : out;
}

/* ───────── เลือกเสียงอ่านของเครื่อง ───────── */
const NOVELTY = /^(albert|bad news|bahh|bells|boing|bubbles|cellos|deranged|good news|hysterical|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|kathy|ralph)\b/i;
export const ACCENTS = [{ id: 'en-GB', th: 'อังกฤษ (en-GB)' }, { id: 'en-US', th: 'อเมริกัน (en-US)' }];
const langOf = (v) => String(v?.lang || '').replace('_', '-').toLowerCase();

/** คะแนนความเหมาะสมของเสียง (ติดลบ = ไม่ใช้เลย) */
export function rankVoice(v, accent = 'en-GB') {
  const lang = langOf(v);
  const name = String(v?.name || '');
  if (!lang.startsWith('en') || NOVELTY.test(name)) return -1;
  let s = 0;
  if (lang === accent.toLowerCase()) s += 100;
  else if (lang === 'en-gb' || lang === 'en-us') s += 40;
  else s += 20;
  if (/premium|enhanced|natural|neural|siri/i.test(name)) s += 30;
  if (/google/i.test(name)) s += 10;
  if (/espeak/i.test(name)) s -= 50;
  if (v?.localService) s += 2;
  return s;
}
/** เลือกเสียง: ถ้าคุณครูเคยเลือกชื่อไว้และยังเป็นเสียงอังกฤษอยู่ ใช้อันนั้น ไม่งั้นเอาคะแนนสูงสุด */
export function pickVoice(voices, accent = 'en-GB', preferredName = '') {
  const list = (voices || []).filter((v) => rankVoice(v, accent) >= 0);
  if (!list.length) return null;
  const pref = preferredName && list.find((v) => v.name === preferredName);
  if (pref) return pref;
  return list.reduce((best, v) => (rankVoice(v, accent) > rankVoice(best, accent) ? v : best), list[0]);
}
/** เสียงอังกฤษทั้งหมดเรียงจากเหมาะที่สุด (ใช้ในรายการให้เลือก) */
export const englishVoices = (voices, accent = 'en-GB') => (voices || []).filter((v) => rankVoice(v, accent) >= 0)
  .sort((a, b) => rankVoice(b, accent) - rankVoice(a, accent) || String(a.name).localeCompare(String(b.name)));

/* ───────── คำที่ยาก: ตารางทบทวน (ประเมินตัวเอง) ───────── */
export const PRON_GRADES = [
  { q: 1, label: 'ยังไม่คล่อง', hint: 'ออกเสียงแล้วยังไม่ตรงต้นแบบ' },
  { q: 4, label: 'พอได้', hint: 'ใกล้เคียงต้นแบบ' },
  { q: 5, label: 'คล่องแล้ว', hint: 'ได้ยินแล้วตรงต้นแบบ' },
];
export const MAX_PRON_WORDS = 300;

export function newPronCard({ word, ipa = '', sentence = '' }, today = todayISO()) {
  const norm = normWord(word);
  return { id: norm, type: 'pron', word: String(word).trim(), ipa: String(ipa || '').trim(), sentence: String(sentence || '').trim().slice(0, 300),
    ef: 2.5, interval: 0, reps: 0, lapses: 0, due: today, lastReviewed: null, createdAt: new Date().toISOString() };
}
export const reviewPron = (card, q, today = todayISO()) => review(card, q, today);
/** ถึงกำหนดทบทวน เรียงจากเก่าสุดและลืมบ่อยสุดก่อน */
export const duePron = (cards, today = todayISO()) => (cards || []).filter((c) => isDue(c, today))
  .sort((a, b) => a.due.localeCompare(b.due) || b.lapses - a.lapses || a.word.localeCompare(b.word));
export function pronStats(cards, today = todayISO()) {
  const all = cards || [];
  return { total: all.length, due: all.filter((c) => isDue(c, today)).length, fluent: all.filter((c) => c.interval >= 15).length, struggling: all.filter((c) => c.lapses >= 2).length };
}

/** เวลาที่ใช้ฝึกจริง (วินาที) จากเวลาที่กดปุ่ม: ช่วงห่างเกิน cap วินาทีนับแค่ cap (กันนับตอนทิ้งหน้าไว้) */
export function activeSeconds(stamps, cap = 120) {
  const t = [...(stamps || [])].filter(Number.isFinite).sort((a, b) => a - b);
  let ms = 0;
  for (let i = 1; i < t.length; i++) ms += Math.min(t[i] - t[i - 1], cap * 1000);
  return Math.round(ms / 1000);
}
