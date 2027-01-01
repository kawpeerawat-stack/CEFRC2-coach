// ตรรกะผสานข้อมูลระหว่างเครื่อง (ฟังก์ชันล้วน: ไม่แตะ DOM / เครือข่าย / ฐานข้อมูล)
// หลักการ: ไม่ลบข้อมูลของฝั่งใดทิ้งเอง — ลบได้เฉพาะรายการที่ผู้ใช้กด "ลบ" ไว้ (tombstone)
// ถ้าแก้รายการเดียวกันสองเครื่อง ฉบับที่แก้ทีหลังชนะ (เทียบเวลา _u) และผลลัพธ์ต้องเหมือนกันทั้งสองเครื่อง

/** store ที่ซิงก์ทั้งก้อน (แถวมี id) */
export const SYNC_STORES = ['sessions', 'submissions', 'vault', 'errors', 'cando', 'checkpoints', 'attempts', 'drills', 'framelog', 'pronwords', 'c1log'];
/** ค่าใน store settings ที่ซิงก์ (ที่เหลือเป็นของเครื่องนั้น เช่น AI/โมเดล/ร่างงานเขียน) */
export const SYNC_SETTINGS = ['planStart', 'weeklyHours', 'startLevel', 'targets', 'ieltsTarget', 'grammarProgress', 'grammarFlags', 'thaiNames', 'restDays', 'dailyStart', 'forceDaily', 'habitFocus', 'reviewCount', 'mainPath', 'unitFacts'];
/** ค่าที่ผูกกับเครื่อง: ไม่ส่งออกไปกับไฟล์สำรอง ไม่ซิงก์ และไม่ถูกทับตอนกู้คืน */
export const DEVICE_KEYS = ['apiKey', 'syncToken', 'syncRepo', 'syncLastAt', 'syncLastError'];
export const TOMB_KEY = 'syncTombstones';
export const SYNC_FORMAT = 1;

/** เวลาแก้ไขล่าสุดของแถว (ข้อมูลเก่าก่อนมีระบบซิงก์ใช้ updatedAt/createdAt แทน) */
export const stampOf = (r) => (r && (r._u || r.updatedAt || r.createdAt)) || '';

/** JSON แบบเรียงคีย์ เพื่อเทียบว่าสองค่าเท่ากันโดยไม่สนลำดับคีย์ */
export function canon(x) {
  if (Array.isArray(x)) return '[' + x.map(canon).join(',') + ']';
  if (x && typeof x === 'object') return '{' + Object.keys(x).sort().filter((k) => x[k] !== undefined).map((k) => JSON.stringify(k) + ':' + canon(x[k])).join(',') + '}';
  return JSON.stringify(x === undefined ? null : x);
}

/** a ชนะ b หรือไม่ (เวลาใหม่กว่าชนะ ถ้าเท่ากันเลือกแบบตายตัวเพื่อให้สองเครื่องได้ผลเดียวกัน) */
function wins(a, b) {
  const sa = stampOf(a); const sb = stampOf(b);
  if (sa !== sb) return sa > sb;
  return canon(a) >= canon(b);
}

/**
 * ผสานแถวของหนึ่ง store
 * @returns {{merged:object[], tombs:object, toLocal:{put:object[], del:{id:string,upTo:string}[]}, remoteChanged:boolean}}
 */
export function mergeStore(local, remote, tombLocal = {}, tombRemote = {}) {
  const L = new Map(local.map((r) => [r.id, r]));
  const R = new Map(remote.map((r) => [r.id, r]));
  const tombs = { ...tombLocal };
  for (const [id, t] of Object.entries(tombRemote)) if (!tombs[id] || t > tombs[id]) tombs[id] = t;

  const merged = [];
  for (const id of new Set([...L.keys(), ...R.keys()])) {
    const l = L.get(id); const r = R.get(id);
    const w = !l ? r : !r ? l : (wins(l, r) ? l : r);
    const t = tombs[id];
    if (t && t >= stampOf(w)) continue;      // ถูกลบแล้ว (และไม่มีใครแก้ใหม่หลังลบ)
    if (t) delete tombs[id];                 // มีคนแก้หลังลบ → ฟื้นรายการ
    merged.push(w);
  }
  merged.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));

  const keep = new Set(merged.map((r) => r.id));
  const toLocal = { put: [], del: [] };
  for (const w of merged) { const l = L.get(w.id); if (!l || canon(l) !== canon(w)) toLocal.put.push(w); }
  for (const [id, l] of L) if (!keep.has(id)) toLocal.del.push({ id, upTo: stampOf(l) });

  const sameRows = merged.length === R.size && merged.every((w) => { const r = R.get(w.id); return r && canon(r) === canon(w); });
  const remoteChanged = !sameRows || canon(tombs) !== canon(tombRemote);
  return { merged, tombs, toLocal, remoteChanged };
}

