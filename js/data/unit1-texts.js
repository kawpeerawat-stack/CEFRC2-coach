// บทฟัง 2 บทและบทอ่าน 2 บทของหน่วยที่ 1 (v30, เขียนขึ้นใหม่ทั้งหมด ระดับประมาณ B2) — มีโครงของหน่วยมากกว่าบททั่วไป
// [[คำ]] = คำเชื่อมของโครงประจำหน่วย ใช้ไฮไลต์หลังส่งคำตอบ และใช้เป็นช่องว่างในข้อฝึกเติมคำ ([[who|that]] = ตอบ that ก็ได้)
// retell = คำถามนำให้เล่ากลับ 3 ประโยค
import { shuffleQuestions } from '../vocab-engine.js';

const TFNG = ['True', 'False', 'Not Given'];
const MARK = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g;
/** ตัดเครื่องหมาย [[…]] ออก เหลือข้อความปกติ */
export const unmark = (s) => s.replace(MARK, '$1');
/** ข้อความ → ชิ้น [{ t }|{ t, gap:true, ok:[คำที่ตอบได้] }] */
export function markPieces(s) {
  const out = []; let at = 0;
  for (const m of s.matchAll(MARK)) { if (m.index > at) out.push({ t: s.slice(at, m.index) }); out.push({ t: m[1], gap: true, ok: [m[1], ...(m[2] ? m[2].split('|') : [])] }); at = m.index + m[0].length; }
  if (at < s.length) out.push({ t: s.slice(at) });
  return out;
}
const listen = (x) => shuffleQuestions({ ...x, raw: x.lines.map((l) => l.text), lines: x.lines.map((l) => ({ ...l, text: unmark(l.text) })) });
const read = (x) => shuffleQuestions({ ...x, raw: x.passage, passage: x.passage.map(unmark) });

