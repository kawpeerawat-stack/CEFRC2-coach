// คลังโครงประโยค (sentence frames) และสถานการณ์ของครู สำหรับฝึก "จำโครง เติมช่องจากคลังคำในหัว"
// หลักการ: จำโครงที่ยืดหยุ่น (มีช่อง ___) ไม่ท่องประโยคเต็ม · แต่ละหน้าที่ภาษามี 3 โครงให้สลับใช้ ไม่ให้ซ้ำโครงเดียว
// ข้อกำหนดของข้อมูล (ตรวจใน test): โครงต้องขึ้นต้นด้วยคำ (ไม่ขึ้นด้วยช่อง), ช่องสองช่องห้ามคั่นด้วยเครื่องหมายอย่างเดียว,
// ตัวอย่างของแต่ละโครงต้องตรงกับโครงนั้นจริง ตามตัวตรวจใน js/frames-engine.js
// เนื้อหาเขียนขึ้นใหม่ทั้งหมด ไม่ได้คัดจากข้อสอบหรือหนังสือเล่มใด

/** หน้าที่ทางภาษา (function) */
export const FUNCTIONS = [
  { id: 'reason', th: 'อธิบายสาเหตุ', en: 'Explaining a reason' },
  { id: 'request', th: 'ขอร้อง/ขอความช่วยเหลืออย่างสุภาพ', en: 'Making a polite request' },
  { id: 'decline', th: 'ปฏิเสธอย่างนุ่มนวล', en: 'Declining politely' },
  { id: 'suggest', th: 'เสนอทางเลือก/ข้อเสนอแนะ', en: 'Suggesting an option' },
  { id: 'concede', th: 'รับฟังแล้วแย้งอย่างสุภาพ', en: 'Conceding a point, then disagreeing' },
  { id: 'opinion', th: 'แสดงความเห็นอย่างระมัดระวัง', en: 'Giving a hedged opinion' },
  { id: 'compare', th: 'เปรียบเทียบ', en: 'Comparing and contrasting' },
  { id: 'progress', th: 'รายงานความคืบหน้า/สรุปสถานการณ์', en: 'Reporting progress' },
  { id: 'concern', th: 'แสดงความกังวล เห็นใจ หรือขอโทษ', en: 'Expressing concern, empathy or apology' },
  { id: 'recommend', th: 'สรุปและแนะนำ', en: 'Concluding and recommending' },
  { id: 'example', th: 'ยกตัวอย่าง', en: 'Giving an example' },
  { id: 'clarify', th: 'ขยายความ/พูดใหม่ให้ชัด', en: 'Clarifying or rephrasing' },
];

/**
 * โครงประโยค: text ใช้ ___ แทนช่องที่เติมเอง · slots = ป้ายภาษาไทยของแต่ละช่อง (เรียงตามลำดับ) · note = จุดที่คนไทยมักพลาดในช่อง
 */
