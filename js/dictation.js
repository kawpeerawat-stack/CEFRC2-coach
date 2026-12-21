// ถอดเสียงพูดเป็นข้อความต่อเนื่อง (Web Speech API) — ใช้ในโหมด IELTS Speaking
// เบราว์เซอร์มักตัดการฟังเองเป็นช่วง ๆ จึงเริ่มใหม่อัตโนมัติจนกว่าจะสั่งหยุด
export const dictationSupported = () => !!(window.SpeechRecognition || window.webkitSpeechRecognition);

const join = (a, b) => [a, b].map((x) => String(x || '').trim()).filter(Boolean).join(' ');

/**
 * @param lang      เช่น 'en-GB'
 * @param onUpdate  (finalText, interimText) — finalText รวมข้อความเดิมที่ส่งมาตอน start แล้ว
 * @returns { start(prefix), stop(), running() } หรือ null ถ้าเบราว์เซอร์ไม่รองรับ
 */
export function createDictation({ lang = 'en-GB', onUpdate, onError } = {}) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return null;
  let recog = null; let on = false; let committed = ''; let session = '';
  function make() {
    recog = new SR();
    recog.lang = lang;
    recog.continuous = true;
    recog.interimResults = true;
    recog.onresult = (e) => {
      let fin = ''; let interim = '';
      for (let i = 0; i < e.results.length; i++) {
        if (e.results[i].isFinal) fin += e.results[i][0].transcript + ' '; else interim += e.results[i][0].transcript;
      }
      session = fin;
      onUpdate?.(join(committed, session), interim);
    };
    recog.onend = () => {
      committed = join(committed, session); session = '';
      if (on) { try { recog.start(); } catch { on = false; } }
      if (!on) onUpdate?.(committed, '');
    };
    recog.onerror = (e) => { if (e?.error === 'not-allowed' || e?.error === 'service-not-allowed') { on = false; onError?.(e.error); } };
  }
  return {
    start(prefix = '') {
      committed = String(prefix || '').trim(); session = ''; on = true;
      make();
      try { recog.start(); } catch { on = false; onError?.('start'); }
    },
    stop() { on = false; try { recog?.stop(); } catch { /* ignore */ } },
    running: () => on,
  };
}
