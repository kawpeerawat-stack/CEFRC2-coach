// ตรรกะ "ไวยากรณ์ของฉัน" (v22) — ฟังก์ชันล้วน ทดสอบด้วย Node ได้
// 1) ตัวเตือนในเครื่อง: จับเฉพาะรูปแบบที่ผิดแน่ ๆ บอกตำแหน่งกับชนิด ไม่บอกคำตอบ (ไม่จับ ≠ ไม่มีข้อผิด)
// 2) กรองข้อผิดจาก AI และตรวจคำแก้ของผู้เรียน  3) สถิติข้อผิดต่อ 100 คำ + จุดเน้นประจำสัปดาห์  4) รอบแก้ประโยคเดิม 1/3/7 วัน
import { splitSentences } from './fixer-engine.js';
import { HABITS, CHECKS, DEFAULT_FOCUS, CATEGORY_HABIT, findHabit } from './data/habits.js';
import { addDays, parseISO, toISO } from './dates.js';

const HABIT_IDS = HABITS.map((x) => x.id);
export const straight = (s) => String(s ?? '').normalize('NFC').replace(/[\u2018\u2019\u00b4`]/g, "'").replace(/[\u201c\u201d]/g, '"');
const words = (s) => String(s || '').trim().split(/\s+/).filter(Boolean).length;

/* ───────── 1) ตัวเตือนในเครื่อง ───────── */
const UNCOUNT = 'informations|equipments|homeworks|housework[s]|advices|furnitures|knowledges|luggages|softwares|staffs|evidences|feedbacks|musics|trafics|traffics|peoples|childrens|mens|womens|sheeps';
const NOUNISH = 'student|teacher|friend|book|class|lesson|school|year|month|week|day|hour|minute|time|thing|problem|person|child|country|word|question|job|subject|activity|parent|room|test|exam|game|group|idea|reason|language|skill|document|project|plan|car|house|phone|computer|city|place|animal|plant|story|member|worker|boy|girl|woman|man|baht|kilometre|kilometer';
const PLURAL_OK = new Set(['baht']);
const NUM = '(?:two|three|four|five|six|seven|eight|nine|ten|twenty|thirty|forty|fifty|hundreds of|many|several|a few|few|these|those|various|both|\\d+)';
const BASE = 'go|have|do|like|want|need|make|work|teach|study|come|say|think|know|live|give|use|take|get|feel|love|play|speak|write|read';
const MODAL = 'can|could|should|must|would|may|might';
const PAST_IRR = 'went|came|had|was|were|saw|ate|took|got|made|taught|met|felt|sent|wrote|gave|knew|thought|found|left|told|said|bought|brought|spoke|ran|began';
const COMMON_CAP = 'Subject|Subjects|Teacher|Teachers|Student|Students|Plan|Plans|Fund|Funds|Curriculum|Homework|Document|Documents|Job|Jobs|Parent|Parents|Lesson|Lessons|Activity|Activities|Project|Projects|Exam|Exams|Classroom|Meeting|Paperwork';

const SMALL = new Set(['this', 'is', 'was', 'has', 'his', 'as', 'its', 'us', 'does', 'always', 'perhaps', 'sometimes']);
/** จำนวนมากกว่าหนึ่ง + คำนามเอกพจน์ · ข้ามคำนามซ้อน (three student groups) ปี ค.ศ. และคำคั่นที่ไม่ใช่คุณศัพท์ (two of the student…) */
function manyOne(m, t, i) {
  const ws = m.toLowerCase().split(' ');
  if (ws.length > 3 || PLURAL_OK.has(ws[ws.length - 1])) return false;
  if (/^\d+$/.test(ws[0]) && (Number(ws[0]) <= 1 || Number(ws[0]) > 1500)) return false;
  if (/\b(of|and|or|the|a|an|is|are|in|to|for|per|every|each|at|on|who|that|one|first|\w+th|\w+'s)\b/.test(ws.slice(1, -1).join(' '))) return false;
  const next = (t.slice(i + m.length).match(/^ ([a-z]+)/) || [])[1] || '';
  return SMALL.has(next) || !/(s|people|children|men|women|work|life|staff)$/.test(next);
}

/** [ชนิด, regex (flag g เติมให้), ข้อความเตือน, ตัวกรองเพิ่ม(match, ข้อความทั้งหมด, ตำแหน่ง) → true = เตือน] */
const RULES = [
  ['sv', `\\bthere (?:is|are|was|were) (?:many|some|a lot of|lots of|several|a few|few|no|\\d+)?\\s*(?:\\w+ )?\\w+s? (?:do not|don't|does not|doesn't|did not|didn't|cannot|can't|can|like|likes|want|wants|need|needs|have|has|go|goes|come|comes)\\b`, 'มี There is/are แล้วมีกริยาอีกตัว', (m) => !/\b(who|that|which|we|they|you|i|he|she|it|as|if|when|people can)\b/i.test(m)],
  ['sv', '(?:^|[.!?]\\s+)(?:Is|Are|Was|Were) (?!there\\b)[^.!?]*\\.(?=\\s|$)', 'ประโยคนี้ขึ้นต้นด้วยกริยา หาประธานให้เจอก่อน'],
  ['sv', '(?:^|[.!?]\\s+)In (?:the|my|our|this) \\w+ (?:has|have)\\b', 'ขึ้นต้นด้วยสถานที่แล้วตามด้วย has/have ประธานคือใคร'],
  ['sv', `\\b(?:he|she|it) (?:${BASE})\\b`, 'ประธานเป็น he/she/it ดูรูปกริยา', (m, t, i) => !/\b(make|makes|made|making|let|lets|help|helps|helped|helping|see|saw|hear|heard|watch|watched|do|does|did|can|could|will|would|should|may|might|must|shall|to|and|or|that|'ll|'d|suggest|suggests|suggested|recommend|recommended|insist|insisted|have|had|than|of|about|for|with|like|use|using|give|gave|giving|than|not|n't|cannot)\s*(?:\w+ )?$/i.test(t.slice(Math.max(0, i - 28), i).replace(/n't\s*$/, " n't "))],
  ['sv', '\\b(?:they|we|you) (?:is|was|has|does|goes)\\b|\\bI (?:is|are|has|does|goes)\\b', 'ดูว่ากริยาตรงกับประธานไหม', (m, t, i) => !/\b(and|or|of|with|between|for|to|than|what|who|which|thing|person|one|call(?:ed)?|told?|tell|ask(?:ed)?|show(?:ed)?|give|gave|help(?:ed)?|n't)\s*$/i.test(t.slice(Math.max(0, i - 14), i))],
  ['sv', '\\b(?:am|is|are|was|were) (?:agree|disagree|depend|depends)\\b', 'มีกริยาสองตัวติดกัน'],
  ['sv', '\\b(?:every(?:one|body|thing)|some(?:one|body)|nobody|no one) (?:are|were|have|know|like|want|need|think|do|go)\\b', 'คำนี้นับเป็นเอกพจน์ ดูรูปกริยา', (m, t, i) => !/\b(let|make|help|see|does|did|can|could|will|would|should|may|might|must|do|to|than|has|have|had)\s*(?:\w+ )?$/i.test(t.slice(Math.max(0, i - 18), i)) && !/\bdo not\b/.test(m)],
  ['tense', `\\b(?:did not|didn't|did) (?:\\w+ly )?(?:${PAST_IRR}|\\w{2,}[^e\\W]ed)\\b`, 'หลัง did ใช้กริยารูปไหน', (m) => !/(need|feed|speed|breed|bleed|embed|shed|wed|succeed|proceed|exceed)$/i.test(m)],
  ['tense', `\\b(?:${MODAL}) to (?!the\\b|a\\b)\\w+\\b|\\b(?:${MODAL})(?: not)? (?:goes|went|has|had|does|did|is|are|was|were|been|gone|\\w{3,}ing)\\b`, 'ดูรูปกริยาหลัง can / must / should', (m, t, i) => !/\b(the|a|this|that|of|in|as|than)\s*$/i.test(t.slice(Math.max(0, i - 6), i)) && !/(bring|string|sing|ring|cling|swing|king|spring|sting|fling|wing)$/i.test(m) && !/^(may|might) /i.test(m) || /^(may|might) (goes|went|has|does|did|is|are|was|were)\b/i.test(m)],
  ['tense', `\\b(?:yesterday|last (?:night|week|month|year)|ago),? (?:I|we|he|she|they|you|my \\w+) (?:go|goes|am|is|are|has|have|come|comes|see|eat|take|takes|get|gets|make|makes|teach|teaches|meet|feel|want|wants|need|needs)\\b`, 'มีคำบอกเวลาในอดีต ดูรูปกริยา'],
  ['tense', '\\b(?:enjoy|enjoys|enjoyed|avoid|avoids|avoided|finish|finished|suggest|suggests|suggested|mind) to \\w+\\b', 'กริยาตัวหน้านี้ตามด้วย to ได้ไหม', (m, t, i) => !/\b(is|was|to|the|a|my|your|his|her|our|their|of|in) mind\b/i.test(t.slice(Math.max(0, i - 6), i + 5))],
  ['tense', '\\b(?:I am|I\'m|we are|he is|she is|they are) (?:interesting|boring|exciting|confusing|disappointing|surprising) (?:in|about|with|by|of)\\b', 'คนเป็นผู้รู้สึก ดู -ed กับ -ing'],
  ['tense', '\\b[Ii]f (?:it|he|she|they|we|I|you) will\\b', 'ดูรูปกริยาหลัง if'],
  ['plural', `\\b(?:${UNCOUNT})\\b`, 'คำนามนี้เติม -s ได้ไหม', (m, t, i) => !/^peoples$/i.test(m) || !/\bindigenous\s*$/i.test(t.slice(Math.max(0, i - 12), i))],
  ['plural', `\\b${NUM} (?:\\w+ )?(?:${NOUNISH})\\b(?!-|')`, 'มีมากกว่าหนึ่ง ดูรูปคำนาม', manyOne],
  ['plural', '\\b(?:every|each|another) (?!\\w*(?:ss|us|is)\\b)\\w+[^s\\W]s\\b', 'every / each / another ตามด้วยคำนามรูปไหน', (m) => !/\b(\w+ (?:always|sometimes|perhaps|series|species|news|does|has|was|its|this|makes|gives|takes|needs|comes|goes|gets|wants|hours|days|weeks|minutes|months|years|kilometres|contains|includes|shows|brings|adds|begins|starts|tells|lists|lets|asks|offers|holds|works|helps|metres|steps|costs|plays|runs|keeps|puts|seems|means|feels))$/i.test(m)],
  ['plural', '\\bone of (?:the|my|our|his|her|their|its) (?:(?:most |best |biggest |hardest |main |oldest )?(?:\\w+ )?)(?:' + NOUNISH + ')\\b(?!-|\')', 'one of the … ดูรูปคำนาม', (m, t, i) => !/^\s+[a-z]+s\b/.test(t.slice(i + m.length, i + m.length + 20)) && !/\b(of the year|of the day|of the week)$/i.test(m)],
  ['article', '\\b[Aa] (?:[aioAIO]\\w+|[eE](?![uU])\\w+|u(?!ni|se|su|ti|k\\b|S|sa|fo|re|ro)\\w+|hour|honest)\\b', 'เสียงแรกของคำถัดไปเป็นเสียงสระหรือพยัญชนะ', (m) => !/\b(one|once|one-\w+)\b/i.test(m)],
  ['article', '\\b[Aa]n (?:[b-df-gj-np-tv-z][a-z]+|h(?!our|onest|onou?r|eir)[a-z]+|uni\\w+|use\\w*|usual|euro\\w*)\\b', 'เสียงแรกของคำถัดไปเป็นเสียงสระหรือพยัญชนะ'],
  ['article', '\\b(?:am|is|was|become|became) (?:(?:very |good |new |young |small |great )?)(?:teacher|student|doctor|nurse|engineer|farmer|driver|singer|lawyer|English teacher|parent)\\b(?! of| at the time|\'|s)', 'คำนามเอกพจน์นับได้อยู่ลอย ๆ ไหม', (m, t, i) => /^(?:am|become|became|is|was)\b/.test(m) && !/\bas\s*$/i.test(t.slice(Math.max(0, i - 4), i))],
  ['article', `\\b(?:an?) (?:${'homework|information|advice|equipment|furniture|research|luggage|software|work'})\\b(?! \\w+|-)`, 'คำนามนี้นับได้หรือไม่ ใช้ a ได้ไหม'],
  ['link', '\\b[Bb]ecause (?!of\\b)[^.!?;]{3,90}, so (?!that\\b|much\\b|many\\b|far\\b|long\\b|as\\b)', 'มี because แล้ว ต้องมี so อีกไหม'],
  ['link', '\\b(?:[Aa]lthough|[Ee]ven though|[Tt]hough) [^.!?;]{3,90}, but\\b', 'มี although แล้ว ต้องมี but อีกไหม'],
  ['link', '(?:^|[.!?]\\s+)Because (?!of\\b)[^,.!?]{3,120}\\.(?=\\s|$)', 'ประโยคที่ขึ้นต้นด้วย Because นี้จบสมบูรณ์หรือยัง'],
  ['link', '\\bbut also (?:I|he|she|it|we|they|you) ', 'ดูรูปหลัง not only กับ but also ว่าเหมือนกันไหม'],
  ['link', '\\b[Dd]uring (?:I|he|she|it|we|they|you) ', 'during ตามด้วยอะไร'],
  ['link', '\\b[Dd]espite (?:I|he|she|it|we|they|you) (?!who\\b)', 'despite ตามด้วยอะไร'],
  ['prep', '\\b(?:interested about|good in (?:maths?|english|science|sports?)|married with|depends? with|depend from|arrived? to|listen(?:ed|ing)? (?:music|songs?|podcasts?|the (?:music|radio|teacher))|wait(?:ed|ing)? (?:the|my|a) (?:bus|train|friend|taxi)|(?:at|in) (?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)(?! (?:morning|evening|afternoon|night)))\\b', 'ดูคำบุพบทที่คู่กับคำนี้'],
  ['phrase', '\\bvery (?:like|love|enjoy|want|hate|agree)\\b(?! \\w+ly)', 'very ขยายกริยาได้ไหม', (m, t, i) => !/\b(the|a)\s*$/i.test(t.slice(Math.max(0, i - 5), i))],
  ['phrase', '\\b(?:english|thai|maths?|science|history|physics|chemistry|biology|art|music) subjects?\\b', 'ชื่อวิชาต้องมีคำว่า subject ไหม', undefined],
  ['phrase', '\\b(?:come|came|comes|coming|go|went|goes|going|get|got|gets|return|returned|back) (?:back )?to (?:my|his|her|our|their) homes?\\b', 'มีวิธีพูดว่า "กลับบ้าน" ที่สั้นกว่านี้ไหม', undefined],
  ['phrase', '\\b(?:open|opened|close|closed) the (?:light|lights|tv|television|air con|air conditioner|fan|computer|radio)\\b', 'วลีนี้แปลตรงจากไทยหรือเปล่า'],
  ['phrase', '\\b(?:clear(?:ed|ing|s)?) (?:\\w+ )?(?:document|paperwork|job|work)s?(?: jobs?)?\\b|\\bdocument (?:job|work)s?\\b', 'วลีนี้แปลตรงจากไทยหรือเปล่า'],
  ['phrase', '\\b(?:discuss(?:ed|es|ing)? about|explain(?:ed|s)? me|contact(?:ed|s)? with|mention(?:ed|s)? about|return(?:ed|s)? back|(?:make|makes|made|making) (?:my |the |their |his |her |our )?(?:homework|exercise)|(?:play|plays|played|playing) (?:the )?(?:internet|phone|exercise|facebook)|go(?:es)? to shopping|went to shopping|make a research|made a research|do an effort|in nowadays|according to me)\\b', 'วลีนี้แปลตรงจากไทยหรือเปล่า', (m, t, i) => !/\b(in|direct|eye|close|social|human|regular|into)\s*$/i.test(t.slice(Math.max(0, i - 9), i)) || !/^contact/i.test(m)],
  ['spell', '\\b[Ss]ometime (?:I|we|he|she|they|it|the|my|people|students)\\b', 'ดูตัวสะกดของคำแรก'],
  ['spell', '(?:^|[\\s"(])i(?=[\\s,.\']|$)(?!\\.e)', 'I ใช้ตัวพิมพ์ใหญ่เสมอ', undefined, 'g'],
  ['spell', '\\b(hi[- ]schools?)\\b', 'ดูตัวสะกดของคำนี้'],
  ['spell', `(?:[a-z],?|,) (${COMMON_CAP})\\b(?! [A-Z])`, 'คำนามทั่วไปขึ้นต้นด้วยตัวใหญ่ไหม', undefined, 'g'],
  ['spell', '([A-Za-z]+ +[,.;!?])(?=\\s|$|[A-Za-z])', 'เว้นวรรคก่อนเครื่องหมายไหม', undefined, 'g'],
];
const COMPILED = RULES.map(([h, re, msg, ok, flags = 'gi']) => {
  // กฎที่พึ่งตัวพิมพ์ใหญ่ของต้นประโยคต้องไม่ใช้ flag i
  const cs = /\(\?:\^\|\[\.!\?\]/.test(re) || /\[A-Z\]|\[Aa\]|\[Bb\]/.test(re);
  return { h, re: new RegExp(re, cs ? 'g' : flags), msg, ok };
});

/** @returns {{ h, quote, start, end, msg }[]} เรียงตามตำแหน่ง ไม่ซ้อนกันในชนิดเดียวกัน */
export function flagText(text) {
  const t = straight(text); const out = [];
  for (const r of COMPILED) {
    for (const m of t.matchAll(r.re)) {
      // กฎที่มีวงเล็บจับกลุ่ม: แสดงเฉพาะส่วนในวงเล็บ (ไม่ใช้ lookbehind เพราะ Safari รุ่นเก่าไม่รองรับ)
      const lead = m[1] ? m[0].lastIndexOf(m[1]) : m[0].match(/^[.!?]?\s*/)[0].length;
      const quote = (m[1] || m[0].slice(lead)).trimEnd(); const start = m.index + lead;
      if (!quote || (r.ok && !r.ok(quote, t, start))) continue;
      const end = start + quote.length;
      if (!out.some((o) => o.h === r.h && o.start < end && start < o.end)) out.push({ h: r.h, quote, start, end, msg: r.msg });
    }
  }
  return out.sort((a, b) => a.start - b.start);
}
export const countBy = (list) => list.reduce((a, x) => ({ ...a, [x.h]: (a[x.h] || 0) + 1 }), {});

/** คำที่ควรมองในแต่ละจุดของด่านตรวจเอง (ไฮไลต์เฉย ๆ ไม่ได้แปลว่าผิด) */
const MARKS = {
  sv: /\b(there (?:is|are|was|were)|he|she|it|they|we|I|everyone|everybody|who|which)\b/gi,
  tense: /\b(yesterday|today|tomorrow|now|ago|since|already|yet|(?:last|next|every|this) (?:day|night|week|month|year|term|morning|semester)|for (?:\w+ )?(?:years?|months?|weeks?|days?|hours?)|when|did(?:n't)?|will|must|can|could|should|have|has|had|to)\b/gi,
  plural: /\b(\d+|two|three|four|five|six|seven|eight|nine|ten|many|several|some|all|every|each|these|those|one of|a lot of|lots of|few|other|both|such as|much)\b/gi,
  article: /\b(a|an|the)\b/gi,
  link: /\b(because|so|although|though|but|and|which|who|that|while|when|if|however|also|not only|such as|therefore|during|despite)\b/gi,
};
/** ตัดข้อความเป็นชิ้นสำหรับแสดงผล: [{ t, mark?, flag? }] */
export function pieces(text, habit) {
  const src = String(text ?? ''); const t = straight(src);
  const flags = flagText(t).filter((f) => f.h === habit);
  const spans = [...flags.map((f) => ({ ...f, flag: true })), ...(MARKS[habit] ? [...t.matchAll(MARKS[habit])].map((m) => ({ start: m.index, end: m.index + m[0].length })) : []).filter((m) => !flags.some((f) => f.start < m.end && m.start < f.end))].sort((a, b) => a.start - b.start);
  const out = []; let at = 0;
  for (const s of spans) { if (s.start > at) out.push({ t: src.slice(at, s.start) }); out.push({ t: src.slice(s.start, s.end), [s.flag ? 'flag' : 'mark']: true, msg: s.msg }); at = s.end; }
  if (at < src.length) out.push({ t: src.slice(at) });
  return out;
}

/* ───────── 2) ข้อผิดจาก AI และการแก้เอง ───────── */
const flat = (s) => straight(s).replace(/\s+/g, ' ').trim().toLowerCase();
export const MAX_ERRORS = 8;
/** กรองข้อผิด: span ต้องมีจริงในงาน, มีคำแก้ที่ต่างจากเดิม ("(delete)" = ตัดออก เก็บเป็น ''), ไม่ซ้ำ, ชนิดที่ไม่รู้จัก → '' */
export function sanitizeErrors(raw, text, max = MAX_ERRORS) {
  const hay = flat(text); const out = [];
  for (const e of Array.isArray(raw) ? raw : []) {
    const span = straight(e?.span).replace(/\s+/g, ' ').trim().slice(0, 200); const rawFix = straight(e?.fix).replace(/\s+/g, ' ').trim().slice(0, 200);
    const fix = /^\(delete\)$/i.test(rawFix) ? '' : rawFix;
    if (!span || !rawFix || !hay.includes(flat(span)) || span === fix) continue;
    if (out.some((x) => flat(x.span) === flat(span))) continue;
    const o = { span, fix, why: String(e.why || '').trim().slice(0, 300), type: HABIT_IDS.includes(e.type) ? e.type : '' };
    // v25: ความหมายไทย ประโยคใหม่ผิดแบบเดียวกัน และท่อนประโยคที่ผิด (คำพูดที่ถอดเสียงไม่มีจุดจบประโยค) — มีเฉพาะที่ผ่านการกรอง
    const th = String(e.th || '').trim().slice(0, 200); const twin = sanitizeTwin(e.twin); const clause = straight(e.clause).replace(/\s+/g, ' ').trim();
    if (/[ก-๙]/.test(th)) o.th = th;
    if (twin) o.twin = twin;
    if (clause && words(clause) <= MAX_CLAUSE && hay.includes(flat(clause)) && holds(clause, span)) o.clause = clause;
    out.push(o);
    if (out.length >= max) break;
  }
  return out;
}
/** ประโยคที่มี span (ถ้า span คร่อมหลายประโยค คืนทุกประโยคที่เกี่ยว) */
export function sentenceOf(text, span) {
  const list = splitSentences(straight(text)); const s = flat(span);
  const one = list.find((x) => flat(x).includes(s));
  if (one) return one;
  for (let n = 2; n <= list.length; n++) for (let i = 0; i + n <= list.length; i++) { const j = list.slice(i, i + n).join(' '); if (flat(j).includes(s)) return j; }
  return straight(text).trim();
}
const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** แทน span ด้วย fix ในประโยค (ครั้งแรกที่พบ ไม่สนตัวพิมพ์/ช่องว่าง) */
const spanRe = (span) => escRe(straight(span).trim()).replace(/\s+/g, '\\s+');
const wholeRe = (span) => new RegExp(`(^|[^\\p{L}\\p{N}'])${spanRe(span)}(?!'?[\\p{L}\\p{N}])`, 'iu');   // ทั้งคำ: swamp ไม่ไปแก้ใน swamps
/** ประโยคนี้มี span เป็นคำเต็มไหม */
export const holds = (sentence, span) => !!straight(span).trim() && wholeRe(span).test(straight(sentence));
/** ตำแหน่งของ span ในประโยค [start, end] (คำเต็มก่อน ไม่พบจึงหาแบบส่วนหนึ่งของคำ) */
export function spanAt(sentence, span) {
  const s = straight(sentence); const m = s.match(wholeRe(span)); if (m) return [m.index + m[1].length, m.index + m[0].length];
  const i = s.toLowerCase().indexOf(straight(span).trim().toLowerCase()); return i < 0 || !straight(span).trim() ? null : [i, i + straight(span).trim().length];
}
/** จำนวนครั้งที่ span ปรากฏเป็นคำเต็ม */
export const countSpan = (sentence, span) => [...straight(sentence).matchAll(new RegExp(wholeRe(span).source, 'giu'))].length;
export function applyFix(sentence, span, fix) {
  const src = straight(sentence); const re = wholeRe(span);
  const next = re.test(src) ? src.replace(re, (_, lead) => lead + fix) : src.replace(new RegExp(spanRe(span), 'i'), () => fix);
  return next.replace(/\s+/g, ' ').replace(/\s+([,.;!?])/g, '$1').trim();
}
export const plain = (s) => flat(s).replace(/\bcannot\b|\bcan't\b/g, 'can not').replace(/\bwon't\b/g, 'will not').replace(/n't\b/g, ' not').replace(/'m\b/g, ' am').replace(/'re\b/g, ' are').replace(/'ve\b/g, ' have').replace(/'ll\b/g, ' will').replace(/[^\p{L}\p{N}' ]+/gu, ' ').replace(/\s+/g, ' ').trim();
const has = (hay, needle) => (' ' + hay + ' ').includes(' ' + needle + ' ');
/** สัดส่วนคำที่ตรงกันของสองประโยค (0–1) */
export function similar(a, b) {
  const x = plain(a).split(' ').filter(Boolean); const y = plain(b).split(' ').filter(Boolean); const left = [...y]; let n = 0;
  for (const w of x) { const i = left.indexOf(w); if (i >= 0) { left.splice(i, 1); n += 1; } }
  return x.length && y.length ? n / Math.max(x.length, y.length) : 0;
}
/** คำแก้ของผู้เรียนตรงกับที่ควรแก้ไหม: ทั้งประโยคตรงกัน หรือมีคำแก้และไม่เหลือคำเดิม (แก้จุดอื่นในประโยคเพิ่มได้) */
export function fixOk(answer, { sentence, span, fix }) {
  const raw = straight(answer).replace(/\s+/g, ' ').trim(); const a = plain(answer);
  if (!a || raw === straight(sentence).replace(/\s+/g, ' ').trim()) return false;
  const f = plain(fix); const s = plain(span);
  // ผิดแค่ตัวพิมพ์หรือเครื่องหมาย: ต้องเห็นคำแก้ตรงตัว และไม่เหลือแบบเดิม
  if (f === s) return raw.includes(straight(fix)) && (straight(fix).includes(straight(span)) || !raw.includes(straight(span)));
  const full = plain(applyFix(sentence, span, fix));
  if (a === full) return true;
  if (similar(a, full) < 0.5) return false;   // ต้องยังเป็นประโยคเดิม ไม่ใช่พิมพ์แค่คำแก้
  if (f && !has(a, f)) return false;
  return has(f, s) || !has(a, s);   // คำแก้ที่ครอบคำเดิมอยู่ (teacher → a teacher) ให้ดูแค่ว่ามีคำแก้แล้ว
}
/** ข้อฝึกจับผิด: ตรงกับคำตอบที่ยอมรับข้อใดข้อหนึ่ง (เครื่องหมายระหว่างประโยคมีผล เพราะบางข้อสอนเรื่องนี้) */
const strict = (s) => flat(s).replace(/\bcannot\b|\bcan't\b/g, 'can not').replace(/\bwon't\b/g, 'will not').replace(/n't\b/g, ' not').replace(/\b(i)'m\b/g, '$1 am').replace(/'ve\b/g, ' have').replace(/'ll\b/g, ' will').replace(/\b(he|she|it)'s\b/g, '$1 is').replace(/[.!?]+$/, '').replace(/\s*([,.;!?])\s*/g, '$1 ').trim();
export const itemOk = (item, answer) => { const a = strict(answer); return !!a && item.right.some((r) => strict(r) === a); };

/* ───────── 2.1) แยกให้เหลือจุดผิดเดียว และประโยคใหม่ (v25) ───────── */
export const MAX_CLAUSE = 30;
const toks = (s) => straight(s).trim().split(/\s+/).filter(Boolean);
const trimP = (s) => s.replace(/^[\s,.;:!?"]+|[\s,.;:!?"]+$/g, '');
/** ส่วนที่ต่างกันของประโยคผิดกับประโยคถูก → { span, fix } · ต่างแค่เครื่องหมายหรือตัวพิมพ์ = null */
export function diffSpan(wrong, right) {
  const a = toks(wrong); const b = toks(right); const same = (x, y) => plain(x) === plain(y); let i = 0; let j = 0;
  while (i < a.length && i < b.length && same(a[i], b[i])) i += 1;
  while (j < a.length - i && j < b.length - i && same(a[a.length - 1 - j], b[b.length - 1 - j])) j += 1;
  if (i === a.length && i === b.length) return null;
  if (a.length - j === i) { if (j > 0) j -= 1; else i -= 1; }   // แทรกคำ: ยืมคำข้าง ๆ มาเป็นที่ยึด
  return i < 0 ? null : { span: trimP(a.slice(i, a.length - j).join(' ')), fix: trimP(b.slice(i, b.length - j).join(' ')) };
}
/** ประโยคใหม่ที่ AI แต่ง: มีไทย ยาวพอดี ผิดจุดเดียวจริง และคำแก้ไม่มีรูปที่ตัวเตือนรู้ว่าผิด */
export function sanitizeTwin(t) {
  const clean = (s) => straight(typeof s === 'string' ? s : '').replace(/\s+/g, ' ').trim().slice(0, 200);
  const wrong = clean(t?.wrong); const th = clean(t?.th);
  const right = (Array.isArray(t?.right) ? t.right : [t?.right]).map(clean).filter((r) => r && plain(r) !== plain(wrong) && !flagText(r).length).slice(0, 3);
  const n = words(wrong); if (!right.length || n < 3 || n > 20 || !/[ก-๙]/.test(th)) return null;
  const d = diffSpan(wrong, right[0]); if (!d || words(d.span) > 6 || words(d.fix) > 7) return null;
  return { th, wrong, right };
}
/** แก้จุดอื่นในประโยคให้ก่อน เหลือจุดผิดเดียวไว้ฝึก → { sentence, fixed } */
export function isolate(sentence, e, errors = []) {
  let s = straight(sentence).replace(/\s+/g, ' ').trim();
  for (const o of errors) {
    if (o === e || !holds(s, o.span) || holds(o.span, e.span) || holds(e.span, o.span)) continue;
    const n = applyFix(s, o.span, o.fix); if (holds(n, e.span)) s = n;
  }
  return { sentence: s, fixed: applyFix(s, e.span, e.fix) };
}
/** ท่อนรอบ ๆ จุดผิด เมื่อหาประโยคไม่ได้ (คำพูดยาวไม่มีเครื่องหมาย) */
export function around(text, span, side = 9) {
  const t = straight(text).replace(/\s+/g, ' ').trim(); const i = t.toLowerCase().indexOf(flat(span)); if (i < 0) return t;
  const before = t.slice(0, i).trim().split(' ').filter(Boolean).slice(-side); const after = t.slice(i + straight(span).trim().length).trim().split(' ').filter(Boolean).slice(0, side);
  return [...before, t.slice(i, i + straight(span).trim().length), ...after].join(' ').replace(/\s+([,.;!?])/g, '$1');
}
/** ขึ้นต้นตัวใหญ่และปิดด้วยจุด */
export const tidy = (s) => { const t = straight(s).trim().replace(/[,;:]+$/, ''); return t && t.charAt(0).toUpperCase() + t.slice(1) + (/[.!?]["']?$/.test(t) ? '' : '.'); };

/* ───────── 2.2) ประโยคในคิวทบทวนต้องสั้นพอจะจำได้ (v29) ───────── */
export const MAX_ITEM = 15; const LONGEST = 20;      // เกิน 15 คำตัดเหลือท่อนที่มีจุดผิด · ตัดไม่ได้ยอมถึง 20 คำ
const CONN = /^(and|but|so|then)$/i; const SUBCONN = /^(because|although|though|while|whereas|when|whenever|if|after|before|since|until)$/i; const conn = (x) => CONN.test(x) || SUBCONN.test(x); const REL = /^(which|who|whom|whose|where|that)$/i;
const STARTER = /^(i|i'm|i'd|i'll|i've|we|we're|we'll|they|they're|he|she|it|it's|you|there|this|that|these|those|my|our|their|his|her|its|your|the|a|an|some|many|most|all|every|each|one|no|students|people|teachers|if|when|because)$/i;
const VERBISH = /^(am|is|are|was|were|be|been|has|have|had|do|does|did|can|could|will|would|should|must|may|might|i'm|i'd|i've|i'll|it's|he's|she's|we're|we'll|they're|you're|that's|there's|\w+n't|(?:work|teach|learn|stud[yi]|help|want|need|like|love|enjoy|live|look|ask|tell|write|read|speak|talk|play|feel|think|know|make|take|give|get|come|go|see|visit|join|start|finish|use|plan|show|bring|walk|listen|miss|wait|call|try|tri|mov|move|open|clos|close|happen|seem|become|find|meet|pay|buy|send|eat|sleep|rest|relax|remember|forget|prepare|prepar|check|mark|include|includ|cause|caus|suggest|recommend|depend|welcome|welcom|feed|cook|clean|water|grow|build|sell|drive|driv|ride|stay|stop|stand|sit|put|keep|hold|hope|thank|follow|change|chang|improve|improv|increase|increas|reduce|reduc|support|focus|provide|provid|offer|spend|save|sav|share|shar|train|test|pass|fail|win|lose|sing|draw|answer|explain|describe|describ|practi[cs]e|practi[cs]|attend|arrive|arriv|leave|return|rain|cost|care|worr[yi]|agree|believe|believ|expect|decide|decid|choose|develop|manage|manag|organi[sz]e|organi[sz]|design|create|creat|hear|wear|wash|fix|carr[yi]|pick|set|run|travel|locate|locat|surround)(?:s|es|d|ed|ing)?|went|came|saw|took|got|made|taught|met|felt|sent|wrote|gave|knew|thought|found|left|told|said|bought|brought|spoke|ran|began|ate|became|kept|paid|read|slept)$/i;
/**
 * ตัดประโยคยาวเหลือท่อนที่มีจุดผิดและยังเป็นประโยค (ตัดที่เครื่องหมายหรือคำเชื่อมที่ขึ้นประโยคใหม่ได้) → { sentence, fixed } | null = ตัดไม่ได้
 */
export function shortItem(sentence, span, fix, habit = '') {
  const t = straight(sentence).replace(/\s+/g, ' ').trim(); const w = t.split(' '); const at = spanAt(t, span); if (!at) return null;
  const word = (i) => (w[i] || '').replace(/^[^\w']+|[^\w']+$/g, ''); const idx = (c) => (t.slice(0, c).match(/ /g) || []).length; const a = idx(at[0]); const b = idx(Math.max(at[0], at[1] - 1));
  // … is that it's a quiet town → ท่อนหลัง that เป็นประโยคเต็ม (ไม่ใช่ that ที่ขยายคำนาม)
  const thatS = (i) => /^that$/i.test(word(i)) && STARTER.test(word(i + 1)) && /^(is|was|think|thinks|know|knows|say|says|said|believe|hope|feel|felt|means|mean|sure|glad|happy|proud|told|shows|showed|heard)$/i.test(word(i - 1));
  const cuts = [0]; for (let i = 1; i < w.length; i++) if ((/[,;:.!?]$/.test(w[i - 1]) && !/^\w\.\w\.$/.test(w[i - 1])) || (conn(word(i)) && STARTER.test(word(i + 1))) || thatS(i)) cuts.push(i);
  cuts.push(w.length); const last = cuts.length - 1;
  let L = 0; while (L < last && cuts[L + 1] <= a) L += 1; let R = L + 1; while (cuts[R] < b + 1) R += 1;
  // ตัดคำเชื่อมที่ค้างอยู่หน้าท่อน เว้นแต่เป็นจุดผิดเอง · when / because … ตัดเฉพาะเมื่อเหลืออนุประโยคนั้นอย่างเดียว (มีประโยคหลักตามมาต้องเก็บไว้)
  const from = (l, r) => { let s = cuts[l]; while (s < a && (CONN.test(word(s)) || (s > 0 && thatS(s)) || (r === l + 1 && SUBCONN.test(word(s))))) s += 1; return s; };
  const size = (l, r) => cuts[r] - from(l, r); const verb = (l, r) => /^(sv|tense)$/.test(habit) || w.slice(from(l, r), cuts[r]).some((_, k) => VERBISH.test(word(from(l, r) + k)));
  const needLeft = (l, r) => l > 0 && (REL.test(word(from(l, r))) || (from(l, r) === a && conn(word(a)))); const fine = (l, r) => !needLeft(l, r) && size(l, r) >= 4 && verb(l, r);
  const build = (l, r) => { const x = tidy(w.slice(from(l, r), cuts[r]).join(' ')); return holds(x, span) && countSpan(x, span) === 1 ? { sentence: x, fixed: tidy(applyFix(x, span, fix)) } : null; };
  for (const max of [MAX_ITEM, LONGEST]) {
    if (w.length <= max) return { sentence: t, fixed: applyFix(t, span, fix) };
    let l = L; let r = R;
    while (!fine(l, r)) { if (l > 0 && size(l - 1, r) <= max) l -= 1; else if (!needLeft(l, r) && r < last && size(l, r + 1) <= max) r += 1; else break; }
    if (fine(l, r) && size(l, r) <= max) { const x = build(l, r); if (x) return x; }
  }
  return null;
}
/** ข้อในคลัง → ฉบับสั้น · ตัดไม่ได้ = พักไว้ (parked) ไม่ลบ และไม่ขึ้นในรอบทบทวน */
export function fitItem(e) {
  if (!e.sentence || e.ex || words(e.sentence) <= MAX_ITEM) return e;
  const s = shortItem(e.sentence, e.span ?? e.wrong, e.fix ?? '', habitOf(e)); return !s ? { ...e, parked: true } : s.sentence === e.sentence ? e : { ...e, ...s };
}

/* ───────── 3) สถิติและจุดเน้น ───────── */
export const habitOf = (e) => (findHabit(e.habit) ? e.habit : CATEGORY_HABIT[e.category] || '');
const MIN_COUNT = 2;
/** งานเขียนที่ใช้วัด: ฉบับแรกเท่านั้น (ฉบับแก้มีคำเฉลยแล้ว) · ตรวจด้วย Claude จริงใช้ผลนั้น ถ้าไม่มีใช้ตัวเตือนในเครื่อง */
export function writingPieces(data) {
  const out = [];
  const one = (day, n, check, self) => {
    const real = check && !check.isMock && check.typed;
    if (real) out.push({ day, words: n, by: (check.errors || []).reduce((a, e) => (e.type ? { ...a, [e.type]: (a[e.type] || 0) + 1 } : a), {}), ai: true });
    else if (self?.found) out.push({ day, words: n, by: self.found, ai: false });
  };
  for (const s of data.submissions || []) if (s.module === 'short' && (s.version || 1) === 1) one(s.day, s.short?.words || words(s.text), s.short?.check, s.short?.self);
  for (const r of data.c1log || []) if (r.kind === 'lesson' && r.text && (r.track === 'write' || (r.track === 'phrase' && r.step === 'use' && r.skill === 'write'))) one(toISO(new Date(r.createdAt)), r.words || words(r.text), r.check, r.self);
  return out.sort((a, b) => a.day.localeCompare(b.day));
}
const sum = (list) => { const w = list.reduce((a, p) => a + p.words, 0); const by = {}; list.forEach((p) => Object.entries(p.by).forEach(([k, n]) => { by[k] = (by[k] || 0) + n; })); return { pieces: list.length, words: w, by }; };
export const per100 = (n, w) => (w ? Math.round((n / w) * 1000) / 10 : null);
/** สถิติ days วันล่าสุด เทียบกับช่วงก่อนหน้าที่ยาวเท่ากัน (ใช้เฉพาะงานที่ Claude ตรวจแล้ว เพราะตัวเตือนในเครื่องจับได้ไม่ครบ) */
export function habitStats(data, today, days = 14) {
  const all = writingPieces(data); const from = addDays(today, -(days - 1)); const before = addDays(from, -days);
  const now = sum(all.filter((p) => p.day >= from && p.day <= today && p.ai)); const prev = sum(all.filter((p) => p.day >= before && p.day < from && p.ai));
  const any = sum(all.filter((p) => p.day >= from && p.day <= today));
  const rows = HABITS.map((x) => { const n = now.by[x.id] || 0; const rate = per100(n, now.words); const old = prev.pieces >= 2 ? per100(prev.by[x.id] || 0, prev.words) : null; return { id: x.id, th: x.th, n, seen: any.by[x.id] || 0, rate, old }; });
  const total = rows.reduce((a, r) => a + r.n, 0);
  return { days, pieces: now.pieces, words: now.words, anyPieces: any.pieces, rows: rows.sort((a, b) => b.n - a.n || b.seen - a.seen), total, rate: per100(total, now.words), old: prev.pieces >= 2 ? per100(Object.values(prev.by).reduce((a, n) => a + n, 0), prev.words) : null };
}
/** วันจันทร์ของสัปดาห์นั้น */
export const weekOf = (day) => { const d = parseISO(day); return addDays(day, -((d.getDay() + 6) % 7)); };
/** เลือกจุดเน้น 1–2 ชนิดที่ผิดบ่อยสุดใน 14 วัน (อย่างน้อย 2 จุด จากงานอย่างน้อย 2 ชิ้น) ไม่มีข้อมูลพอ = คำนาม */
export function pickFocus(data, today) {
  const st = habitStats(data, today);
  const rows = st.rows.filter((r) => r.id !== 'spell').map((r) => ({ id: r.id, k: Math.max(r.n, r.seen) })).filter((r) => r.k >= MIN_COUNT).sort((a, b) => b.k - a.k);
  return rows.length && st.anyPieces >= 2 ? { ids: rows.slice(0, 2).map((r) => r.id), from: 'work' } : { ids: [...DEFAULT_FOCUS], from: 'default' };
}
/** เรียงข้อผิดให้จุดเน้นขึ้นก่อน แล้วแบ่งว่าให้แก้เองกี่ข้อ */
export const SELF_FIX = 4;
export function splitErrors(errors, focus = [], max = SELF_FIX) {
  const idx = errors.map((e, i) => ({ ...e, i }));
  const open = idx.filter((e) => !e.self);   // self = แก้เองหรือดูเฉลยไปแล้ว
  const sorted = [...open.filter((e) => focus.includes(e.type)), ...open.filter((e) => !focus.includes(e.type))];
  return { fix: sorted.slice(0, max), rest: [...sorted.slice(max), ...idx.filter((e) => e.self)] };
}

/* ───────── 4) รอบแก้ประโยคเดิม ───────── */
export const REDO_DAYS = [1, 3, 7];
/** แถวใหม่ในคลังข้อผิดพร้อมตารางแก้ใหม่ (สะกดผิดไม่ต้องนัด) */
export const redoStart = (habit, today) => (habit === 'spell' ? {} : { box: 0, due: addDays(today, REDO_DAYS[0]) });
/** ผลการแก้รอบหนึ่ง: ถูกครบ 3 รอบ (1, 3, 7 วัน) = แก้ได้แล้ว · ผิด = เริ่มใหม่พรุ่งนี้ */
export function redoNext(e, res, today) {
  // v28: 'hold' = แก้ถูกแต่ดูวิธีแก้หรือลองหลายครั้ง → อยู่รอบเดิม พรุ่งนี้ลองใหม่ · again = มาก่อนข้ออื่นในด่านครั้งหน้า
  if (res === 'hold') return { ...e, due: addDays(today, 1), again: true, resolved: false };
  const ok = res === true || res === 'ok';
  if (!ok) return { ...e, box: 0, due: addDays(today, REDO_DAYS[0]), count: (e.count || 1) + 1, lastSeen: today, resolved: false, again: true, fails: (e.fails || 0) + 1 };
  const box = (e.box || 0) + 1;
  const next = { ...e, box, again: false, fails: 0 };
  return box >= REDO_DAYS.length ? { ...next, due: null, resolved: true } : { ...next, due: addDays(today, REDO_DAYS[box]) };
}
export const dueRedo = (errors, today) => errors.filter((e) => !e.resolved && !e.parked && e.sentence && e.due && e.due <= today).sort((a, b) => a.due.localeCompare(b.due));

export { CHECKS };
