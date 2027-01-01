// หน่วยการเรียน (v30): เรื่องเดียวทั้ง 4 ทักษะ หน่วยละ 12 วันเรียน · 20 ประโยคแกน = 5 โครง โครงละ 4 ประโยค
// {…} เติมจาก "ข้อมูลของฉัน" ที่ผู้ใช้กรอกเอง (เก็บในเครื่องและที่ซิงก์ส่วนตัวเท่านั้น ห้ามใส่ชื่อจริงในไฟล์นี้ เพราะ repo เป็นสาธารณะ)
//  {City} ขึ้นต้นตัวใหญ่ = ใช้ต้นประโยค · item: en ประโยคแกน, th ความหมาย, key คำใบ้ภาษาอังกฤษ, q คำถามที่ประโยคนี้ตอบ, c1 ของระดับ C1 ในประโยค
import { U1_LISTEN, U1_READ } from './unit1-texts.js';

export const UNIT_DAYS = 12;
export const PARTS = [
  { id: 'review', th: 'ทวน', icon: '🔁', min: 10 }, { id: 'input', th: 'รับเข้า', icon: '🎧', min: 15 }, { id: 'write', th: 'เขียน', icon: '✍️', min: 15 }, { id: 'speak', th: 'พูด', icon: '🗣️', min: 20 },
];

