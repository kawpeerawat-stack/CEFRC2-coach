// คลังข้อสอบไวยากรณ์ B1–B2 ทั้งหมด — รวมจากส่วน A, B, C
// เพิ่มหัวข้อใหม่: ใส่ในไฟล์ส่วนใดส่วนหนึ่ง (รูปแบบเดียวกัน) แล้วเพิ่มชื่อไฟล์ใน sw.js
import { PART_A } from './grammar-a.js';
import { PART_B } from './grammar-b.js';
import { PART_C } from './grammar-c.js';

export const GRAMMAR_TOPICS = [...PART_A, ...PART_B, ...PART_C].map(({ items, ...t }) => t);

export const GRAMMAR_ITEMS = [...PART_A, ...PART_B, ...PART_C].flatMap((t) => t.items.map((it) => ({ ...it, topic: t.id })));

export const topicById = (id) => GRAMMAR_TOPICS.find((t) => t.id === id);
