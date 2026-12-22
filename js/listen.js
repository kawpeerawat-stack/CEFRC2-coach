// ฟังหนึ่งประโยคแล้วหยุดเองเมื่อเงียบ (v19) — ใช้ในขั้นย่อยของบทเรียนพูด
import { h, btn, fill, toast } from './ui.js';

const SR = () => window.SpeechRecognition || window.webkitSpeechRecognition;
export const canListen = () => !!SR();

/** @returns {{ stop():void, abort():void }} onDone(text) เรียกครั้งเดียวเสมอ ยกเว้นถูก abort */
export function listenOnce({ lang = 'en-GB', silenceMs = 2200, onLive, onDone, onDenied } = {}) {
  const R = SR();
  const rec = new R();
  rec.lang = lang; rec.continuous = true; rec.interimResults = true; rec.maxAlternatives = 1;
  let fin = ''; let interim = ''; let timer = null; let done = false; let denied = false;
  const finish = () => { if (done) return; done = true; clearTimeout(timer); if (denied) onDenied?.(); else onDone?.(`${fin} ${interim}`.replace(/\s+/g, ' ').trim()); };
  rec.onresult = (e) => {
    fin = ''; interim = '';
    for (let i = 0; i < e.results.length; i++) { if (e.results[i].isFinal) fin += e.results[i][0].transcript + ' '; else interim += e.results[i][0].transcript; }
    onLive?.((fin + interim).trim());
    clearTimeout(timer); timer = setTimeout(() => { try { rec.stop(); } catch { finish(); } }, silenceMs);
  };
  rec.onerror = (e) => { if (e?.error === 'not-allowed' || e?.error === 'service-not-allowed') denied = true; };
  rec.onend = finish;
  try { rec.start(); } catch { setTimeout(finish, 0); }
  return {
    stop() { try { rec.stop(); } catch { finish(); } },
    abort() { done = true; clearTimeout(timer); try { rec.abort ? rec.abort() : rec.stop(); } catch { /* ignore */ } },
  };
}

/**
 * กล่อง "กดแล้วพูด" หนึ่งข้อ (มีช่องพิมพ์แทนเมื่อใช้ไมค์ไม่ได้)
 * onText(text, { typed }) เรียกเมื่อได้คำพูด · คืน { el, stop }
 */
export function sayBox({ lang, label = '🎙️ กดแล้วพูด', silenceMs, placeholder = 'พิมพ์สิ่งที่พูด', beforeListen, onText }) {
  let rec = null; let typing = !canListen();
  const live = h('p', { class: 'live muted', lang: 'en', 'aria-live': 'off' });
  const row = h('div', { class: 'row' });
  const el = h('div', { class: 'saybox' }, row, live);
  const stop = () => { rec?.abort(); rec = null; };
  const give = (text, typed) => { if (!text) { live.textContent = ''; toast('ไม่ได้ยินเสียง ลองอีกครั้ง (ไม่นับครั้งนี้)'); return; } onText(text, { typed }); };
  function idle(again = false) {
    if (typing) {
      const box = h('input', { type: 'text', lang: 'en', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', placeholder, 'data-type': '', 'aria-label': placeholder });
      const go = () => give(box.value.trim(), true);
      box.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
      fill(row, box, btn('ตรวจ', go, 'primary', { 'data-check': '' }), canListen() && btn('🎙️ กลับไปพูด', () => { typing = false; idle(); }, 'small'));
      return;
    }
    fill(row, btn(again ? '🎙️ พูดใหม่' : label, start, again ? '' : 'primary', { 'data-say': '' }), btn('⌨️ พิมพ์แทน', () => { typing = true; idle(); }, 'small', { 'data-type-instead': '' }));
  }
  function start() {
    beforeListen?.(); stop();
    live.textContent = 'กำลังฟัง… พูดได้เลย เงียบสักครู่ระบบจะตรวจให้';
    fill(row, btn('■ พูดจบแล้ว', () => rec?.stop(), 'primary', { 'data-stop': '' }), btn('ยกเลิก', () => { stop(); live.textContent = ''; idle(); }, 'small'));
    rec = listenOnce({ lang, silenceMs, onLive: (t) => { live.textContent = t; },
      onDone: (t) => { rec = null; idle(!!t); live.textContent = ''; give(t, false); },
      onDenied: () => { rec = null; typing = true; idle(); live.textContent = ''; toast('ใช้ไมโครโฟนไม่ได้ — อนุญาตไมโครโฟนในเบราว์เซอร์ หรือพิมพ์แทน', 6000); } });
  }
  idle();
  return { el, stop };
}