export const FRAMES = [
  // ── อธิบายสาเหตุ
  { id: 'reason-1', fn: 'reason', level: 'B2', text: 'The main reason for ___ is that ___.', slots: ['นามวลี: สิ่งที่เกิดขึ้น', 'ประโยค: สาเหตุ'],
    example: 'The main reason for the drop in his grade is that he has missed several assignments.',
    note: 'ช่องแรกเป็นนามวลี อย่าลืม the/a (the drop in … ไม่ใช่ drop in …) ช่องที่สองต้องเป็นประโยคเต็มที่มีประธานและกริยา' },
  { id: 'reason-2', fn: 'reason', level: 'B2', text: 'This is mainly because ___.', slots: ['ประโยค: สาเหตุ'],
    example: 'This is mainly because the class moved to project-based work.',
    note: 'หลัง because ต้องเป็นประโยคเต็ม (ไม่ใช่ because of + ประโยค) ระวังกาลให้ตรงกับเรื่องที่เล่า' },
  { id: 'reason-3', fn: 'reason', level: 'C1', text: 'One factor behind ___ is ___.', slots: ['นามวลี: ผลที่เกิดขึ้น', 'นามวลี: ปัจจัย'],
    example: 'One factor behind the low turnout is the timing of the event.',
    note: 'ทั้งสองช่องเป็นนามวลี ไม่ใช่ประโยค; ปัจจัยหนึ่งไม่ใช่ปัจจัยเดียว จึงไม่ควรตามด้วย "the only"' },

  // ── ขอร้อง
  { id: 'request-1', fn: 'request', level: 'B2', text: 'Would it be possible to ___?', slots: ['กริยาช่องที่ 1 (V1) + ส่วนขยาย'],
    example: 'Would it be possible to move the meeting to Thursday?',
    note: 'หลัง to ใช้กริยาช่องที่ 1 เสมอ (to move ไม่ใช่ to moving) ลงท้ายด้วยเครื่องหมายคำถาม' },
  { id: 'request-2', fn: 'request', level: 'B2', text: 'I was wondering if you could ___.', slots: ['กริยาช่องที่ 1 (V1) + ส่วนขยาย'],
    example: 'I was wondering if you could send me the attendance records.',
    note: 'could ตามด้วยกริยาช่องที่ 1 ไม่ต้องใส่ to; ใช้ได้ทั้งพูดและเขียนอีเมล' },
  { id: 'request-3', fn: 'request', level: 'C1', text: "I'd really appreciate it if you could ___.", slots: ['กริยาช่องที่ 1 (V1) + ส่วนขยาย'],
    example: "I'd really appreciate it if you could review my lesson plan before Friday.",
    note: 'ต้องมี it หลัง appreciate (appreciate it if …) และควรใช้ could (สุภาพกว่า can)' },

  // ── ปฏิเสธนุ่มนวล
  { id: 'decline-1', fn: 'decline', level: 'B2', text: "I'd love to ___, but ___.", slots: ['กริยาช่องที่ 1 (V1) + ส่วนขยาย', 'ประโยค: เหตุผล'],
    example: "I'd love to help with the camp, but I'm already covering two extra classes.",
    note: 'ช่องแรกเป็น V1 ช่องที่สองเป็นเหตุผลจริง ไม่ต้องขอโทษซ้ำหลายรอบ' },
  { id: 'decline-2', fn: 'decline', level: 'B2', text: "Unfortunately, I'm not able to ___ because ___.", slots: ['กริยาช่องที่ 1 (V1) + ส่วนขยาย', 'ประโยค: เหตุผล'],
    example: "Unfortunately, I'm not able to approve the extension because the grades are due on Monday.",
    note: 'not able to + V1; หลัง because ต้องเป็นประโยคเต็ม' },
  { id: 'decline-3', fn: 'decline', level: 'B2', text: "I'm afraid ___.", slots: ['ประโยค: สิ่งที่ทำไม่ได้'],
    example: "I'm afraid we can't extend the deadline again.",
    note: 'ตามด้วยประโยคเต็ม (จะใส่ that ก็ได้) น้ำเสียงสุภาพกว่า "I cannot"' },

  // ── เสนอทางเลือก
  { id: 'suggest-1', fn: 'suggest', level: 'B2', text: 'One option would be to ___.', slots: ['กริยาช่องที่ 1 (V1) + ส่วนขยาย'],
    example: 'One option would be to split the class into smaller groups.',
    note: 'would be to + V1; ใช้เสนอทางเลือกโดยไม่ดูสั่ง' },
  { id: 'suggest-2', fn: 'suggest', level: 'B2', text: "What I'd suggest is ___.", slots: ['นามวลี หรือ to + V1'],
    example: "What I'd suggest is a short trial period before we decide.",
    note: 'ตามด้วยนามวลี หรือ to + V1 ก็ได้ ไม่ใช้ "suggest to do" ในโครงอื่น (ใช้ suggest doing)' },
  { id: 'suggest-3', fn: 'suggest', level: 'C1', text: 'It might be worth ___.', slots: ['กริยา -ing + ส่วนขยาย'],
    example: 'It might be worth trying a different seating plan.',
    note: 'worth ตามด้วยกริยา -ing เสมอ (worth trying ไม่ใช่ worth to try)' },

  // ── รับฟังแล้วแย้ง
  { id: 'concede-1', fn: 'concede', level: 'B2', text: 'I take your point, but ___.', slots: ['ประโยค: ข้อแย้ง'],
    example: 'I take your point, but the evidence from our own classes points the other way.',
    note: 'ข้อแย้งควรมีเหตุผลหรือหลักฐาน ไม่ใช่แค่ปฏิเสธ' },
  { id: 'concede-2', fn: 'concede', level: 'C1', text: "That's true up to a point, but ___.", slots: ['ประโยค: ข้อแย้ง'],
    example: "That's true up to a point, but it ignores how much time students spend on their phones.",
    note: 'up to a point = จริงบางส่วน; ประธานของประโยคหลัง but มักเป็น it/this ที่ชี้ถึงข้อโต้แย้งของอีกฝ่าย' },
  { id: 'concede-3', fn: 'concede', level: 'B2', text: "I see where you're coming from, but ___.", slots: ['ประโยค: ข้อแย้ง'],
    example: "I see where you're coming from, but I'm not convinced it would work here.",
    note: 'เหมาะกับการพูด; ช่องหลัง but เป็นประโยคเต็ม' },

  // ── แสดงความเห็นอย่างระมัดระวัง
  { id: 'opinion-1', fn: 'opinion', level: 'B2', text: "From what I've seen, ___.", slots: ['ประโยค: ข้อสังเกตจากประสบการณ์'],
    example: "From what I've seen, students participate more when the topics are local.",
    note: 'เป็นความเห็นจากประสบการณ์ ไม่ใช่ข้อเท็จจริงสากล จึงไม่ต้องใส่ always/never' },
  { id: 'opinion-2', fn: 'opinion', level: 'B2', text: 'I tend to think that ___.', slots: ['ประโยค: ความเห็น'],
    example: 'I tend to think that short daily tasks work better than one long assignment.',
    note: 'tend to think แปลว่า "มักจะคิดว่า" ฟังนุ่มกว่า I think ตรง ๆ' },
  { id: 'opinion-3', fn: 'opinion', level: 'B2', text: 'It seems to me that ___.', slots: ['ประโยค: ความเห็น'],
    example: 'It seems to me that the schedule is too tight.',
    note: 'ต้องมี that ตามด้วยประโยคเต็ม ไม่ใช่ "seems to me" + นามวลี' },

  // ── เปรียบเทียบ
  { id: 'compare-1', fn: 'compare', level: 'B2', text: 'The key difference between ___ and ___ is ___.', slots: ['นามวลี A', 'นามวลี B', 'นามวลี: ความต่าง'],
    example: 'The key difference between a quiz and an exam is the amount of preparation they require.',
    note: 'between ต้องคู่กับ and ใส่ the/a หน้าแต่ละนาม และช่องสุดท้ายเป็นนามวลี' },
  { id: 'compare-2', fn: 'compare', level: 'C1', text: 'What sets ___ apart from ___ is ___.', slots: ['นามวลี A', 'นามวลี B', 'นามวลี: จุดที่ต่าง'],
    example: 'What sets a debate apart from a presentation is the need to respond on the spot.',
    note: 'set apart from = ทำให้ต่างจาก; ช่องสุดท้ายเป็นนามวลี' },
  { id: 'compare-3', fn: 'compare', level: 'B2', text: 'On the one hand, ___; on the other hand, ___.', slots: ['ประโยค: ด้านแรก', 'ประโยค: อีกด้าน'],
    example: 'On the one hand, online lessons are flexible; on the other hand, students lose face-to-face contact.',
    note: 'สองข้างต้องเป็นประโยคเต็มทั้งคู่ และน้ำหนักควรสมดุลกัน' },

  // ── รายงานความคืบหน้า
  { id: 'progress-1', fn: 'progress', level: 'B2', text: 'So far, ___.', slots: ['ประโยค: สิ่งที่ทำแล้ว'],
    example: 'So far, most students have handed in the first draft.',
    note: 'So far ใช้กับ present perfect (have handed in) ไม่ใช้ past simple' },
  { id: 'progress-2', fn: 'progress', level: 'B2', text: 'Overall, ___, although ___.', slots: ['ประโยค: ภาพรวม', 'ประโยค: ข้อยกเว้นหรือปัญหา'],
    example: 'Overall, the class has made steady progress, although a few students still struggle with speaking.',
    note: 'although ตามด้วยประโยคเต็ม ห้ามใช้ although คู่กับ but ในประโยคเดียวกัน' },
  { id: 'progress-3', fn: 'progress', level: 'B2', text: 'As things stand, ___.', slots: ['ประโยค: สถานะปัจจุบัน'],
    example: 'As things stand, we are two weeks behind the plan.',
    note: 'พูดถึงสถานะตอนนี้ ใช้ present tense; ถ้าบอกความเสี่ยงต่อได้ด้วย "so we need to …"' },

  // ── กังวล/เห็นใจ/ขอโทษ
  { id: 'concern-1', fn: 'concern', level: 'B2', text: "I'm a little concerned about ___.", slots: ['นามวลี หรือ กริยา -ing / how + ประโยค'],
    example: "I'm a little concerned about how much homework the students receive.",
    note: 'about ตามด้วยนามวลี กริยา -ing หรือ how/whether + ประโยค ไม่ใช่ about + ประโยคตรง ๆ' },
  { id: 'concern-2', fn: 'concern', level: 'B2', text: 'I understand your concern about ___.', slots: ['นามวลี'],
    example: 'I understand your concern about the new grading system.',
    note: 'concern about/over + นามวลี; ใช้ตอบผู้ปกครองหรือเพื่อนร่วมงานที่ไม่พอใจ' },
  { id: 'concern-3', fn: 'concern', level: 'B2', text: "I'm sorry for ___, and I'll ___.", slots: ['นามวลี: สิ่งที่ขอโทษ', 'กริยาช่องที่ 1 (V1) + ส่วนขยาย'],
    example: "I'm sorry for the late reply, and I'll send the report tomorrow morning.",
    note: 'sorry for + นามวลี (the late reply / the confusion) แล้วบอกสิ่งที่จะทำทันที ไม่ใช่ขอโทษอย่างเดียว' },

  // ── สรุปและแนะนำ
  { id: 'recommend-1', fn: 'recommend', level: 'B2', text: 'To sum up, ___.', slots: ['ประโยค: ใจความสรุป'],
    example: 'To sum up, the plan is workable if we start with a small pilot.',
    note: 'ใช้ปิดท้ายเท่านั้น และสรุปด้วยคำของตัวเอง ไม่ใช่ทวนประโยคเดิม' },
  { id: 'recommend-2', fn: 'recommend', level: 'C1', text: 'Taking everything into account, I would recommend ___.', slots: ['นามวลี หรือ กริยา -ing'],
    example: 'Taking everything into account, I would recommend a one-term pilot.',
    note: 'recommend ตามด้วยนามวลีหรือกริยา -ing (recommend starting) หรือ that + ประโยค ไม่ใช้ recommend to do' },
  { id: 'recommend-3', fn: 'recommend', level: 'B2', text: 'In light of this, we should ___.', slots: ['กริยาช่องที่ 1 (V1) + ส่วนขยาย'],
    example: 'In light of this, we should review the policy next term.',
    note: 'should + V1; this ต้องอ้างถึงเหตุผลที่พูดไปก่อนหน้า' },

  // ── ยกตัวอย่าง
  { id: 'example-1', fn: 'example', level: 'B2', text: 'For instance, ___.', slots: ['ประโยค: ตัวอย่างที่เจาะจง'],
    example: 'For instance, several students now check their work with an online dictionary.',
    note: 'ตัวอย่างต้องเจาะจงพอให้เห็นภาพ ไม่ใช่คำกว้าง ๆ' },
  { id: 'example-2', fn: 'example', level: 'B2', text: 'A good example of this is ___.', slots: ['นามวลี'],
    example: 'A good example of this is the reading club we started last term.',
    note: 'is ตามด้วยนามวลี (ไม่ใช่ประโยค) และ this ต้องชี้ไปที่ประเด็นก่อนหน้า' },
  { id: 'example-3', fn: 'example', level: 'B2', text: 'Take ___, for example.', slots: ['นามวลี'],
    example: "Take last month's quiz, for example.",
    note: 'ช่องเป็นนามวลีสั้น ๆ แล้วต่อด้วยประโยคอธิบายตัวอย่างนั้นอีกหนึ่งประโยค' },

  // ── ขยายความ
  { id: 'clarify-1', fn: 'clarify', level: 'B2', text: 'What I mean is ___.', slots: ['ประโยค: พูดใหม่ให้ชัด'],
    example: 'What I mean is that the rule should apply to everyone equally.',
    note: 'ใช้เมื่ออีกฝ่ายอาจเข้าใจผิด; ตามด้วย that + ประโยค หรือประโยคตรง ๆ' },
  { id: 'clarify-2', fn: 'clarify', level: 'B2', text: 'In other words, ___.', slots: ['ประโยค: พูดใหม่ด้วยคำที่ง่ายกว่า'],
    example: 'In other words, students need more time to practise speaking.',
    note: 'ต้องพูดซ้ำด้วยถ้อยคำที่ต่างจากเดิมและง่ายขึ้น ไม่ใช่ลอกประโยคเดิม' },
  { id: 'clarify-3', fn: 'clarify', level: 'C1', text: 'To put it another way, ___.', slots: ['ประโยค: พูดใหม่ในมุมอื่น'],
    example: 'To put it another way, we are asking students to take more responsibility.',
    note: 'เหมาะกับการพูดอธิบายต่อหน้า; ประโยคหลังต้องช่วยให้ชัดขึ้นจริง' },
];

