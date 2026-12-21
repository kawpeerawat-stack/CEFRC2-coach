// คลัง "กลวิธีเขียนระดับ C1" — เรียบเรียงโดยผู้พัฒนาจากความรู้ทั่วไปเรื่องการเขียนเชิงวิชาการระดับ B2→C1
// ไม่ใช่รายการทางการของ CEFR/IELTS · ประโยคตัวอย่างและประโยคฝึกเขียนขึ้นเองทั้งหมด
// ielts = เกณฑ์ IELTS Writing ที่กลวิธีนี้ช่วยมากที่สุด (LR/GRA/CC/TR)

export const MOVES = [
  {
    id: 'precise-verb', def: 'replace a general verb (make, get, give, do) or verb + long modifier with one exact verb', en: 'Precise verb', th: 'ใช้กริยาที่แม่น', ielts: 'LR',
    what: 'แทนกริยากว้าง ๆ (make, get, give, do) หรือกริยา + คำขยายยาว ๆ ด้วยกริยาคำเดียวที่ตรงความหมาย ประโยคจะสั้นลงและชัดขึ้น',
    b2: "The new rule made students' stress much bigger.",
    c1: "The new rule greatly increased students' stress.",
    overuse: 'แม่นไม่ได้แปลว่ายาก: ถ้า increase ตรงความหมาย ไม่ต้องใช้ exacerbate · เปิดพจนานุกรมดูว่าคำนั้นใช้กับคำนามนี้จริงไหม',
    practice: [
      "Teachers have to look at students' work carefully every week.",
      'The government should give more money to rural schools.',
      'This project helped students become better at speaking English.',
    ],
  },
  {
    id: 'nominalise', def: 'turn a clause describing an event into a noun phrase, often used as the subject', en: 'Nominalisation', th: 'เปลี่ยนเหตุการณ์เป็นคำนาม', ielts: 'GRA',
    what: 'เปลี่ยนอนุประโยคที่บอกเหตุการณ์ (because people moved…, when students use…) ให้เป็นกลุ่มคำนาม แล้วใช้เป็นประธานของประโยค ทำให้ประโยคแน่นและเป็นภาษาเขียน',
    b2: 'Because many young people moved to cities, many villages became empty.',
    c1: 'The migration of young people to cities has left many villages almost empty.',
    overuse: 'คำนามซ้อนกันหลายชั้นอ่านยาก (the implementation of the improvement of…) ใช้ประโยคละหนึ่งจุดก็พอ',
    practice: [
      'When students use phones in class, they cannot focus on the lesson.',
      'Because prices went up quickly, families spent less on books.',
      'If schools test students too often, students feel stressed.',
    ],
  },
  {
    id: 'hedge', def: 'soften a claim that is not always true (tends to, is likely to, can, in many cases)', en: 'Hedging', th: 'ลดน้ำหนักคำยืนยัน', ielts: 'LR',
    what: 'ข้ออ้างที่พิสูจน์ไม่ได้ทุกกรณี ให้ลดความเด็ดขาดลง (tends to, is likely to, can, often, in many cases, arguably) จะฟังเป็นผู้รู้และน่าเชื่อกว่าการพูดว่า always/all/never',
    b2: 'Online learning is worse than classroom learning.',
    c1: 'For younger learners, online learning tends to be less effective than classroom teaching.',
    overuse: 'hedge ทุกประโยคจะเหมือนไม่มีจุดยืน ใช้กับข้ออ้างกว้าง ๆ เท่านั้น ส่วนจุดยืนหลักของเรียงความให้พูดชัด',
    practice: [
      'Homework always makes students learn better.',
      "Social media destroys teenagers' mental health.",
      'Everyone agrees that English is necessary for every job.',
    ],
  },
  {
    id: 'concession', def: 'acknowledge the other side and counter it in one sentence (Although…, While…, Admittedly…, but…)', en: 'Concession and counter', th: 'ยอมรับอีกฝ่ายก่อนแย้ง', ielts: 'CC',
    what: 'รวม "ข้อดีของอีกฝ่าย" กับ "ข้อแย้งของเรา" ไว้ในประโยคเดียว (Although…, While…, Admittedly…, but…) แทนการเขียนสองประโยคแล้วขึ้นต้นด้วย But',
    b2: 'Online classes are convenient. But students cannot ask questions easily.',
    c1: 'Although online classes are convenient, they make it harder for students to ask questions.',
    overuse: 'อย่าขึ้นต้นทุกย่อหน้าด้วย Although · สลับรูปแบบ และอย่าใช้ Although คู่กับ but ในประโยคเดียวกัน',
    practice: [
      'Exams are stressful. But they show what students really know.',
      'School uniforms are expensive. But they make students look equal.',
      'Tourism brings money to old towns. But it damages historic buildings.',
    ],
  },
  {
    id: 'reference-link', def: 'link to the previous sentence with This/These/Such + a summarising noun instead of a stock connector', en: 'Linking by reference', th: 'เชื่อมด้วยการอ้างถึงสิ่งที่พูดไปแล้ว', ielts: 'CC',
    what: 'แทนคำเชื่อมสำเร็จรูป (Moreover, Furthermore, In addition) ด้วยการเริ่มประโยคถัดไปด้วย This/These/Such + คำนามที่สรุปประโยคก่อนหน้า (This policy…, Such changes…) ความต่อเนื่องจะเป็นธรรมชาติกว่า',
    b2: 'Many schools ban phones in class. Moreover, students focus better.',
    c1: 'Many schools now ban phones in class. This policy appears to help students stay focused.',
    overuse: '"This" ต้องตามด้วยคำนามที่สรุปสิ่งก่อนหน้าเสมอ (This policy / This shift) อย่าใช้ This ลอย ๆ ที่ผู้อ่านไม่รู้ว่าหมายถึงอะไร',
    practice: [
      'The city built more bike lanes. Furthermore, fewer people drive to work.',
      'Many teachers left rural schools. Moreover, the students there have fewer chances.',
      'Some families cannot afford tablets. In addition, their children fall behind in online classes.',
    ],
  },
  {
    id: 'combine', def: 'join short choppy sentences on the same point with a relative clause, -ing phrase or subordinate clause', en: 'Combining short sentences', th: 'รวมประโยคสั้นที่ขาดเป็นท่อน', ielts: 'GRA',
    what: 'ประโยคสั้นหลายประโยคที่พูดเรื่องเดียวกัน ให้รวมเป็นประโยคเดียวด้วย which/who, -ing, with หรืออนุประโยค ความสัมพันธ์ของข้อมูลจะชัดขึ้น',
    b2: 'The library is old. It is small. Students do not like to go there.',
    c1: 'Students rarely use the library, which is small and outdated.',
    overuse: 'ประโยคยาวเกินราว 30 คำอ่านยาก รวมเฉพาะเมื่อความสัมพันธ์ของข้อมูลชัดเจน',
    practice: [
      'My school has a new computer lab. It has 40 computers. Students use it every day.',
      'The teacher was tired. She still checked all the essays. She finished at midnight.',
      'The policy started in 2020. It was not popular. Many parents complained about it.',
    ],
  },
  {
    id: 'reduce-clause', def: 'shorten a relative or adverbial clause to a participle phrase (the report which was published → the report published)', en: 'Reduced clause', th: 'ย่ออนุประโยค', ielts: 'GRA',
    what: 'ตัด who/which + be ออก หรือใช้ -ing / V3 แทนอนุประโยคเต็ม (the report which was published → the report published) ประโยคกระชับขึ้นโดยความหมายเท่าเดิม',
    b2: 'The report which was published last year shows that many teachers are leaving the profession.',
    c1: 'The report published last year shows that many teachers are leaving the profession.',
    overuse: 'Having + V3 ต้องมีประธานเดียวกับประโยคหลัก (Having finished the test, the students… ไม่ใช่ …, the bell rang)',
    practice: [
      'The students who live far from school often arrive late.',
      'The book that was written by our principal is very popular.',
      'After I read the report, I changed my lesson plan.',
    ],
  },
  {
    id: 'cause-effect', def: 'express cause and effect with a precise verb (lead to, result in, contribute to, stem from, leave someone + adj.) instead of so/because', en: 'Precise cause and effect', th: 'บอกเหตุ-ผลให้แม่น', ielts: 'LR',
    what: 'แทน so / because ซ้ำ ๆ ด้วยกริยาที่บอกน้ำหนักของเหตุผลได้แม่น (lead to, result in, contribute to = เป็นหนึ่งในสาเหตุ, stem from, leave somebody + adj.)',
    b2: 'Students sleep late, so they are tired in class.',
    c1: 'Late nights often leave students too tired to concentrate in class.',
    overuse: 'lead to ทุกประโยคฟังซ้ำซาก · contribute to ใช้เมื่อเป็นเพียงส่วนหนึ่งของสาเหตุ ไม่ใช่สาเหตุเดียว',
    practice: [
      'People use cars a lot, so the air in the city is dirty.',
      'Teachers have too much paperwork, so they have less time to plan lessons.',
      'Because of the new bus route, more students come to school on time.',
    ],
  },
  {
    id: 'collocation', def: 'replace a non-native word pairing with the natural collocation (make a decision, put pressure on, in-depth knowledge)', en: 'Precise collocation', th: 'ใช้คำที่มักไปด้วยกัน', ielts: 'LR',
    what: 'คู่คำที่แปลตรงจากภาษาไทยมักผิด (do a decision, give pressure, high knowledge) ให้ใช้คู่คำที่เจ้าของภาษาใช้จริง (make a decision, put pressure on, in-depth knowledge)',
    b2: 'Students should do more effort to get high knowledge.',
    c1: 'Students should make more effort to gain in-depth knowledge.',
    overuse: 'เช็คคู่คำในพจนานุกรมที่มีตัวอย่าง collocation ก่อนใช้ อย่าเดาจากคำแปลภาษาไทย',
    practice: [
      'The school did a big change in the timetable this year.',
      'Parents give a lot of pressure to their children about exams.',
      'We need to make a research before we make the plan.',
    ],
  },
  {
    id: 'specific', def: 'replace a vague general claim with one specific point and a short concrete example (no invented statistics)', en: 'Specific support', th: 'สนับสนุนด้วยสิ่งที่เจาะจง', ielts: 'TR',
    what: 'ประโยคกว้าง ๆ (in many ways, many problems, a lot of benefits) ให้บอกว่า "อย่างไร" หนึ่งอย่างที่ชัด พร้อมตัวอย่างสั้น ๆ จากประสบการณ์จริง',
    b2: 'Technology helps education in many ways.',
    c1: 'Technology can make practice more frequent: an online quiz, for instance, gives students instant feedback on every answer.',
    overuse: 'ห้ามแต่งตัวเลขหรืองานวิจัยขึ้นเอง ตัวอย่างจากห้องเรียนของคุณครูเองน่าเชื่อกว่า',
    practice: [
      'Reading is good for students in many ways.',
      'Teachers face many problems nowadays.',
      'Sports have a lot of benefits for teenagers.',
    ],
  },
  {
    id: 'concise', def: 'remove redundant words and repeated meaning (In my opinion, I think…; the reason why… is because…)', en: 'Concision', th: 'ตัดคำฟุ่มเฟือย', ielts: 'CC',
    what: 'ตัดคำที่ซ้ำความหมาย (In my opinion, I think…, the reason why… is because…, modern society nowadays) ประโยคที่สั้นกว่าแต่ความหมายเท่าเดิมดูเป็นระดับสูงกว่า',
    b2: 'In my opinion, I think that it is very important for students to learn English because English is important.',
    c1: 'Learning English matters because it opens doors to further study and better jobs.',
    overuse: 'ตัดจนเหตุผลหายไม่ใช่เป้าหมาย ตัดเฉพาะส่วนที่ซ้ำความ',
    practice: [
      'In modern society nowadays, technology is very important and has a lot of importance.',
      'The reason why students are late is because the bus is often late.',
      'I personally think in my opinion that homework should be reduced.',
    ],
  },
  {
    id: 'stance', def: 'state the position with precise, calibrated wording (There is a strong case for…, I would argue that…, On balance…) followed by a reason', en: 'Precise stance', th: 'แสดงจุดยืนอย่างแม่นยำ', ielts: 'TR',
    what: 'แทน I totally agree / I 100% disagree / I think maybe ด้วยการบอกจุดยืนพร้อมระดับความมั่นใจที่ตรง (There is a strong case for…, I would argue that…, On balance, …) แล้วตามด้วยเหตุผลทันที',
    b2: 'I totally agree that schools should teach cooking because it is very good.',
    c1: 'There is a strong case for teaching cooking at school, as it builds skills students will use every day.',
    overuse: 'อย่าใช้วลีเดิมทุกงาน (เช่น There is a strong case ทุกเรียงความ) มีหลายแบบ และจุดยืนต้องตามด้วยเหตุผลเสมอ',
    practice: [
      'I totally agree that students should wear uniforms.',
      'I 100% disagree with banning phones at school.',
      'I think maybe online learning is good but maybe not.',
    ],
  },
];

/** ป้ายสำหรับการเปลี่ยนที่เป็นการแก้ข้อผิด (ไม่ใช่กลวิธี C1) */
export const FIX = { id: 'fix', en: 'Correction', th: 'แก้ข้อผิด', ielts: '' };

export const MOVE_IDS = MOVES.map((m) => m.id);
export const findMove = (id) => MOVES.find((m) => m.id === id) || (id === 'fix' ? FIX : null);
