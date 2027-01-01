// ตรวจ Tense ของคำตอบในข้อฝึกบทเขียน 1–8 (v27) — ฟังก์ชันล้วน ตรวจในเครื่อง
// ดูจากรูปกริยาและคำช่วยข้างหน้า ไม่ใช่ตัววิเคราะห์ไวยากรณ์เต็มรูป: ไม่แน่ใจ = ไม่ตัดสินว่าผิด
import { TENSES } from './data/lessons-tense.js';
import { forms, tokens, normText } from './lessons-engine.js';

/* base: [ช่อง 2, ช่อง 3] */
const IRR = { rise: ['rose', 'risen'], fall: ['fell', 'fallen'], cut: ['cut', 'cut'], lead: ['led', 'led'], make: ['made', 'made'], do: ['did', 'done'], take: ['took', 'taken'], pay: ['paid', 'paid'], have: ['had', 'had'], give: ['gave', 'given'], bring: ['brought', 'brought'], mean: ['meant', 'meant'], become: ['became', 'become'], get: ['got', 'got'], leave: ['left', 'left'], let: ['let', 'let'], hurt: ['hurt', 'hurt'], lose: ['lost', 'lost'], keep: ['kept', 'kept'], buy: ['bought', 'bought'], build: ['built', 'built'], put: ['put', 'put'], drive: ['drove', 'driven'], drop: ['dropped', 'dropped'], plan: ['planned', 'planned'], stop: ['stopped', 'stopped'], feel: ['felt', 'felt'], see: ['saw', 'seen'], go: ['went', 'gone'], come: ['came', 'come'], grow: ['grew', 'grown'], teach: ['taught', 'taught'], find: ['found', 'found'], upset: ['upset', 'upset'], hit: ['hit', 'hit'], spread: ['spread', 'spread'], set: ['set', 'set'], think: ['thought', 'thought'] };
// กริยาหลักที่มักใช้กับประโยคของบท 6–8 (วลีของบทเป็นคำนาม ผู้เรียนเลือกกริยาเอง)
const MAIN = ['have', 'play', 'give', 'offer', 'provide', 'cause', 'lead', 'make', 'force', 'create', 'damage', 'bring', 'change', 'help', 'allow', 'enable', 'mean', 'cut', 'result', 'reduce', 'increase', 'pollute', 'please', 'push', 'require', 'let', 'leave', 'encourage', 'improve', 'need', 'face', 'become', 'show', 'affect', 'destroy', 'ruin', 'upset', 'harm', 'get', 'gain', 'boost', 'save', 'shorten', 'prevent', 'stop', 'raise', 'lower', 'sadden', 'delight', 'hurt', 'lose', 'drive', 'contribute', 'keep', 'run', 'attract', 'produce', 'transform', 'receive', 'own', 'exist', 'close', 'want', 'teach', 'see', 'disappoint', 'satisfy', 'halve', 'worsen', 'persuade', 'widen', 'build', 'buy', 'feel'];
const PP = new Set(['been', ...Object.values(IRR).map((x) => x[1])]);
const BE = { is: 'pres', are: 'pres', am: 'pres', was: 'past', were: 'past' };
const SKIP = /^(not|never|also|always|often|usually|already|even|really|just|now|still|so|very|much|soon|then|only|\w{2,}ly)$/;
const MODAL = /^(would|should|must|can|cannot|could|may|might|shall)$/;
const DET = /^(a|an|the|this|that|its|their|our|my|his|her|any|no|some)$/; const ADJ = /^(sharp|big|huge|rapid|gradual|sudden|large|small|significant|steady|great|slight|real|new|further|quick|slow|clear)$/;

const expand = (s) => normText(s).replace(/\bwon't\b/g, 'will not').replace(/\bcan't\b/g, 'can not').replace(/n't\b/g, ' not').replace(/'ll\b/g, ' will').replace(/'ve\b/g, ' have').replace(/'re\b/g, ' are').replace(/\b(it|that|there|he|she|what)'s\b/g, '$1 is').replace(/\blet's\b/g, 'let us');
const toks = (s) => tokens(expand(s));
/** คำในประโยคหลังแยกคำย่อ (ใช้ร่วมกับ verb-frame.js) */
export const words = toks;

