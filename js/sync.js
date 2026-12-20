// ซิงก์ข้อมูลข้ามเครื่อง (iPad ↔ พีซี) ผ่านที่เก็บ GitHub แบบ Private ของผู้ใช้เอง
// - ใช้ GitHub REST API (contents) โดยตรงจากเบราว์เซอร์ ด้วย fine-grained token ที่จำกัดสิทธิ์ที่เก็บเดียว
// - ไม่มีเซิร์ฟเวอร์กลางของผู้พัฒนา; token เก็บในเบราว์เซอร์นี้เท่านั้น ไม่ซิงก์ ไม่ส่งออกไปกับไฟล์สำรอง
// - ปฏิเสธการซิงก์ถ้าที่เก็บเป็นสาธารณะ (ข้อมูลมีงานเขียนและคำพูดของผู้ใช้)
import { getAll, getSetting, setSetting, applySync } from './db.js';
import {
  SYNC_STORES, SYNC_SETTINGS, TOMB_KEY, mergeStore, mergeSettings, buildStoreFile, buildSettingsFile,
  parseRemoteFile, toBase64, fromBase64, parseRepo,
} from './sync-engine.js';

const API = 'https://api.github.com';
const DIR = 'c2-coach-sync';
const MAX_TRIES = 4;

export class SyncError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}

const status = { running: false, lastAt: null, lastError: null, lastSummary: null };
let inflight = null;
let again = false;
let repoOk = { repo: '', at: 0 };

export const getStatus = () => ({ ...status });
function emit() { try { window.dispatchEvent(new CustomEvent('c2:sync', { detail: getStatus() })); } catch { /* ไม่มี window */ } }

export async function getSyncConfig() {
  const [repo, token] = await Promise.all([getSetting('syncRepo', ''), getSetting('syncToken', '')]);
  return { repo, token, enabled: !!(repo && token) };
}

