// เสียงอ่านของเครื่อง (Web Speech API): เลือกเสียงอังกฤษที่ดีที่สุด พูดช้า/ปกติ พูดต่อเนื่องเป็นชุด และหยุดได้
// เสียงมาจากเครื่อง iPad/พีซีของคุณครู ไม่ใช่จาก Claude — คุณภาพขึ้นกับเสียงที่ติดตั้งไว้ในเครื่อง
import { pickVoice } from './pron-engine.js';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const RATE_NORMAL = 1;
export const RATE_SLOW = 0.6;

export function createSpeaker({ synth = globalThis.speechSynthesis, Utter = globalThis.SpeechSynthesisUtterance } = {}) {
  const supported = !!(synth && Utter);
  let run = 0;                              // เพิ่มทุกครั้งที่สั่งหยุดหรือเริ่มใหม่ เพื่อยกเลิกชุดที่ค้างอยู่
  const voices = () => { try { return synth?.getVoices?.() || []; } catch { return []; } };

  /** พูดหนึ่งข้อความโดยไม่ตัดเสียงเดิม คืน true เมื่อพูดจบเอง */
  function once(text, { accent = 'en-GB', voiceName = '', rate = RATE_NORMAL, pitch = 1 } = {}) {
    return new Promise((resolve) => {
      let guard = null; let done = false;
      const finish = (ok) => { if (done) return; done = true; clearTimeout(guard); resolve(ok); };
      const u = new Utter(text);
      const v = pickVoice(voices(), accent, voiceName);
      if (v) u.voice = v;
      u.lang = v?.lang || accent;
      u.rate = rate;
      if (pitch !== 1) u.pitch = pitch;
      u.onend = () => finish(true);
      u.onerror = () => finish(false);
      guard = setTimeout(() => finish(false), Math.max(5000, (String(text).length * 130) / rate + 3000));   // บางเบราว์เซอร์ไม่ยิง onend
      try { synth.speak(u); } catch { finish(false); }
    });
  }

  const stop = () => { run += 1; try { synth?.cancel(); } catch { /* ignore */ } };

  /** พูดหนึ่งข้อความ ตัดเสียงเก่าก่อน */
  async function say(text, opts) {
    if (!supported) return false;
    const my = ++run;
    try { synth.cancel(); } catch { /* ignore */ }
    await sleep(60);                        // iOS: speak() ทันทีหลัง cancel() บางครั้งเงียบ
    if (my !== run) return false;
    return once(text, opts);
  }

  /** พูดเป็นชุด [{ text, rate?, accent?, voiceName?, pitch? }] เว้น gapMs; onItem(i) เรียกก่อนเริ่มแต่ละข้อ; หยุดกลางทางเมื่อ stop()/เริ่มใหม่
   *  (accent/voiceName รายบรรทัดใช้ให้ผู้พูดแต่ละคนในบทสนทนามีเสียงต่างกัน) */
  async function sequence(items, opts = {}, gapMs = 500, onItem) {
    if (!supported) return false;
    const my = ++run;
    try { synth.cancel(); } catch { /* ignore */ }
    await sleep(60);
    for (let i = 0; i < items.length; i++) {
      if (my !== run) return false;
      onItem?.(i);
      const it = items[i];
      const ok = await once(it.text, { ...opts, ...(it.rate ? { rate: it.rate } : {}), ...(it.accent ? { accent: it.accent } : {}), ...(it.voiceName ? { voiceName: it.voiceName } : {}), ...(it.pitch ? { pitch: it.pitch } : {}) });
      if (my !== run || !ok) return false;
      if (i < items.length - 1) { await sleep(gapMs); }
    }
    return my === run;
  }

  /** ฟังเมื่อรายการเสียงโหลดเสร็จ (Chrome โหลดช้า) คืนฟังก์ชันยกเลิก */
  function onVoicesChanged(cb) {
    if (!synth?.addEventListener) return () => {};
    synth.addEventListener('voiceschanged', cb);
    return () => synth.removeEventListener?.('voiceschanged', cb);
  }

  return { supported, say, sequence, stop, voices, onVoicesChanged };
}
