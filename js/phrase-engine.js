// ตรรกะสายวลี C1 (v23) — ฟังก์ชันล้วน ทดสอบด้วย Node ได้
// จับว่าประโยคใช้โครงไหน แยกคำที่เติมในแต่ละช่อง แล้วตรวจ "รูป" ของช่อง (คำนาม / -ing / ประโยคเต็ม …)
// ตรวจรูปแบบคร่าว ๆ จากคำแรกและคำบอกกริยา ไม่ใช่ตัววิเคราะห์ไวยากรณ์เต็มรูป: ไม่เตือน ≠ ถูกแน่นอน (ขั้น "ใช้จริง" ให้ Claude ตรวจ)
import { PHRASE_LESSONS, PHRASE_STEPS, SLOT_TH, USE_FRAMES, USE_WORDS } from './data/phrases.js';
import { sanitizeErrors } from './habits-engine.js';

const norm = (s) => String(s || '').toLowerCase().replace(/[\u2018\u2019\u00b4`]/g, "'").replace(/-/g, ' ')
  .replace(/\bcannot\b|\bcan't\b/g, 'can not').replace(/\bwon't\b/g, 'will not').replace(/n't\b/g, ' not')
  .replace(/'m\b/g, ' am').replace(/'re\b/g, ' are').replace(/'ve\b/g, ' have').replace(/'ll\b/g, ' will').replace(/\b(i|you|we|they|he|she|it)'d\b/g, '$1 would')
  .replace(/\b(it|that|there|here|what|who|he|she|thing)'s\b/g, '$1 is').replace(/'s\b/g, '').replace(/s'(?=\s|$|[.,;!?])/g, 's').replace(/\b(mrs?|ms|dr)\./g, '$1');
/** แยกคำ: w = คำ · s = ลำดับประโยค · c = มีลูกน้ำต่อท้าย */
export function toks(text) {
  const out = []; let s = 0;
  for (const m of norm(text).matchAll(/[a-z0-9']+|[.!?]+(?=\s|$)|,/g)) {
    if (m[0] === ',') { if (out.length) out[out.length - 1].c = true; } else if (/^[.!?]/.test(m[0])) s += 1; else out.push({ w: m[0], s });
  }
  return out;
}
export const wordsIn = (text) => toks(text).length;

/* ───────── โครง ───────── */
const cache = new Map();
/** parts: { alt:[คำที่ยอมรับ ('' = ไม่มีก็ได้)], c } หรือ { slot:true, end:'.'|',' } */
function compile(frame) {
  if (cache.has(frame.m)) return cache.get(frame.m);
  const parts = [];
  for (const m of norm(frame.m).matchAll(/\{([^}]*)\}(,?)|(___)([.,]?)|([a-z0-9']+)(,?)/g)) {
    if (m[3]) parts.push({ slot: true, end: m[4] || '' }); else if (m[5]) parts.push({ alt: [m[5]], c: !!m[6] }); else parts.push({ alt: m[1].split('|'), c: !!m[2] });
  }
  // จุดท้ายโครงคือจบประโยคตามปกติ ไม่ใช่โครงสองประโยค
  const last = parts[parts.length - 1]; if (last.slot) last.end = '';
  cache.set(frame.m, parts); return parts;
}
const MAX_SLOT = 25;
/**
 * หาโครงในข้อความ → { fills: คำในแต่ละช่อง[][], start, end, noComma } หรือ null
 * typed = พิมพ์ (มีเครื่องหมายวรรคตอน) · ถ้าเป็นคำพูด ช่องที่คั่นด้วยลูกน้ำอย่างเดียวจะแยกไม่ได้ (ช่องแรกว่าง)
 */
export function matchFrame(frame, text, { typed = true } = {}) {
  const T = toks(text); const P = compile(frame);
  const lead = P[0].slot; let noComma = false;
  // walk: จับตั้งแต่ part pi ที่คำ ti · prev = ประโยคของคำก่อนหน้า
  function walk(pi, ti, fills, sent) {
    if (pi === P.length) return { fills, end: ti };
    const p = P[pi];
    if (!p.slot) {
      const t = T[ti];
      if (t && p.alt.includes(t.w) && (sent === null || t.s === sent)) {
        // "However, …" เป็นคำเชื่อม ไม่ใช่โครง However + คุณศัพท์
        const bad = typed && t.c && !p.c && P[pi + 1]?.slot;
        if (!bad) { const r = walk(pi + 1, ti + 1, fills, t.s); if (r) return r; }
      }
      return p.alt.includes('') ? walk(pi + 1, ti, fills, sent) : null;
    }
    const s0 = T[ti]?.s; if (s0 === undefined || (sent !== null && s0 !== sent)) return null;
    let lim = ti; while (lim < T.length && lim - ti < MAX_SLOT && T[lim].s === s0) lim += 1;
    if (pi === P.length - 1) return { fills: [...fills, T.slice(ti, lim).map((x) => x.w)], end: lim };
    if (P[pi + 1].slot) {           // สองช่องติดกัน คั่นด้วยลูกน้ำเท่านั้น
      for (let k = ti; k < lim - 1; k++) if (T[k].c) { const r = walk(pi + 1, k + 1, [...fills, T.slice(ti, k + 1).map((x) => x.w)], s0); if (r) return r; }
      const r = lim - ti >= 2 ? walk(pi + 1, ti + 1, [...fills, []], s0) : null;
      if (r) { r.fills[r.fills.length - 1] = T.slice(ti, r.end).map((x) => x.w); noComma = true; }
      return r;
    }
    for (let k = ti + 1; k <= lim; k++) {
      const next = T[k]; const cross = next && next.s !== s0;
      if (cross && p.end !== '.') break;
      const r = walk(pi + 1, k, [...fills, T.slice(ti, k).map((x) => x.w)], cross ? null : s0); if (r) return r;
    }
    return null;
  }
  for (let i = 0; i < T.length; i++) {
    noComma = false;
    if (!lead) { const r = walk(0, i, [], null); if (r) return { ...r, start: i, noComma }; continue; }
    // โครงที่ขึ้นต้นด้วยช่อง: หาคำแรกของโครงก่อน แล้วย้อนไปต้นประโยค (ไม่เกิน 15 คำ)
    const r = walk(1, i, [], null); if (!r) continue;
    let a = i; while (a > 0 && i - a < 15 && T[a - 1].s === T[i].s) a -= 1;
    if (a < i) return { ...r, fills: [T.slice(a, i).map((x) => x.w), ...r.fills], start: a, noComma };
  }
  return null;
}

/* ───────── รูปของช่อง ───────── */
const set = (s) => new Set(s.split(' '));
/** กริยาช่องที่ 1 ที่ไม่ใช้เป็นคำนาม (ขึ้นต้นช่องคำนาม = ผิดรูป) */
const V_ONLY = set('spend buy give teach learn go eat write speak make build allow let have do be get take bring keep send meet become begin choose grow improve reduce provide create encourage ensure follow join lose pay prepare produce protect remove say see sell think understand wear tell ask add avoid close cut plant memorise memorize ban hold find include require solve prevent develop introduce explain enjoy read listen');
const FIN = set('is are was were am be has have had do does did can could will would should may might must need needs help helps want wants work works make makes get gets go goes like likes know knows feel feels think thinks learn learns study teach teaches read reads write writes speak speaks take takes give gives use uses play plays cost costs save saves matter matters seem seems become becomes find finds see sees come comes keep keeps start starts live lives run runs grow grows change changes stay stays lose loses win wins buy buys pay pays show shows ask asks fall falls rise rises sleep sleeps spend spends lead leads bring brings let lets worry worries prefer prefers depend depends cause causes leave leaves went came made got took gave found saw knew thought felt became taught learnt brought bought paid lost won ran grew kept told said left');
/** กริยาทั่วไป (ช่องที่ 1) ใช้ดูว่าช่องประโยคมีกริยาหรือยัง */
const COMMON = set('accept achieve agree allow answer appear apply arrive attend avoid base believe belong borrow build call care carry catch check choose clean climb close collect complain complete connect consider contain continue cook copy cover create cross cry cut damage deal decide delay deserve develop die disagree discover discuss draw dream drink drive drop earn eat encourage enjoy enter exist expect explain fail fear fill finish fit fix follow forget forgive gain guess handle happen hate hear hold hope hurt imagine improve include increase inspire introduce invite join jump laugh lack last lie lift listen look love manage mark marry mean measure meet mention mind miss move notice offer open order own pass perform pick plan point practise practice prepare present prevent produce promise protect prove provide pull push put raise reach receive recognise recommend reduce refuse relax rely remain remember remind remove repeat replace reply report require respect respond rest return save scare search sell send serve set settle share shout sing sit slow smile solve sound stand stop struggle succeed suffer suggest suit support suppose surprise talk taste tell test touch train translate travel treat trust try turn understand value visit wait walk warn wash waste watch wear wish wonder');
const isBase = (w) => COMMON.has(w) || COMMON.has(w.replace(/s$/, '')) || COMMON.has(w.replace(/es$/, '')) || COMMON.has(w.replace(/ies$/, 'y'));
/** รูปเติม -s ที่ไม่ซ้ำกับคำนามพหูพจน์ */
const S_ONLY = set('asks reads writes speaks goes makes takes gets gives knows thinks learns teaches enjoys understands listens comes sees says tells feels finds brings buys eats keeps loses begins becomes');
const FINITE = (w) => FIN.has(w) || /[a-z]{2,}ed$/.test(w) || /[a-z]{3,}(ate|ise|ize|ify)s?$/.test(w);
const PRON = set('i we they he she you it');
const ING = (w) => /^[a-z]{2,}ing$/.test(w) && !set('thing something nothing anything everything morning evening king ring spring string during').has(w);
const DET = set('a an the my our your his her its their this that these those some many more most all every each no');

/** คำเตือนรูปของช่อง หรือ '' ถ้าไม่พบปัญหา */
export function slotProblem(type, w) {
  const a = w[0]; if (!a) return '';
  const want = `ช่องนี้ต้องเป็น${SLOT_TH[type]}`;
  if (type === 'np' || type === 'n' || type === 'npcl') {
    if (type === 'npcl' && /^(how|whether|that|what|who|to)$/.test(a)) return '';
    if (a === 'to') return `${want} ไม่ใช่ to + กริยา`;
    if (V_ONLY.has(a)) return `${want} ลองเติม -ing ที่ "${a}"`;
    if (PRON.has(a) && w.length > 1 && FINITE(w[1])) return `${want} ไม่ใช่ประโยค`;
    if (/^there$/.test(a) && /^(is|are|was|were)$/.test(w[1] || '')) return `${want} ไม่ใช่ประโยค`;
    if (type !== 'npcl' && !ING(a) && w.length <= 6 && w.slice(1).some((x) => /^(is|are|was|were)$/.test(x)) && !w.some((x) => /^(who|which|that|how|what|where)$/.test(x))) return `${want} ไม่ใช่ประโยค`;
    return '';
  }
  if (type === 'ing') return ING(a) || ING(w[1] || '') ? '' : want;
  if (type === 'v1') return a === 'to' || ING(a) || DET.has(a) || PRON.has(a) || (/ed$/.test(a) && !/eed$/.test(a)) ? want : '';
  // ประโยคคำสั่งที่ใช้บ่อยเท่านั้น (keep trying) เพราะการลืมประธานเป็นข้อผิดของคนไทยที่ต้องจับ
  if (type === 'main' && w.length > 1 && /^(keep|try|remember|never|always|do|stay)$/.test(a)) return '';
  if (type === 'cl' || type === 'main') {
    if (/^(but|so)$/.test(a)) return `ตัด "${a}" ออก เพราะโครงนี้มีคำเชื่อมแล้ว`;
    if (w.length < 2 || a === 'to') return want;
    const verb = w.some((x, i) => i > 0 && w[i - 1] !== 'to' && (FINITE(x) || isBase(x)));
    // ประโยคยาวที่ไม่รู้จักกริยา: ไม่เตือน (เตือนผิดแย่กว่าไม่เตือน) เว้นแต่มี to + กริยาแทนกริยาแท้
    return verb || (w.length >= 7 && !w.includes('to')) ? '' : want;
  }
  if (type === 'sv1') return w.length < 2 || w[1] === 'to' || w.slice(1, 4).some((x) => /^(is|are|was|were|has|had|does|did|goes|went|can|will)$/.test(x) || S_ONLY.has(x)) ? want : '';
  if (type === 'sv3') return w.length < 2 || w.slice(1, 4).some((x) => /^(is|are|was|were|has|have|do|does|go|went)$/.test(x)) ? want : '';
  if (type === 'vs') return a === 'to' || ING(a) || DET.has(a) || PRON.has(a) || (V_ONLY.has(a) && !/^(can|will)$/.test(a)) ? want : '';
  if (type === 'adjcl') return w.length < 3 || PRON.has(a) || DET.has(a) || !w.slice(1).some(FINITE) ? `${want} เช่น useful technology is` : '';
  return '';
}

/** หาโครงของเจตนาหนึ่ง (mode 'w' เขียน / 's' พูด / 'any') → { frame, fills, problems, … } หรือ null */
export function findInCell(cell, text, { mode = 'any', typed = true } = {}) {
  const list = mode === 'w' ? cell.w : mode === 's' ? cell.s : [...cell.w, ...cell.s];
  let first = null;
  for (const frame of list) {
    const m = matchFrame(frame, text, { typed }); if (!m) continue;
    const problems = frame.slots.map((ty, i) => slotProblem(ty, m.fills[i] || [])).filter(Boolean);
    if (/^only /.test(frame.m) && /^(i|we|they|he|she|you)$/.test((m.fills[0] || []).slice(-1)[0] || '')) problems.push('หลัง Only by / Only when ต้องสลับ can มาไว้หน้าประธาน (can we …)');
    if (typed && m.noComma) problems.push('ใส่ลูกน้ำคั่นระหว่างสองส่วน');
    const hit = { cell: cell.id, frame, ...m, problems };
    if (!problems.length) return hit; first ||= hit;
  }
  return first;
}
/** โครงทั้งหมดของบทที่พบในข้อความ (เจตนาละไม่เกิน 1) */
export const framesUsed = (lesson, text, opt) => lesson.cells.map((c) => findInCell(c, text, opt)).filter(Boolean);

const bag = (text) => new Set(toks(text).map((t) => t.w));
const alts = (x) => (Array.isArray(x) ? x : [x]);
const same = (a, b) => toks(a).map((t) => t.w).join(' ') === toks(b).map((t) => t.w).join(' ');

/** ขั้น 2: ต้องใช้โครงที่กำหนด คำที่ให้มาอยู่ครบในรูปที่ถูก */
export function checkFill(item, answer, lesson) {
  const cell = lesson.cells.find((c) => c.id === item.cell); const frame = cell.w[item.f]; const msgs = [];
  if (toks(answer).length < 4) return { ok: false, msgs: ['เขียนทั้งประโยค'] };
  const m = matchFrame(frame, answer);
  if (!m) return { ok: false, msgs: [`ยังไม่ตรงโครง ${frame.t}`] };
  const have = bag(answer); const miss = item.need.filter((n) => !alts(n).some((w) => have.has(w)));
  frame.slots.forEach((ty, i) => { const p = slotProblem(ty, m.fills[i] || []); if (p && !msgs.includes(p)) msgs.push(p); });
  if (m.noComma) msgs.push('ใส่ลูกน้ำคั่นระหว่างสองส่วน');
  if (miss.length) msgs.push(item.give.length && miss.length <= 3 ? 'ดูรูปของคำที่ให้มา: ต้องเติม -ing, -s, -ed หรือผันอะไรไหม และใช้ครบทุกคำหรือยัง' : 'ใช้คำที่ให้มาให้ครบ');
  return { ok: !msgs.length, msgs };
}
/** ขั้น 3: เรื่องของตัวเอง · ใช้โครงของเจตนานั้น ช่องถูกรูป ไม่ลอกตัวอย่าง */
export function checkOwnPhrase(cell, answer) {
  const n = toks(answer).length; if (n < 5) return { ok: false, msgs: ['เขียนทั้งประโยค อย่างน้อย 5 คำ'] };
  const hit = findInCell(cell, answer);
  if (!hit) return { ok: false, msgs: ['ยังไม่พบโครงของเจตนานี้ เลือกโครงใดโครงหนึ่งแล้วเติมช่อง'] };
  if ([cell.ew, cell.es].some((x) => same(x, answer))) return { ok: false, msgs: ['เหมือนตัวอย่าง ลองเปลี่ยนเป็นเรื่องของคุณครูเอง'] };
  return { ok: !hit.problems.length, msgs: hit.problems, frame: hit.frame.t };
}
/** ขั้น 4: เห็นแค่เจตนา · รับทุกโครงของเจตนานั้น และต้องพูดถึงเนื้อหาที่ให้ */
export function checkRecall(item, answer, lesson, { spoken = false } = {}) {
  const cell = lesson.cells.find((c) => c.id === item.cell);
  if (toks(answer).length < 4) return { ok: false, msgs: [spoken ? 'พูดทั้งประโยค' : 'เขียนทั้งประโยค'] };
  const hit = findInCell(cell, answer, { typed: !spoken });
  if (!hit) {
    const other = framesUsed(lesson, answer, { typed: !spoken })[0];
    return { ok: false, msgs: [other ? 'โครงนี้เป็นของเจตนาอื่นในบทนี้ ลองนึกโครงที่ตรงกับเจตนาในข้อ' : 'ยังไม่ตรงโครงของบทนี้ กดขอใบ้ได้'] };
  }
  const have = bag(answer); const keys = hit.frame.slots.length < 2 && item.ks ? item.ks : item.keys;
  const miss = keys.filter((k) => !k.some((w) => have.has(w)));
  const msgs = spoken ? [] : [...hit.problems]; if (miss.length) msgs.push('โครงถูกแล้ว แต่เนื้อหายังไม่ครบตามโจทย์');
  return { ok: !msgs.length, msgs, frame: hit.frame.t };
}
/** ใบ้ทีละขั้น: คำแรกของโครง → ทั้งโครง */
export function phraseHint(cell, mode, level) {
  const f = (mode === 's' ? cell.s : cell.w)[0].t; if (level >= 2) return f;
  const plain = f.replace(/___/g, '…'); return level === 1 ? plain.split(' ').map((w, i, a) => (/^…/.test(w) ? w : i <= (a[0].startsWith('…') ? 1 : 0) ? w : w.replace(/[A-Za-z']/g, '_'))).join(' ') : '';
}
export function checkUse(text, lesson, { spoken = false } = {}) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean).length; const hits = framesUsed(lesson, text, { typed: !spoken });
  const lengthOk = spoken ? words >= USE_WORDS : words >= lesson.use.min - 5 && words <= lesson.use.max + 15;
  return { words, used: hits.map((h) => h.frame.t), problems: hits.flatMap((h) => h.problems.map((p) => ({ frame: h.frame.t, p }))), lengthOk, enough: hits.length >= USE_FRAMES, ok: lengthOk && hits.length >= USE_FRAMES };
}

/* ───────── ความคืบหน้า ───────── */
const mine = (rows) => (rows || []).filter((r) => r.kind === 'lesson' && r.track === 'phrase');
/** ขั้นที่ผ่านแล้วของบท */
export const doneSteps = (rows, id) => new Set(mine(rows).filter((r) => r.lessonId === id && r.ok).map((r) => r.step));
export const lessonDone = (rows, id) => PHRASE_STEPS.every((s) => doneSteps(rows, id).has(s.key));
/** ขั้นถัดไปของสายวลี หรือ null ถ้าครบทุกบทที่เปิด */
export function nextPhrase(rows) {
  for (const l of PHRASE_LESSONS) { const d = doneSteps(rows, l.id); const s = PHRASE_STEPS.find((x) => !d.has(x.key)); if (s) return { lesson: l, step: s, href: `#/phrases/${l.id}/${s.no}` }; }
  return null;
}
/** ขั้นที่ผ่านครั้งแรก (แยกเขียน/พูด) → [{ key, skill, lesson, step, at }] ใช้นับเป็นทักษะของวัน */
export function phrasePasses(rows) {
  const seen = new Map();
  for (const r of mine(rows).filter((x) => x.ok).sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)))) {
    const lesson = PHRASE_LESSONS.find((l) => l.id === r.lessonId); const step = PHRASE_STEPS.find((s) => s.key === r.step); if (!lesson || !step) continue;
    const skill = r.skill === 'speak' ? 'speak' : 'write'; const key = `phrase:${r.lessonId}:${r.step}:${skill}`;
    if (!seen.has(key)) seen.set(key, { key, skill, lesson, step, at: r.createdAt });
  }
  return [...seen.values()];
}

/** กรองผลตรวจจาก AI: โครงต้องเป็นของบทนี้ และข้อความที่ยกมาต้องมีจริง */
export function sanitizePhrase(raw, text, lesson) {
  const all = lesson.cells.flatMap((c) => [...c.w, ...c.s].map((f) => f.t)); const flat = (s) => toks(s).map((t) => t.w).join(' '); const hay = ` ${flat(text)} `; const cut = (s, n) => String(s || '').trim().slice(0, n);
  const used = (Array.isArray(raw?.used) ? raw.used : []).filter((u) => all.includes(u?.frame) && flat(u.quote).length > 3 && hay.includes(` ${flat(u.quote)} `)).slice(0, 8)
    .map((u) => ({ frame: u.frame, quote: cut(u.quote, 220), ok: u.ok === true || u.ok === 'true', note: cut(u.note, 300) }));
  return { used, errors: sanitizeErrors(raw?.errors, text), typed: true, better: cut(raw?.better, 800), overall: cut(raw?.overall, 400) };
}
