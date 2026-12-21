// รูปแบบข้อสอบจำลอง — เก็บเฉพาะ "โครงสร้างและเวลา" เท่านั้น
// ตัวข้อสอบให้ใช้ตัวอย่างที่ผู้จัดสอบเผยแพร่อย่างเป็นทางการ ห้ามคัดลอกเนื้อหาข้อสอบมาใส่ในแอป
// ตรวจสอบรูปแบบล่าสุดกับผู้จัดสอบก่อนสอบจริงเสมอ
export const MOCK_FORMATS = [
  { id: 'ielts-academic', name: 'IELTS Academic (แบบคอมพิวเตอร์)', official: 'https://ielts.org', scoreLabel: 'Band (0–9)', c2Note: 'เป้าซ้อม: band ตามที่ตั้งในหน้าตั้งค่า (ค่าเริ่มต้น 7.0) ทุกทักษะ · ที่ไทยสอบแบบคอมพิวเตอร์ทั้งหมด',
    sections: [
      { id: 'listening', skill: 'listening', name: 'Listening', minutes: 34, scoreKind: 'raw40', detail: '4 ส่วน 40 ข้อ ฟังครั้งเดียว · ราว 30–34 นาที: มีเวลาทวนท้ายแต่ละส่วน + 2 นาทีท้ายสุด (ไม่มี 10 นาทีโอนคำตอบแบบกระดาษ)' },
      { id: 'reading', skill: 'reading', name: 'Reading', minutes: 60, scoreKind: 'raw40', detail: '3 บทอ่าน 40 ข้อ รวม 2,150–2,750 คำ ไม่มีเวลาโอนคำตอบ · แบ่งเวลาที่เสนอ (ไม่ใช่กฎ): 17 / 19 / 21 นาที + ตรวจ 3 นาที' },
      { id: 'writing', skill: 'writing', name: 'Writing', minutes: 60, scoreKind: 'band', detail: 'Task 1 อย่างน้อย 150 คำ (ราว 20 นาที) + Task 2 อย่างน้อย 250 คำ (ราว 40 นาที) · Task 2 น้ำหนัก 2 เท่า · ฝึกแบบพิมพ์และรับค่าประมาณ band ได้ในโหมด IELTS', ieltsMode: 'w-full' },
      { id: 'speaking', skill: 'spoken-interaction', name: 'Speaking', minutes: 14, scoreKind: 'band', detail: '3 ส่วน ประมาณ 11–14 นาที กับผู้คุมสอบ · ฝึกพร้อมถอดเสียงได้ในโหมด IELTS', ieltsMode: 's-full' },
    ] },
  { id: 'cambridge-b2-first', name: 'Cambridge B2 First', official: 'https://www.cambridgeenglish.org', scoreKind: 'scale', scoreLabel: 'Cambridge English Scale', c2Note: 'เป้าหมายช่วงแรก: ระดับ B2 ทุกทักษะ (ตรวจเกณฑ์คะแนนล่าสุดกับ Cambridge)',
    sections: [
      { id: 'reading-use', skill: 'reading', name: 'Reading and Use of English', minutes: 75, detail: '7 ส่วน 52 ข้อ (Part 1–4, 6–7 ฝึกได้ใน Cambridge Lab, Part 5 ใน Reading Lab)' },
      { id: 'writing', skill: 'writing', name: 'Writing', minutes: 80, detail: '2 ส่วน ส่วนละ 140–190 คำ (Part 1 บังคับ, Part 2 เลือก 1 จาก 3)' },
      { id: 'listening', skill: 'listening', name: 'Listening', minutes: 40, detail: '4 ส่วน 30 ข้อ ประมาณ 40 นาที' },
      { id: 'speaking', skill: 'spoken-interaction', name: 'Speaking', minutes: 14, detail: '4 ส่วน 14 นาที (สอบเป็นคู่) หรือ 20 นาที (กลุ่มสามคน)' },
    ] },
  { id: 'cambridge-c2', name: 'Cambridge C2 Proficiency', official: 'https://www.cambridgeenglish.org', scoreKind: 'scale', scoreLabel: 'Cambridge English Scale', c2Note: 'เป้าหมายภายใน: 200 ขึ้นไปทุกทักษะ',
    sections: [
      { id: 'reading-use', skill: 'reading', name: 'Reading and Use of English', minutes: 90, detail: '7 ส่วน 53 ข้อ' },
      { id: 'writing', skill: 'writing', name: 'Writing', minutes: 90, detail: '2 ส่วน' },
      { id: 'listening', skill: 'listening', name: 'Listening', minutes: 40, detail: '4 ส่วน 30 ข้อ ประมาณ 40 นาที' },
      { id: 'speaking', skill: 'spoken-interaction', name: 'Speaking', minutes: 16, detail: '3 ส่วน ประมาณ 16 นาที (สอบเป็นคู่)' },
    ] },
];
