// บทเรียนการพูดทีละบท (v17 · v19 แบ่งแต่ละบทเป็น 6 ขั้น ครบ 12 บท)
// ขั้น: 1 ฟังและพยางค์เน้น → 2 พูดตามวลี → 3 ประโยคของฉัน → 4 ตอบสั้น → 5 ต่อเป็นคำตอบเต็ม → 6 พูดจับเวลา (แก้แบบบันได 3 ขั้น: ถูกต้อง → เป็นธรรมชาติ → C1)
// words = คำสำคัญ แบ่งพยางค์ด้วย - ตัวพิมพ์ใหญ่คือพยางค์ที่เน้น · short = คำถามสั้น (ขั้น 4) · build = [หน้าที่ของส่วนนี้, คำขึ้นต้น] 3 ส่วน (ขั้น 5 ใช้คำถามแรกของ prompts)
// seconds/passWords = เวลาพูดและจำนวนคำขั้นต่ำของขั้น 6 (ไม่ใส่ = 30 วินาที 40 คำ)
// แต่ละบทมีวลี 7 วลี (chunks) ที่จะใช้ทั้งในตัวอย่าง ในการพูด และในฉบับ C1 — Claude ถูกสั่งให้ยกระดับจากวลีของบทและกลวิธีพูดที่กำหนดเท่านั้น
// chunk.match = คำ/วลีที่แอปใช้ตรวจว่าพูดวลีนี้แล้ว (ตรวจในเครื่อง ไม่ใช้ AI)
// moves = กลวิธีพูด C1 (จาก c1speak.js) ที่บทนี้ใช้ยกระดับ · c1Max = จำนวนประโยคที่ยกระดับเป็น C1 ต่อการพูดหนึ่งครั้ง
// เนื้อหาผู้พัฒนาเขียนเอง

export const SPEAK_SECONDS = 30;
export const PASS_WORDS = 40;       // พูดได้อย่างน้อยราว 40 คำใน 30 วินาที
export const PASS_CHUNKS = 2;       // ใช้วลีของบทอย่างน้อย 2 วลี
export const PASS_TALKS = 2;        // ผ่านเกณฑ์อย่างน้อย 2 ใน 3 หัวข้อ

/** 6 ขั้นของทุกบท · need = จำนวนข้อที่ต้องผ่าน (จาก total ข้อ) */
export const SPEAK_STEPS = [
  { key: 'words', th: 'ฟังและพยางค์เน้น', short: 'พยางค์เน้น', need: 6, total: 8, unit: 'คำ', rule: 'แตะพยางค์ที่เน้นให้ถูกตั้งแต่ครั้งแรก 6 จาก 8 คำ' },
  { key: 'repeat', th: 'พูดตามวลี', short: 'พูดตาม', need: 5, total: 7, unit: 'ประโยค', rule: 'พูดตามประโยคตัวอย่างให้เครื่องฟังออก 5 จาก 7 ประโยค' },
  { key: 'own', th: 'ประโยคของฉัน', short: 'ประโยคฉัน', need: 4, total: 7, unit: 'วลี', rule: 'ใช้วลีพูดเรื่องของตัวเอง 4 จาก 7 วลี' },
  { key: 'short', th: 'ตอบสั้น 1–2 ประโยค', short: 'ตอบสั้น', need: 2, total: 3, unit: 'คำถาม', rule: 'ตอบคำถามสั้นอย่างน้อย 10 คำและใช้วลีของบท 2 จาก 3 คำถาม' },
  { key: 'build', th: 'ต่อเป็นคำตอบเต็ม', short: 'ต่อคำตอบ', need: 3, total: 3, unit: 'ส่วน', rule: 'พูดครบ 3 ส่วน ส่วนละอย่างน้อย 6 คำ' },
  { key: 'talk', th: 'พูดจับเวลา', short: 'พูดจริง', need: PASS_TALKS, total: 3, unit: 'หัวข้อ', rule: 'พูดต่อเนื่องให้ถึงจำนวนคำและใช้วลีของบท 2 จาก 3 หัวข้อ' },
];
export const SHORT_WORDS = 10;
export const OWN_WORDS = 5;
export const BUILD_WORDS = 6;
export const LEVEL_NOTE = { B1: 'ปูพื้น: เรื่องใกล้ตัว พูด 30 วินาที', B2: 'เล่าและอธิบาย: พูด 30–45 วินาที', C1: 'แสดงความเห็นและอภิปราย: พูด 1 นาที' };