/** รวมความคืบหน้า Grammar รายข้อ: ข้อที่ฝึกมากครั้งกว่า (seen) ถือว่าล่าสุด */
function mergeProgress(l, r) {
  const a = l.value || {}; const b = r.value || {};
  const out = {};
  for (const id of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const x = a[id]; const y = b[id];
    if (!x) out[id] = y;
    else if (!y) out[id] = x;
    else if (x.seen !== y.seen) out[id] = x.seen > y.seen ? x : y;
    else out[id] = canon(x) >= canon(y) ? x : y;
  }
  if (canon(out) === canon(a)) return l;
  if (canon(out) === canon(b)) return r;
  const u = [stampOf(l), stampOf(r)].sort().pop();
  return { key: l.key, value: out, ...(u ? { _u: u } : {}) };
}

/**
 * ผสานค่าตั้งที่ซิงก์ (แถวรูป {key, value, _u?})
 * ค่าที่แอปตั้งให้เองตอนเปิดครั้งแรก (ไม่มี _u) จะแพ้ค่าที่ผู้ใช้ตั้งเสมอ; วันเริ่มแผนที่เท่ากันเวลา เลือกวันที่เร็วกว่า
 */
export function mergeSettings(local, remote, keys = SYNC_SETTINGS) {
  const L = new Map(local.filter((r) => keys.includes(r.key)).map((r) => [r.key, r]));
  const R = new Map(remote.filter((r) => keys.includes(r.key)).map((r) => [r.key, r]));
  const merged = []; const toLocal = [];
  let remoteChanged = false;
  for (const key of keys) {
    const l = L.get(key); const r = R.get(key);
    if (!l && !r) continue;
    let w;
    if (!l) w = r;
    else if (!r) w = l;
    else if (key === 'grammarProgress') w = mergeProgress(l, r);
    else if (key === 'planStart' && stampOf(l) === stampOf(r)) w = String(l.value) <= String(r.value) ? l : r;
    else w = wins(l, r) ? l : r;
    merged.push(w);
    if (!l || canon(l) !== canon(w)) toLocal.push(w);
    if (!r || canon(r) !== canon(w)) remoteChanged = true;
  }
  return { merged, toLocal, remoteChanged };
}

/* ───────── รูปแบบไฟล์ที่เก็บบน GitHub ───────── */
export function buildStoreFile(store, rows, tombs) {
  return JSON.stringify({ format: SYNC_FORMAT, store, savedAt: new Date().toISOString(), records: rows, tombstones: tombs }, null, 1);
}
export function buildSettingsFile(rows) {
  return JSON.stringify({ format: SYNC_FORMAT, store: 'settings', savedAt: new Date().toISOString(), rows }, null, 1);
}
/** อ่านไฟล์ที่ได้จาก GitHub (ตรวจรูปแบบ ไม่เชื่อข้อมูลที่ผิดรูป) */
export function parseRemoteFile(text, store) {
  let o;
  try { o = JSON.parse(text); } catch { throw new Error(`ไฟล์ซิงก์ "${store}" ในที่เก็บเสียหาย (อ่าน JSON ไม่ได้) — ไม่ได้แก้ไฟล์นั้น`); }
  if (!o || typeof o !== 'object') throw new Error(`ไฟล์ซิงก์ "${store}" ผิดรูปแบบ`);
  if (o.format > SYNC_FORMAT) throw new Error('ข้อมูลในที่เก็บมาจากแอปเวอร์ชันใหม่กว่า — รีเฟรชแอปให้เป็นเวอร์ชันล่าสุดก่อน');
  if (store === 'settings') {
    if (!Array.isArray(o.rows)) throw new Error('ไฟล์ซิงก์ "settings" ผิดรูปแบบ');
    return { rows: o.rows.filter((r) => r && typeof r.key === 'string') };
  }
  if (!Array.isArray(o.records) || (o.tombstones && typeof o.tombstones !== 'object')) throw new Error(`ไฟล์ซิงก์ "${store}" ผิดรูปแบบ`);
  return { records: o.records.filter((r) => r && typeof r.id === 'string'), tombstones: o.tombstones || {} };
}

/* ───────── base64 แบบ UTF-8 (ภาษาไทย/อีโมจิ ไม่เพี้ยน) ───────── */
export function toBase64(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
export function fromBase64(b64) {
  const bin = atob(String(b64).replace(/\s/g, ''));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

/** รับ "owner/repo" หรือลิงก์ GitHub แล้วคืน "owner/repo" (ไม่ถูกต้อง → null) */
export function parseRepo(input) {
  const s = String(input || '').trim().replace(/^https?:\/\/github\.com\//i, '').replace(/\.git$/i, '').replace(/\/+$/, '');
  if (!/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(s)) return null;
  return s.split('/').some((p) => p === '.' || p === '..') ? null : s;
}