export const U1_LISTEN = [
  { id: 'u1-l1', level: 'B2', topic: 'education', title: 'Podcast: teaching in a small town', minutes: 7,
    situation: 'พอดแคสต์สัมภาษณ์ครูในเมืองเล็ก',
    speakers: { H: { name: 'Host', accent: 'en-GB' }, E: { name: 'Elena', accent: 'en-US' } },
    lines: [
      { sp: 'H', text: 'Welcome back to Classroom Voices. Today I\'m talking to Elena, [[who]] teaches science in a small town in the north of Portugal. Elena, what is your school like?' },
      { sp: 'E', text: 'It\'s a secondary school with about six hundred students, [[which]] is small enough for us to know almost everyone by name. I teach students [[who|that]] are fourteen and fifteen, so they\'re full of energy.' },
      { sp: 'H', text: 'And the town itself?' },
      { sp: 'E', text: 'It\'s a quiet place [[where]] people still stop to talk in the street. There\'s a river near my house [[where]] I go running before school. In summer we have a music festival, [[which]] brings thousands of visitors, but for the rest of the year it\'s very calm.' },
      { sp: 'H', text: 'What do you enjoy most about teaching there?' },
      { sp: 'E', text: '[[What]] I enjoy most is seeing shy students become confident. Last year I had a boy [[who|that]] never spoke in class. In June he presented his project in front of two hundred people, [[which]] made all of us very proud.' },
      { sp: 'H', text: 'Is there anything you find difficult?' },
      { sp: 'E', text: 'The hardest part is [[that]] we only have one laboratory, so I have to book it weeks in advance. [[What]] worries me more is [[that]] some families can\'t afford the school trips. The good thing is [[that]] the parents\' association helps, so nobody is left out.' },
      { sp: 'H', text: 'Would you ever move to a bigger city?' },
      { sp: 'E', text: 'People ask me that a lot! A city has more jobs and more things to do. But I want to work in a place [[where]] I can see the difference I make, and that\'s easier here.' },
    ],
    questions: [
      { id: 'q1', tag: 'detail', stem: 'How many students are there at Elena\'s school?', options: ['About two hundred', 'About four hundred', 'About six hundred', 'About a thousand'], answer: 2, explanation: '"a secondary school with about six hundred students"' },
      { id: 'q2', tag: 'detail', stem: 'When do a lot of visitors come to the town?', options: ['During the summer festival', 'At the start of the school year', 'Every weekend', 'In the winter months'], answer: 0, explanation: '"In summer we have a music festival, which brings thousands of visitors"' },
      { id: 'q3', tag: 'inference', stem: 'Why was everyone proud of the boy?', options: ['He won a prize for science.', 'He spoke to a large audience.', 'He got the best marks in June.', 'He helped to run the festival.'], answer: 1, explanation: 'เด็กที่ไม่เคยพูดในห้อง นำเสนองานต่อหน้าคน 200 คน' },
      { id: 'q4', tag: 'detail', stem: 'Why does Elena book the laboratory so early?', options: ['It is far from her classroom.', 'It is closed in the summer.', 'Other towns use it as well.', 'The school has only one.'], answer: 3, explanation: '"we only have one laboratory, so I have to book it weeks in advance"' },
      { id: 'q5', tag: 'inference', stem: 'Why does Elena stay in the small town?', options: ['Jobs in bigger cities are hard to find.', 'Her work makes a clear difference there.', 'Her family has a house near the river.', 'The school there pays her more.'], answer: 1, explanation: '"a place where I can see the difference I make"' },
    ],
    retell: ['Where does Elena work, and what is it like?', 'What does she enjoy most about her job?', 'What is the hardest part of her job?'],
    vocab: [
      { w: 'full of energy', pos: 'phr', lv: 'B1', th: 'มีพลังเต็มที่' }, { w: 'calm', pos: 'adj', lv: 'B1', th: 'สงบ' }, { w: 'confident', pos: 'adj', lv: 'B1', th: 'มั่นใจ' }, { w: 'presented', head: 'present', pos: 'v', lv: 'B2', th: 'นำเสนอ' },
      { w: 'in advance', pos: 'phr', lv: 'B2', th: 'ล่วงหน้า' }, { w: 'can\'t afford', head: 'afford', pos: 'v', lv: 'B1', th: 'ไม่มีเงินพอจ่าย' }, { w: 'left out', head: 'leave out', pos: 'phr v', lv: 'B2', th: 'ถูกทิ้งไว้ ไม่ได้ร่วม' }, { w: 'the difference I make', head: 'make a difference', pos: 'phr', lv: 'B2', th: 'ผลที่ฉันสร้างได้' },
    ] },

  { id: 'u1-l2', level: 'B2', topic: 'work', title: 'A tour for a new colleague', minutes: 7,
    situation: 'เจ้าหน้าที่พาครูใหม่เดินดูโรงเรียน',
    speakers: { S: { name: 'Sam', accent: 'en-GB' }, P: { name: 'Priya', accent: 'en-US' } },
    lines: [
      { sp: 'S', text: 'Come in, come in! You must be Priya. I\'m Sam, and I\'m the person [[who|that]] looks after new staff. Shall we start with a quick tour?' },
      { sp: 'P', text: 'That would be lovely. It\'s much bigger than I expected.' },
      { sp: 'S', text: 'It looks big, but you\'ll soon find your way around. This is the staffroom, [[where]] most of us have lunch. The machine in the corner makes terrible coffee, [[which]] is why everyone brings their own.' },
      { sp: 'P', text: 'Good to know! And who are the people in the photo?' },
      { sp: 'S', text: 'Those are the students [[who|that]] won the national debating competition last year. We\'re very proud of them. Now, through here is the library. It\'s the only place [[where]] you can get a strong internet signal, so it fills up at lunchtime.' },
      { sp: 'P', text: 'What are the students like?' },
      { sp: 'S', text: '[[What]] I like about them is how honest they are. If your lesson is boring, they\'ll tell you! The problem is [[that]] some of them work in the evenings, so they\'re often tired in the first lesson.' },
      { sp: 'P', text: 'I see. Is there anything I should prepare for?' },
      { sp: 'S', text: '[[What]] surprises most new teachers is how much paperwork there is. You\'ll have to write a short report on every student twice a term, [[which]] takes longer than you\'d think. The good thing is [[that]] you\'ll share a room with Mrs Lane, [[who]] has been here for twenty years, so you can always ask her.' },
      { sp: 'P', text: 'That\'s a relief. One more question: where do people go after work?' },
      { sp: 'S', text: 'There\'s a small park behind the school [[where]] some of us play badminton on Thursdays. You\'re welcome to join us.' },
    ],
    questions: [
      { id: 'q1', tag: 'detail', stem: 'What does Sam do at the school?', options: ['Manages the school library', 'Helps new members of staff', 'Trains the debating team', 'Repairs the coffee machine'], answer: 1, explanation: '"I\'m the person who looks after new staff"' },
      { id: 'q2', tag: 'inference', stem: 'Why do people bring their own coffee?', options: ['The machine makes bad coffee.', 'The staffroom is often closed.', 'The café is a long way away.', 'The machine costs too much.'], answer: 0, explanation: '"makes terrible coffee, which is why everyone brings their own"' },
      { id: 'q3', tag: 'detail', stem: 'Why is the library busy at lunchtime?', options: ['It is right next to the staffroom.', 'It is the quietest room.', 'It has the best internet signal.', 'It is where students eat.'], answer: 2, explanation: '"the only place where you can get a strong internet signal"' },
      { id: 'q4', tag: 'detail', stem: 'Why are some students tired in the first lesson?', options: ['They live a long way from school.', 'They practise debating at night.', 'They play badminton too early.', 'They have jobs in the evenings.'], answer: 3, explanation: '"some of them work in the evenings"' },
      { id: 'q5', tag: 'detail', stem: 'What takes more time than new teachers expect?', options: ['Writing reports on students', 'Finding the right classroom', 'Sharing a room with others', 'Joining the sports group'], answer: 0, explanation: '"write a short report … which takes longer than you\'d think"' },
    ],
    retell: ['Who is Sam, and what does Sam do?', 'What does Sam like about the students?', 'What surprises new teachers?'],
    vocab: [
      { w: 'looks after', head: 'look after', pos: 'phr v', lv: 'B1', th: 'ดูแล' }, { w: 'staff', pos: 'n', lv: 'B1', th: 'บุคลากร (ไม่เติม -s)' }, { w: 'find your way around', pos: 'phr', lv: 'B2', th: 'รู้ทาง ไม่หลง' }, { w: 'debating', pos: 'n', lv: 'B2', th: 'การโต้วาที' },
      { w: 'signal', pos: 'n', lv: 'B2', th: 'สัญญาณ' }, { w: 'fills up', head: 'fill up', pos: 'phr v', lv: 'B2', th: 'คนเต็ม' }, { w: 'paperwork', pos: 'n', lv: 'B2', th: 'งานเอกสาร (นับไม่ได้)' }, { w: 'relief', pos: 'n', lv: 'B2', th: 'ความโล่งใจ' },
    ] },
].map(listen);

