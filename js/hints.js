// คำใบ้ 2 ขั้นของประโยคที่ผิด (v28) — ฟังก์ชันล้วน ไม่ใช้เครดิต
//  ขั้น 1 ผิดอย่างไร (กฎ + ตัวอย่างที่คล้ายกัน)  ·  ขั้น 2 แก้อย่างไร (ตัด / เติม / เปลี่ยนรูปคำไหน + ประโยคที่ถูกแบบเว้นช่อง) ไม่ใช่เฉลยเต็ม
import { findHabit, itemsOf } from './data/habits.js';
import { diffSpan, plain, spanAt, holds } from './habits-engine.js';
import { segments } from './review-engine.js';

const ART = /^(a|an|the)$/;
const q = (w) => `“${w}”`;
const mask = (w) => { const m = String(w).match(/^([^A-Za-z]*)([A-Za-z])([A-Za-z'’-]*)(.*)$/); return m ? `${m[1]}${m[2]}${'_'.repeat(Math.max(1, m[3].length))}${m[4]}` : w; };
const letters = (w) => w.replace(/[^A-Za-z]/g, '').length;
/** คำเดียวกันคนละรูป: danger/dangerous, teach/teaching, is/are */
const BE = /^(am|is|are|was|were|be|been|being)$/; const HAVE = /^(have|has|had|having)$/; const DO = /^(do|does|did|done|doing)$/;
const sameWord = (x, y) => [BE, HAVE, DO].some((r) => r.test(x) && r.test(y)) || (() => { let n = 0; while (n < x.length && x[n] === y[n]) n += 1; return n >= 3 && n >= Math.min(x.length, y.length) * 0.6; })();

/** วิธีแก้เป็นขั้น ๆ จาก span → fix */
export function fixSteps(span, fix, sentence = '') {
  const clean = String(fix || '').trim(); if (!clean) return [`ตัด ${q(span)} ออก`];
  const at = spanAt(sentence, span); const around = at ? [sentence.slice(0, at[0]).trim().split(/\s+/).pop() || '', (sentence.slice(at[1]).trim().split(/\s+/)[0] || '').replace(/[.,!?;]$/, '')] : ['', ''];
  const segs = segments(span, clean);
  return segs.map((s, i) => {
    const del = s.del.join(' '); const prev = s.prev || (i === 0 ? around[0] : ''); const next = s.next || (i === segs.length - 1 ? around[1] : '');
    if (!s.ins.length) return `ตัด ${q(del)} ออก${next ? ` (หน้า ${q(next)})` : prev ? ` (หลัง ${q(prev)})` : ''}`;
    if (!s.del.length) {
      const where = next ? `หน้า ${q(next)}` : prev ? `หลัง ${q(prev)}` : '';
      return s.ins.every((w) => ART.test(plain(w))) ? `เติม a / an / the ${where} (เลือกให้ถูก)` : `เติม${s.ins.length > 1 ? ` ${s.ins.length} คำ` : 'คำ'}${where}: ${s.ins.map(mask).join(' ')}`;
    }
    if (s.del.length === 1 && s.ins.length === 1) {
      const [x, y] = [plain(s.del[0]), plain(s.ins[0])];
      if (ART.test(x) && ART.test(y)) return `เปลี่ยน ${q(del)} เป็น a / an / the ตัวอื่น`;
      if (y === x + 's' || y === x + 'es' || (/y$/.test(x) && y === x.slice(0, -1) + 'ies')) return `เติม -s / -es ที่ ${q(del)}`;
      if (x === y + 's' || x === y + 'es' || (/y$/.test(y) && x === y.slice(0, -1) + 'ies')) return `ตัด -s ออกจาก ${q(del)}`;
      if (sameWord(x, y)) return `เปลี่ยนรูปของ ${q(del)} (คำเดิม คนละรูป ${letters(s.ins[0])} ตัวอักษร)`;
    }
    return `เปลี่ยน ${q(del)} เป็น ${s.ins.map(mask).join(' ')}`;
  });
}

/* กฎเจาะจงของรูปที่ผู้เรียนไทยผิดบ่อย: อธิบายตรงจุดกว่าชื่อชนิด และใช้ได้แม้ Claude ไม่ได้เขียนเหตุผลไว้ */
const RULES = [
  [(s, f) => /^(where|when|who|which|that)\b.*\b(is|are|was|were)$/.test(s) && /^(where|when|who|which|that)$/.test(f), (s) => `${q(s.split(' ')[0])} ในที่นี้ไม่ใช่คำถาม แต่ใช้ขยายคำนามข้างหน้า ตามด้วย ประธาน + กริยา ได้เลย ไม่ต้องมี ${q(s.split(' ').pop())} (the city where people smile)`],
  [(s, f) => /^(which|who|that)? ?(it|he|she|they)\b/.test(s) && !/\b(it|he|she|they)\b/.test(f) && f !== s, (s, f, t) => (/\b(which|who|that)\b/.test(t) ? 'which / who / that ทำหน้าที่เป็นประธานแล้ว ไม่ต้องมี it / he / they ซ้ำ' : '')],
  [(s, f) => /^(am|is|are|was|were) [a-z]+$/.test(s) && f && !/^(am|is|are|was|were)\b/.test(f), () => 'ประโยคมีกริยาแท้อยู่แล้ว ไม่ต้องมี am / is / are นำหน้าอีก (I agree ไม่ใช่ I am agree)'],
  [(s, f) => /^(it|he|she) [a-z]+$/.test(s) && /^(it|he|she) [a-z]+s$/.test(f), () => 'ประธาน it / he / she กับเรื่องปัจจุบัน กริยาต้องเติม -s'],
  [(s, f) => f === s + 's' || f === s + 'es', (s, f, t) => (/\b(many|several|few|these|those|two|three|four|five|six|seven|eight|nine|ten|\d+) (\w+ )?$/.test(t.slice(0, Math.max(0, t.indexOf(s)))) ? 'มีคำบอกจำนวนมากกว่าหนึ่งข้างหน้า คำนามต้องเติม -s' : '')],
];
export function exactRule(span, fix, sentence = '') {
  const [s, f, t] = [plain(span), plain(fix || ''), plain(sentence)]; for (const [is, say] of RULES) if (is(s, f)) { const r = say(s, f, t); if (r) return r; } return '';
}

/** ข้อมูลของจุดผิดในโจทย์ (ประโยคใหม่ไม่มี span ต้องเทียบเอง) */
function change(item) { if (item.span != null) return { span: item.span, fix: item.fix || '' }; return diffSpan(item.sentence, item.right[0]); }

/** ตัวอย่างนี้เผยคำตอบของโจทย์ไหม (เช่น โจทย์แก้เป็น “a teacher” แล้วตัวอย่างคือ I am a teacher.) */
function gives(eg, item) {
  const fix = plain(item.fix || ''); if (!fix) return false;
  const at = spanAt(item.sentence, item.span); const words = (x) => plain(x).split(' ').filter(Boolean); const e = ` ${plain(eg[1])} `;
  if (letters(fix) > 3) return e.includes(` ${fix} `);
  const before = at ? words(item.sentence.slice(0, at[0])).pop() : ''; const after = at ? words(item.sentence.slice(at[1]))[0] : '';
  return [[before, fix], [fix, after]].some(([a, b]) => a && b && e.includes(` ${a} ${b} `));
}
/** ชนิดที่ผิดแบบเดียวกันทุกประโยค ใช้ตัวอย่างกลางได้ ชนิดอื่นใช้ประโยคคู่ที่ Claude แต่งให้ตรงจุด */
const UNIFORM = ['article', 'plural', 'sv'];
function example(item, hb) {
  const common = item.habit === 'phrase' || !hb ? [] : [hb.eg, ...itemsOf(item.habit).map((x) => [x.wrong, x.right[0]])].filter((x) => x && !gives(x, item) && plain(x[0]) !== plain(x[1]));
  const twin = item.twin?.wrong ? [item.twin.wrong, item.twin.right[0]] : null;
  return (UNIFORM.includes(item.habit) ? common[0] || twin : twin || common[0]) || null;
}

/** ส่วนที่แก้แบบเว้นช่อง: คำเดิมแสดงเต็ม คำที่เติม/เปลี่ยนเหลือตัวแรก (คำสั้นเหลือแต่ช่อง) · แก้ด้วยการตัดอย่างเดียว = ไม่แสดง เพราะจะกลายเป็นเฉลย */
function blanked(span, fix) {
  const added = segments(span, fix).flatMap((s) => s.ins); if (!added.length) return ''; const pool = [...added];
  return fix.split(/\s+/).map((w) => { const i = pool.indexOf(w); if (i < 0) return w; pool.splice(i, 1); return letters(w) <= 3 ? '___' : mask(w); }).join(' ');
}

/** ขั้น 1: { title, type, rule, exact, ask, eg, egLabel } */
export function hintWhy(item) {
  const hb = findHabit(item.habit); const own = item.form === 'own' || item.form === 'find';
  if (item.hints) return { title: 'ใบ้', rule: item.hints[0] };
  const eg = own ? example(item, hb) : item.mine;
  return { title: own ? 'ผิดอย่างไร' : 'กฎของข้อนี้', type: hb?.th || '', rule: item.why || hb?.why || '', exact: own ? exactRule(item.span, item.fix, item.sentence) : '', ask: item.why ? '' : hb?.ask || '', eg: eg || null, egLabel: own ? 'ตัวอย่างที่ผิดแบบเดียวกัน' : 'ครั้งก่อนคุณครูเขียน' };
}
/** ขั้น 2: { steps, blank } · ประโยคที่ถูกอยู่แล้วไม่บอกตรง ๆ */
export function hintHow(item) {
  if (item.hints) return { steps: [item.hints[1]], blank: '' };
  if (item.form === 'ok') return { steps: ['เทียบทีละคำกับกฎข้างบน ถ้าไม่มีจุดไหนผิดกฎ ให้กด “ถูกอยู่แล้ว”'], blank: '' };
  const d = change(item); if (!d || !d.span) return { steps: ['ดูเครื่องหมายวรรคตอนและคำเชื่อมระหว่างสองส่วนของประโยค'], blank: '' };
  const at = spanAt(item.sentence, d.span); const where = item.form === 'own' ? '' : `จุดผิดอยู่ที่ ${q(d.span)}`;
  const gap = at && d.fix && holds(item.sentence, d.span) ? blanked(d.span, d.fix) : ''; const blank = gap && item.sentence.slice(0, at[0]) + gap + item.sentence.slice(at[1]);
  return { steps: [where, ...fixSteps(d.span, d.fix, item.sentence)].filter(Boolean), blank };
}
