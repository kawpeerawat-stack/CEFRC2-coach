// ปุ่มฟังเสียงตัวอย่างที่ใช้ร่วมกันในบทเรียน (ใช้เสียงและสำเนียงที่ตั้งไว้ในห้องออกเสียง)
import { h, btn, toast } from './ui.js';
import { getSetting } from './db.js';
import { createSpeaker, RATE_SLOW } from './tts.js';

/** @param onLeave (fn) => void ลงทะเบียนงานเก็บกวาดเมื่อออกจากหน้า */
export async function makeVoice(onLeave) {
  const speaker = createSpeaker();
  const accent = await getSetting('pronAccent', 'en-GB');
  const voiceName = (await getSetting('pronVoices', {}))[accent] || '';
  onLeave(() => speaker.stop());
  const say = (text, rate) => (speaker.supported ? speaker.say(text, { accent, voiceName, ...(rate ? { rate } : {}) }) : toast('เครื่องนี้ไม่มีเสียงอ่าน'));
  return {
    say, stop: () => speaker.stop(),
    listen: (text, label = '🔊') => h('span', { class: 'row listen' },
      btn(label, () => say(text), 'small', { 'data-listen': '', 'aria-label': `ฟัง: ${text}` }),
      btn('🐢', () => say(text, RATE_SLOW), 'small', { 'data-slow': '', 'aria-label': `ฟังช้า: ${text}` })),
  };
}