export const SPEAK_LESSONS = [
  { id: 's1', no: 1, level: 'B1', part: 'IELTS Part 1', title: 'งานครูของฉัน',
    goal: 'แนะนำงานของตัวเองได้คล่อง บอกหน้าที่ สิ่งที่ชอบ และสิ่งที่ยาก',
    chunks: [
      { en: 'I work as …', th: 'ฉันทำงานเป็น…', match: ['work as'], example: 'I work as an English teacher at a secondary school.' },
      { en: 'I\'ve been teaching for … years', th: 'ฉันสอนมา…ปีแล้ว', match: ['been teaching'], example: 'I\'ve been teaching for about ten years.' },
      { en: 'I\'m responsible for …', th: 'ฉันรับผิดชอบ…', match: ['responsible for'], example: 'I\'m responsible for the Grade 12 classes.' },
      { en: 'What I enjoy most is …', th: 'สิ่งที่ฉันชอบที่สุดคือ…', match: ['enjoy most', 'like most', 'love most'], example: 'What I enjoy most is seeing my students improve.' },
      { en: 'The hardest part is …', th: 'ส่วนที่ยากที่สุดคือ…', match: ['hardest part', 'most difficult part', 'hardest thing'], example: 'The hardest part is the paperwork.' },
      { en: 'To be honest, …', th: 'พูดตามตรง…', match: ['to be honest', 'honestly'], example: 'To be honest, it can be quite tiring.' },
      { en: '… mainly because …', th: '…สาเหตุหลักคือ…', match: ['mainly because'], example: 'I chose teaching mainly because I like working with teenagers.' },
    ],
    words: [['SEC-on-dar-y', 'ระดับมัธยม'], ['re-SPON-si-ble', 'รับผิดชอบ'], ['en-JOY', 'ชอบ สนุกกับ'], ['HON-est', 'ซื่อสัตย์ ตรงไปตรงมา'], ['be-CAUSE', 'เพราะ'], ['PA-per-work', 'งานเอกสาร'], ['im-PROVE', 'พัฒนาดีขึ้น'], ['ex-AMS', 'การสอบ']],
    short: [
      { q: 'What subject do you teach?', start: 'I\'m responsible for …', th: 'บอกวิชาและชั้นที่สอน แล้วเติมข้อมูลอีก 1 อย่าง' },
      { q: 'How long have you been a teacher?', start: 'I\'ve been teaching for …', th: 'บอกจำนวนปี แล้วบอกว่าเริ่มสอนที่ไหน' },
      { q: 'Is your job difficult?', start: 'To be honest, …', th: 'ตอบตรง ๆ แล้วบอกส่วนที่ยากที่สุด' },
    ],
    build: [['ตอบตรงคำถาม', 'I work as …'], ['ขยายว่าทำอะไรบ้าง', 'I\'m responsible for …'], ['ความรู้สึกพร้อมเหตุผล', 'What I enjoy most is …']],
    model: { q: 'What do you do?', text: 'I work as an English teacher at a secondary school, and I\'ve been teaching for about ten years. I\'m responsible for the Grade 12 classes, so I help students get ready for their exams. What I enjoy most is seeing a quiet student suddenly start to speak up. To be honest, the hardest part is the paperwork, mainly because it takes time away from planning lessons.' },
    prompts: ['What do you do?', 'What do you enjoy most about your job?', 'Is there anything you would like to change about your job?'],
    moves: ['s-extend', 's-frame'], c1Max: 1 },

  { id: 's2', no: 2, level: 'B1', part: 'IELTS Part 1', title: 'กิจวัตรประจำวัน',
    goal: 'เล่าสิ่งที่ทำเป็นประจำได้เป็นลำดับ ใช้คำบอกความถี่และเวลาได้เป็นธรรมชาติ',
    chunks: [
      { en: 'I usually …', th: 'ปกติฉัน…', match: ['usually'], example: 'I usually get up at about half past five.' },
      { en: 'Before I leave for school, …', th: 'ก่อนออกไปโรงเรียน…', match: ['before i leave', 'before leaving'], example: 'Before I leave for school, I check my lesson plans.' },
      { en: 'It depends on the day.', th: 'ขึ้นอยู่กับวัน', match: ['depends on'], example: 'It depends on the day, but I\'m usually home by six.' },
      { en: 'As soon as I get home, …', th: 'ทันทีที่ถึงบ้าน…', match: ['as soon as'], example: 'As soon as I get home, I have a shower.' },
      { en: 'I try to …', th: 'ฉันพยายาม… (เป็นนิสัย)', match: ['try to'], example: 'I try to go to bed before eleven.' },
      { en: 'Most of the time, …', th: 'ส่วนใหญ่แล้ว…', match: ['most of the time'], example: 'Most of the time, I mark homework in the evening.' },
      { en: 'on weekdays / at weekends', th: 'วันธรรมดา / วันหยุดสุดสัปดาห์', match: ['on weekdays', 'at weekends', 'at the weekend', 'on weekends', 'on the weekend'], example: 'On weekdays I\'m busy, but at weekends I relax.' },
    ],
    words: [['U-su-al-ly', 'โดยปกติ'], ['be-FORE', 'ก่อน'], ['de-PENDS', 'ขึ้นอยู่กับ'], ['BREAK-fast', 'อาหารเช้า'], ['WEEK-days', 'วันธรรมดา'], ['week-ENDS', 'วันหยุดสุดสัปดาห์'], ['EVE-ning', 'ตอนเย็น'], ['re-LAX', 'พักผ่อน']],
    short: [
      { q: 'What time do you get up?', start: 'I usually …', th: 'บอกเวลา แล้วบอกว่าทำอะไรต่อ' },
      { q: 'What do you do after work?', start: 'As soon as I get home, …', th: 'บอกสิ่งแรกที่ทำ แล้วต่อด้วยอีก 1 อย่าง' },
      { q: 'Do you go to bed early?', start: 'I try to …', th: 'บอกว่าพยายามนอนกี่โมง และทำได้จริงไหม' },
    ],
    build: [['ช่วงเช้า', 'I usually …'], ['ช่วงกลางวัน', 'Most of the time, …'], ['หลังเลิกงาน', 'As soon as I get home, …']],
    model: { q: 'Can you describe a typical working day?', text: 'I usually get up at about half past five. Before I leave for school, I have a quick breakfast and check my lesson plans. Most of the time, I teach four or five classes a day, but it depends on the day. As soon as I get home, I have a shower and rest a little, and on weekdays I try to go to bed before eleven.' },
    prompts: ['Can you describe a typical working day?', 'What do you usually do in the evening?', 'How are your weekends different from your weekdays?'],
    moves: ['s-extend', 's-chunk'], c1Max: 1 },

  { id: 's3', no: 3, level: 'B1', part: 'IELTS Part 1', title: 'บ้านเกิดและโรงเรียน',
    goal: 'บรรยายสถานที่ บอกข้อดีข้อเสีย และเปรียบเทียบกับที่อื่นได้',
    chunks: [
      { en: 'It\'s located in …', th: 'ตั้งอยู่ที่…', match: ['located'], example: 'My school is located in the centre of town.' },
      { en: 'It\'s known for …', th: 'มีชื่อเสียงด้าน…', match: ['known for', 'famous for'], example: 'My town is known for its night market.' },
      { en: 'What I like about it is …', th: 'สิ่งที่ฉันชอบเกี่ยวกับที่นี่คือ…', match: ['what i like about', 'what i love about'], example: 'What I like about it is that people are friendly.' },
      { en: 'It\'s a good place to …', th: 'เป็นที่ที่เหมาะจะ…', match: ['good place to', 'great place to', 'nice place to'], example: 'It\'s a good place to bring up children.' },
      { en: 'Compared with big cities, …', th: 'เมื่อเทียบกับเมืองใหญ่…', match: ['compared with', 'compared to'], example: 'Compared with big cities, life here is slower.' },
      { en: 'The only downside is …', th: 'ข้อเสียอย่างเดียวคือ…', match: ['downside', 'disadvantage'], example: 'The only downside is that there isn\'t much public transport.' },
      { en: 'There are plenty of …', th: 'มี…อยู่มากมาย', match: ['plenty of'], example: 'There are plenty of places to eat.' },
    ],
    words: [['HOME-town', 'บ้านเกิด'], ['lo-CA-ted', 'ตั้งอยู่'], ['com-PARED', 'เมื่อเทียบ'], ['DOWN-side', 'ข้อเสีย'], ['PLEN-ty', 'มากมาย'], ['PUB-lic', 'สาธารณะ'], ['TRANS-port', 'การขนส่ง (คำนาม)'], ['QUI-et', 'เงียบสงบ']],
    short: [
      { q: 'Where is your school?', start: 'It\'s located in …', th: 'บอกที่ตั้ง แล้วบอกว่าใกล้อะไร' },
      { q: 'What is your hometown famous for?', start: 'It\'s known for …', th: 'บอก 1–2 อย่าง แล้วบอกว่าคุณชอบไหม' },
      { q: 'Is there anything you do not like about it?', start: 'The only downside is …', th: 'บอกข้อเสีย 1 ข้อพร้อมเหตุผล' },
    ],
    build: [['อยู่ที่ไหน เด่นเรื่องอะไร', 'It\'s located in …'], ['สิ่งที่ชอบ', 'What I like about it is …'], ['ข้อเสียหรือเปรียบเทียบ', 'The only downside is …']],
    model: { q: 'Can you tell me about your hometown?', text: 'My hometown is a small city in the northeast of Thailand. It\'s known for its silk and its night market, and there are plenty of places to eat. What I like about it is that people are friendly and life is quite relaxed. Compared with big cities, it\'s much quieter. The only downside is that there isn\'t much public transport, so you really need a car.' },
    prompts: ['Can you tell me about your hometown?', 'What is the school where you work like?', 'Would you like to live somewhere else in the future?'],
    moves: ['s-contrast', 's-extend'], c1Max: 2 },

  { id: 's4', no: 4, level: 'B2', part: 'IELTS Part 1', title: 'งานอดิเรก',
    goal: 'เล่าความชอบพร้อมที่มา เหตุผล และตัวอย่าง ด้วยภาษาพูดที่เป็นธรรมชาติ',
    chunks: [
      { en: 'I\'m really into …', th: 'ฉันชอบ…มาก (ภาษาพูด)', match: ['really into', 'i\'m into'], example: 'I\'m really into photography.' },
      { en: 'I got into it when …', th: 'ฉันเริ่มชอบตอนที่…', match: ['got into'], example: 'I got into it when a friend lent me his camera.' },
      { en: 'It helps me switch off.', th: 'ช่วยให้พักสมอง ผ่อนคลาย', match: ['switch off', 'helps me relax'], example: 'It really helps me switch off after work.' },
      { en: 'whenever I have some free time', th: 'เมื่อไหร่ก็ตามที่มีเวลาว่าง', match: ['whenever'], example: 'I go out with my camera whenever I have some free time.' },
      { en: 'The thing is, …', th: 'ประเด็นก็คือ… / ปัญหาก็คือ…', match: ['the thing is'], example: 'The thing is, good cameras are expensive.' },
      { en: 'I\'d like to get better at …', th: 'อยากเก่งขึ้นในเรื่อง…', match: ['get better at'], example: 'I\'d like to get better at taking photos at night.' },
      { en: 'It\'s a great way to …', th: 'เป็นวิธีที่ดีในการ…', match: ['great way to', 'good way to'], example: 'It\'s a great way to meet new people.' },
    ],
    words: [['pho-TOG-ra-phy', 'การถ่ายภาพ'], ['HOB-by', 'งานอดิเรก'], ['IN-ter-est-ed', 'สนใจ'], ['when-EV-er', 'เมื่อไหร่ก็ตาม'], ['ex-PEN-sive', 'แพง'], ['CAM-er-a', 'กล้อง'], ['im-POR-tant', 'สำคัญ'], ['cre-A-tive', 'สร้างสรรค์']],
    short: [
      { q: 'What do you do in your free time?', start: 'I\'m really into …', th: 'บอกงานอดิเรก แล้วบอกว่าทำบ่อยแค่ไหน' },
      { q: 'Why do you like it?', start: 'It helps me switch off …', th: 'บอกเหตุผล แล้วยกตัวอย่าง' },
      { q: 'Is it an expensive hobby?', start: 'The thing is, …', th: 'ตอบแล้วบอกว่าต้องซื้ออะไรบ้าง' },
    ],
    build: [['ชอบอะไร', 'I\'m really into …'], ['เริ่มอย่างไร', 'I got into it when …'], ['ดีอย่างไรกับชีวิต', 'It helps me switch off …']],
    model: { q: 'Do you have a hobby? Tell me about it.', text: 'Yes, I\'m really into photography. I got into it about five years ago when a friend lent me his old camera. Whenever I have some free time, I go out and take photos of markets and old buildings. It really helps me switch off after a busy week at school. The thing is, good lenses are expensive, so I\'d like to get better at using the camera I already have.' },
    prompts: ['Do you have a hobby? Tell me about it.', 'How did you first get interested in it?', 'Do you think hobbies are important for teachers? Why?'],
    moves: ['s-extend', 's-example', 's-hedge'], c1Max: 2 },

  { id: 's5', no: 5, level: 'B2', part: 'IELTS Part 2', title: 'เล่าเหตุการณ์ในอดีต', seconds: 45, passWords: 60,
    goal: 'เล่าเรื่องที่เกิดขึ้นเป็นลำดับ มีจุดพลิก และจบด้วยสิ่งที่ได้เรียนรู้',
    chunks: [
      { en: 'It happened about … ago.', th: 'เกิดขึ้นประมาณ…ที่แล้ว', match: ['it happened', 'this happened'], example: 'It happened about three years ago.' },
      { en: 'At first, …', th: 'ตอนแรก…', match: ['at first'], example: 'At first, I felt really nervous.' },
      { en: 'All of a sudden, …', th: 'จู่ ๆ…', match: ['all of a sudden', 'suddenly'], example: 'All of a sudden, the lights went out.' },
      { en: 'I ended up …-ing', th: 'สุดท้ายฉันก็…(โดยไม่ได้ตั้งใจ)', match: ['ended up'], example: 'I ended up teaching in the dark.' },
      { en: 'Luckily, …', th: 'โชคดีที่…', match: ['luckily', 'fortunately'], example: 'Luckily, nobody was hurt.' },
      { en: 'Looking back, …', th: 'พอมองย้อนกลับไป…', match: ['looking back'], example: 'Looking back, it was a good lesson for me.' },
      { en: 'I\'ll never forget …', th: 'ฉันจะไม่มีวันลืม…', match: ['never forget'], example: 'I\'ll never forget that day.' },
    ],
    words: [['HAP-pened', 'เกิดขึ้น'], ['MEM-or-a-ble', 'น่าจดจำ'], ['SUD-den-ly', 'ทันใดนั้น'], ['NER-vous', 'ประหม่า'], ['LUCK-i-ly', 'โชคดี'], ['re-MEM-ber', 'จำได้'], ['sur-PRI-sing-ly', 'อย่างน่าประหลาดใจ'], ['FA-vour-ite', 'ที่ชอบที่สุด']],
    short: [
      { q: 'When did you start teaching?', start: 'It happened about … ago.', th: 'บอกว่ากี่ปีที่แล้ว แล้วบอกความรู้สึกวันแรก' },
      { q: 'How did you feel on your first day at work?', start: 'At first, …', th: 'บอกความรู้สึกตอนแรก แล้วบอกว่าหลังจากนั้นเป็นอย่างไร' },
      { q: 'Have you ever got lost?', start: 'I ended up …', th: 'เล่าสั้น ๆ ว่าไปไหน และสุดท้ายเป็นอย่างไร' },
    ],
    build: [['เปิดเรื่อง: เรื่องอะไร เมื่อไร', 'I\'ll never forget …'], ['เกิดอะไรขึ้น', 'All of a sudden, …'], ['มองย้อนกลับ ได้อะไร', 'Looking back, …']],
    model: { q: 'Describe a memorable day at work.', text: 'I\'ll never forget the day the power went out during my lesson. It happened about three years ago, in the middle of the rainy season. At first, everything was normal, and then all of a sudden the whole classroom went dark. Luckily, nobody panicked. We opened the windows, and I ended up teaching with just my voice and a marker. My students told stories in English, and they were surprisingly good. Looking back, it was one of my favourite lessons, because everyone really listened.' },
    prompts: ['Describe a memorable day at work.', 'Describe a time when something went wrong.', 'Describe a trip you enjoyed.'],
    moves: ['s-signpost', 's-example'], c1Max: 2 },

  { id: 's6', no: 6, level: 'B2', part: 'IELTS Part 2', title: 'บรรยายคนที่รู้จัก', seconds: 45, passWords: 60,
    goal: 'แนะนำคนคนหนึ่งให้ผู้ฟังเห็นภาพ ทั้งความสัมพันธ์ นิสัย และเหตุผลที่ชื่นชม',
    chunks: [
      { en: 'I\'ve known … for …', th: 'ฉันรู้จัก…มา…แล้ว', match: ['i\'ve known', 'have known'], example: 'I\'ve known her for almost ten years.' },
      { en: 'We first met when …', th: 'เราเจอกันครั้งแรกตอนที่…', match: ['first met', 'we met'], example: 'We first met when I started teaching here.' },
      { en: 'The first thing you notice is …', th: 'สิ่งแรกที่สังเกตเห็นคือ…', match: ['first thing you notice', 'first thing people notice'], example: 'The first thing you notice is her smile.' },
      { en: 'She\'s the kind of person who …', th: 'เธอเป็นคนประเภทที่…', match: ['kind of person', 'type of person', 'sort of person'], example: 'She\'s the kind of person who always listens.' },
      { en: 'What I admire most is …', th: 'สิ่งที่ฉันชื่นชมที่สุดคือ…', match: ['admire most', 'i admire'], example: 'What I admire most is her patience.' },
      { en: 'She has a way of …-ing', th: 'เธอมีวิธี (เฉพาะตัว) ที่ทำให้…', match: ['has a way of'], example: 'She has a way of making people feel calm.' },
      { en: 'I look up to …', th: 'ฉันนับถือ…เป็นแบบอย่าง', match: ['look up to'], example: 'I really look up to her.' },
    ],
    words: [['COL-league', 'เพื่อนร่วมงาน'], ['ad-MIRE', 'ชื่นชม'], ['PA-tience', 'ความอดทน'], ['DIF-fi-cult', 'ยาก'], ['per-son-AL-i-ty', 'บุคลิก'], ['IN-flu-ence', 'อิทธิพล'], ['ad-VICE', 'คำแนะนำ'], ['EA-si-ly', 'อย่างง่ายดาย']],
    short: [
      { q: 'Who do you work with most closely?', start: 'I\'ve known … for …', th: 'บอกว่าเป็นใคร รู้จักกันมานานแค่ไหน' },
      { q: 'What is your best friend like?', start: '… is the kind of person who …', th: 'บอกนิสัย 1 อย่าง แล้วยกตัวอย่าง' },
      { q: 'Is there anyone you look up to?', start: 'I look up to …', th: 'บอกว่าใคร เพราะอะไร' },
    ],
    build: [['เป็นใคร รู้จักกันอย่างไร', 'I\'ve known … for …'], ['เป็นคนแบบไหน', '… is the kind of person who …'], ['ชื่นชมเรื่องอะไร', 'What I admire most is …']],
    model: { q: 'Describe a colleague you admire.', text: 'I\'d like to talk about a colleague of mine who teaches maths. I\'ve known her for almost ten years, and we first met when I started teaching here. The first thing you notice is how calm she is, even on a very busy day. She\'s the kind of person who always listens before she speaks. What I admire most is her patience. She has a way of making difficult ideas sound simple, so even weaker students enjoy her lessons. I really look up to her, and I often ask her for advice.' },
    prompts: ['Describe a colleague you admire.', 'Describe a teacher who influenced you.', 'Describe a student you will always remember.'],
    moves: ['s-signpost', 's-contrast'], c1Max: 2 },

  { id: 's7', no: 7, level: 'B2', part: 'IELTS Part 3', title: 'ปัญหาและการแก้', seconds: 45, passWords: 60,
    goal: 'อธิบายปัญหา สาเหตุ ผลกระทบ และเสนอวิธีแก้เป็นขั้นตอน',
    chunks: [
      { en: 'The main problem is that …', th: 'ปัญหาหลักคือ…', match: ['main problem', 'biggest problem'], example: 'The main problem is that we don\'t have enough time.' },
      { en: 'One reason is that …', th: 'เหตุผลหนึ่งคือ…', match: ['one reason'], example: 'One reason is that the classes are too big.' },
      { en: 'As a result, …', th: 'ผลก็คือ…', match: ['as a result'], example: 'As a result, some students fall behind.' },
      { en: 'We could deal with this by …-ing', th: 'เราจัดการเรื่องนี้ได้ด้วยการ…', match: ['deal with'], example: 'We could deal with this by working in small groups.' },
      { en: 'It might help to …', th: 'อาจช่วยได้ถ้า…', match: ['might help', 'might also help', 'could help'], example: 'It might help to start with easier tasks.' },
      { en: 'That way, …', th: 'แบบนั้น…ก็จะ', match: ['that way'], example: 'That way, everyone gets a chance to speak.' },
      { en: 'It\'s easier said than done.', th: 'พูดง่ายแต่ทำยาก', match: ['easier said than done'], example: 'Of course, it\'s easier said than done.' },
    ],
    words: [['PROB-lem', 'ปัญหา'], ['re-SULT', 'ผลลัพธ์'], ['a-FRAID', 'กลัว'], ['mis-TAKES', 'ความผิดพลาด'], ['un-der-STAND', 'เข้าใจ'], ['es-PE-cial-ly', 'โดยเฉพาะ'], ['cor-REC-tions', 'การแก้ไข'], ['DIF-fer-ence', 'ความแตกต่าง']],
    short: [
      { q: 'What is the hardest thing about learning English?', start: 'The main problem is that …', th: 'บอกปัญหา แล้วบอกเหตุผล 1 ข้อ' },
      { q: 'What do you do when students do not listen?', start: 'It might help to …', th: 'บอกวิธีที่ใช้ แล้วบอกผล' },
      { q: 'Is it easy to change old habits?', start: 'It\'s easier said than done …', th: 'ตอบแล้วยกตัวอย่างจากตัวเอง' },
    ],
    build: [['ปัญหาคืออะไร', 'The main problem is that …'], ['สาเหตุและผล', 'One reason is that …'], ['วิธีแก้', 'We could deal with this by …']],
    model: { q: 'What problems do students have when they learn English?', text: 'The main problem is that many students are afraid of making mistakes. One reason is that they only use English in the classroom. As a result, they understand quite a lot, but they hardly ever speak. We could deal with this by working in pairs or small groups first. That way, nobody has to speak in front of forty people. It might also help to spend less time on corrections. Of course, it\'s easier said than done, especially with big classes, but small changes really do make a difference.' },
    prompts: ['What problems do students have when they learn English?', 'What is the biggest problem in your town?', 'What makes it difficult for teachers to do their job well?'],
    moves: ['s-extend', 's-hedge'], c1Max: 2 },

  { id: 's8', no: 8, level: 'B2', part: 'IELTS Part 3', title: 'อดีตกับปัจจุบัน', seconds: 45, passWords: 60,
    goal: 'เปรียบเทียบอดีตกับปัจจุบัน บอกสิ่งที่เปลี่ยนและสิ่งที่ยังเหมือนเดิม',
    chunks: [
      { en: 'When I was young, …', th: 'ตอนฉันยังเด็ก…', match: ['when i was'], example: 'When I was young, we didn\'t have mobile phones.' },
      { en: 'People used to …', th: 'คนเคย… (เดี๋ยวนี้ไม่แล้ว)', match: ['used to'], example: 'People used to write letters.' },
      { en: 'These days, …', th: 'ทุกวันนี้…', match: ['these days', 'nowadays'], example: 'These days, everything is online.' },
      { en: '… not as … as it used to be', th: 'ไม่…เท่าแต่ก่อน', match: ['as it used to be', 'as they used to be'], example: 'Life is not as simple as it used to be.' },
      { en: 'There\'s been a big change in …', th: 'มีการเปลี่ยนแปลงครั้งใหญ่ใน…', match: ['big change'], example: 'There\'s been a big change in how students learn.' },
      { en: 'One thing that hasn\'t changed is …', th: 'สิ่งหนึ่งที่ไม่เปลี่ยนคือ…', match: ['hasn\'t changed', 'has not changed'], example: 'One thing that hasn\'t changed is the importance of good teachers.' },
      { en: 'I sometimes miss …', th: 'บางครั้งฉันก็คิดถึง…', match: ['sometimes miss', 'i miss'], example: 'I sometimes miss those quiet evenings.' },
    ],
    words: [['LI-bra-ry', 'ห้องสมุด'], ['at-TEN-tion', 'ความสนใจ สมาธิ'], ['con-VE-ni-ent', 'สะดวก'], ['im-POR-tance', 'ความสำคัญ'], ['IN-ter-net', 'อินเทอร์เน็ต'], ['EVE-ry-thing', 'ทุกอย่าง'], ['MO-bile', 'เคลื่อนที่ (มือถือ)'], ['tech-NOL-o-gy', 'เทคโนโลยี']],
    short: [
      { q: 'What did you do for fun as a child?', start: 'When I was young, …', th: 'บอกกิจกรรม แล้วเทียบกับเด็กสมัยนี้' },
      { q: 'Do people still write letters?', start: 'People used to …', th: 'บอกอดีต แล้วบอกว่าเดี๋ยวนี้ทำอย่างไร' },
      { q: 'What do you miss about the past?', start: 'I sometimes miss …', th: 'บอก 1 อย่างพร้อมเหตุผล' },
    ],
    build: [['สมัยก่อน', 'When I was …'], ['ทุกวันนี้', 'These days, …'], ['สิ่งที่ไม่เปลี่ยน', 'One thing that hasn\'t changed is …']],
    model: { q: 'How has school life changed since you were a student?', text: 'There\'s been a big change in how students learn. When I was young, we copied everything from the blackboard, and people used to spend hours in the library. These days, students can find almost any answer on their phones in a few seconds. It\'s much more convenient, but their attention is not as good as it used to be. One thing that hasn\'t changed is the importance of a teacher who cares. I sometimes miss the old days, but I wouldn\'t want to teach without the internet now.' },
    prompts: ['How has school life changed since you were a student?', 'How is family life different from the past?', 'Has your hometown changed much?'],
    moves: ['s-contrast', 's-hedge'], c1Max: 2 },

  { id: 's9', no: 9, level: 'C1', part: 'IELTS Part 3', title: 'ความเห็นพร้อมเหตุผล', seconds: 60, passWords: 80,
    goal: 'แสดงจุดยืนชัด ให้เหตุผลซ้อนกันสองชั้น ยกตัวอย่างจริง และรับฟังอีกฝ่าย',
    chunks: [
      { en: 'As far as I\'m concerned, …', th: 'ในความเห็นของฉัน…', match: ['as far as i\'m concerned', 'as far as i am concerned'], example: 'As far as I\'m concerned, homework should be short.' },
      { en: 'I\'m convinced that …', th: 'ฉันมั่นใจว่า…', match: ['convinced'], example: 'I\'m convinced that practice matters more than talent.' },
      { en: 'The main reason is that …', th: 'เหตุผลหลักคือ…', match: ['main reason'], example: 'The main reason is that teenagers need more sleep.' },
      { en: 'Take …, for example.', th: 'ยกตัวอย่างเช่น…', match: ['for example', 'for instance'], example: 'Take my own students, for example.' },
      { en: 'On top of that, …', th: 'ยิ่งไปกว่านั้น…', match: ['on top of that'], example: 'On top of that, many of them have extra classes.' },
      { en: 'I can see why …, but …', th: 'ฉันเข้าใจว่าทำไม… แต่…', match: ['i can see why'], example: 'I can see why parents want more homework, but I don\'t agree.' },
      { en: 'That\'s why I believe …', th: 'นั่นคือเหตุผลที่ฉันเชื่อว่า…', match: ['that\'s why', 'that is why'], example: 'That\'s why I believe less is more.' },
    ],
    words: [['con-CERNED', 'เกี่ยวข้อง กังวล'], ['con-VINCED', 'เชื่อมั่น'], ['ex-AM-ple', 'ตัวอย่าง'], ['ex-HAUS-ted', 'เหนื่อยล้ามาก'], ['PAR-ents', 'พ่อแม่'], ['be-LIEVE', 'เชื่อ'], ['AC-tu-al-ly', 'จริง ๆ แล้ว'], ['o-PIN-ion', 'ความเห็น']],
    short: [
      { q: 'Is homework useful?', start: 'As far as I\'m concerned, …', th: 'บอกจุดยืน แล้วบอกเหตุผลหลัก' },
      { q: 'Do teenagers get enough sleep?', start: 'Take my own students, for example …', th: 'ตอบแล้วยกตัวอย่างนักเรียนของคุณ' },
      { q: 'Some people think exams are the best test. Do you agree?', start: 'I can see why …, but …', th: 'ยอมรับอีกฝ่ายก่อน แล้วบอกความเห็นของตัวเอง' },
    ],
    build: [['จุดยืน', 'As far as I\'m concerned, …'], ['เหตุผลหลักและเหตุผลเสริม', 'The main reason is that …'], ['ตัวอย่างจริง แล้วปิด', 'Take …, for example.']],
    model: { q: 'Should schools give students less homework?', text: 'As far as I\'m concerned, schools should give less homework, but better homework. The main reason is that teenagers need time to rest. Take my own students, for example. Many of them travel for an hour to get home, and on top of that, they have extra classes in the evening. By the time they open their books, they\'re exhausted, so they just copy from a friend. I can see why some parents want more homework, because it looks like hard work. But I\'m convinced that twenty minutes of careful practice is worth more than two hours of copying. That\'s why I believe teachers should always ask one simple question before they set a task: will this actually help?' },
    prompts: ['Should schools give students less homework?', 'Should all students learn English?', 'Is it better to study alone or in a group?'],
    moves: ['s-frame', 's-depends', 's-example'], c1Max: 2 },

  { id: 's10', no: 10, level: 'C1', part: 'IELTS Part 3', title: 'มองสองด้าน', seconds: 60, passWords: 80,
    goal: 'อภิปรายข้อดีข้อเสียอย่างสมดุล แล้วสรุปเลือกข้างได้',
    chunks: [
      { en: 'There are two sides to this.', th: 'เรื่องนี้มีสองด้าน', match: ['two sides'], example: 'I think there are two sides to this.' },
      { en: 'On the one hand, …', th: 'ด้านหนึ่ง…', match: ['on the one hand', 'on one hand'], example: 'On the one hand, phones are useful in class.' },
      { en: 'On the other hand, …', th: 'อีกด้านหนึ่ง…', match: ['on the other hand'], example: 'On the other hand, they can be a distraction.' },
      { en: 'The advantage of … is that …', th: 'ข้อดีของ…คือ…', match: ['advantage of', 'benefit of'], example: 'The advantage of online learning is that it\'s flexible.' },
      { en: 'Having said that, …', th: 'ถึงอย่างนั้น…', match: ['having said that', 'that said'], example: 'Having said that, it doesn\'t suit everyone.' },
      { en: 'It really depends on …', th: 'ขึ้นอยู่กับ…จริง ๆ', match: ['depends on'], example: 'It really depends on how we use them.' },
      { en: 'On balance, I\'d say …', th: 'ชั่งน้ำหนักแล้ว ฉันคิดว่า…', match: ['on balance'], example: 'On balance, I\'d say the benefits are greater.' },
    ],
    words: [['ad-VAN-tage', 'ข้อดี'], ['dis-ad-VAN-tage', 'ข้อเสีย'], ['dis-TRAC-tion', 'สิ่งรบกวนสมาธิ'], ['SER-i-ous', 'จริงจัง ร้ายแรง'], ['BAL-ance', 'ความสมดุล'], ['FLEX-i-ble', 'ยืดหยุ่น'], ['PUR-pose', 'จุดประสงค์'], ['BEN-e-fit', 'ประโยชน์']],
    short: [
      { q: 'Is online learning a good idea?', start: 'The advantage of … is that …', th: 'บอกข้อดี 1 ข้อ แล้วบอกว่าเหมาะกับใคร' },
      { q: 'Do you prefer paper books or e-books?', start: 'It really depends on …', th: 'บอกว่าขึ้นกับอะไร แล้วเลือกข้าง' },
      { q: 'Is living in a big city exciting?', start: 'On the one hand, … On the other hand, …', th: 'บอกด้านดี 1 ด้านเสีย 1' },
    ],
    build: [['ด้านแรก', 'On the one hand, …'], ['อีกด้าน', 'On the other hand, …'], ['สรุปเลือกข้าง', 'On balance, I\'d say …']],
    model: { q: 'Should students be allowed to use phones in class?', text: 'I think there are two sides to this. On the one hand, phones are incredibly useful. Students can look up a word, record their own speaking or take a quick quiz. On the other hand, they can be a serious distraction, especially for younger students. The advantage of having a clear rule is that nobody needs to argue about it. In my class, for instance, phones stay in a box until we need them. Having said that, a rule only works if teachers follow it too. It really depends on the age of the students and the purpose of the lesson. On balance, I\'d say phones should be allowed, but only when there\'s a good reason to use them.' },
    prompts: ['Should students be allowed to use phones in class?', 'Is it better to live in a small town or a big city?', 'What are the advantages and disadvantages of online learning?'],
    moves: ['s-depends', 's-contrast', 's-hedge'], c1Max: 2 },

  { id: 's11', no: 11, level: 'C1', part: 'IELTS Part 3', title: 'การเปลี่ยนแปลงและแนวโน้ม', seconds: 60, passWords: 80,
    goal: 'อธิบายแนวโน้ม บอกสาเหตุ และคาดการณ์อนาคตด้วยน้ำหนักที่เหมาะสม',
    chunks: [
      { en: 'More and more people are …-ing', th: 'คน…กันมากขึ้นเรื่อย ๆ', match: ['more and more'], example: 'More and more people are working from home.' },
      { en: 'There\'s been a sharp rise in …', th: '…เพิ่มขึ้นอย่างรวดเร็ว', match: ['rise in', 'increase in'], example: 'There\'s been a sharp rise in online shopping.' },
      { en: 'One of the main reasons behind this is …', th: 'สาเหตุหลักข้อหนึ่งเบื้องหลังเรื่องนี้คือ…', match: ['reasons behind', 'reason behind'], example: 'One of the main reasons behind this is the cost of living.' },
      { en: '… has a lot to do with …', th: '…เกี่ยวข้องกับ…มาก', match: ['a lot to do with'], example: 'I think it has a lot to do with social media.' },
      { en: 'If this continues, …', th: 'ถ้าเป็นแบบนี้ต่อไป…', match: ['if this continues', 'if this trend continues'], example: 'If this continues, small schools may have to close.' },
      { en: '… is likely to …', th: '…มีแนวโน้มจะ…', match: ['likely to'], example: 'This is likely to get worse.' },
      { en: 'I wouldn\'t be surprised if …', th: 'ฉันจะไม่แปลกใจถ้า…', match: ['be surprised if'], example: 'I wouldn\'t be surprised if half the shops closed.' },
    ],
    words: [['ed-u-CA-tion', 'การศึกษา'], ['con-TIN-ues', 'ดำเนินต่อไป'], ['a-VAI-la-ble', 'มีให้ใช้ได้'], ['com-MU-ni-cate', 'สื่อสาร'], ['ar-ti-FI-cial', 'เทียม ประดิษฐ์'], ['in-TEL-li-gence', 'สติปัญญา'], ['com-PU-ter', 'คอมพิวเตอร์'], ['dis-ap-PEAR', 'หายไป']],
    short: [
      { q: 'How has shopping changed in your town?', start: 'More and more people are …', th: 'บอกแนวโน้ม แล้วบอกสาเหตุ' },
      { q: 'Why do young people move to big cities?', start: 'It has a lot to do with …', th: 'บอกสาเหตุ 1–2 ข้อ' },
      { q: 'Will people still use paper money in twenty years?', start: 'I wouldn\'t be surprised if …', th: 'คาดการณ์ แล้วบอกเหตุผล' },
    ],
    build: [['แนวโน้ม', 'More and more people are …'], ['สาเหตุ', 'One of the main reasons behind this is …'], ['คาดการณ์', 'If this continues, …']],
    model: { q: 'How will education change in the next ten years?', text: 'I think education is going to change quite a lot. More and more people are learning online, and there\'s been a sharp rise in the use of artificial intelligence. One of the main reasons behind this is that it\'s cheap and available at any time. It also has a lot to do with parents, who want extra support for their children. If this continues, students are likely to get more personal feedback than a busy teacher can give. I wouldn\'t be surprised if most homework was checked by a computer. But I don\'t think teachers will disappear. Teenagers still need someone who notices when they\'re having a bad day, and a machine can\'t really do that.' },
    prompts: ['How will education change in the next ten years?', 'How is technology changing the way people communicate?', 'Are people in your country healthier than in the past?'],
    moves: ['s-hedge', 's-depends', 's-example'], c1Max: 2 },

  { id: 's12', no: 12, level: 'C1', part: 'IELTS Part 3', title: 'เสนอทางแก้', seconds: 60, passWords: 80,
    goal: 'เสนอแนวทางแก้อย่างเป็นรูปธรรม บอกขั้นแรก ต้นทุน และผลระยะยาว',
    chunks: [
      { en: 'What we really need is …', th: 'สิ่งที่เราต้องการจริง ๆ คือ…', match: ['what we really need', 'what we need'], example: 'What we really need is smaller classes.' },
      { en: 'The first step would be to …', th: 'ขั้นแรกน่าจะเป็นการ…', match: ['first step'], example: 'The first step would be to talk to parents.' },
      { en: 'If I were in charge, I\'d …', th: 'ถ้าฉันเป็นคนดูแล ฉันจะ…', match: ['in charge'], example: 'If I were in charge, I\'d cut the paperwork.' },
      { en: 'It\'s worth …-ing', th: 'คุ้มค่าที่จะ…', match: ['it\'s worth', 'it\'s also worth', 'is worth'], example: 'It\'s worth trying something new.' },
      { en: 'It wouldn\'t cost much to …', th: 'ไม่ต้องใช้เงินมากที่จะ…', match: ['cost much'], example: 'It wouldn\'t cost much to plant more trees.' },
      { en: 'In the long run, …', th: 'ในระยะยาว…', match: ['in the long run', 'in the long term'], example: 'In the long run, it would save money.' },
      { en: 'The key is to …', th: 'หัวใจสำคัญคือ…', match: ['the key is'], example: 'The key is to start small.' },
    ],
    words: [['so-LU-tion', 'ทางแก้'], ['sug-GEST', 'เสนอแนะ'], ['NEC-es-sar-y', 'จำเป็น'], ['DOC-u-ments', 'เอกสาร'], ['en-COUR-age', 'ส่งเสริม ให้กำลังใจ'], ['QUAL-i-ty', 'คุณภาพ'], ['re-SOUR-ces', 'ทรัพยากร'], ['GOV-ern-ment', 'รัฐบาล']],
    short: [
      { q: 'What would you change about your school?', start: 'If I were in charge, I\'d …', th: 'บอก 1 อย่าง แล้วบอกเหตุผล' },
      { q: 'How can people save electricity at home?', start: 'It\'s worth …', th: 'แนะนำ 1 วิธี แล้วบอกผล' },
      { q: 'How can students improve their English quickly?', start: 'The key is to …', th: 'บอกหัวใจสำคัญ แล้วยกตัวอย่าง' },
    ],
    build: [['สิ่งที่ต้องการ', 'What we really need is …'], ['ขั้นแรกที่ทำได้จริง', 'The first step would be to …'], ['ผลระยะยาว', 'In the long run, …']],
    model: { q: 'How could schools help teachers do a better job?', text: 'What we really need is more time for our students. Teachers spend hours every week on documents that hardly anyone reads. If I were in charge, the first step would be to ask which reports are actually necessary, and then I\'d get rid of the rest. It wouldn\'t cost much to do that, and in the long run, it would improve the quality of teaching. It\'s also worth giving new teachers a mentor, because the first two years can be really tough. Of course, not every school has the same resources, so the key is to start small. Even one free afternoon a week would make a huge difference to me, and I\'m sure my colleagues would say the same.' },
    prompts: ['How could schools help teachers do a better job?', 'What could be done to improve public transport in your area?', 'How can we encourage young people to read more?'],
    moves: ['s-extend', 's-contrast', 's-wrapup'], c1Max: 2 },
];