/** รูปนี้เป็นอะไรได้บ้าง: base, s, past, pp, ing */
export function kindsOf(w, verb) {
  const out = new Set(); if (w === verb) out.add('base'); const [p, pp] = IRR[verb] || [];
  if (p ? w === p : (w === (verb.endsWith('e') ? verb + 'd' : /[^aeiou]y$/.test(verb) ? verb.slice(0, -1) + 'ied' : verb + 'ed'))) out.add('past');
  if (pp ? w === pp : out.has('past')) out.add('pp');
  if (/ing$/.test(w) && forms(verb).includes(w)) out.add('ing');
  if (w === (verb === 'have' ? 'has' : verb === 'do' ? 'does' : /(s|sh|ch|x|z|o)$/.test(verb) ? verb + 'es' : /[^aeiou]y$/.test(verb) ? verb.slice(0, -1) + 'ies' : verb + 's')) out.add('s');
  if (verb === 'analyse' && /^analyz/.test(w)) return kindsOf(w.replace('analyz', 'analys'), verb);
  return out;
}

/** Tense ที่เป็นไปได้ของกริยาในตำแหน่ง i (ว่าง = ไม่ใช่กริยาแท้) */
export function tenseAt(t, i, verb) {
  const k = kindsOf(t[i], verb); if (!k.size) return new Set();
  if (DET.test(t[i - 1] || '') || (ADJ.test(t[i - 1] || '') && DET.test(t[i - 2] || ''))) return new Set();        // the increase, a sharp rise = คำนาม
  let j = i - 1; while (j >= 0 && SKIP.test(t[j])) j -= 1; const a = t[j] || ''; let b = j - 1; while (b >= 0 && SKIP.test(t[b])) b -= 1; const a2 = t[b] || '';
  if (k.has('base')) {
    if (a === 'to') return new Set(['inf']); if (a === 'will') return new Set(['fut']); if (MODAL.test(a)) return new Set(['modal']); if (a === 'did') return new Set(['past']); if (a === 'do' || a === 'does') return new Set(['pres']);
  } else if (/^(to|will|do|does|did)$/.test(a) || MODAL.test(a) || (k.has('s') && (a === 'please' || (a === 'us' && a2 === 'let')))) return new Set(['bad']);                   // will improved, to improves
  if (k.has('ing')) return new Set(BE[a] === 'pres' ? ['cont'] : BE[a] === 'past' ? ['pastcont'] : a === 'been' ? ['perf'] : []);
  if (k.has('pp')) {
    if (a === 'have' || a === 'has') return new Set(['perf']); if (a === 'had') return new Set(['pastperf']); if (a === 'been') return new Set([a2 === 'had' ? 'pastperf' : 'perf']); if (BE[a]) return new Set([BE[a]]); if (a === 'be') return new Set([a2 === 'will' ? 'fut' : 'modal']);
  } else if (/^(have|has|had)$/.test(a)) return new Set(['bad']);                                                    // has improve, have rose
  const out = new Set(); if (k.has('base') || k.has('s')) out.add('pres'); if (k.has('past')) out.add('past'); if (!out.size) out.add('bad'); return out;
}

const NAME = { ...Object.fromEntries(Object.entries(TENSES).map(([k, v]) => [k, v.en])), inf: 'to + กริยาช่อง 1', pastcont: 'Past Continuous', pastperf: 'Past Perfect' };
const accepts = (item) => new Set([item.t === 'imp' ? 'pres' : item.t, ...(item.t === 'imp' ? ['modal'] : []), ...(item.also || []), ...(item.to ? ['inf'] : []), ...(item.t === 'pres' && !item.to ? ['modal'] : [])]);

/** กริยาที่พบในคำตอบ: ถ้าวลีของข้อขึ้นต้นด้วยกริยา ดูเฉพาะกริยานั้น ไม่งั้นดูกริยาหลักทั้งหมด */
function verbsIn(item, answer) {
  const t = toks(answer); const targets = [item.word, ...(item.alt || [])].map((x) => tokens(x)[0]); const own = VERB_WORDS.has(tokens(item.word)[0]) && !NOUN_ITEM.test(item.word); const list = own ? targets : MAIN;
  const out = [];
  t.forEach((w, i) => {
    if (!own && BE[w]) { out.push({ i, w, verb: 'be', tenses: new Set([BE[w]]) }); return; }
    if (!own && /^(have|has|had)$/.test(w)) { let n = i + 1; while (n < t.length && SKIP.test(t[n])) n += 1; if (t[n] !== 'limited' && (PP.has(t[n]) || /[a-z]{2}ed$/.test(t[n] || ''))) return; }      // คำช่วยของ Perfect ไม่ใช่กริยาหลัก
    for (const v of list) { const s = tenseAt(t, i, v); if (s.size) { out.push({ i, w, verb: v, tenses: s }); break; } }
  });
  return { t, own, out };
}
const VERB_WORDS = new Set(['increase', 'reduce', 'rise', 'decline', 'double', 'expand', 'cut', 'examine', 'review', 'consider', 'monitor', 'assess', 'evaluate', 'analyse', 'improve', 'support', 'encourage', 'enable', 'fund', 'enhance', 'benefit', 'lead', 'result', 'cause', 'contribute', 'prevent', 'allow', 'make', 'do', 'take', 'pay']);
const NOUNY = new Set(['increase', 'change', 'result', 'need', 'damage', 'cause', 'help', 'stop', 'run', 'show', 'play', 'face', 'cut', 'raise', 'lower', 'boost', 'harm', 'close', 'drive', 'result']);
const NOUN_ITEM = /\b(in|of)$/;                 // rise in, decline in = คำนาม (บท 7) · result in / take part in ยกเว้นด้านล่าง
const OWN_IN = /^(result in|take part in)$/;