/**
 * สถานการณ์ในโลกของครู — brief = โจทย์ภาษาอังกฤษที่ผู้ฝึกอ่าน · fns = หน้าที่ภาษาที่เหมาะกับสถานการณ์ (สุ่มใช้ครั้งละ 3)
 * vocab = คลังคำ/คำคู่ที่ใช้เติมช่องได้ (ให้ลองนึกเองก่อนแล้วค่อยเปิดดู)
 */
export const SCENARIOS = [
  { id: 'sc-parent-grade', th: 'ผู้ปกครองกังวลเกรดตก', level: 'B2', audience: 'ผู้ปกครอง',
    brief: "A parent has come to see you because their son's English grade has dropped this term. Explain what is happening and agree on what to do next.",
    fns: ['reason', 'concern', 'suggest', 'progress', 'request', 'recommend'],
    vocab: [{ en: 'fall behind', th: 'ตามไม่ทัน' }, { en: 'catch up on the missed work', th: 'ทำงานที่ค้างให้ทัน' }, { en: 'hand in on time', th: 'ส่งตรงเวลา' }, { en: 'make steady progress', th: 'พัฒนาขึ้นอย่างสม่ำเสมอ' }, { en: 'extra support', th: 'การช่วยเหลือเพิ่มเติม' }, { en: 'a realistic target', th: 'เป้าหมายที่เป็นไปได้จริง' }] },
  { id: 'sc-assessment', th: 'อธิบายการเปลี่ยนวิธีตัดเกรด', level: 'B2', audience: 'ผู้ปกครองและเพื่อนครู',
    brief: 'The school is changing how final grades are calculated. Explain the change and the reasons for it to parents and colleagues, and respond to their worries.',
    fns: ['reason', 'clarify', 'concern', 'example', 'recommend', 'concede'],
    vocab: [{ en: 'continuous assessment', th: 'การประเมินต่อเนื่อง' }, { en: 'clear criteria', th: 'เกณฑ์ที่ชัดเจน' }, { en: 'fair and transparent', th: 'ยุติธรรมและโปร่งใส' }, { en: 'take effect from next term', th: 'มีผลตั้งแต่เทอมหน้า' }, { en: 'give regular feedback', th: 'ให้ข้อมูลย้อนกลับสม่ำเสมอ' }, { en: 'grade boundaries', th: 'เกณฑ์แบ่งเกรด' }] },
  { id: 'sc-equipment', th: 'ขอผู้อำนวยการจัดซื้ออุปกรณ์', level: 'B2', audience: 'ผู้อำนวยการ',
    brief: 'Ask the director to fund a set of tablets (or a small language lab) for English lessons. Justify the cost and answer a possible objection.',
    fns: ['request', 'reason', 'compare', 'example', 'recommend', 'concede'],
    vocab: [{ en: 'a cost-effective solution', th: 'ทางออกที่คุ้มค่า' }, { en: 'within our budget', th: 'อยู่ในงบประมาณ' }, { en: 'justify the expense', th: 'อธิบายเหตุผลของค่าใช้จ่าย' }, { en: 'a pilot scheme', th: 'โครงการนำร่อง' }, { en: 'maintenance costs', th: 'ค่าบำรุงรักษา' }, { en: 'measurable results', th: 'ผลลัพธ์ที่วัดได้' }] },
  { id: 'sc-ai-class', th: 'เพื่อนครูไม่เห็นด้วยกับการใช้ AI ในห้องเรียน', level: 'C1', audience: 'เพื่อนครู',
    brief: 'A colleague thinks students should never use AI tools for English homework. You agree with part of the concern but not all of it. Discuss it with them.',
    fns: ['concede', 'opinion', 'compare', 'example', 'suggest', 'clarify'],
    vocab: [{ en: 'rely on', th: 'พึ่งพา' }, { en: 'critical thinking', th: 'การคิดเชิงวิพากษ์' }, { en: 'academic integrity', th: 'ความซื่อสัตย์ทางวิชาการ' }, { en: 'set clear boundaries', th: 'วางขอบเขตให้ชัด' }, { en: 'supplement rather than replace', th: 'เสริมไม่ใช่ทดแทน' }, { en: 'copy and paste', th: 'คัดลอกแล้ววาง' }] },
  { id: 'sc-phone-ban', th: 'ควรห้ามใช้โทรศัพท์ในโรงเรียนหรือไม่', level: 'B2', audience: 'ที่ประชุมครู',
    brief: 'The staff meeting is discussing whether to ban mobile phones during the school day. Give a balanced view and say what you would do.',
    fns: ['opinion', 'compare', 'concede', 'example', 'recommend', 'concern'],
    vocab: [{ en: 'distract from learning', th: 'เบี่ยงเบนความสนใจจากการเรียน' }, { en: 'enforce a rule', th: 'บังคับใช้กฎ' }, { en: 'strike a balance', th: 'หาจุดสมดุล' }, { en: 'a blanket ban', th: 'การห้ามแบบเหมารวม' }, { en: 'digital literacy', th: 'ทักษะการรู้เท่าทันดิจิทัล' }, { en: 'off-task behaviour', th: 'พฤติกรรมที่ไม่ตั้งใจเรียน' }] },
  { id: 'sc-late-homework', th: 'นักเรียนส่งงานช้าบ่อย', level: 'B2', audience: 'นักเรียน',
    brief: 'A student keeps handing in homework late. Talk to the student about it, find out the reason and agree on a plan.',
    fns: ['concern', 'request', 'suggest', 'clarify', 'progress', 'decline'],
    vocab: [{ en: 'miss a deadline', th: 'ส่งเลยกำหนด' }, { en: 'a valid reason', th: 'เหตุผลที่รับฟังได้' }, { en: 'time management', th: 'การบริหารเวลา' }, { en: 'agree on a plan', th: 'ตกลงแผนร่วมกัน' }, { en: 'follow up next week', th: 'ติดตามผลสัปดาห์หน้า' }, { en: 'a heavy workload', th: 'ภาระงานหนัก' }] },
  { id: 'sc-mentoring', th: 'แนะนำครูใหม่เรื่องห้องเรียนเสียงดัง', level: 'B2', audience: 'ครูใหม่',
    brief: 'A new teacher asks how to manage a noisy class. Give practical advice from your own experience.',
    fns: ['suggest', 'example', 'clarify', 'opinion', 'reason', 'concern'],
    vocab: [{ en: 'set clear expectations', th: 'กำหนดความคาดหวังที่ชัดเจน' }, { en: 'establish routines', th: 'สร้างกิจวัตรในห้องเรียน' }, { en: 'build rapport', th: 'สร้างความสัมพันธ์ที่ดี' }, { en: 'positive reinforcement', th: 'การเสริมแรงทางบวก' }, { en: 'stay consistent', th: 'ทำอย่างสม่ำเสมอ' }, { en: 'calm the class down', th: 'ทำให้ห้องสงบลง' }] },
  { id: 'sc-camp', th: 'จัดค่ายภาษาอังกฤษและขอความช่วยเหลือ', level: 'B2', audience: 'เพื่อนครู',
    brief: 'You are organising an English camp and need help from colleagues. Some can help; some cannot. Ask, respond to refusals and explain the plan.',
    fns: ['request', 'decline', 'suggest', 'progress', 'reason', 'clarify'],
    vocab: [{ en: 'a tight schedule', th: 'ตารางที่แน่นมาก' }, { en: 'take on extra duties', th: 'รับหน้าที่เพิ่ม' }, { en: 'split the workload', th: 'แบ่งภาระงาน' }, { en: 'sign up for a session', th: 'ลงชื่อรับผิดชอบกิจกรรม' }, { en: 'sort out the logistics', th: 'จัดการเรื่องการเตรียมงาน' }, { en: 'a rough plan', th: 'แผนคร่าว ๆ' }] },
  { id: 'sc-extension', th: 'นักเรียนขอเลื่อนส่งงานเพราะป่วย', level: 'B2', audience: 'นักเรียน',
    brief: 'A student asks for a deadline extension because they were ill. Respond: you can help up to a point, but the grades are due soon.',
    fns: ['decline', 'concern', 'suggest', 'reason', 'clarify', 'request'],
    vocab: [{ en: 'grant an extension', th: 'อนุญาตให้เลื่อนส่ง' }, { en: 'a medical certificate', th: 'ใบรับรองแพทย์' }, { en: 'make up for the lost time', th: 'ชดเชยเวลาที่เสียไป' }, { en: 'a hard deadline', th: 'กำหนดที่เลื่อนไม่ได้' }, { en: 'exceptional circumstances', th: 'กรณีพิเศษ' }, { en: 'hand in a shorter version', th: 'ส่งฉบับย่อก่อน' }] },
  { id: 'sc-dept-report', th: 'รายงานความคืบหน้าประจำภาคเรียนต่อหัวหน้ากลุ่มสาระ', level: 'B2', audience: 'หัวหน้ากลุ่มสาระ',
    brief: 'Report on how your classes are going this term to your head of department: what is on track, what is not, and what you recommend.',
    fns: ['progress', 'compare', 'reason', 'recommend', 'concern', 'example'],
    vocab: [{ en: 'on track', th: 'เป็นไปตามแผน' }, { en: 'behind schedule', th: 'ช้ากว่าแผน' }, { en: 'learning outcomes', th: 'ผลลัพธ์การเรียนรู้' }, { en: 'areas for improvement', th: 'จุดที่ควรปรับปรุง' }, { en: 'a noticeable improvement', th: 'การพัฒนาที่เห็นได้ชัด' }, { en: 'pass rate', th: 'อัตราผ่าน' }] },
  { id: 'sc-visitor', th: 'ต้อนรับครูต่างชาติที่มาเยี่ยมโรงเรียน', level: 'B2', audience: 'ครูต่างชาติ',
    brief: 'A foreign teacher is visiting your school for a week. Welcome them, explain how things work here and ask what they would like to see.',
    fns: ['request', 'clarify', 'suggest', 'example', 'progress', 'opinion'],
    vocab: [{ en: 'look forward to', th: 'รอคอย' }, { en: 'settle in', th: 'ปรับตัวให้คุ้น' }, { en: 'show you around', th: 'พาเดินชม' }, { en: 'cultural differences', th: 'ความแตกต่างทางวัฒนธรรม' }, { en: 'get the most out of your visit', th: 'ให้ได้ประโยชน์สูงสุดจากการมา' }, { en: 'a typical school day', th: 'วันเรียนปกติ' }] },
  { id: 'sc-exam-drill', th: 'ผู้ปกครองอยากให้ติวข้อสอบมากกว่าสอนสื่อสาร', level: 'C1', audience: 'ผู้ปกครอง',
    brief: 'Some parents want more exam drilling and less communicative practice. Explain your approach and respond to their concerns.',
    fns: ['concede', 'compare', 'opinion', 'reason', 'example', 'recommend'],
    vocab: [{ en: 'teach to the test', th: 'สอนเพื่อสอบอย่างเดียว' }, { en: 'exam technique', th: 'เทคนิคการทำข้อสอบ' }, { en: 'long-term fluency', th: 'ความคล่องระยะยาว' }, { en: 'a high-stakes exam', th: 'ข้อสอบที่มีผลสำคัญ' }, { en: 'real-life communication', th: 'การสื่อสารในชีวิตจริง' }, { en: 'strike the right balance', th: 'หาสมดุลที่เหมาะสม' }] },
  { id: 'sc-online', th: 'เรียนออนไลน์เทียบกับเรียนที่โรงเรียน', level: 'B2', audience: 'ที่ประชุมครู',
    brief: 'Discuss the advantages and disadvantages of online lessons compared with face-to-face teaching for your students, and say what you would keep.',
    fns: ['compare', 'opinion', 'concede', 'example', 'reason', 'recommend'],
    vocab: [{ en: 'flexibility', th: 'ความยืดหยุ่น' }, { en: 'student engagement', th: 'ความมีส่วนร่วมของนักเรียน' }, { en: 'the digital divide', th: 'ช่องว่างทางดิจิทัล' }, { en: 'face-to-face interaction', th: 'การพบปะโดยตรง' }, { en: 'self-discipline', th: 'วินัยในตนเอง' }, { en: 'access to resources', th: 'การเข้าถึงสื่อการเรียน' }] },
  { id: 'sc-cheating', th: 'พบนักเรียนลอกการบ้านกัน', level: 'B2', audience: 'นักเรียนทั้งห้อง',
    brief: 'You discover that several students copied each other’s homework. Talk to the class about it: explain why it matters and what happens next.',
    fns: ['concern', 'clarify', 'reason', 'suggest', 'recommend', 'decline'],
    vocab: [{ en: 'copy someone else’s work', th: 'ลอกงานคนอื่น' }, { en: 'academic honesty', th: 'ความซื่อสัตย์ทางการเรียน' }, { en: 'take it seriously', th: 'ถือเป็นเรื่องจริงจัง' }, { en: 'face the consequences', th: 'รับผลที่ตามมา' }, { en: 'a second chance', th: 'โอกาสครั้งที่สอง' }, { en: 'original work', th: 'งานที่คิดเอง' }] },
  { id: 'sc-reference', th: 'เขียนจดหมายรับรองให้ศิษย์เก่าขอทุน', level: 'C1', audience: 'คณะกรรมการทุน',
    brief: 'Write (or say) a recommendation for a former student who is applying for a scholarship. Describe what makes the student stand out.',
    fns: ['opinion', 'example', 'compare', 'recommend', 'progress', 'reason'],
    vocab: [{ en: 'stand out from other students', th: 'โดดเด่นกว่านักเรียนคนอื่น' }, { en: 'show initiative', th: 'แสดงความริเริ่ม' }, { en: 'outstanding potential', th: 'ศักยภาพโดดเด่น' }, { en: 'consistently high standards', th: 'มาตรฐานสูงอย่างสม่ำเสมอ' }, { en: 'a role model for others', th: 'แบบอย่างให้ผู้อื่น' }, { en: 'can be relied on', th: 'ไว้วางใจได้' }] },
  { id: 'sc-curriculum', th: 'อธิบายหลักสูตรใหม่ให้เพื่อนครูที่ยังไม่เห็นด้วย', level: 'C1', audience: 'เพื่อนครู',
    brief: 'Some colleagues are resistant to a new curriculum. Explain what is changing and why, respond to their worries and suggest how to start.',
    fns: ['clarify', 'reason', 'concede', 'suggest', 'concern', 'example'],
    vocab: [{ en: 'learner-centred', th: 'ยึดผู้เรียนเป็นศูนย์กลาง' }, { en: 'hands-on activities', th: 'กิจกรรมลงมือปฏิบัติ' }, { en: 'adapt to the changes', th: 'ปรับตัวกับการเปลี่ยนแปลง' }, { en: 'resistance to change', th: 'การต่อต้านการเปลี่ยนแปลง' }, { en: 'phase in gradually', th: 'ค่อย ๆ นำมาใช้' }, { en: 'a training session', th: 'การอบรม' }] },
];

export const fnById = (id) => FUNCTIONS.find((f) => f.id === id);
export const frameById = (id) => FRAMES.find((f) => f.id === id);
export const framesOf = (fnId) => FRAMES.filter((f) => f.fn === fnId);
export const scenarioById = (id) => SCENARIOS.find((s) => s.id === id);
