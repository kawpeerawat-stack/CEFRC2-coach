// Provider จำลอง: ให้แอปทำงานครบวงจรได้โดยไม่ต้องมี API key
import { splitSentences } from '../fixer-engine.js';
// คะแนนมาจากการนับคำแบบหยาบ ๆ เท่านั้น "ไม่ใช่การประเมินภาษา" และไม่ถูกนับเป็นหลักฐานระดับ
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const sentencesOf = (t) => (t.match(/[^.!?\n]+[.!?]*/g) || []).map((x) => x.trim()).filter((x) => x.split(/\s+/).length >= 3);
const head = (sentence, n = 18) => sentence.split(/\s+/).slice(0, n).join(' ');
const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const CLICHES = ['in conclusion', 'moreover', 'furthermore', 'a plethora of', 'myriad', 'double-edged sword', 'every coin has two sides', 'in a nutshell', 'last but not least', 'nowadays'];
const WEAK = [
  ['very important', 'crucial'], ['a lot of', 'a great deal of'], ['big problem', 'serious problem'], ['i think', 'in my view'],
  ['good for', 'beneficial to'], ['bad for', 'harmful to'], ['more and more', 'increasingly'], ['very good', 'excellent'],
];
const SLIPS = [
  { re: /\bdiscuss about\b/i, category: 'collocation', correct: 'discuss', note: 'discuss ไม่ต้องตามด้วย about' },
  { re: /\baccording to me\b/i, category: 'collocation', correct: 'in my view', note: 'according to ใช้อ้างคนอื่น ไม่ใช้กับตัวเอง' },
  { re: /\b(informations|advices|equipments|homeworks|furnitures)\b/i, category: 'grammar', correct: '(คำนามนับไม่ได้ ไม่เติม -s)', note: 'คำนามนับไม่ได้' },
];
const CHALLENGES = [
  'Isn\'t that an oversimplification? What would you say to a colleague who has seen the opposite happen?',
  'You say it works — but what evidence would actually change your mind?',
  'That may hold in a well-resourced school. How does your argument survive in a small rural one?',
  'Suppose the director agrees with you. What is the first thing that goes wrong?',
];