/** ประธานหน้ากริยา (ตัดคำบอกเวลาและคำขยาย) ใช้เทียบว่าเป็นประธานเดียวกับฉบับตัวอย่าง */
function subjectOf(item, t, i) { const cue = new Set(tokens(expand(item.cue))); return t.slice(0, i).filter((w) => !SKIP.test(w) && !cue.has(w) && !/^(have|has|will)$/.test(w)).join(' '); }

/**
 * @returns {{ ok:boolean, sure:boolean, seen?:string, msg?:string }} ok=false เฉพาะเมื่อแน่ใจ
 */
export function checkTense(item, answer) {
  if (!item?.t) return { ok: true, sure: false };
  const it = OWN_IN.test(item.word) ? { ...item, word: item.word.replace(/ in$/, '') } : item;
  const want = TENSES[item.t]; const good = accepts(item); const { t, own, out } = verbsIn(it, answer); const finite = out.filter((v) => own || !v.tenses.has('inf'));
  if (!finite.length) return { ok: true, sure: false };
  // วลีของข้อเป็นคำนาม: กริยาหลักคือกริยาแท้ตัวแรกที่ไม่อยู่ใน who/which/that … และไม่ใช่คำนามรูปเดียวกัน (price increases last year)
  const main = own ? finite : finite.filter((v) => !/^(who|which|that)$/.test(t[v.i - 1] || '') && !(NOUNY.has(v.verb) && /^(in|of|last|during|after|for|on|from|at|this|these|over)$/.test(t[v.i + 1] || ''))).slice(0, 1);
  const hit = (main.length ? main : finite).find((v) => [...v.tenses].some((x) => good.has(x)));
  const need = `ใช้ ${item.to ? 'กริยาช่อง 1 หลัง to' : want.form}`; const clue = item.par ? `กริยาอีกตัวคือ “${item.cue}”` : `มี “${item.cue}”`;
  if (!hit) {
    const v = main[0] || finite[0]; const s = [...v.tenses][0]; const seen = s === 'bad' ? '' : NAME[s] || '';
    return { ok: false, sure: true, seen, msg: `Tense ยังไม่ตรง: ข้อนี้เป็น ${want.en} (${clue}) → ${need} แต่ “${v.w}” ${seen ? `เป็น ${seen}` : 'ผิดรูปหลังคำช่วย'}` };
  }
  // ประธานเดียวกับฉบับตัวอย่าง: เทียบ -s และ have/has
  if (own && (item.t === 'pres' || item.t === 'perf') && !item.to) {
    const m = verbsIn(it, item.model); const mv = m.out[0]; if (mv && subjectOf(item, m.t, mv.i) === subjectOf(item, t, hit.i)) {
      const mark = (tt, v) => { let j = v.i - 1; while (j >= 0 && SKIP.test(tt[j])) j -= 1; return item.t === 'perf' ? tt[j] : /^(do|does)$/.test(tt[j]) ? tt[j] : kindsOf(v.w, v.verb).has('s') ? 's' : 'base'; };
      const a = mark(t, hit); const b = mark(m.t, mv);
      if (a !== b && [a, b].every((z) => /^(s|base|have|has|do|does)$/.test(z || ''))) return { ok: false, sure: true, msg: b === 's' ? `ประธานเป็นเอกพจน์ กริยาต้องเติม -s (ตอนนี้เขียน “${hit.w}”)` : b === 'base' ? `ประธานเป็นพหูพจน์ กริยาไม่เติม -s (ตอนนี้เขียน “${hit.w}”)` : `ประธานของข้อนี้ใช้ ${b} ไม่ใช่ ${a}` };
    }
  }
  return { ok: true, sure: true };
}
