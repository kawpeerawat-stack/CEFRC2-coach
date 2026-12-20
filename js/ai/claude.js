// Provider: Claude API (เรียกตรงจากเบราว์เซอร์ด้วย key ที่ผู้ใช้กรอกเอง)
import { buildRatePrompt, buildGeneratePrompt } from './prompts.js';

const ENDPOINT = 'https://api.anthropic.com/v1/messages';

async function call(cfg, { system, user }, maxTokens = 4000) {
  let res;
  try {
    res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': cfg.apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify({ model: cfg.model, max_tokens: maxTokens, ...(system ? { system } : {}), messages: [{ role: 'user', content: user }] }),
    });
  } catch {
    throw new Error('เชื่อมต่อ Claude API ไม่ได้ ตรวจสอบอินเทอร์เน็ตแล้วลองใหม่ (งานที่พิมพ์ไว้ยังอยู่)');
  }
  if (!res.ok) {
    let detail = '';
    try { detail = (await res.json())?.error?.message || ''; } catch { /* ignore */ }
    const hint = res.status === 401 ? 'API key ไม่ถูกต้อง' : res.status === 404 ? 'ไม่พบชื่อโมเดลนี้ ตรวจสอบในหน้าตั้งค่า' : res.status === 429 ? 'ใช้งานเกินโควตา ลองใหม่ภายหลัง' : 'คำขอไม่สำเร็จ';
    throw new Error(`${hint} (HTTP ${res.status}) ${detail}`.trim());
  }
  const data = await res.json();
  const text = (data.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('');
  rememberRaw({ text, stop: data.stop_reason || '', model: data.model || cfg.model, usage: data.usage || null, at: new Date().toISOString() });
  return text;
}

// เก็บคำตอบดิบล่าสุดไว้ในแท็บนี้ (sessionStorage) เพื่อไล่หาสาเหตุเมื่ออ่านผลไม่ได้ ไม่ถูกรวมในไฟล์สำรอง
let lastRaw = null;
function rememberRaw(r) {
  lastRaw = r;
  try { sessionStorage.setItem('c2:lastAiRaw', JSON.stringify(r)); } catch { /* ignore */ }
}
export function getLastRaw() {
  if (lastRaw) return lastRaw;
  try { return JSON.parse(sessionStorage.getItem('c2:lastAiRaw') || 'null'); } catch { return null; }
}

/** แก้ JSON ที่พบบ่อย: ล้อมด้วย code fence, ขึ้นบรรทัดใหม่/แท็บจริงใน string, comma ท้ายรายการ */
export function repairJSON(src) {
  let s = src.replace(/^\s*```(?:json)?\s*/i, '').replace(/```\s*$/i, '');
  const a = s.indexOf('{'); const b = s.lastIndexOf('}');
  if (a < 0 || b <= a) return null;
  s = s.slice(a, b + 1);
  let out = ''; let inStr = false; let esc = false;
  for (const ch of s) {
    if (inStr) {
      if (esc) { out += ch; esc = false; continue; }
      if (ch === '\\') { out += ch; esc = true; continue; }
      if (ch === '"') { out += ch; inStr = false; continue; }
      if (ch === '\n') { out += '\\n'; continue; }
      if (ch === '\r') { continue; }
      if (ch === '\t') { out += '\\t'; continue; }
      out += ch;
    } else {
      if (ch === '"') inStr = true;
      out += ch;
    }
  }
  return out.replace(/,\s*([}\]])/g, '$1');
}

export function parseJSON(text, stop = '') {
  const a = text.indexOf('{');
  const b = text.lastIndexOf('}');
  if (a < 0 || b <= a) throw new Error('AI ตอบกลับมาไม่เป็น JSON ลองส่งใหม่อีกครั้ง');
  try { return JSON.parse(text.slice(a, b + 1)); } catch { /* ลองซ่อมต่อ */ }
  const fixed = repairJSON(text);
  if (fixed) { try { return JSON.parse(fixed); } catch { /* ไปต่อ */ } }
  if (stop === 'max_tokens') throw new Error('AI ตอบยาวเกินและถูกตัดกลางคัน (max_tokens) ลองส่งใหม่ หรือแจ้งผู้พัฒนาให้ปรับความยาวคำตอบ');
  throw new Error('อ่านผลจาก AI ไม่ได้ (JSON ไม่สมบูรณ์) ลองส่งใหม่อีกครั้ง — ดูคำตอบดิบได้ที่ตั้งค่า → ข้อผิดพลาดล่าสุดของ AI');
}

export async function rate({ task, input, rubric, cfg }) {
  // เพดาน 8000 token (จ่ายเฉพาะที่โมเดลเขียนจริง) เพราะผลประเมินภาษาไทยยาว และเคยถูกตัดที่ 4000
  const text = await call(cfg, buildRatePrompt({ task, input, rubric }), 8000);
  return parseJSON(text, getLastRaw()?.stop);
}

export async function generate({ kind, payload, cfg }) {
  const text = await call(cfg, buildGeneratePrompt(kind, payload), kind === 'nativize' ? 6000 : kind === 'framecheck' ? 3000 : 2000);
  return parseJSON(text, getLastRaw()?.stop);
}

/** ทดสอบการเชื่อมต่อด้วยคำขอสั้นมาก (ค่าใช้จ่ายน้อยกว่าหนึ่งสตางค์) คืน { ok:true } หรือโยนข้อผิดพลาดพร้อมคำอธิบาย */
export async function ping(cfg) {
  if (!cfg.apiKey) throw new Error('ยังไม่ได้ใส่ API key');
  const text = await call(cfg, { system: '', user: 'Reply with the single word: OK' }, 16);
  return { ok: true, reply: text.trim().slice(0, 40) };
}
