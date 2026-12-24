// ไวยากรณ์ของฉัน (v22): ชนิดข้อผิดที่มักเกิดเมื่อคิดเป็นไทยแล้วแปล + ข้อฝึกจับผิด
// check = ลำดับในด่านตรวจเอง 5 จุดก่อนส่งงาน (ชนิดที่ไม่มี check ไม่อยู่ในด่าน แต่เลือกเป็นจุดเน้นได้)
// topics = หัวข้อใน Grammar Lab ที่ฝึกกฎเดียวกัน · ประโยคทั้งหมดผู้พัฒนาเขียนเอง ไม่ได้มาจากงานของผู้ใช้

export const HABITS = [
  { id: 'sv', check: 1, th: 'ประธานกับกริยา', ask: 'อ่านทีละประโยค: มีประธานและกริยาแท้ครบหนึ่งชุดไหม กริยาตรงกับประธานไหม (he/she/it + -s)',
    why: 'ภาษาไทยละประธานได้ ใช้ "มี" ขึ้นต้นได้ และกริยาไม่เปลี่ยนตามประธาน', eg: ['My students very hard-working.', 'My students are very hard-working.'], topics: ['agreement'], ai: 'subject missing, "be" missing, two main verbs in one clause, subject–verb agreement' },
  { id: 'tense', check: 2, th: 'เวลาและรูปกริยา', ask: 'หาคำบอกเวลา (yesterday, since, now, next week) แล้วดูว่ากริยาอยู่ในรูปที่ตรงกันไหม หลัง must / can / did ใช้กริยาช่องที่ 1 ไหม',
    why: 'ภาษาไทยบอกเวลาด้วยคำว่า "แล้ว" หรือ "เมื่อวาน" โดยไม่เปลี่ยนรูปกริยา', eg: ['Yesterday I go to a meeting.', 'Yesterday I went to a meeting.'], topics: ['tenses', 'verbpatterns', 'modals'], ai: 'wrong tense, wrong verb form after a modal/did/to, gerund vs infinitive' },
  { id: 'plural', check: 3, th: 'เอกพจน์ / พหูพจน์', ask: 'ดูคำนามทุกคำ: มีหนึ่งหรือหลายสิ่ง ต้องเติม -s ไหม เป็นคำที่นับไม่ได้หรือเปล่า (information, homework, equipment)',
    why: 'ภาษาไทยใช้ลักษณนาม คำนามจึงไม่เปลี่ยนรูป', eg: ['I have 35 student.', 'I have 35 students.'], topics: ['countability'], ai: 'missing or wrong plural -s, uncountable noun used as countable' },
  { id: 'article', check: 4, th: 'a / an / the', ask: 'ดูคำนามเอกพจน์ที่นับได้ทุกคำ: ห้ามอยู่ลอย ๆ ต้องมี a / an / the / my / this นำหน้า พูดถึงครั้งแรกใช้ a ผู้อ่านรู้แล้วว่าอันไหนใช้ the',
    why: 'ภาษาไทยไม่มี a / an / the', eg: ['I am teacher.', 'I am a teacher.'], topics: ['articles'], ai: 'missing, extra or wrong a/an/the' },
  { id: 'link', check: 5, th: 'คำเชื่อมและการต่อประโยค', ask: 'ดูคำเชื่อม: มีซ้ำสองตัวไหม (because … so, although … but) มีประโยคที่ต่อกันด้วยลูกน้ำเฉย ๆ หรือขึ้นต้นด้วย Because แล้วจบลอย ๆ ไหม',
    why: 'ภาษาไทยใช้ "เพราะ…จึง" และ "ถึงแม้…แต่" คู่กันได้ แต่อังกฤษใช้ตัวเดียว', eg: ['Although I was tired, but I was happy.', 'Although I was tired, I was happy.'], topics: ['linking', 'relatives'], ai: 'double connectors, sentence fragment, comma splice / run-on, wrong connector, broken relative clause or "not only … but also"' },
  { id: 'prep', th: 'คำบุพบท', ask: 'ดูคำเล็ก ๆ หลังกริยาและคุณศัพท์ (wait for, good at, depend on)',
    why: 'บุพบทอังกฤษต้องจำคู่กับคำหน้า แปลจากไทยไม่ได้', eg: ['It depends with the weather.', 'It depends on the weather.'], topics: ['prepositions'], ai: 'missing, extra or wrong preposition' },
  { id: 'phrase', th: 'แปลตรงตัวจากไทย', ask: 'มีวลีไหนที่คิดเป็นไทยแล้วแปลทีละคำไหม',
    why: 'ความหมายเดียวกัน แต่อังกฤษใช้คำคู่คนละชุด ต้องจำเป็นก้อน', eg: ['Please open the light.', 'Please turn on the light.'], topics: [], more: [['บทเขียน 5: คำที่ใช้คู่กับ make / do / take / pay', '#/lessons/w/w5/1'], ['ประโยคของฉัน (ให้ AI เกลา)', '#/fixer']], ai: 'literal translation from Thai, wrong word choice, unnatural collocation, unnatural word order' },
  { id: 'spell', th: 'สะกดและตัวพิมพ์ใหญ่', ask: 'อ่านทวนคำสะกด และดูว่าขึ้นต้นด้วยตัวใหญ่เฉพาะต้นประโยคและชื่อเฉพาะ',
    why: 'คำนามทั่วไป (subject, plan, teacher) ไม่ขึ้นต้นด้วยตัวใหญ่', eg: ['Sometime I work late.', 'Sometimes I work late.'], topics: [], ai: 'spelling, capital letters, punctuation or spacing' },
];
export const findHabit = (id) => HABITS.find((x) => x.id === id);
export const CHECKS = HABITS.filter((x) => x.check).sort((a, b) => a.check - b.check);
/** จุดเน้นเริ่มต้นก่อนมีข้อมูลจากงานจริง: คำนาม (ผิดบ่อยและฝึกเป็นกฎได้ทันที) */
export const DEFAULT_FOCUS = ['plural', 'article'];

