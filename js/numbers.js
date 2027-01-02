// ตัวเลขกับคำอ่าน (v26) — ฟังก์ชันล้วน
// เครื่องถอดเสียงชอบเขียน "twenty" เป็น 20, "nine fifteen" เป็น 9:15, "fifty-five pounds" เป็น £55 ทั้งที่ผู้พูดพูดถูก
// จึงแปลงตัวเลขกลับเป็นคำอ่านก่อนเทียบ ตัวเลขเดียวอ่านได้หลายแบบ (1990 = nineteen ninety / one thousand nine hundred ninety)
// → เลือกแบบที่ปรากฏในประโยคต้นแบบ ไม่พบ = ใช้แบบที่ใกล้ที่สุด (พูดผิดจำนวนจึงยังถูกนับว่าผิด)

const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const BIG = [[1e9, 'billion'], [1e6, 'million'], [1000, 'thousand']];
const ORD = { one: 'first', two: 'second', three: 'third', five: 'fifth', eight: 'eighth', nine: 'ninth', twelve: 'twelfth' };
const MONTH = '(?:january|february|march|april|may|june|july|august|september|october|november|december)';
const uniq = (a) => [...new Set(a.filter(Boolean))];
const below100 = (n) => (n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + ONES[n % 10] : ''));
const digits = (s) => [...s].map((d) => ONES[+d]).join(' ');
const oh = (s) => s.replace(/\bzero\b/g, 'oh');

/** จำนวนเต็มแบบเต็มรูป เช่น 1250 → one thousand two hundred and fifty (and = มี/ไม่มี and) */
export function cardinal(n, and = false) {
  if (n < 100) return below100(n);
  if (n < 1000) return `${ONES[Math.floor(n / 100)]} hundred${n % 100 ? (and ? ' and ' : ' ') + below100(n % 100) : ''}`;
  for (const [v, w] of BIG) if (n >= v) { const r = n % v; return `${cardinal(Math.floor(n / v), and)} ${w}${r ? (and && r < 100 ? ' and ' : ' ') + cardinal(r, and) : ''}`; }
  return String(n);
}
const ordinalOf = (w) => w.replace(/(\w+)$/, (x) => ORD[x] || (x.endsWith('y') ? x.slice(0, -1) + 'ieth' : x + 'th'));
const pluralOf = (w) => w.replace(/(\w+)$/, (x) => (x.endsWith('y') ? x.slice(0, -1) + 'ies' : x + 's'));
const withA = (l) => l.flatMap((r) => (/^one (hundred|thousand|million|billion)\b/.test(r) ? [r, r.replace(/^one/, 'a')] : [r]));

/** คำอ่านที่เป็นไปได้ของเลขล้วน (มีจุลภาคคั่นหลักพันได้) เรียงจากที่ใช้บ่อย */
export function readings(raw) {
  const s = String(raw).replace(/,/g, ''); const n = Number(s); if (!/^\d+$/.test(s)) return [];
  if (s.length > 12 || (s.length > 1 && s[0] === '0')) return uniq([digits(s), oh(digits(s))]);
  const out = [cardinal(n), cardinal(n, true)];
  if (s.length === 4 && !String(raw).includes(',')) {          // ปี เวลา เลขห้อง: 1990, 2026, 1905, 1030
    const [a, b] = [Number(s.slice(0, 2)), Number(s.slice(2))];
    const pair = b === 0 ? [`${below100(a)} hundred`] : b < 10 ? [`${below100(a)} oh ${ONES[b]}`, `${below100(a)} zero ${ONES[b]}`] : [`${below100(a)} ${below100(b)}`, `${below100(a)} hundred ${below100(b)}`, `${below100(a)} hundred and ${below100(b)}`];
    if (n >= 1100 && n < 2000) out.unshift(...pair); else out.push(...pair);
  } else if (s.length === 4 && n % 100 === 0 && n % 1000) out.push(`${below100(n / 100)} hundred`);
  if (s.length === 3 && n % 100) { const b = Number(s.slice(1)); out.push(...(b < 10 ? [`${ONES[+s[0]]} oh ${ONES[b]}`, `${ONES[+s[0]]} zero ${ONES[b]}`] : [`${ONES[+s[0]]} ${below100(b)}`])); }
  if (s.length >= 3) out.push(digits(s), oh(digits(s)));
  return uniq(withA(out));
}