export const SPEAK_PLAN = [
  'งานครูของฉัน', 'กิจวัตรประจำวัน', 'บ้านเกิดและโรงเรียน', 'งานอดิเรก',
  'เล่าเหตุการณ์ในอดีต', 'บรรยายคนที่รู้จัก', 'ปัญหาและการแก้', 'อดีตกับปัจจุบัน',
  'ความเห็นพร้อมเหตุผล', 'มองสองด้าน', 'การเปลี่ยนแปลงและแนวโน้ม', 'เสนอทางแก้',
];
/** วลีที่แอปเลือกให้ใช้ในแต่ละหัวข้อของขั้นพูดจับเวลา (v24): 3 หัวข้อ × 2 วลี (ลำดับใน chunks) เลือกให้เข้ากับคำถาม */
export const TALK_TARGETS = {
  s1: [[0, 2], [3, 6], [4, 5]], s2: [[0, 1], [3, 5], [2, 6]], s3: [[0, 1], [2, 5], [3, 4]], s4: [[0, 3], [1, 5], [2, 6]],
  s5: [[0, 6], [1, 2], [3, 5]], s6: [[0, 4], [1, 6], [2, 3]], s7: [[0, 1], [2, 3], [4, 6]], s8: [[2, 3], [1, 5], [4, 6]],
  s9: [[0, 2], [1, 3], [4, 5]], s10: [[0, 4], [5, 6], [2, 3]], s11: [[5, 6], [0, 3], [1, 2]], s12: [[0, 3], [1, 2], [4, 6]],
};
export const talkTargets = (lesson, i) => (TALK_TARGETS[lesson.id]?.[i] || [0, 1]).map((k) => lesson.chunks[k]);
export const findSpeakLesson = (id) => SPEAK_LESSONS.find((l) => l.id === id) || null;