export async function rate({ task, input, rubric }) {
  await wait(300);
  const text = input.text || '';
  const sents = sentencesOf(text);
  const words = text.match(/[A-Za-z']+/g) || [];
  const wc = words.length;
  const ttr = wc ? new Set(words.map((w) => w.toLowerCase())).size / wc : 0;
  const avg = wc / Math.max(1, sents.length);
  const long = words.filter((w) => w.length >= 8).length / Math.max(1, wc);
  const min = task.minWords || 60;

  let base = 1;
  if (wc >= min * 0.6) base = 2;
  if (wc >= min && avg >= 13 && ttr >= 0.42) base = 3;
  if (wc >= min && avg >= 17 && ttr >= 0.5 && long >= 0.18) base = 4; // โหมดจำลองไม่ให้ 5

  const longest = [...sents].sort((a, b) => b.length - a.length)[0];
  const pick = (i) => sents[Math.min(i, sents.length - 1)];
  const lower = text.toLowerCase();
  const foundCliches = CLICHES.filter((c) => lower.includes(c));
  const spanOf = (phrase) => { const m = text.match(new RegExp(esc(phrase), 'i')); return m ? m[0] : null; };
  const sentenceWith = (phrase) => sents.find((x) => x.toLowerCase().includes(phrase.toLowerCase()));

  const criteria = rubric.criteria.filter((c) => c.requires !== 'acoustic').map((c, i) => {
    if (!sents.length) return { id: c.id, score: null, comment: '[จำลอง] ข้อความสั้นเกินกว่าจะหาหลักฐานได้', evidence: [] };
    const src = c.id === 'grammar' || c.id === 'cohesion' || c.id === 'coherence' ? longest : pick(i);
    let score = base;
    if (c.id === 'lexis' && foundCliches.length > 1) score = Math.max(1, base - 1);
    return { id: c.id, score, comment: `[จำลอง] คะแนนตัวอย่างจากความยาวและความหลากหลายของคำ ไม่ใช่การประเมินจริง`, evidence: [{ quote: head(src), comment: 'ตัวอย่างประโยคจากงาน' }] };
  });

  const weak = WEAK.map(([w, r]) => ({ w, r, span: spanOf(w) })).filter((x) => x.span);
  const errors = SLIPS.map((x) => { const m = text.match(x.re); return m && { category: x.category, wrong: m[0], correct: x.correct, note: x.note }; }).filter(Boolean);

  return {
    criteria,
    strengths: sents.length ? [{ point: '[จำลอง] เปิดประเด็นได้ชัด', evidence: head(sents[0]) }] : [],
    weaknesses: [
      ...foundCliches.map((c) => ({ point: `ใช้วลีสำเร็จรูป "${c}"`, evidence: head(sentenceWith(c) || c), fix: 'ลองเชื่อมความด้วยเนื้อหาแทนคำเชื่อมสำเร็จรูป' })),
      ...weak.slice(0, 2).map((x) => ({ point: `คำกว้างเกินไป: "${x.span}"`, evidence: x.span, fix: 'เลือกคำที่ระบุความหมายได้ตรงกว่า' })),
    ],
    flags: { overEngineered: [], cliches: foundCliches.map(spanOf).filter(Boolean) },
    targetPhrases: (input.targetPhrases || []).map((phrase) => ({ phrase, used: lower.includes(phrase.toLowerCase()), natural: lower.includes(phrase.toLowerCase()), comment: '[จำลอง] ตรวจได้เพียงว่ามีวลีนี้ในงานหรือไม่' })),
    reformulations: weak.slice(0, 4).map((x) => {
      const sentence = sentenceWith(x.w) || x.span;
      return { original: sentence, why: `"${x.span}" กว้างเกินไป`, rewrite: sentence.replace(new RegExp(esc(x.w), 'i'), x.r), chunk: x.r };
    }),
    errors,
    nextAction: wc < min ? `[จำลอง] งานยังสั้นกว่าที่โจทย์กำหนด (${wc}/${min} คำ) ลองขยายเหตุผลและตัวอย่าง` : '[จำลอง] ลองแก้ประโยคที่ถูกยกมา แล้วส่งฉบับแก้ไข',
  };
}

export async function generate({ kind, payload }) {
  await wait(250);
  if (kind === 'reformulate') {
    const sentence = payload.sentence || '';
    const hits = WEAK.filter(([w]) => sentence.toLowerCase().includes(w));
    let precise = sentence;
    hits.forEach(([w, r]) => { precise = precise.replace(new RegExp(esc(w), 'i'), r); });
    const spoken = precise.replace(/\bdo not\b/gi, "don't").replace(/\bit is\b/gi, "it's").replace(/\bcannot\b/gi, "can't").replace(/\bI am\b/g, "I'm");
    return {
      issues: hits.map(([w]) => ({ span: w, why: 'คำกว้างเกินไป ยังไม่ระบุความหมายที่ต้องการ' })),
      precise, spoken,
      chunks: hits.map(([w, r]) => ({ chunk: r, cue: `ใช้แทน "${w}"` })),
      note: hits.length ? '[จำลอง] แทนคำจากรายการตัวอย่างเท่านั้น' : '[จำลอง] ไม่พบคำในรายการตัวอย่าง — เชื่อมต่อ Claude ในหน้าตั้งค่าเพื่อให้เกลาประโยคได้จริง',
    };
  }
  if (kind === 'nativize') {
    const RULES = [
      [/\bI write email\b/i, (s) => s.replace(/\bI write email\b/i, 'I am writing an email'), 'article', 'ภาษาไทยไม่มี a/an/the และไม่ผันกริยา จึงมักเขียนว่า "write email" ตรงตัว'],
      [/\bI am Teacher\b/, (s) => s.replace(/\bI am Teacher\b/, 'I am a teacher'), 'article', 'ภาษาไทยพูดว่า "ฉันเป็นครู" โดยไม่มี "a" ภาษาอังกฤษต้องมี a/an หน้าอาชีพ'],
      [/\bwish you safe trip\b/i, (s) => s.replace(/\bwish you safe trip\b/i, 'wish you a safe trip'), 'article', 'ขาด "a" หน้านามนับได้เอกพจน์'],
    ];
    const sents = splitSentences(payload.text || '').filter((x) => x.trim().split(/\s+/).length > 3);
    const items = [];
    for (const s of sents) {
      const r = RULES.find(([re]) => re.test(s));
      if (r) {
        const f = r[1](s);
        const spoken = payload.speech ? f.replace(/\bI am\b/g, "I'm") : f;
        items.push({ original: s, fixed: f, native: spoken, thai: '[จำลอง] ' + r[3], pattern: r[2], chunk: 'I am writing to ...', cue: 'เปิดอีเมลบอกเหตุผลที่เขียน', example: 'I am writing to ask about the schedule.',
          watch: payload.speech ? [{ word: 'teacher', tip: '[จำลอง] เสียง "ch" ท้ายพยางค์แรก และ "er" ท้ายคำอย่าเปลี่ยนเป็น "เตอ-เชอ"' }] : [] });
      }
      if (items.length >= 3) break;
    }
    return { summary: '[จำลอง] ตรวจได้เพียงบางรูปแบบจากกฎตัวอย่าง เชื่อมต่อ Claude ในหน้าตั้งค่าเพื่อวิเคราะห์จริง', items, isMockResult: true };
  }
  if (kind === 'framecheck') {
    const SLIPS_FC = [
      [/\bto (moving|making|sending|giving|taking|helping|doing|going|checking|reviewing|using|having)\b/i, 'หลัง to / could / should ใช้กริยารูปธรรมดา (V1) ไม่เติม -ing',
        (s, m) => s.replace(m[0], 'to ' + ({ moving: 'move', making: 'make', sending: 'send', giving: 'give', taking: 'take', helping: 'help', doing: 'do', going: 'go', checking: 'check', reviewing: 'review', using: 'use', having: 'have' })[m[1].toLowerCase()])],
      [/\bworth to (\w+)/i, 'worth ตามด้วยกริยา -ing ไม่ใช่ to + V1', (s) => s.replace(/worth to (\w+)/i, (x, v) => 'worth ' + (/[^aeiou]e$/i.test(v) ? v.slice(0, -1) : v) + 'ing')],
      [/\bdiscuss about\b/i, 'discuss ไม่ต้องตามด้วย about', (s) => s.replace(/discuss about/i, 'discuss')],
    ];
    const items = (payload.items || []).map((x) => {
      const hit = SLIPS_FC.map(([re, why, fix]) => { const m = x.text.match(re); return m && { span: m[0], why, fixed: fix(x.text, m) }; }).find(Boolean);
      return hit ? { i: x.i, ok: false, issues: [{ span: hit.span, why: '[จำลอง] ' + hit.why }], fixed: hit.fixed, native: hit.fixed, thai: '[จำลอง] พบจากกฎตัวอย่างเท่านั้น' }
        : { i: x.i, ok: true, issues: [], fixed: '', native: '', thai: '' };
    });
    return { summary: '[จำลอง] ตรวจได้เพียงไม่กี่รูปแบบจากกฎตัวอย่าง เชื่อมต่อ Claude ในหน้าตั้งค่าเพื่อให้ตรวจเนื้อหาในช่องจริง', items };
  }
  if (kind === 'pronguide') {
    // โหมดจำลองไม่แต่ง IPA ขึ้นมาเอง (IPA ปลอมจะสอนเสียงผิด) — คืนผลว่าง แล้วหน้าจอจะบอกให้เชื่อมต่อ Claude
    return { chunks: [], words: [], sentenceStress: [], linking: [], traps: [], intonation: '', isMockResult: true };
  }
  if (kind === 'lessonspeak') {
    // จำลอง: ยก 8 คำแรกเป็น "ประโยคที่แก้" และต่อคำเปิดแบบกลไกเป็นฉบับ C1 (ไม่ใช่การแก้จริง)
    const ws = String(payload.text || '').trim().split(/\s+/).filter(Boolean);
    if (ws.length < 4) return { items: [], c1: [], used: [], summary: '[จำลอง] สั้นเกินไป' };
    const original = ws.slice(0, 8).join(' ');
    const fixed = original.charAt(0).toUpperCase() + original.slice(1).replace(/[.!?]?$/, '.');
    return { items: [{ original, correct: fixed, natural: fixed, thai: '[จำลอง] ไม่ได้ตรวจจริง' }],
      c1: [{ original, c1: `Well, I'd say ${original.replace(/[.!?]$/, '')}, mainly because it matters to me.`, moves: [payload.moves?.[0]?.id || 's-extend'], cue: ["I'd say", 'mainly because'], thai: '[จำลอง] ตัวอย่างการตอบแล้วขยาย' }],
      used: [], summary: '[จำลอง] เชื่อมต่อ Claude ในหน้าตั้งค่าเพื่อรับการแก้จริง' };
  }
  if (kind === 'dayreview') {
    const skills = {};
    for (const [id, v] of Object.entries(payload.skills || {})) if (v.facts.length) skills[id] = { good: '', problem: `[จำลอง] ${v.facts[0]}`, quote: '', fix: '[จำลอง] เชื่อมต่อ Claude เพื่อรับคำแนะนำจริง' };
    return { skills, focus: '[จำลอง] ยังไม่มีการประเมินจริง', overall: '[จำลอง] ไม่ได้ประเมินจริง' };
  }
  if (kind === 'phraseuse') {
    return { used: [], errors: [], better: '', overall: '[จำลอง] เชื่อมต่อ Claude ในหน้าตั้งค่าเพื่อรับผลตรวจจริง' };
  }
  if (kind === 'sentencecheck') {
    // จำลอง: แบ่งประโยคตามเครื่องหมายหรือขึ้นบรรทัดใหม่ ไม่ได้ตรวจไวยากรณ์จริง (หน้าจอจะไม่แสดงว่า "ถูก")
    const list = String(payload.text || '').split(/\n+/).flatMap((x) => splitSentences(x)).map((x) => x.trim()).filter(Boolean);
    return { sentences: list.map((quote) => ({ quote, ok: true, fixed: '', why: '' })), frames: [], errors: [], summary: '[จำลอง] ยังไม่ได้ตรวจจริง เชื่อมต่อ Claude ในหน้าตั้งค่า' };
  }
  if (kind === 'lessonwrite') {
    return { used: [], errors: [], better: '', overall: '[จำลอง] เชื่อมต่อ Claude ในหน้าตั้งค่าเพื่อรับผลตรวจจริง' };
  }
  if (kind === 'wordgloss') {
    // โหมดจำลองไม่แต่งความหมายขึ้นเอง (ความหมายปลอมจะสอนผิด) — คืนค่าว่าง หน้าจอจะบอกให้เชื่อมต่อ Claude
    return { headword: payload.phrase || '', meaning_th: '', pos: '', cefr: '', note_th: '', collocations: [], example: '' };
  }
  if (kind === 'shortcheck') {
    // จำลอง: ถือว่าครบทุกประเด็นถ้ายาวพอ และยกคำแรก ๆ ของงานเป็นหลักฐาน (ไม่ได้อ่านจริง)
    const words = String(payload.text || '').trim().split(/\s+/).filter(Boolean);
    const quote = words.slice(0, 3).join(' ');
    return { points: (payload.task?.points || []).map((_, i) => ({ i: i + 1, covered: words.length >= 10, quote })),
      register: { ok: true, note: '[จำลอง] ไม่ได้ตรวจน้ำเสียงจริง' }, errors: [], precise: [], move: null,
      overall: '[จำลอง] เชื่อมต่อ Claude ในหน้าตั้งค่าเพื่อรับคำแนะนำจริง' };
  }
  if (kind === 'c1upgrade' && payload.spoken) {
    // จำลองฝั่งพูด: transcript มักไม่มีจุด จึงยก 12 คำแรก แล้วเติมคำเปิดแบบกลไก
    const ws = String(payload.paragraph || '').trim().split(/\s+/).filter(Boolean);
    if (ws.length < 5) return { items: [] };
    const original = ws.slice(0, 12).join(' ');
    return { items: [{ original, rewrite: `Well, I'd say ${original.replace(/[.!?]$/, '')}.`, moves: ['s-frame'], cue: ['Well', "I'd say"],
      changes: [{ from: '', to: "Well, I'd say", move: 's-frame', why: '[จำลอง] ตัวอย่างคำเกริ่นนำ' }], tip: '[จำลอง] เชื่อมต่อ Claude ในหน้าตั้งค่าเพื่อรับการยกระดับจริง' }] };
  }
  if (kind === 'c1scan' && payload.spoken) {
    const t = String(payload.text || '');
    const m = t.match(/\b(Well|I'd say|It depends)\b[^,.]{0,60}/i);
    return { uses: m ? [{ move: /depends/i.test(m[0]) ? 's-depends' : 's-frame', quote: m[0], natural: true, note: '[จำลอง] พบด้วยการค้นคำ ไม่ใช่การอ่านจริง' }] : [] };
  }
  if (kind === 'c1upgrade') {
    // จำลอง: ยกประโยคแรกที่ยาวพอ แล้ว "เปลี่ยน" แบบกลไก (ไม่ใช่การยกระดับจริง)
    const sents = String(payload.paragraph || '').match(/[^.!?]+[.!?]/g) || [];
    const first = sents.map((x) => x.trim()).find((x) => x.split(/\s+/).length >= 5);
    if (!first) return { items: [] };
    const rewrite = first.replace(/[.!?]$/, '') + ', in many cases.';
    return { items: [{ original: first, rewrite, moves: ['hedge'], changes: [{ from: '', to: 'in many cases', move: 'hedge', why: '[จำลอง] ตัวอย่างการลดน้ำหนักคำยืนยัน' }], tip: '[จำลอง] เชื่อมต่อ Claude ในหน้าตั้งค่าเพื่อรับการยกระดับจริง' }] };
  }
  if (kind === 'c1check') {
    return { applied: true, natural: true, meaning: true, issues: [], better: '', thai: '[จำลอง] ไม่ได้ตรวจจริง — เชื่อมต่อ Claude เพื่อรับผลตรวจ' };
  }
  if (kind === 'c1scan') {
    const t = String(payload.text || '');
    const m = t.match(/\b(Although|While)\b[^,.]{3,80}/);
    return { uses: m ? [{ move: 'concession', quote: m[0], natural: true, note: '[จำลอง] พบด้วยการค้นคำ ไม่ใช่การอ่านจริง' }] : [] };
  }
  if (kind === 'ieltsband') {
    // ค่าจำลองจากความยาวเท่านั้น (ไม่ใช่การประเมินภาษา) — ใช้ทดสอบขั้นตอน
    const speaking = payload.kind === 'speaking';
    const all = (payload.tasks || []);
    const firstWords = (t) => String(t || '').trim().split(/\s+/).slice(0, 5).join(' ');
    const mk = (key, ids, text, words) => {
      const b = Math.max(4, Math.min(7, 4 + Math.floor(words / (speaking ? 120 : 90))));
      return { key, summary: '[จำลอง] band คำนวณจากความยาวเท่านั้น ไม่ใช่การประเมินภาษา',
        criteria: ids.map((id) => ({ id, band: b, why: '[จำลอง] ไม่ได้อ่านเนื้อหาจริง', evidence: text.trim() ? [{ quote: firstWords(text), note: '[จำลอง]' }] : [], toNext: '[จำลอง] เชื่อมต่อ Claude ในหน้าตั้งค่าเพื่อรับคำแนะนำจริง' })) };
    };
    const tasks = speaking
      ? [mk('sp', ['fc', 'lr', 'gra'], all.map((t) => t.text).join(' '), all.reduce((a, t) => a + (t.words || 0), 0))]
      : all.map((t) => mk(t.key, t.key === 't1' ? ['ta', 'cc', 'lr', 'gra'] : ['tr', 'cc', 'lr', 'gra'], t.text, t.words || 0));
    return { tasks, priorities: ['[จำลอง] ผลนี้ไม่ใช่การประเมินจริง'] };
  }
  if (kind === 'challenge') {
    const n = (payload.turns || []).filter((t) => t.role === 'examiner').length;
    return { question: CHALLENGES[n % CHALLENGES.length] };
  }
  throw new Error('ยังไม่รองรับ ai.generate ชนิด: ' + kind);
}
