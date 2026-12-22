// เส้นทางบทเรียนรายวัน 4 ทักษะ (v20) — แต่ละวันต้องผ่านครบทุกทักษะ
// need = จำนวนขั้นที่ต้องผ่านต่อวัน · ลำดับ: รับเข้าก่อน (ฟัง) → พูด → อ่าน → เขียน
export const SKILL4 = [
  { id: 'listen', th: 'ฟัง', icon: '🎧', need: 1, home: '#/listening' },
  { id: 'speak', th: 'พูด', icon: '🗣️', need: 2, home: '#/lessons' },
  { id: 'read', th: 'อ่าน', icon: '📖', need: 1, home: '#/reading' },
  { id: 'write', th: 'เขียน', icon: '✍️', need: 1, home: '#/lessons' },
];
export const skill4 = (id) => SKILL4.find((s) => s.id === id);

export const LISTEN_STEPS = [
  { key: 'quiz', no: 1, th: 'ฟังจับใจความ', min: 10, rule: 'ตอบถูก 70% ตั้งแต่ครั้งแรก ถ้าไม่ถึง ดูเฉลยแล้วทำใหม่ให้ได้ 90%' },
  { key: 'dictation', no: 2, th: 'เขียนตามคำบอก', min: 10, rule: 'เขียนตามที่ได้ยินถูกอย่างน้อย 80% ของคำ ใน 4 จาก 5 ประโยค' },
  { key: 'shadow', no: 3, th: 'ฟังแล้วพูดตาม', min: 8, rule: 'พูดตามให้เครื่องฟังออก 4 จาก 5 ประโยค' },
];
export const READ_STEPS = [
  { key: 'quiz', no: 1, th: 'อ่านจับใจความ', min: 15, rule: 'ตอบถูก 70% ตั้งแต่ครั้งแรก ถ้าไม่ถึง ดูเฉลยแล้วทำใหม่ให้ได้ 90%' },
  { key: 'vocab', no: 2, th: 'คำศัพท์จากบทอ่าน', min: 8, rule: 'ตอบถูกตั้งแต่ครั้งแรก 8 จาก 10 คำ' },
];
export const WRITE_STEPS = [
  { key: 'guided', no: 1, th: 'เรียนคำและฝึกแบบเห็นคลังคำ', min: 20, need: 4, rule: 'เขียนผ่าน 4 จาก 6 ข้อ (ดูเฉลยไม่นับ)' },
  { key: 'hidden', no: 2, th: 'ฝึกแบบซ่อนคลังคำ', min: 15, need: 5, rule: 'เขียนผ่าน 5 จาก 6 ข้อ ใช้คำใบ้ได้ (ดูเฉลยไม่นับ)' },
  { key: 'task', no: 3, th: 'เขียนจริง', min: 12, rule: 'เขียนครบจำนวนคำ ใช้คำของบทตามที่กำหนด แล้วส่งตรวจ' },
];
export const SPEAK_MIN = { words: 8, repeat: 10, own: 8, short: 7, build: 7, talk: 12 };
export const SHORT_PER_LESSON = 2;      // แทรกงานเขียนสั้น 2 ชิ้นหลังจบบทเขียนแต่ละบท
export const DICT_LINES = 5; export const DICT_PASS = 4; export const DICT_ACC = 0.8;
export const VOCAB_QS = 10; export const VOCAB_PASS = 8;
export const QUIZ_FIRST = 0.7; export const QUIZ_RETRY = 0.9;
/** ก่อนเวลานี้ใช้เกณฑ์เดิม (ทำซ้ำได้ 70% = ผ่าน) เพื่อไม่ให้บทที่เคยผ่านกลายเป็นไม่ผ่าน */
export const RETRY_RULE_FROM = '2026-12-22T14:00:00.000Z';

/** คำแนะนำเมื่อพลาดคำถามแต่ละชนิด (ใช้ในผลประเมินรายวัน) */
export const TAG_FIX = {
  detail: 'ข้อรายละเอียด: อ่านคำถามก่อน ขีดคำสำคัญ แล้วค่อยหาในบท',
  inference: 'ข้ออนุมาน: หาประโยคหลักฐานก่อนเลือก อย่าเลือกจากความรู้สึก',
  purpose: 'ข้อจุดประสงค์: ถามตัวเองว่าผู้พูด/ผู้เขียนอยากให้ผู้ฟังทำหรือคิดอะไร',
  tone: 'ข้อน้ำเสียง: ดูคำขยายและคำเชื่อม เช่น surprisingly, although',
  vocab: 'ข้อคำศัพท์: แทนตัวเลือกกลับเข้าไปในประโยคแล้วอ่านทั้งประโยค',
  main: 'ข้อใจความหลัก: ดูประโยคแรกและสุดท้ายของแต่ละย่อหน้า',
  tfng: 'True/False/Not Given: ไม่มีข้อมูลในบท = Not Given แม้จะดูน่าจะจริง',
  reference: 'ข้อคำอ้างอิง: ย้อนดูคำนามก่อนหน้าที่ this/it/they แทน',
};
