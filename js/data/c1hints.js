// คำใบ้สำหรับข้อฝึก "ฝึกกับเรื่องใหม่" ของกลวิธี C1 ฝั่งเขียน (v17)
// เดิมตัวอย่างสอนคู่คำหนึ่ง แต่ข้อฝึกต้องใช้คำอื่นที่ยังไม่ได้สอน — คำใบ้นี้บอก "จาก → เป็น" ของข้อนั้นโดยตรง
// เรียงตรงกับ MOVES[].practice (ข้อละ 1 คำใบ้) · lesson = บทเรียนที่สอนคำชุดนี้ (ถ้ามี)
export const C1_HINTS = {
  'precise-verb': [
    { from: 'look at … carefully', to: ['examine', 'review'], th: 'ดูอย่างละเอียด = examine · ดูอีกครั้งเพื่อตรวจ = review', lesson: 'w2' },
    { from: 'give more money to', to: ['fund', 'invest more in'], th: 'ให้งบ/ลงทุน (ทางการ)', lesson: 'w3' },
    { from: 'helped … become better at', to: ['improved'], th: 'ทำให้ดีขึ้น: improve + สิ่งที่ดีขึ้น', lesson: 'w3' },
  ],
  nominalise: [
    { from: 'When students use phones', to: ['The use of phones in class …', 'Phone use in class …'], th: 'เปลี่ยนเหตุการณ์ (use) เป็นคำนาม (the use of) แล้วให้เป็นประธาน', lesson: 'w8' },
    { from: 'Because prices went up quickly', to: ['The rapid rise in prices …', 'A sharp increase in prices …'], th: 'went up quickly → a rapid rise in (คำนาม + in)', lesson: 'w7' },
    { from: 'If schools test students too often', to: ['Frequent testing …', 'Too much testing …'], th: 'test too often → frequent testing (คำนามจาก -ing)' },
  ],
  hedge: [
    { from: 'always makes', to: ['can help', 'tends to help', 'often helps'], th: 'always เด็ดขาดเกินไป → can / tends to / often', lesson: 'w9' },
    { from: 'destroys', to: ['may harm', 'can damage', 'is linked to poorer'], th: 'destroys แรงเกินหลักฐาน → may harm', lesson: 'w9' },
    { from: 'Everyone agrees … every job', to: ['Many people believe', 'useful in many jobs'], th: 'everyone / every → many' },
  ],
  concession: [
    { from: 'X. But Y.', to: ['Although exams are stressful, …', 'While exams can be stressful, …'], th: 'รวมสองประโยคด้วย although / while (ไม่ต้องมี but)', lesson: 'w10' },
    { from: 'X. But Y.', to: ['Although uniforms are expensive, …', 'Despite their cost, …'], th: 'although + ประโยค · despite + คำนาม', lesson: 'w10' },
    { from: 'X. But Y.', to: ['While tourism brings money to old towns, it …'], th: 'while = แม้ว่า (ใช้เทียบสองด้าน)', lesson: 'w10' },
  ],
  'reference-link': [
    { from: 'Furthermore', to: ['This change …', 'This policy …'], th: 'แทนคำเชื่อมด้วย This + คำนามที่สรุปประโยคก่อนหน้า', lesson: 'w11' },
    { from: 'Moreover', to: ['This shortage …', 'As a result, …'], th: 'shortage = การขาดแคลน · ความสัมพันธ์จริงคือเหตุ-ผล', lesson: 'w11' },
    { from: 'In addition', to: ['As a result, …', 'This means that …'], th: 'ไม่ใช่การเพิ่มเติม แต่เป็นผลที่ตามมา' },
  ],
  combine: [
    { from: 'สามประโยคสั้น', to: ['…, which has 40 computers, …', '… with 40 computers'], th: 'ใช้ which / with รวมข้อมูลเสริมเข้าประโยคหลัก' },
    { from: 'สามประโยคสั้น', to: ['Although she was tired, …', '…, finishing at midnight'], th: 'although + -ing ต่อท้ายบอกสิ่งที่เกิดตามมา' },
    { from: 'สามประโยคสั้น', to: ['The policy, introduced in 2020, …', '…, and many parents complained'], th: 'ใส่ข้อมูลเวลาเป็นวลีแทรก (introduced in 2020)' },
  ],
  'reduce-clause': [
    { from: 'who live', to: ['living far from school'], th: 'who + กริยา → -ing' },
    { from: 'that was written', to: ['written by our principal'], th: 'that was + V3 → V3' },
    { from: 'After I read', to: ['After reading the report, …', 'Having read the report, …'], th: 'after + ประธาน + กริยา → after + -ing' },
  ],
  'cause-effect': [
    { from: ', so', to: ['Heavy car use leads to …', '… causes air pollution'], th: 'X, so Y → X leads to / causes Y', lesson: 'w4' },
    { from: ', so', to: ['Heavy paperwork leads to less planning time …', '… leaves teachers with less time …'], th: 'X leads to + คำนาม · หรือ leave + คน + with less time', lesson: 'w4' },
    { from: 'Because of …', to: ['The new bus route has resulted in …', '… has allowed more students to …'], th: 'Because of X → X has resulted in / allowed', lesson: 'w4' },
  ],
  collocation: [
    { from: 'did a big change', to: ['made a major change to'], th: 'make a change (ไม่ใช่ do) · big → major', lesson: 'w5' },
    { from: 'give pressure to', to: ['put pressure on'], th: 'put pressure on + คน' },
    { from: 'make a research', to: ['do research', 'conduct research'], th: 'research นับไม่ได้ ไม่มี a · ใช้ do / conduct', lesson: 'w5' },
  ],
  specific: [
    { from: 'in many ways', to: ['for instance, …', 'such as …'], th: 'เลือกประโยชน์จริง 1 ข้อแล้วยกตัวอย่าง' },
    { from: 'many problems', to: ['heavy paperwork', 'large classes'], th: 'ระบุปัญหาจริง 1–2 อย่างแทนคำกว้าง ๆ' },
    { from: 'a lot of benefits', to: ['build teamwork', 'improve sleep'], th: 'บอกประโยชน์ที่เจาะจงและเห็นผลได้' },
  ],
  concise: [
    { from: 'nowadays … has a lot of importance', to: ['Technology plays a central role in modern life.'], th: 'ตัดคำซ้ำความหมาย (modern = nowadays, important = importance)' },
    { from: 'The reason why … is because', to: ['Students are often late because …'], th: 'reason กับ because ซ้ำกัน เลือกอย่างเดียว' },
    { from: 'I personally think in my opinion', to: ['I think …', 'Homework should be reduced.'], th: 'personally / I think / in my opinion ความหมายเดียวกัน ใช้อันเดียวพอ' },
  ],
  stance: [
    { from: 'I totally agree', to: ['There is a strong case for …', 'I would argue that …'], th: 'แสดงจุดยืนพร้อมเหตุผลสั้น ๆ', lesson: 'w12' },
    { from: 'I 100% disagree', to: ['It is difficult to justify …', 'I am not convinced that …'], th: 'ไม่เห็นด้วยอย่างชัดเจนแต่สุภาพ', lesson: 'w12' },
    { from: 'maybe … but maybe not', to: ['On balance, …', 'Online learning can work well, but only if …'], th: 'จุดยืนชัดพร้อมเงื่อนไข', lesson: 'w12' },
  ],
};