/** รูปแบบจาก "ประโยคของฉัน" และหมวดในคลังข้อผิด → ชนิดในหน้านี้ */
export const PATTERN_HABIT = { literal: 'phrase', article: 'article', plural: 'plural', subject: 'sv', 'verb-form': 'tense', preposition: 'prep', 'word-order': 'phrase', redundancy: 'phrase', collocation: 'phrase', spelling: 'spell' };
export const CATEGORY_HABIT = { article: 'article', preposition: 'prep', collocation: 'phrase', cohesion: 'link' };
export const HABIT_CATEGORY = { sv: 'grammar', tense: 'grammar', plural: 'grammar', article: 'article', link: 'cohesion', prep: 'preposition', phrase: 'collocation', spell: 'other' };

const I = (h, n, th, wrong, right, why) => ({ id: `${h}-${n}`, h, th, wrong, right, why });
/** ข้อฝึกจับผิด: คิดเป็นไทย (th) → ฉบับแปลตรง (wrong) → แก้ให้ถูก (right = คำตอบที่ยอมรับ ตัวแรกคือเฉลยที่แสดง) */
export const HABIT_ITEMS = [
  I('sv', 1, 'มีนักเรียนหลายคนไม่ชอบอ่านหนังสือ', 'There are many students do not like reading.', ['Many students do not like reading.', 'There are many students who do not like reading.', 'There are many students that do not like reading.'], '"มี" ต้นประโยคไม่ต้องแปลเป็น There are ถ้ามีกริยาอื่นอยู่แล้ว หรือใส่ who เชื่อม'),
  I('sv', 2, 'ลูกสาวของฉันไปโรงเรียนด้วยรถบัส', 'My daughter go to school by bus.', ['My daughter goes to school by bus.'], 'My daughter = she กริยาปัจจุบันเติม -es'),
  I('sv', 3, 'อาหารที่นี่อร่อย ไม่แพงด้วย', 'The food here is good. Is not expensive.', ['The food here is good. It is not expensive.', 'The food here is good. It isn\'t expensive.', 'The food here is good and it is not expensive.', 'The food here is good, and it is not expensive.', 'The food here is good and is not expensive.', 'The food here is good and not expensive.'], 'ประโยคที่สองขาดประธาน ต้องมี it'),
  I('sv', 4, 'นักเรียนของฉันขยันมาก', 'My students very hard-working.', ['My students are very hard-working.', 'My students are very hardworking.'], '"ขยัน" เป็นคุณศัพท์ในภาษาอังกฤษ จึงต้องมี are'),
  I('sv', 5, 'ทุกคนในทีมรู้แผนแล้ว', 'Everyone in the team know the plan.', ['Everyone in the team knows the plan.', 'Everyone on the team knows the plan.'], 'everyone นับเป็นเอกพจน์'),
  I('sv', 6, 'ในห้องมีโต๊ะ 40 ตัว', 'In the room has 40 desks.', ['There are 40 desks in the room.', 'In the room there are 40 desks.', 'In the room, there are 40 desks.', 'The room has 40 desks.'], 'In the room เป็นสถานที่ ไม่ใช่ประธาน ใช้ There are หรือ The room has'),
  I('sv', 7, 'ราคาหนังสือพวกนี้แพงเกินไป', 'The price of these books are too high.', ['The price of these books is too high.', 'The prices of these books are too high.'], 'ประธานจริงคือ the price ไม่ใช่ books'),
  I('sv', 8, 'ฉันเห็นด้วยกับคุณ', 'I am agree with you.', ['I agree with you.'], 'agree เป็นกริยาแล้ว ไม่ต้องมี am'),

  I('tense', 1, 'เมื่อวานฉันไปประชุมที่ขอนแก่น', 'Yesterday I go to a meeting in Khon Kaen.', ['Yesterday I went to a meeting in Khon Kaen.', 'Yesterday, I went to a meeting in Khon Kaen.', 'I went to a meeting in Khon Kaen yesterday.'], 'Yesterday บอกอดีตที่จบแล้ว ใช้ went'),
  I('tense', 2, 'ฉันสอนที่นี่มา 5 ปีแล้ว', 'I teach here for five years.', ['I have taught here for five years.', 'I have been teaching here for five years.', 'I\'ve taught here for five years.', 'I\'ve been teaching here for five years.'], 'เริ่มในอดีตและยังทำอยู่ ใช้ have + ช่อง 3'),
  I('tense', 3, 'สัปดาห์ที่แล้วเขาไม่ได้ส่งงาน', 'He did not sent his work last week.', ['He did not send his work last week.', 'He didn\'t send his work last week.'], 'หลัง did not ใช้กริยาช่องที่ 1 เพราะ did บอกอดีตไปแล้ว'),
  I('tense', 4, 'เราต้องออกแต่เช้า', 'We must to leave early.', ['We must leave early.', 'We have to leave early.'], 'หลัง must ใช้กริยาช่องที่ 1 โดยไม่มี to'),
  I('tense', 5, 'ฉันชอบอ่านข่าวตอนเช้า', 'I enjoy to read the news in the morning.', ['I enjoy reading the news in the morning.'], 'enjoy ตามด้วยกริยา -ing'),
  I('tense', 6, 'ตอนที่ฉันมาถึง นักเรียนกำลังรออยู่', 'When I arrived, the students are waiting.', ['When I arrived, the students were waiting.'], 'ทั้งสองเหตุการณ์อยู่ในอดีต ใช้ were waiting'),
  I('tense', 7, 'ฉันตื่นเต้นกับทริปนี้', 'I am exciting about the trip.', ['I am excited about the trip.', 'I\'m excited about the trip.'], 'คนรู้สึกใช้ -ed (excited) สิ่งที่ทำให้รู้สึกใช้ -ing (exciting)'),
  I('tense', 8, 'ถ้าพรุ่งนี้ฝนตก เราจะย้ายเข้าข้างใน', 'If it will rain tomorrow, we will move inside.', ['If it rains tomorrow, we will move inside.', 'If it rains tomorrow, we\'ll move inside.', 'We will move inside if it rains tomorrow.'], 'หลัง if ที่พูดถึงอนาคต ใช้ present simple'),

  I('plural', 1, 'ฉันมีนักเรียน 35 คน', 'I have 35 student.', ['I have 35 students.'], 'มากกว่าหนึ่งต้องเติม -s แม้จะมีตัวเลขบอกแล้ว'),
  I('plural', 2, 'ขอบคุณสำหรับข้อมูล', 'Thank you for the informations.', ['Thank you for the information.'], 'information นับไม่ได้ ไม่เติม -s'),
  I('plural', 3, 'นักเรียนทุกคนมีโทรศัพท์', 'Every students has a phone.', ['Every student has a phone.', 'All students have a phone.', 'All the students have a phone.', 'All students have phones.', 'All the students have phones.'], 'every + คำนามเอกพจน์'),
  I('plural', 4, 'มีคนหลายคนรออยู่ข้างนอก', 'Many peoples are waiting outside.', ['Many people are waiting outside.'], 'people เป็นพหูพจน์อยู่แล้ว'),
  I('plural', 5, 'เราต้องการอุปกรณ์เพิ่ม', 'We need more equipments.', ['We need more equipment.'], 'equipment นับไม่ได้'),
  I('plural', 6, 'นี่เป็นหนึ่งในวิชาที่ยากที่สุด', 'This is one of the hardest subject.', ['This is one of the hardest subjects.'], 'one of the + คำนามพหูพจน์'),
  I('plural', 7, 'เด็ก ๆ กำลังเล่นอยู่ในสวน', 'The childrens are playing in the garden.', ['The children are playing in the garden.'], 'children เป็นพหูพจน์ของ child แล้ว'),
  I('plural', 8, 'ฉันมีการบ้านต้องตรวจเยอะ', 'I have many homeworks to mark.', ['I have a lot of homework to mark.', 'I have lots of homework to mark.'], 'homework นับไม่ได้ ใช้ a lot of ไม่ใช้ many'),

  I('article', 1, 'ฉันเป็นครู', 'I am teacher.', ['I am a teacher.', 'I\'m a teacher.'], 'อาชีพเป็นคำนามนับได้ เอกพจน์ต้องมี a'),
  I('article', 2, 'ฉันทำงานในเมืองเล็ก ๆ แห่งหนึ่ง', 'I work in small town.', ['I work in a small town.'], 'เมืองหนึ่งแห่ง พูดถึงครั้งแรก ใช้ a'),
  I('article', 3, 'เขากลับหลังจากผ่านไปหนึ่งชั่วโมง', 'He left after a hour.', ['He left after an hour.', 'He left after one hour.'], 'hour ขึ้นต้นด้วยเสียงสระ (h ไม่ออกเสียง) ใช้ an'),
  I('article', 4, 'ดวงอาทิตย์ขึ้นตอนหกโมง', 'Sun rises at six.', ['The sun rises at six.'], 'สิ่งที่มีหนึ่งเดียวใช้ the'),
  I('article', 5, 'ฉันซื้อกระเป๋ามาใบหนึ่ง กระเป๋าใบนั้นเบามาก', 'I bought a bag. Bag is very light.', ['I bought a bag. The bag is very light.', 'I bought a bag. It is very light.', 'I bought a bag. It\'s very light.'], 'ครั้งที่สองผู้อ่านรู้แล้วว่าใบไหน ใช้ the'),
  I('article', 6, 'ชีวิตไม่ง่าย', 'The life is not easy.', ['Life is not easy.', 'Life isn\'t easy.'], 'พูดถึงชีวิตโดยทั่วไป ไม่ใช้ the'),
  I('article', 7, 'เธอเป็นนักเรียนที่เก่งที่สุดในห้อง', 'She is best student in the class.', ['She is the best student in the class.', 'She\'s the best student in the class.'], 'ขั้นสุด (best, most) ใช้ the'),
  I('article', 8, 'เป็นความคิดที่น่าสนใจ', 'It is a interesting idea.', ['It is an interesting idea.', 'It\'s an interesting idea.'], 'interesting ขึ้นต้นด้วยเสียงสระ ใช้ an'),

  I('link', 1, 'เพราะถนนปิด เราจึงมาสาย', 'Because the road was closed, so we were late.', ['Because the road was closed, we were late.', 'The road was closed, so we were late.', 'The road was closed so we were late.', 'We were late because the road was closed.'], '"เพราะ…จึง" ใช้ because หรือ so อย่างใดอย่างหนึ่ง'),
  I('link', 2, 'ถึงแม้จะเหนื่อย แต่ฉันก็มีความสุข', 'Although I was tired, but I was happy.', ['Although I was tired, I was happy.', 'I was tired, but I was happy.', 'I was tired but I was happy.', 'I was tired but happy.', 'I was happy although I was tired.'], '"ถึงแม้…แต่" ใช้ although หรือ but อย่างใดอย่างหนึ่ง'),
  I('link', 3, 'ฉันชอบงานนี้ มันสอนอะไรฉันเยอะ', 'I like this job, it teaches me a lot.', ['I like this job because it teaches me a lot.', 'I like this job. It teaches me a lot.', 'I like this job, and it teaches me a lot.', 'I like this job and it teaches me a lot.', 'I like this job; it teaches me a lot.', 'I like this job as it teaches me a lot.'], 'ลูกน้ำอย่างเดียวต่อสองประโยคไม่ได้ ใช้จุด หรือคำเชื่อม'),
  I('link', 4, 'เราฝึกทุกวัน เพราะอยากเก่งขึ้น', 'We practise every day. Because we want to improve.', ['We practise every day because we want to improve.', 'We practice every day because we want to improve.', 'Because we want to improve, we practise every day.', 'Because we want to improve, we practice every day.'], 'ส่วนที่ขึ้นต้นด้วย because อยู่เดี่ยว ๆ เป็นประโยคไม่ได้'),
  I('link', 5, 'ครูที่สอนฉันใจดีมาก', 'The teacher who taught me he was very kind.', ['The teacher who taught me was very kind.'], 'ประธานคือ the teacher แล้ว ไม่ต้องมี he ซ้ำ'),
  I('link', 6, 'เธอไม่ได้แค่ร้องเพลง แต่เล่นเปียโนด้วย', 'She not only sings but also she plays the piano.', ['She not only sings but also plays the piano.', 'She not only sings but she also plays the piano.', 'She not only sings, but also plays the piano.', 'Not only does she sing, but she also plays the piano.'], 'หลัง not only กับ but also ต้องเป็นรูปเดียวกัน (sings / plays)'),
  I('link', 7, 'ฉันตื่นสาย ก็เลยพลาดรถไฟ', 'I woke up late, so that I missed the train.', ['I woke up late, so I missed the train.', 'I woke up late so I missed the train.', 'I missed the train because I woke up late.', 'Because I woke up late, I missed the train.'], 'so that = เพื่อที่จะ ส่วน "ก็เลย" ใช้ so'),
  I('link', 8, 'ระหว่างที่รอ ฉันอ่านหนังสือ', 'During I was waiting, I read a book.', ['While I was waiting, I read a book.', 'I read a book while I was waiting.', 'While waiting, I read a book.'], 'during + คำนาม · while + ประโยค'),

  I('prep', 1, 'เจอกันวันจันทร์', 'See you at Monday.', ['See you on Monday.'], 'วันใช้ on'),
  I('prep', 2, 'ฉันกำลังรอรถบัส', 'I am waiting the bus.', ['I am waiting for the bus.', 'I\'m waiting for the bus.'], 'wait ต้องมี for ก่อนสิ่งที่รอ'),
  I('prep', 3, 'เธอแต่งงานกับหมอ', 'She is married with a doctor.', ['She is married to a doctor.', 'She\'s married to a doctor.'], 'married to (ไม่ใช่ with)'),
  I('prep', 4, 'เขาเก่งคณิตศาสตร์', 'He is good in maths.', ['He is good at maths.', 'He is good at math.', 'He\'s good at maths.', 'He\'s good at math.'], 'good at + สิ่งที่เก่ง'),
  I('prep', 5, 'ขึ้นอยู่กับอากาศ', 'It depends with the weather.', ['It depends on the weather.'], 'depend on'),
  I('prep', 6, 'เรามาถึงโรงเรียนตอนแปดโมง', 'We arrived to school at eight.', ['We arrived at school at eight.', 'We got to school at eight.'], 'arrive at (สถานที่) / arrive in (เมือง ประเทศ)'),
  I('prep', 7, 'ฉันสนใจประวัติศาสตร์', 'I am interested about history.', ['I am interested in history.', 'I\'m interested in history.'], 'interested in'),
  I('prep', 8, 'ฉันฟังเพลงทุกวัน', 'I listen music every day.', ['I listen to music every day.'], 'listen ต้องมี to'),

  I('phrase', 1, 'ช่วยเปิดไฟหน่อย', 'Please open the light.', ['Please turn on the light.', 'Please turn the light on.', 'Please switch on the light.', 'Please switch the light on.', 'Please turn on the lights.', 'Please turn the lights on.', 'Please switch on the lights.'], 'ไฟและเครื่องใช้ไฟฟ้าใช้ turn on / switch on'),
  I('phrase', 2, 'ฉันชอบกาแฟมาก', 'I very like coffee.', ['I really like coffee.', 'I like coffee very much.', 'I like coffee a lot.', 'I love coffee.'], 'very ขยายกริยาไม่ได้ ใช้ really หรือ very much ท้ายประโยค'),
  I('phrase', 3, 'ฉันสอนวิชาวิทยาศาสตร์', 'I teach science subject.', ['I teach science.'], 'ชื่อวิชาไม่ต้องมีคำว่า subject'),
  I('phrase', 4, 'ฉันกลับถึงบ้านตอนหกโมง', 'I come back to my home at six.', ['I get home at six.', 'I come home at six.', 'I arrive home at six.'], 'home ใช้ได้เลย ไม่ต้องมี to my · กลับถึงบ้าน = get home'),
  I('phrase', 5, 'เราคุยเรื่องแผนนี้กันแล้ว', 'We discussed about the plan.', ['We discussed the plan.', 'We talked about the plan.', 'We have discussed the plan.'], 'discuss ไม่มี about (talk about ได้)'),
  I('phrase', 6, 'ฉันทำการบ้านเสร็จแล้ว', 'I have made my homework.', ['I have done my homework.', 'I have finished my homework.', 'I\'ve done my homework.', 'I\'ve finished my homework.'], 'do homework ไม่ใช่ make'),
  I('phrase', 7, 'ขอโทษ ฉันลืมกระเป๋าไว้ที่บ้าน', 'Sorry, I forgot my bag at home.', ['Sorry, I left my bag at home.', 'Sorry, I\'ve left my bag at home.', 'Sorry, I have left my bag at home.'], 'ลืมของไว้ที่ไหน ใช้ leave + ของ + สถานที่'),
  I('phrase', 8, 'เขาออกกำลังกายเพื่อให้แข็งแรง', 'He plays exercise to stay healthy.', ['He exercises to stay healthy.', 'He does exercise to stay healthy.', 'He takes exercise to stay healthy.', 'He gets exercise to stay healthy.', 'He does exercises to stay healthy.', 'He works out to stay healthy.'], 'exercise เป็นกริยาได้เลย หรือใช้ do exercise'),
];
export const itemsOf = (h) => HABIT_ITEMS.filter((x) => x.h === h);