/* ───────── GitHub ───────── */
// หมายเหตุ: ส่งเฉพาะ header ที่เอกสาร CORS ของ GitHub ระบุว่ารับได้ (Authorization, Content-Type) จึงไม่ใส่ X-GitHub-Api-Version
async function gh(cfg, path, { method = 'GET', body, raw = false } = {}) {
  let res;
  try {
    res = await fetch(API + path, {
      method,
      headers: {
        Authorization: 'Bearer ' + cfg.token,
        Accept: raw ? 'application/vnd.github.raw+json' : 'application/vnd.github+json',
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new SyncError('network', 'เชื่อมต่อ GitHub ไม่ได้ (ตรวจอินเทอร์เน็ต) — ข้อมูลในเครื่องนี้ยังอยู่ครบ');
  }
  return res;
}

async function failFrom(res, what) {
  let msg = '';
  try { msg = (await res.json()).message || ''; } catch { /* ไม่มีเนื้อหา */ }
  if (res.status === 401) return new SyncError('auth', 'GitHub ปฏิเสธ token (ผิดหรือหมดอายุ) — สร้าง token ใหม่แล้ววางในหน้าตั้งค่า');
  if (res.status === 403) {
    if (res.headers.get('x-ratelimit-remaining') === '0') return new SyncError('rate', 'เรียก GitHub ถี่เกินกำหนด รอสักครู่แล้วลองใหม่');
    return new SyncError('forbidden', `token ไม่มีสิทธิ์${what} — ตอนสร้าง token ต้องตั้ง Contents เป็น "Read and write" และเลือกที่เก็บนี้ (${msg})`);
  }
  if (res.status === 404) return new SyncError('notfound', 'ไม่พบที่เก็บนี้ หรือ token ไม่ได้รับสิทธิ์กับที่เก็บนี้ — ตรวจชื่อ owner/repo และตอนสร้าง token ต้องเลือกที่เก็บนี้');
  return new SyncError('http', `GitHub ตอบ ${res.status}${msg ? ': ' + msg : ''}`);
}

/** ตรวจว่าที่เก็บมีอยู่ เขียนได้ และเป็น Private (ผลถูกจำไว้ 10 นาที) */
export async function checkRepo(cfg, { force = false } = {}) {
  if (!force && repoOk.repo === cfg.repo && Date.now() - repoOk.at < 600000) return;
  const res = await gh(cfg, `/repos/${cfg.repo}`);
  if (!res.ok) throw await failFrom(res, 'อ่านที่เก็บ');
  const info = await res.json();
  if (info.private !== true) throw new SyncError('public', 'ที่เก็บนี้เป็นสาธารณะ (Public) จึงไม่ซิงก์ เพราะข้อมูลมีงานเขียนและคำพูดของคุณครู — เปลี่ยนเป็น Private ที่ GitHub → Settings → Danger Zone → Change visibility ก่อน');
  if (info.permissions && info.permissions.push === false) throw new SyncError('forbidden', 'token นี้อ่านได้อย่างเดียว — ตั้ง Contents เป็น "Read and write"');
  repoOk = { repo: cfg.repo, at: Date.now() };
}

async function getFile(cfg, name) {
  const path = `/repos/${cfg.repo}/contents/${DIR}/${name}.json`;
  const res = await gh(cfg, `${path}?_=${Date.now()}`);          // ?_= กัน cache ของเบราว์เซอร์ (GitHub ตั้ง max-age=60)
  if (res.status === 404) return null;
  if (!res.ok) throw await failFrom(res, `อ่านไฟล์ ${name}`);
  const j = await res.json();
  let text;
  if (j.encoding === 'base64' && typeof j.content === 'string' && (j.content.length || !j.size)) text = fromBase64(j.content);
  else {                                                          // ไฟล์ใหญ่กว่า 1 MB: API ไม่ส่งเนื้อหาใน JSON ต้องขอแบบ raw
    const r2 = await gh(cfg, `${path}?_=${Date.now()}`, { raw: true });
    if (!r2.ok) throw await failFrom(r2, `อ่านไฟล์ ${name}`);
    text = await r2.text();
  }
  return { sha: j.sha, text };
}

/** คืน true ถ้าเขียนสำเร็จ, false ถ้าชนกับเครื่องอื่นที่เพิ่งเขียน (ต้องอ่านใหม่แล้วผสานซ้ำ) */
async function putFile(cfg, name, text, sha) {
  const res = await gh(cfg, `/repos/${cfg.repo}/contents/${DIR}/${name}.json`, {
    method: 'PUT',
    body: { message: `c2-coach sync ${name} ${new Date().toISOString()}`, content: toBase64(text), ...(sha ? { sha } : {}) },
  });
  if (res.ok) return true;
  if (res.status === 409 || res.status === 422) return false;
  throw await failFrom(res, `เขียนไฟล์ ${name}`);
}

/* ───────── ซิงก์หนึ่ง store ───────── */
async function syncOne(cfg, name, first, summary) {
  let fetched = first;
  for (let attempt = 0; attempt < MAX_TRIES; attempt++) {
    const remote = fetched || await getFile(cfg, name);
    fetched = null;
    let merged; let text; let apply;
    if (name === 'settings') {
      const r = remote ? parseRemoteFile(remote.text, 'settings') : { rows: [] };
      const m = mergeSettings(await getAll('settings'), r.rows);
      apply = { settings: m.toLocal };
      summary.pulled += m.toLocal.length;
      merged = m; text = m.remoteChanged ? buildSettingsFile(m.merged) : null;
    } else {
      const r = remote ? parseRemoteFile(remote.text, name) : { records: [], tombstones: {} };
      const allTombs = (await getSetting(TOMB_KEY, {})) || {};
      const m = mergeStore(await getAll(name), r.records, allTombs[name] || {}, r.tombstones);
      apply = { stores: { [name]: m.toLocal }, tombstones: { [name]: m.tombs } };
      summary.pulled += m.toLocal.put.length + m.toLocal.del.length;
      merged = m; text = m.remoteChanged ? buildStoreFile(name, m.merged, m.tombs) : null;
    }
    await applySync(apply);
    if (!text) return;
    if (await putFile(cfg, name, text, remote?.sha)) { summary.pushed += 1; return; }
    // ชนกับเครื่องอื่นที่เพิ่งเขียน → วนอ่านใหม่แล้วผสานซ้ำ
  }
  throw new SyncError('conflict', 'ซิงก์ชนกับอีกเครื่องหลายครั้งติดกัน ลองใหม่อีกครั้งในอีกสักครู่');
}

async function runOnce() {
  const cfg = await getSyncConfig();
  if (!cfg.enabled) return null;
  if (!parseRepo(cfg.repo)) throw new SyncError('config', 'ชื่อที่เก็บไม่ถูกต้อง (ต้องเป็นรูป owner/repo)');
  await checkRepo(cfg);
  const names = [...SYNC_STORES, 'settings'];
  const firsts = await Promise.all(names.map((n) => getFile(cfg, n)));     // อ่านพร้อมกัน
  const summary = { pulled: 0, pushed: 0 };
  for (let i = 0; i < names.length; i++) await syncOne(cfg, names[i], firsts[i], summary);  // เขียนทีละไฟล์ (GitHub ไม่ให้ commit ซ้อน)
  return summary;
}

/** ซิงก์ตอนนี้ (เรียกซ้อนได้: ถ้ากำลังซิงก์อยู่จะต่อคิวอีกรอบ) */
export function syncNow() {
  if (inflight) { again = true; return inflight; }
  status.running = true; emit();
  inflight = (async () => {
    try {
      const s = await runOnce();
      if (s) {
        status.lastAt = new Date().toISOString(); status.lastError = null; status.lastSummary = s;
        await setSetting('syncLastAt', status.lastAt, { auto: true }); await setSetting('syncLastError', '', { auto: true });
        if (s.pulled > 0) { try { window.dispatchEvent(new CustomEvent('c2:pulled', { detail: s })); } catch { /* ไม่มี window */ } }
      }
      return s;
    } catch (err) {
      status.lastError = err.message || String(err);
      await setSetting('syncLastError', status.lastError, { auto: true }).catch(() => {});
      throw err;
    } finally {
      status.running = false; inflight = null; emit();
      if (again) { again = false; schedule(500, { slot: 'queued' }); }
    }
  })();
  return inflight;
}

/** ตั้งเวลาซิงก์: แยก timer ของ "แก้ข้อมูล" กับ "เปิด/วนตรวจ" เพื่อไม่ให้ตัวหลังยกเลิกตัวแรก */
const timers = {};
function schedule(ms, { minGap = 0, slot = 'dirty' } = {}) {
  clearTimeout(timers[slot]);
  timers[slot] = setTimeout(async () => {
    if (minGap && status.lastAt && Date.now() - Date.parse(status.lastAt) < minGap) return;
    if (!(await getSyncConfig()).enabled) return;
    syncNow().catch(() => {});                                   // ข้อผิดพลาดแสดงที่ป้ายสถานะ
  }, ms);
}

/** ตั้งเวลาซิงก์อัตโนมัติ: ตอนเปิดแอป / หลังแก้ข้อมูล / เมื่อกลับมาที่หน้านี้ / เป็นระยะ */
export async function startAutoSync() {
  status.lastAt = (await getSetting('syncLastAt', '')) || null;
  status.lastError = (await getSetting('syncLastError', '')) || null;
  emit();
  window.addEventListener('c2:dirty', () => schedule(20000));
  window.addEventListener('online', () => schedule(2000, { slot: 'online' }));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') schedule(1500, { minGap: 120000, slot: 'visible' }); });
  setInterval(() => { if (document.visibilityState === 'visible') schedule(0, { minGap: 300000, slot: 'poll' }); }, 60000);
  schedule(800, { slot: 'boot' });
}

/** บันทึกค่าซิงก์ (หลังตรวจว่าที่เก็บใช้ได้) แล้วซิงก์ครั้งแรกทันที */
export async function connect(repoInput, token) {
  const repo = parseRepo(repoInput);
  if (!repo) throw new SyncError('config', 'ชื่อที่เก็บต้องเป็นรูป owner/repo เช่น kawpeerawat-stack/c2-coach-data');
  if (!token || !token.trim()) throw new SyncError('config', 'ใส่ token ก่อน');
  const cfg = { repo, token: token.trim() };
  await checkRepo(cfg, { force: true });
  await setSetting('syncRepo', repo, { auto: true });
  await setSetting('syncToken', cfg.token, { auto: true });
  return syncNow();
}

export async function disconnect() {
  for (const k of Object.keys(timers)) clearTimeout(timers[k]);
  await setSetting('syncToken', '', { auto: true });
  await setSetting('syncRepo', '', { auto: true });
  await setSetting('syncLastAt', '', { auto: true });
  await setSetting('syncLastError', '', { auto: true });
  repoOk = { repo: '', at: 0 };
  status.lastAt = null; status.lastError = null; status.lastSummary = null;
  emit();
}

export { SYNC_SETTINGS };