const U1 = {
  id: 'u1', no: 1, title: 'โรงเรียนและเมืองของฉัน', en: 'My school and my town', level: 'B1+ → B2', goal: 'ต่อประโยคด้วย which / where / who / what / that ให้ถูกทุกครั้ง',
  facts: [
    { id: 'school', th: 'ชื่อโรงเรียนภาษาอังกฤษ', ph: 'เช่น Riverside School', or: 'a large secondary school' },
    { id: 'students', th: 'จำนวนนักเรียน (ตัวเลขกลม ๆ)', ph: 'เช่น 2,000', or: '2,000' },
    { id: 'city', th: 'ชื่อเมืองหรือจังหวัด', ph: 'เช่น Chiang Mai', or: 'my hometown' },
    { id: 'sight', th: 'ที่เที่ยวเด่นของจังหวัด (ขึ้นต้นด้วย a / an / the)', ph: 'เช่น an old temple', or: 'an old temple' },
    { id: 'place', th: 'ที่ที่จะพาแขกไปกินปลา', ph: 'เช่น the river market', or: 'the river market' },
  ],
  frames: [
    { id: 'A', f: '…, which + verb', th: '…, which + กริยา', use: 'เล่าเพิ่มเรื่องสิ่งที่เพิ่งพูด', rule: 'which แทนคำ (หรือทั้งเรื่อง) ข้างหน้าแล้ว ตามด้วยกริยาได้เลย ไม่ใส่ it ซ้ำ', bad: 'We have a new library, which it opens at seven.', good: 'We have a new library, which opens at seven.', items: [
      { id: 'A1', en: 'I teach at {school}, which has more than {students} students.', th: 'ฉันสอนที่ {school} ซึ่งมีนักเรียนมากกว่า {students} คน', key: ['teach at', 'which has', 'more than'], q: 'Where do you teach?', c1: 'รวมที่ทำงานกับขนาดโรงเรียนไว้ในประโยคเดียว' },
      { id: 'A2', en: 'Our province is home to {sight}, which attracts visitors all year round.', th: 'จังหวัดของเรามีที่เที่ยวเด่น ({sight}) ซึ่งมีคนมาเที่ยวตลอดปี', key: ['home to', 'which attracts', 'all year round'], q: 'Is there anything worth seeing in your province?', c1: 'is home to = มี (แม่นกว่า has)' },
      { id: 'A3', en: 'My timetable is packed, which means I have to plan my lessons well in advance.', th: 'ตารางสอนแน่นมาก ฉันจึงต้องเตรียมการสอนล่วงหน้านาน ๆ', key: ['timetable', 'packed', 'which means', 'well in advance'], q: 'How busy are you at work?', c1: '…, which means = บอกผลของทั้งประโยคข้างหน้า' },
      { id: 'A4', en: '{City} is a small city, which means it never takes long to get anywhere.', th: '{city} เป็นเมืองเล็ก ไปไหนจึงใช้เวลาไม่นาน', key: ['small city', 'which means', 'never takes long'], q: 'Is it easy to get around your town?', c1: 'it never takes long to + กริยา' },
    ] },
    { id: 'B', f: 'place + where + subject + verb', th: 'สถานที่ + where + ประธาน + กริยา', use: 'บอกว่าที่นั่นมีใครทำอะไร', rule: 'หลัง where เป็นประโยคธรรมดา (ประธาน + กริยา) ไม่มี is หรือ it แทรก', bad: 'It is a village where is everyone kind.', good: 'It is a village where everyone is kind.', items: [
      { id: 'B1', en: '{City} is a quiet city where people still greet strangers with a smile.', th: '{city} เป็นเมืองเงียบสงบ ที่ผู้คนยังยิ้มทักคนแปลกหน้า', key: ['quiet city', 'where people', 'greet strangers'], q: 'What is your town like?', c1: 'greet strangers with a smile = ยิ้มทัก' },
      { id: 'B2', en: 'There\'s a public park in town where I often go for a walk after work.', th: 'ในเมืองมีสวนสาธารณะที่ฉันไปเดินเล่นหลังเลิกงานบ่อย ๆ', key: ['public park', 'where I often', 'after work'], q: 'Where do you go to relax?', c1: 'go for a walk = ไปเดินเล่น' },
      { id: 'B3', en: 'I want my classroom to be a place where nobody is afraid of making mistakes.', th: 'ฉันอยากให้ห้องเรียนเป็นที่ที่ไม่มีใครกลัวทำผิด', key: ['classroom', 'a place where nobody', 'making mistakes'], q: 'What kind of classroom do you want?', c1: 'want + สิ่งของ + to be' },
      { id: 'B4', en: 'I\'ll take you to {place}, where you can try some really fresh fish.', th: 'ฉันจะพาคุณไป {place} ที่นั่นมีปลาสด ๆ ให้ลองกิน', key: ['take you to', 'where you can try', 'fresh fish'], q: 'Where will you take me for lunch?', c1: 'take + คน + to + สถานที่ = พาไป' },
    ] },
    { id: 'C', f: 'person + who + verb', th: 'คน + who + กริยา', use: 'บอกว่าเป็นคนแบบไหน', rule: 'who แทนคนข้างหน้าแล้ว ตามด้วยกริยาที่ตรงกับคนนั้น (students who are, a teacher who is) ไม่ใส่ he หรือ they ซ้ำ', bad: 'I have a neighbour who he repairs bikes.', good: 'I have a neighbour who repairs bikes.', items: [
      { id: 'C1', en: 'I teach Grade 12 students, who are under a lot of pressure to get into university.', th: 'ฉันสอนนักเรียน ม.6 ซึ่งกดดันมากเรื่องเข้ามหาวิทยาลัย', key: ['Grade 12 students', 'who are', 'pressure', 'university'], q: 'Who do you teach?', c1: 'be under pressure to + กริยา' },
      { id: 'C2', en: 'I work with colleagues who are always willing to help when things get busy.', th: 'ฉันทำงานกับเพื่อนครูที่พร้อมช่วยเสมอเวลางานยุ่ง', key: ['colleagues', 'who are always willing', 'things get busy'], q: 'What are your colleagues like?', c1: 'be willing to = เต็มใจที่จะ' },
      { id: 'C3', en: 'I\'m the kind of teacher who would rather ask questions than give long explanations.', th: 'ฉันเป็นครูแบบที่ชอบถามมากกว่าอธิบายยาว ๆ', key: ['kind of teacher', 'who would rather ask', 'than give'], q: 'What kind of teacher are you?', c1: 'would rather A than B' },
      { id: 'C4', en: 'We have students who win medals in English competitions every year.', th: 'เรามีนักเรียนที่ได้เหรียญจากการแข่งขันภาษาอังกฤษทุกปี', key: ['students', 'who win medals', 'competitions'], q: 'What is your school proud of?', c1: 'win medals in + การแข่งขัน' },
    ] },
    { id: 'D', f: 'What + subject + verb + is + -ing / how / that', th: 'What + ประธาน + กริยา + is + …', use: 'เน้นเรื่องที่อยากพูดที่สุด', rule: 'ทั้งก้อนที่ขึ้นต้นด้วย What เป็นประธานตัวเดียว ต้องมี is ต่อท้ายก้อน แล้วตามด้วย -ing, how หรือ that', bad: 'What I love about this café is the staff friendly.', good: 'What I love about this café is how friendly the staff are.', items: [
      { id: 'D1', en: 'What I enjoy most about my job is seeing students gain confidence.', th: 'สิ่งที่ฉันชอบที่สุดในงานคือการเห็นนักเรียนมั่นใจขึ้น', key: ['What I enjoy most', 'is seeing', 'gain confidence'], q: 'What do you enjoy most about your job?', c1: 'gain confidence = มั่นใจขึ้น' },
      { id: 'D2', en: 'What I like about {city} is how friendly people are.', th: 'สิ่งที่ฉันชอบเกี่ยวกับ {city} คือผู้คนเป็นมิตรมาก', key: ['What I like about', 'is how friendly'], q: 'What do you like about your town?', c1: 'is how + คุณศัพท์ + ประธาน + are' },
      { id: 'D3', en: 'What worries me is that students rarely get to speak English outside class.', th: 'สิ่งที่ฉันกังวลคือนักเรียนแทบไม่ได้พูดอังกฤษนอกห้องเรียน', key: ['What worries me', 'is that students', 'rarely get to speak'], q: 'Is there anything that worries you?', c1: 'rarely get to = แทบไม่มีโอกาสได้' },
      { id: 'D4', en: 'What my students need most is more practice, not more homework.', th: 'สิ่งที่นักเรียนต้องการที่สุดคือได้ฝึกมากขึ้น ไม่ใช่การบ้านมากขึ้น', key: ['What my students need', 'is more practice', 'not'], q: 'What do your students need most?', c1: 'A, not B = เน้นด้วยการเทียบ' },
    ] },
    { id: 'E', f: 'The … is that + full sentence, so + result', th: 'The … is that + ประโยคเต็ม, so + ผล', use: 'บอกข้อดี ข้อเสีย หรือปัญหา พร้อมผล', rule: 'หลัง is that ต้องเป็นประโยคเต็มที่มีประธานกับกริยา แล้วบอกผลด้วย so', bad: 'The bad news is rain tomorrow, so no football.', good: 'The bad news is that it will rain tomorrow, so there will be no football.', items: [
      { id: 'E1', en: 'The only downside is that it\'s a small city, so there isn\'t much to do at night.', th: 'ข้อเสียอย่างเดียวคือเป็นเมืองเล็ก กลางคืนจึงไม่ค่อยมีอะไรทำ', key: ['only downside', 'is that it\'s', 'so there isn\'t much'], q: 'Is there anything you don\'t like about your town?', c1: 'the only downside = ข้อเสียอย่างเดียว' },
      { id: 'E2', en: 'The hardest part is that every class is different, so one lesson plan never fits everyone.', th: 'ที่ยากที่สุดคือแต่ละห้องไม่เหมือนกัน แผนเดียวจึงใช้กับทุกคนไม่ได้', key: ['hardest part', 'is that every class', 'so one lesson plan'], q: 'What is the hardest part of your job?', c1: 'never fits everyone = ใช้กับทุกคนไม่ได้' },
      { id: 'E3', en: 'The good thing is that everyone knows each other, so it feels like one big family.', th: 'ข้อดีคือทุกคนรู้จักกัน จึงรู้สึกเหมือนครอบครัวใหญ่', key: ['good thing', 'is that everyone', 'so it feels like'], q: 'What is good about working at your school?', c1: 'it feels like + คำนาม' },
      { id: 'E4', en: 'The problem is that there\'s a lot of paperwork, so I often work late.', th: 'ปัญหาคืองานเอกสารเยอะ ฉันจึงเลิกงานดึกบ่อย', key: ['problem', 'is that there\'s', 'so I often work late'], q: 'Why do you often go home late?', c1: 'paperwork นับไม่ได้ ไม่เติม -s' },
    ] },
  ],
  // เสียงของวัน (วัน 1–5): ฟังแล้วพูดเป็นวลีสั้น
  sounds: [
    [['three thousand students', 'three กับ thousand ขึ้นต้นเสียงเดียวกัน: ปลายลิ้นแตะฟันบนแล้วเป่าลม ไม่ใช่ ทรี เทาซัน'], ['it attracts visitors', 'ปิดท้าย attracts ด้วย -kts แล้วต่อ v: ฟันบนแตะริมฝีปากล่าง']],
    [['greet strangers', 'gr และ str พูดติดกัน ไม่แทรกสระ (ไม่ใช่ กะรีท สะเทรน)'], ['afraid of mistakes', 'afraid เน้นพยางค์หลัง และ of ออกเสียง v']],
    [['under a lot of pressure', 'pressure = เพรช-เชอะ เสียง sh ตรงกลาง'], ['always willing to help', 'ปิดท้าย always ด้วยเสียง z และ help ด้วย lp']],
    [['outside class', 'class มีเสียง l หลัง k ชัด ๆ ไม่ใช่ คาส'], ['they rarely get to speak', 'rarely = แร-ลี่ ม้วนลิ้น r ก่อน แล้วแตะลิ้น l']],
    [['every class is different', 'every พูด 2 พยางค์: เอฟ-ริ'], ['the only downside', 'the: ปลายลิ้นอยู่ระหว่างฟัน มีเสียงก้อง ไม่ใช่ เดอะ']],
  ],
  // วัน 6: รวมสองประโยคเป็นประโยคเดียว (ตรวจในเครื่อง)
  join: [
    { f: 'A', from: ['Our school has a new gym.', 'It opens at six every morning.'], to: ['Our school has a new gym, which opens at six every morning.'] },
    { f: 'C', from: ['I have a colleague.', 'She runs the music club.'], to: ['I have a colleague who runs the music club.'] },
    { f: 'B', from: ['There is a small café near the school.', 'I often mark homework there.'], to: ['There is a small café near the school where I often mark homework.'] },
    { f: 'E', from: ['There is one problem.', 'The room is small.', 'We can\'t all sit down.'], to: ['The problem is that the room is small, so we can\'t all sit down.', 'The only problem is that the room is small, so we can\'t all sit down.', 'One problem is that the room is small, so we can\'t all sit down.'] },
    { f: 'D', from: ['I love one thing about this school.', 'The mornings are calm.'], to: ['What I love about this school is how calm the mornings are.', 'What I love about this school is that the mornings are calm.'] },
    { f: 'B', from: ['I grew up in a village.', 'Everyone was a rice farmer there.'], to: ['I grew up in a village where everyone was a rice farmer.'] },
    { f: 'A', from: ['The bus was late.', 'This meant I missed the first lesson.'], to: ['The bus was late, which meant I missed the first lesson.', 'The bus was late, which meant that I missed the first lesson.'] },
    { f: 'C', from: ['We need volunteers.', 'They can stay until six.'], to: ['We need volunteers who can stay until six.'] },
    { f: 'D', from: ['Something surprises me.', 'The students want more homework.'], to: ['What surprises me is that the students want more homework.'] },
    { f: 'E', from: ['There is a good thing.', 'My house is near the school.', 'I can walk to work.'], to: ['The good thing is that my house is near the school, so I can walk to work.'] },
  ],
  listen: U1_LISTEN, read: U1_READ,
  // เขียนตามคำบอก: ประโยคจากบทของหน่วยที่มีโครงของหน่วย
  dictation: [
    ['I teach students who are fourteen and fifteen.', 'This is the staffroom, where most of us have lunch.', 'What I like about them is how honest they are.', 'It\'s a quiet place where people still stop to talk.', 'What I enjoy most is seeing shy students become confident.', 'The hardest part is that we only have one laboratory.'],
    ['Guests stay with families who live in the town.', 'Today the station is a café where teachers mark homework.', 'What we need is a town where people want to stay.', 'She planned with two colleagues, which cut her preparation time in half.', 'The good thing is that it only takes five minutes.', 'The students noticed, which was more embarrassing than the mistake itself.'],
  ],
  // รับเข้าของแต่ละวัน: listen/read = บทของหน่วย · bank = บทในคลังเดิมของแอป
  input: [{ k: 'listen', i: 0 }, { k: 'read', i: 0 }, { k: 'listen', i: 1 }, { k: 'read', i: 1 }, { k: 'listen', bank: 'l-b2-04' }, { k: 'read', bank: 'r-b2-01' }, { k: 'dict', i: 0 }, { k: 'cloze', i: 0 }, { k: 'listen', bank: 'l-b2-05' }, { k: 'cloze', i: 1 }, { k: 'listen', bank: 'l-b2-01' }, { k: 'dict', i: 1 }],
  retell: ['What was it about?', 'What was the most interesting point?', 'What was the problem, or what was the good thing?'],
  baseline: 'Tell me about your school and your town.',
  // วัน 7–8: คำตอบ 30 วินาทีจากประโยคแกน · วัน 9–10: ย่อหน้าและ 1 นาที · วัน 11: คำถามใหม่
  answers: [{ q: 'Where do you work, and what do you do there?', use: ['A1', 'C1', 'D1', 'E2'] }, { q: 'Tell me about your hometown.', use: ['B1', 'A2', 'D2', 'E1'] }],
  paragraphs: [{ q: 'Tell me about your school.', task: 'Describe your school for a visitor from abroad.', th: 'บรรยายโรงเรียนของคุณครูให้แขกต่างชาติอ่าน', min: 60, max: 90, use: ['A1', 'C2', 'D3', 'E3'] }, { q: 'Tell me about the place where you live.', task: 'Describe the place where you live for a visitor from abroad.', th: 'บรรยายที่ที่คุณครูอยู่ให้แขกต่างชาติอ่าน', min: 70, max: 110, use: ['B1', 'B2', 'A4', 'E1'] }],
  // คำถามใหม่และด่านจบหน่วย: รอบที่ทำสัปดาห์ที่ 2 ซ้ำได้คำถามชุดถัดไป
  fresh: [{ q: 'What would you change about your school?', th: 'อยากเปลี่ยนอะไรในโรงเรียน' }, { q: 'Describe a place in your town that you often go to.', th: 'บรรยายที่ที่ไปบ่อยในเมือง' }, { q: 'What makes a good teacher?', th: 'ครูที่ดีเป็นอย่างไร' }],
  gate: [
    { q: 'Would you recommend your town to a new teacher?', task: 'Write an email to Ms Carter, a teacher from abroad who will join your school next month. Welcome her, tell her about the school and the town, and say one thing she should prepare for.', th: 'อีเมลต้อนรับครูต่างชาติที่จะมาเดือนหน้า: ต้อนรับ เล่าเรื่องโรงเรียนและเมือง และบอก 1 เรื่องที่ควรเตรียม' },
    { q: 'Is your school a good place for a new teacher to start?', task: 'Write an email to Mr Lopez, a teacher from abroad who wants to visit your school for a week. Tell him what the school is like, where you will take him, and one problem he may have.', th: 'อีเมลถึงครูต่างชาติที่จะมาดูงาน 1 สัปดาห์: โรงเรียนเป็นอย่างไร จะพาไปไหน และปัญหา 1 เรื่องที่อาจเจอ' },
    { q: 'Should people visit your province? Why or why not?', task: 'Write an email to a friend abroad who is choosing where to spend a holiday. Describe your town, say what you like about it, and mention one downside.', th: 'อีเมลถึงเพื่อนต่างชาติที่กำลังเลือกที่เที่ยว: บรรยายเมือง บอกสิ่งที่ชอบ และข้อเสีย 1 อย่าง' },
  ],
  email: { min: 80, max: 130 },
};

export const UNITS = [U1];
export const findUnit = (id) => UNITS.find((u) => u.id === id) || null;
/** หัวข้อหน่วยถัดไป (ยังไม่เปิด) */
export const UNIT_PLAN = ['กิจวัตรและงานยุ่ง', 'งานอดิเรกและเรื่องที่ผ่านมา', 'คนที่นับถือ ปัญหา และทางแก้'];
/** เกณฑ์ด่านจบหน่วย */
export const GATE = { core: 16, clean: 0.5, minSentences: 4 };
