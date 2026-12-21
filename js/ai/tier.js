// ตัวเลือก "ตรวจแบบหลักไมล์": ใช้รุ่นที่แรงกว่า (ตั้งในหน้าตั้งค่า) เฉพาะครั้งที่ผู้ใช้ติ๊ก
// ค่าเริ่มต้นของทุกครั้งคือรุ่นประจำวัน เพื่อไม่ให้เผลอจ่ายแพงโดยไม่ตั้งใจ (จึงไม่จำค่าที่ติ๊กไว้)
import { h } from '../ui.js';

/**
 * @param info ผลจาก ai.info()
 * @returns { el, tier() } — el เป็น null เมื่ออยู่ในโหมดจำลอง หรือรุ่นหลักไมล์เหมือนรุ่นประจำวันทุกประการ (ไม่มีอะไรให้เลือก)
 */
export function tierPicker(info) {
  if (!info || info.isMock || info.milestoneSame) return { el: null, tier: () => 'daily' };
  const box = h('input', { type: 'checkbox', id: 'tier-milestone' });
  const el = h('label', { class: 'opt tier-pick' }, box,
    h('span', {}, 'ตรวจแบบหลักไมล์ด้วย ', h('strong', {}, info.milestoneModel), h('br'),
      h('small', { class: 'muted' }, `ใช้กับงานสำคัญ ค่าใช้จ่ายต่อครั้งอาจสูงกว่าปกติ (ถ้าไม่ติ๊ก ใช้ ${info.model})`)));
  return { el, tier: () => (box.checked ? 'milestone' : 'daily') };
}