export const U1_READ = [
  { id: 'u1-r1', level: 'B2', topic: 'urban', title: 'The town that chose to stay small', minutes: 10,
    passage: [
      'Twenty years ago, Eldham was a place [[where]] young people left as soon as they finished school. The factory had closed, the last bookshop was for sale, and the railway station, [[which]] had once been the busiest in the valley, stood empty. Today the station is a café [[where]] teachers mark homework, tourists plan their walks and the town council holds its weekly meetings.',
      'The person behind the change is Ruth Bell, [[who]] taught geography at the local school for thirty years. When she retired, she asked her former pupils one question: what would bring you back? The answers surprised her. [[What]] most of them missed was not the shops or the jobs. It was how well people knew each other. "The problem is [[that]] you can\'t advertise that," she says, "so we decided to show it instead."',
      'Her group started with a walking festival, [[which]] now attracts about two thousand visitors every May. Guests stay with families [[who|that]] live in the town rather than in hotels, [[which]] means that most of the money goes directly to local people. Teenagers [[who|that]] grew up in Eldham work as guides, and many of them practise a foreign language outside the classroom for the first time.',
      'Success has brought its own difficulties. House prices have risen, so some young families can no longer afford to live in the centre. [[What]] worries Ruth is [[that]] the town could become a place [[where]] visitors feel more at home than residents do. For this reason, the council has limited the number of holiday homes, a decision that not everyone supports.',
      'Mark Lowe, [[who]] owns the café in the old station, would like to see more visitors, not fewer. "The only downside of this town is [[that]] it goes to sleep in November," he says. Ruth disagrees. A quiet winter, she argues, is the reason the rest of the year works. "[[What]] we need is not a bigger town," she says, "but a town [[where]] people want to stay."',
    ],
    questions: [
      { id: 'q1', tag: 'main', stem: 'What is the text mainly about?', options: ['A town that changed without growing', 'A teacher who became a politician', 'A factory that opened again', 'A festival that lost most of its visitors'], answer: 0, explanation: 'เมืองดึงคนกลับและดึงนักท่องเที่ยวได้ แต่เลือกที่จะไม่โต' },
      { id: 'q2', tag: 'detail', stem: 'What did Ruth\'s former pupils miss most?', options: ['The shops in the centre', 'The jobs at the factory', 'How well people knew each other', 'How cheap the houses in town were'], answer: 2, explanation: 'ย่อหน้า 2: "It was how well people knew each other"' },
      { id: 'q3', tag: 'detail', stem: 'What is one result of guests staying with families?', options: ['The hotels have had to close.', 'Most of the money stays local.', 'Visitors stay for much longer.', 'Families have bought bigger houses.'], answer: 1, explanation: 'ย่อหน้า 3: "most of the money goes directly to local people"' },
      { id: 'q4', tag: 'detail', stem: 'Why can some young families no longer live in the centre?', options: ['There is no school nearby.', 'The council has moved them.', 'The festival is too noisy.', 'Houses cost too much.'], answer: 3, explanation: 'ย่อหน้า 4: "House prices have risen"' },
      { id: 'q5', tag: 'tfng', stem: 'Everyone in Eldham agrees with the limit on holiday homes.', options: TFNG, answer: 1, explanation: 'ย่อหน้า 4: "a decision that not everyone supports"' },
      { id: 'q6', tag: 'inference', stem: 'How is Mark\'s opinion different from Ruth\'s?', options: ['He wants visitors in winter too.', 'He wants the festival to end.', 'He thinks the café is too small.', 'He plans to leave the town soon.'], answer: 0, explanation: 'Mark อยากให้มีคนมาเดือนพฤศจิกายนด้วย แต่ Ruth เห็นว่าฤดูหนาวที่เงียบเป็นเรื่องดี' },
    ],
    retell: ['What was Eldham like twenty years ago?', 'Who changed the town, and what did she do?', 'What is the problem now?'],
    vocab: [
      { w: 'council', pos: 'n', lv: 'B2', th: 'สภาเมือง' }, { w: 'retired', head: 'retire', pos: 'v', lv: 'B1', th: 'เกษียณ' }, { w: 'advertise', pos: 'v', lv: 'B1', th: 'โฆษณา' }, { w: 'attracts', head: 'attract', pos: 'v', lv: 'B2', th: 'ดึงดูด' },
      { w: 'rather than', pos: 'phr', lv: 'B2', th: 'แทนที่จะ' }, { w: 'afford', pos: 'v', lv: 'B1', th: 'มีเงินพอ' }, { w: 'residents', head: 'resident', pos: 'n', lv: 'B2', th: 'ผู้อยู่อาศัย' }, { w: 'limited', head: 'limit', pos: 'v', lv: 'B2', th: 'จำกัด' }, { w: 'downside', pos: 'n', lv: 'C1', th: 'ข้อเสีย' },
    ] },

  { id: 'u1-r2', level: 'B2', topic: 'education', title: 'Letters to my first-year self', minutes: 10,
    passage: [
      'Every June, a teacher-training college in Ireland asks experienced teachers to write a short letter to the person they were in their first year. The letters are read aloud to students [[who|that]] are about to start their first job. [[What]] makes them worth reading is [[that]] nobody pretends teaching is easy.',
      'One theme appears again and again: time. "I was the kind of teacher [[who|that]] stayed until seven every evening," writes Aoife, [[who]] now leads a large English department. "[[What]] I didn\'t understand was [[that]] tired teachers give tired lessons." She began to plan with two colleagues, [[which]] cut her preparation time in half. It also gave her a place [[where]] she could admit that something had gone wrong.',
      'Several writers mention the students [[who|that]] never cause trouble. Because noisy children demand attention, quiet ones can spend a whole term without a real conversation. Daniel, [[who]] teaches maths, keeps a list on his desk and speaks to three quiet students every day. "The good thing is [[that]] it only takes five minutes, so I have no excuse," he says.',
      'Others write about mistakes. Marta once wrote the wrong formula on the board and tried to hide it. Her students noticed, [[which]] was far more embarrassing than the mistake itself. Now she thanks anyone [[who|that]] finds an error. [[What]] she wants is a classroom [[where]] being wrong is a normal part of learning.',
      'Not every letter is cheerful. The hardest part, according to one writer, is [[that]] the results of good teaching are often invisible, so it is easy to believe you are failing. She keeps the notes that students leave on her desk in a box, and on bad days she opens it. Last winter she found a card from a student [[who|that]] had become a teacher himself. It was only one sentence long: "You were the reason I stayed in school."',
    ],
    questions: [
      { id: 'q1', tag: 'detail', stem: 'Who are the letters read to?', options: ['Students who will soon be teachers', 'Teachers who are just about to retire', 'Parents of children in first year', 'Writers who visit the college'], answer: 0, explanation: 'ย่อหน้า 1: "students who are about to start their first job"' },
      { id: 'q2', tag: 'detail', stem: 'What helped Aoife to save time?', options: ['Giving students shorter lessons', 'Staying at school until seven', 'Planning with other teachers', 'Moving to a new department'], answer: 2, explanation: 'ย่อหน้า 2: วางแผนกับเพื่อนครู 2 คน เวลาเตรียมลดลงครึ่งหนึ่ง' },
      { id: 'q3', tag: 'detail', stem: 'Why does Daniel keep a list on his desk?', options: ['To remember who is noisy', 'To talk to quiet students', 'To plan his maths lessons', 'To check who is absent'], answer: 1, explanation: 'ย่อหน้า 3: "speaks to three quiet students every day"' },
      { id: 'q4', tag: 'inference', stem: 'What did Marta learn from her mistake?', options: ['Students rarely notice small errors.', 'Some topics are too hard to teach.', 'Teachers should not use the board.', 'Hiding a mistake makes things worse.'], answer: 3, explanation: 'ย่อหน้า 4: การปิดบังน่าอายกว่าตัวข้อผิดเอง' },
      { id: 'q5', tag: 'vocab', stem: 'In the last paragraph, "invisible" means that the results of good teaching are', options: ['hard to see', 'quick to appear', 'easy to measure', 'hard to repeat'], answer: 0, explanation: 'ผลของการสอนที่ดีมักมองไม่เห็น จึงคิดว่าตัวเองล้มเหลว' },
      { id: 'q6', tag: 'tfng', stem: 'The student who sent the card now works as a doctor.', options: TFNG, answer: 1, explanation: 'ย่อหน้าสุดท้าย: "a student who had become a teacher himself"' },
    ],
    retell: ['Who writes the letters, and who listens to them?', 'What did one of the teachers learn?', 'What is the hardest part, according to one writer?'],
    vocab: [
      { w: 'experienced', pos: 'adj', lv: 'B1', th: 'มีประสบการณ์' }, { w: 'read aloud', pos: 'phr', lv: 'B2', th: 'อ่านออกเสียง' }, { w: 'pretends', head: 'pretend', pos: 'v', lv: 'B1', th: 'แสร้งทำ' }, { w: 'admit', pos: 'v', lv: 'B2', th: 'ยอมรับ' },
      { w: 'demand', pos: 'v', lv: 'B2', th: 'เรียกร้อง' }, { w: 'excuse', pos: 'n', lv: 'B1', th: 'ข้ออ้าง' }, { w: 'embarrassing', pos: 'adj', lv: 'B1', th: 'น่าอาย' }, { w: 'according to', pos: 'phr', lv: 'B1', th: 'ตามที่ … บอก' }, { w: 'invisible', pos: 'adj', lv: 'B2', th: 'มองไม่เห็น' },
    ] },
].map(read);
