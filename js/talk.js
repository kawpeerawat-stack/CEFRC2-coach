// พูดจับเวลา (v17): อัดเสียง (ถ้าเครื่องรองรับ) + ถอดเสียงเป็นข้อความพร้อมกัน นับถอยหลังแล้วหยุดเอง
// ใช้ในบทเรียนพูด 30 วินาที · ไฟล์เสียงอยู่ชั่วคราวในหน้านี้เท่านั้น (ไม่บันทึก ไม่ซิงก์) แอปเก็บแค่ข้อความ
import { createDictation, dictationSupported } from './dictation.js';

/**
 * @param opts { lang, seconds, onTick(left), onLive(text, interim), onEnd({ text, audioUrl, seconds }) }
 * @returns { start(), stop(), running(), canRecord, canTranscribe }
 */
export function createTalk({ lang = 'en-GB', seconds = 30, onTick, onLive, onEnd } = {}) {
  const canTranscribe = dictationSupported();
  const canRecord = !!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);
  let dict = null; let stream = null; let recorder = null; let chunks = [];
  let timer = 0; let t0 = 0; let on = false; let text = ''; let audioUrl = null; let finished = false;

  const left = () => Math.max(0, seconds - Math.floor((Date.now() - t0) / 1000));
  function finish() {
    if (finished) return;
    finished = true;
    onEnd?.({ text: text.trim(), audioUrl, seconds: Math.min(seconds, Math.round((Date.now() - t0) / 1000)) });
  }
  async function start() {
    if (on) return;
    on = true; finished = false; text = ''; chunks = [];
    if (audioUrl) { URL.revokeObjectURL(audioUrl); audioUrl = null; }
    if (canRecord) {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        recorder = new MediaRecorder(stream);
        recorder.ondataavailable = (e) => { if (e.data?.size) chunks.push(e.data); };
        recorder.start();
      } catch { stream = null; recorder = null; }   // อัดเสียงไม่ได้ก็ยังถอดเสียงได้
    }
    if (canTranscribe) {
      dict = createDictation({ lang, onUpdate: (fin, interim) => { text = fin; onLive?.(fin, interim); } });
      dict?.start('');
    }
    t0 = Date.now();
    onTick?.(seconds);
    timer = setInterval(() => { const l = left(); onTick?.(l); if (l <= 0) stop(); }, 200);
  }
  function stop() {
    if (!on) return;
    on = false;
    clearInterval(timer);
    try { dict?.stop(); } catch { /* ignore */ }
    const done = () => setTimeout(finish, 450);   // รอข้อความชิ้นสุดท้ายจากตัวถอดเสียง
    if (recorder && recorder.state !== 'inactive') {
      recorder.onstop = () => {
        if (chunks.length) audioUrl = URL.createObjectURL(new Blob(chunks, { type: recorder.mimeType || 'audio/webm' }));
        stream?.getTracks().forEach((t) => t.stop()); stream = null;
        done();
      };
      try { recorder.stop(); } catch { done(); }
    } else { stream?.getTracks().forEach((t) => t.stop()); stream = null; done(); }
  }
  return { start, stop, running: () => on, canRecord, canTranscribe };
}