const flat = (s) => String(s || '').toLowerCase().replace(/[\u2018\u2019\u02bc`]/g, "'").replace(/[-\u2010-\u2015]/g, ' ').replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();
const SOUND = { 1: ['won'], 2: ['to', 'too'], 4: ['for'], 8: ['ate'] };            // เสียงเดียวกัน เครื่องเลือกเขียนเป็นเลขเอง
const MONEY = { $: ['dollars', 'dollar'], '£': ['pounds', 'pound'], '€': ['euros', 'euro'], '฿': ['baht'] };
const UNIT = { km: ['kilometres', 'kilometers', 'kilometre', 'kilometer'], 'km/h': ['kilometres an hour', 'kilometers an hour', 'kilometres per hour', 'kilometers per hour'], kph: ['kilometres an hour', 'kilometers an hour', 'kilometres per hour', 'kilometers per hour'], mph: ['miles an hour', 'miles per hour'],
  kg: ['kilograms', 'kilos', 'kilogram', 'kilo'], cm: ['centimetres', 'centimeters', 'centimetre', 'centimeter'], mm: ['millimetres', 'millimeters'], m: ['metres', 'meters', 'metre', 'meter', 'million'], g: ['grams', 'gram'], ml: ['millilitres', 'milliliters'],
  '°c': ['degrees celsius', 'degrees'], '°f': ['degrees fahrenheit', 'degrees'], '°': ['degrees', 'degree'], hr: ['hour', 'hours'], hrs: ['hours'], min: ['minutes', 'minute'], mins: ['minutes'], sec: ['seconds', 'second'], secs: ['seconds'], k: ['thousand'] };
const FRAC = { '1/2': ['half', 'a half', 'one half'], '1/3': ['a third', 'one third'], '2/3': ['two thirds'], '1/4': ['a quarter', 'one quarter', 'a fourth'], '3/4': ['three quarters', 'three fourths'], '1/5': ['a fifth', 'one fifth'], '24/7': ['twenty four seven'] };
const N = '\\d{1,3}(?:,\\d{3})+|\\d+';

/**
 * แปลงตัวเลขใน text เป็นคำอ่าน โดยเลือกแบบที่ตรงกับ like (ประโยคต้นแบบ)
 * @param o { strict: แปลงเฉพาะเมื่อคำอ่านนั้นอยู่ใน like, sound: ยอมคำพ้องเสียง 2 = to/too, 4 = for (ใช้กับการพูดเท่านั้น) }
 */
export function spellNumbers(text, like = '', { strict = false, sound = false } = {}) {
  let s = String(text || '');
  if (!/[\d½⅓⅔¼¾]/.test(s)) return s.replace(/\bper cent\b/gi, 'percent').replace(/\b([ap])\.\s?m\b\.?/gi, '$1m');
  const ref = flat(String(like || '').replace(/\bper cent\b/gi, 'percent').replace(/\b([ap])\.\s?m\b\.?/gi, '$1m')); const bagOf = new Set(ref.split(' '));
  const put = (whole, list) => {
    const opts = uniq(list); const hit = opts.find((r) => ` ${ref} `.includes(` ${flat(r)} `));
    if (hit || strict || !opts.length) return hit ? ` ${hit} ` : whole;
    const score = (r) => r.split(' ').filter((w) => bagOf.has(w)).length / r.split(' ').length;
    return ` ${opts.reduce((a, b) => (score(b) > score(a) ? b : a))} `;
  };
  // เครื่องแยกหลักพันด้วยช่องว่าง/จุด: 3 000, 3\u202f000, 3, 000, 3.000 = 3,000 (v31)
  //  กลุ่ม 000 รวมได้เลย (ไม่มีใครพูด three zero zero zero เว้นแต่ต้นแบบเขียนไว้) · กลุ่มอื่น เช่น 3 500 หรือ 30 00 รวมเมื่อคำอ่านของเลขที่รวมแล้วอยู่ในต้นแบบ
  const inRef = (x) => readings(x).some((r) => ` ${ref} `.includes(` ${flat(r)} `));
  s = s.replace(/(\d)[\u00a0\u2007\u2009\u202f](?=\d{3}(?!\d))/g, '$1,').replace(/\b\d{1,3}(?:(?: |, |,)000)+\b(?![.:/]\d)/g, (w) => (/zero zero zero|oh oh oh/.test(ref) ? w : w.replace(/[ ,]+/g, ',')))
    .replace(/\b\d+(?:(?:[ .]|, )\d+)+\b/g, (w) => { const j = w.replace(/\D/g, ''); return j.length >= 3 && j.length <= 9 && j[0] !== '0' && !ref.includes(flat(w)) && inRef(j) ? (j.length > 3 && /0{3}$/.test(j) ? Number(j).toLocaleString('en-US') : j) : w; });
  const num = (x) => (x.includes('.') ? decimal(x) : readings(x));
  const join = (a, b) => a.flatMap((x) => b.map((y) => `${x} ${y}`));
  function decimal(x) {
    const [a, b] = x.split('.'); const i = Number(a); const out = [...readings(a).map((r) => `${r} point ${digits(b)}`), `point ${digits(b)}`];
    if (i > 0 && b.length === 2 && i <= 24 && Number(b) < 60) out.push(...clock(i, b));      // แบบอังกฤษ 9.15 = nine fifteen
    if (b === '5' || b === '50') out.push(...(i ? [`${below100(i % 100)} and a half`] : ['half', 'a half']));
    return out;
  }
  function clock(h, mm) { const m = Number(mm); const H = below100(h); return m === 0 ? [`${H} o'clock`, H, `${H} hundred`] : m < 10 ? [`${H} oh ${ONES[m]}`, `${H} zero ${ONES[m]}`] : [`${H} ${below100(m)}`]; }

  s = s.replace(/\bper cent\b/gi, 'percent').replace(/\b([ap])\.\s?m\b\.?/gi, '$1m').replace(/(\d)\s?([ap]m)\b/gi, '$1 $2')
    .replace(/(\d)\s?([½⅓⅔¼¾])/g, '$1 $2').replace(/[½⅓⅔¼¾]/g, (c) => ({ '½': '1/2', '⅓': '1/3', '⅔': '2/3', '¼': '1/4', '¾': '3/4' })[c]);
  // เงิน
  s = s.replace(new RegExp(`([$£€฿])\\s?(${N})(?:\\.(\\d{1,2}))?(?:\\s?(hundred|thousand|million|billion|k|m|bn)\\b)?`, 'gi'), (w, c, a, cents, big) => {
    const scale = { k: 'thousand', m: 'million', bn: 'billion' }[big?.toLowerCase()] || big?.toLowerCase() || ''; const unit = MONEY[c];
    let base = readings(a); if (cents && scale) base = decimal(`${a}.${cents}`); if (scale) base = withA(base.map((r) => `${r} ${scale}`));
    if (cents && !scale && Number(cents)) { const p = below100(Number(cents.padEnd(2, '0'))); return put(w, base.flatMap((r) => [`${r} ${unit[0]} ${p}`, `${r} ${unit[0]} and ${p} ${c === '£' ? 'pence' : 'cents'}`, `${r} ${unit[0]} ${p} ${c === '£' ? 'pence' : 'cents'}`, `${r} ${p}`, `${r} pound ${p}`])); }
    return put(w, a === '1' && !scale ? [`one ${unit.at(-1)}`, `a ${unit.at(-1)}`] : join(base, unit));
  });
  // เวลา · ร้อยละ · ลำดับที่ · ทศวรรษ · เศษส่วน
  s = s.replace(/\b(\d{1,2}):(\d{2})\b/g, (w, h, m) => put(w, clock(Number(h), m)));
  s = s.replace(new RegExp(`((?:${N})(?:\\.\\d+)?)\\s?%`, 'g'), (w, a) => put(w, join(num(a), ['percent'])));
  s = s.replace(new RegExp(`\\b(${N})(?:st|nd|rd|th)\\b`, 'gi'), (w, a, at, all) => { const o = uniq([cardinal(Number(a.replace(/,/g, ''))), cardinal(Number(a.replace(/,/g, '')), true)].map(ordinalOf)); return put(w, new RegExp(`\\b${MONTH}\\s*$`, 'i').test(all.slice(0, at)) ? [...o.map((x) => `the ${x}`), ...o].sort((x, y) => (ref.includes(y) ? 1 : 0) - (ref.includes(x) ? 1 : 0)) : o); });
  s = s.replace(/'?\b(\d{2}|\d{4})'?s\b/g, (w, a) => put(w, readings(a).map(pluralOf)));
  s = s.replace(/\b(?:(\d+)\s)?(\d{1,2}\/\d)\b/g, (w, whole, f) => { const l = FRAC[f]; if (!l) return w; return put(w, whole ? readings(whole).flatMap((r) => l.map((x) => `${r} and ${/^(half|third|quarter)/.test(x) ? 'a ' + x : x}`)) : l); });
  // หน่วยที่ติดกับเลข · ทศนิยม · ช่วง · เลขที่
  s = s.replace(new RegExp(`\\b((?:${N})(?:\\.\\d+)?)\\s?(km\\/h|kph|mph|km|kg|cm|mm|ml|mins?|secs?|hrs?|°\\s?[cf]|°|[mgk])(?![\\w'/])`, 'gi'), (w, a, u) => { const l = UNIT[u.toLowerCase().replace(/\s/g, '')]; return l ? put(w, join(num(a), l)) : w; });
  s = s.replace(/\b(\d+)\s?[-\u2013]\s?(\d+)\b(?!-)/g, '$1 to $2');
  s = s.replace(/\b\d+\.\d+\b/g, (w) => put(w, decimal(w)));
  s = s.replace(/(?:#|\bno\.\s?)(?=\d)/gi, 'number ');
  // เลขล้วน
  s = s.replace(new RegExp(`\\b(?:${N})\\b`, 'g'), (w, at, all) => {
    const before = all.slice(0, at); const after = all.slice(at + w.length); const list = readings(w); const v = Number(w.replace(/,/g, ''));
    if (w === '1' && /^\s*(hundred|thousand|million|billion|half|dozen)\b/i.test(after)) list.push('a');
    if (v >= 1 && v <= 31 && (new RegExp(`^\\s*${MONTH}\\b`, 'i').test(after) || new RegExp(`\\b${MONTH}\\s*$`, 'i').test(before) || (/\bthe\s*$/i.test(before) && new RegExp(`^(?:\\s+[\\w']+){1,4}?\\s+${MONTH}\\b`, 'i').test(after)))) {   // 3 June = the third of June
      const o = ordinalOf(below100(v)); const the = /\bthe\s*$/i.test(before); list.unshift(`${o} of`, o); if (!the) list.unshift(`the ${o} of`, `the ${o}`); list.sort((a, b) => b.split(' ').length - a.split(' ').length);
      const plain = list.filter((r) => ` ${ref} `.includes(` ${r} `)); if (!plain.length) list.sort((a, b) => (a === below100(v) ? -1 : b === below100(v) ? 1 : 0));
    }
    if (sound && SOUND[w]) list.push(...SOUND[w]);
    return put(w, list);
  });
  return s.replace(/\s+/g, ' ').replace(/ ([,.;:!?])/g, '$1').trim();
}

/** แปลงทั้งสองฝั่งให้เทียบกันได้: [ต้นแบบ, สิ่งที่ได้ยิน] */
export function alignNumbers(target, heard, opt = {}) {
  const t = spellNumbers(target, heard, { ...opt, sound: false });
  return [t, spellNumbers(heard, t, opt)];
}
const SAME = { one: 'won', two: 'to', too: 'to', to: 'to', four: 'for', for: 'for', eight: 'ate', won: 'won', ate: 'ate' };
/** คำพ้องเสียงของตัวเลข (two/to/too, four/for, one/won, eight/ate) ฟังด้วยหูแยกไม่ได้ */
export const soundsSame = (a, b) => a === b || (!!SAME[a] && SAME[a] === SAME[b]);
/** คู่ "พลาด" เก่าที่จริงแล้วเป็นเลขเดียวกัน เช่น twenty > 20 */
export const falseNumberMiss = (target, heard) => /\d/.test(heard) && !/\d/.test(target) && flat(spellNumbers(heard, target)).split(' ').includes(target);
