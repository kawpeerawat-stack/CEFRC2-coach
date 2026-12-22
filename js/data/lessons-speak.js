// บทเรียนการพูดทีละบท (v17) — พูดสั้นหัวข้อละ 30 วินาที แล้วรับการแก้แบบบันได 3 ขั้น: ถูกต้อง → เป็นธรรมชาติ → C1
// แต่ละบทมีวลี 7 วลี (chunks) ที่จะใช้ทั้งในตัวอย่าง ในการพูด และในฉบับ C1 — Claude ถูกสั่งให้ยกระดับจากวลีของบทและกลวิธีพูดที่กำหนดเท่านั้น
// chunk.match = คำ/วลีที่แอปใช้ตรวจว่าพูดวลีนี้แล้ว (ตรวจในเครื่อง ไม่ใช้ AI)
// moves = กลวิธีพูด C1 (จาก c1speak.js) ที่บทนี้ใช้ยกระดับ · c1Max = จำนวนประโยคที่ยกระดับเป็น C1 ต่อการพูดหนึ่งครั้ง
// เนื้อหาผู้พัฒนาเขียนเอง

export const SPEAK_SECONDS = 30;
export const PASS_WORDS = 40;       // พูดได้อย่างน้อยราว 40 คำใน 30 วินาที
export const PASS_CHUNKS = 2;       // ใช้วลีของบทอย่างน้อย 2 วลี
export const PASS_TALKS = 2;        // ผ่านเกณฑ์อย่างน้อย 2 ใน 3 หัวข้อ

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
    model: { q: 'Do you have a hobby? Tell me about it.', text: 'Yes, I\'m really into photography. I got into it about five years ago when a friend lent me his old camera. Whenever I have some free time, I go out and take photos of markets and old buildings. It really helps me switch off after a busy week at school. The thing is, good lenses are expensive, so I\'d like to get better at using the camera I already have.' },
    prompts: ['Do you have a hobby? Tell me about it.', 'How did you first get interested in it?', 'Do you think hobbies are important for teachers? Why?'],
    moves: ['s-extend', 's-example', 's-hedge'], c1Max: 2 },
];

export const SPEAK_PLAN = [
  'งานครูของฉัน', 'กิจวัตรประจำวัน', 'บ้านเกิดและโรงเรียน', 'งานอดิเรก',
  'เล่าเหตุการณ์ในอดีต', 'บรรยายคนที่รู้จัก', 'ปัญหาและการแก้', 'อดีตกับปัจจุบัน',
  'ความเห็นพร้อมเหตุผล', 'มองสองด้าน', 'การเปลี่ยนแปลงและแนวโน้ม', 'เสนอทางแก้',
];
export const findSpeakLesson = (id) => SPEAK_LESSONS.find((l) => l.id === id) || null;
