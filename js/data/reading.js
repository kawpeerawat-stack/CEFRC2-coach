// คลังบทอ่าน (เขียนขึ้นใหม่ทั้งหมด) — เฉลยเก็บในเครื่อง ไม่ต้องใช้ AI ตรวจ
// tag: detail | inference | purpose | tone | vocab | main | tfng | reference
// phrases: วลีเด่นของบทอ่าน (บางบท) ให้กดส่งเข้า "คลัง" ได้หลังทำแบบฝึก · vocab: คำศัพท์ B1–C2 พร้อมความหมายไทย
// ข้อ tfng ตัวเลือกคือ True / False / Not Given เสมอ
// v16: ความยาวไต่ตามระดับจนเท่าข้อสอบจริง — B1 ~400–500 คำ 9 ข้อ, B2 ~600–700 คำ 10–12 ข้อ,
//      C1 ~800–900 คำ 12–13 ข้อ, C2 ~900 คำ 14 ข้อ (IELTS Academic: 3 บท รวม 2,150–2,750 คำ)
import { READING_B1 } from './reading-b1.js';
import { READING_B2A } from './reading-b2a.js';
import { READING_B2B } from './reading-b2b.js';
import { READING_C1 } from './reading-c1.js';
import { READING_C2 } from './reading-c2.js';
import { sortByLevel, shuffleQuestions } from '../vocab-engine.js';

// สลับลำดับตัวเลือกแบบคงที่ทุกบท เพื่อไม่ให้คำตอบที่ถูกกองอยู่ตำแหน่งเดียว (ประวัติเก็บแค่คะแนน จึงไม่กระทบ)
export const READING_ITEMS = sortByLevel([...READING_B1, ...READING_B2A, ...READING_B2B, ...READING_C1, ...READING_C2].map(shuffleQuestions));
