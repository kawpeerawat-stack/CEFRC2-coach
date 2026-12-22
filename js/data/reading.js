// คลังบทอ่าน (เขียนขึ้นใหม่) — เฉลยเก็บในเครื่อง ไม่ต้องใช้ AI ตรวจ
// tag: detail | inference | purpose | tone | vocab | main | tfng | reference
// phrases: วลีเด่นของบทอ่าน ให้กดส่งเข้า "คลัง" ได้หลังทำแบบฝึก
// ข้อ tfng ตัวเลือกคือ True / False / Not Given เสมอ
import { READING_MORE_A } from './reading2.js';
import { READING_MORE_B } from './reading3.js';
import { BASE_EXTRA } from './vocab-base.js';
import { withExtra, sortByLevel, shuffleQuestions } from '../vocab-engine.js';
const TFNG = ['True', 'False', 'Not Given'];
const BASE_ITEMS = [
  // ───────── B1 ─────────
  { id: 'r-b1-01', level: 'B1', title: 'A garden at school', minutes: 10,
    phrases: [
      { chunk: 'look after', cue: 'ดูแล', example: 'About forty students look after the garden in turns.' },
      { chunk: 'in turns', cue: 'ผลัดกัน สลับกัน', example: 'The students water the plants in turns.' },
      { chunk: 'offer to help', cue: 'เสนอตัวช่วย', example: 'Mrs Chai offered to help the students.' },
    ],
    passage: [
      'Last year, our school started a vegetable garden behind the science building. At first, only a few students were interested. The soil was hard, and nobody was sure what to plant. Then Mrs Chai, a retired farmer who lives near the school, offered to help. She showed us how to prepare the soil and which vegetables grow well in the rainy season.',
      'Now about forty students look after the garden in turns. Every Friday, they water the plants, pull out weeds and write down how tall the plants have grown. The cooks in the canteen use some of the vegetables in the lunch menu, and the rest are sold at a small stall. The money pays for new tools and seeds.',
      'The garden has changed more than the school lunch menu. Students who rarely spoke in class now explain to visitors how the plants grow. Some teachers use the garden for lessons: maths classes measure the beds, and English classes write reports about the harvest. Next year, the school hopes to build a small shelter so that lessons can continue when it rains.',
    ],
    questions: [
      { id: 'q1', tag: 'main', stem: 'What is the passage mainly about?', options: ['How a school garden started and changed school life', 'How a retired farmer taught students to farm the land', 'Which vegetables grow best during the rainy season', 'Why the canteen changed its lunch menu last year'], answer: 0, explanation: 'ทั้งสามย่อหน้าเล่าที่มา วิธีดูแล และสิ่งที่สวนเปลี่ยนแปลงในโรงเรียน' },
      { id: 'q2', tag: 'detail', stem: 'Who helped the school at the beginning?', options: ['A science teacher', 'A cook from the canteen', 'A retired farmer', 'A group of parents'], answer: 2, explanation: 'ย่อหน้าแรก: Mrs Chai, a retired farmer ... offered to help' },
      { id: 'q3', tag: 'tfng', stem: 'The students sell all the vegetables they grow.', options: TFNG, answer: 1, explanation: 'ผักบางส่วนใช้ทำอาหารกลางวันในโรงอาหาร ส่วนที่เหลือจึงขาย — ไม่ได้ขายทั้งหมด' },
      { id: 'q4', tag: 'tfng', stem: 'The school wants to build a shelter next year.', options: TFNG, answer: 0, explanation: 'ประโยคสุดท้าย: the school hopes to build a small shelter' },
      { id: 'q5', tag: 'tfng', stem: 'The garden makes a profit every month.', options: TFNG, answer: 2, explanation: 'บทอ่านบอกว่าเงินที่ได้ใช้ซื้อเครื่องมือและเมล็ดพันธุ์ แต่ไม่ได้พูดถึงกำไรรายเดือน' },
      { id: 'q6', tag: 'inference', stem: 'What does the writer suggest about the students who "rarely spoke in class"?', options: ['They now feel more confident.', 'They dislike gardening.', 'They have left the school.', 'They fail maths.'], answer: 0, explanation: 'ตอนนี้พวกเขาอธิบายให้ผู้มาเยี่ยมฟังได้ แสดงว่ามั่นใจขึ้น' },
    ] },

  { id: 'r-b1-02', level: 'B1', title: 'Why teenagers need more sleep', minutes: 10,
    phrases: [
      { chunk: 'find it hard to', cue: 'รู้สึกว่ายากที่จะ…', example: 'Many teenagers find it hard to wake up in the morning.' },
      { chunk: 'concentrate on', cue: 'มีสมาธิกับ', example: 'Tired students find it harder to concentrate on their work.' },
      { chunk: 'keep someone awake', cue: 'ทำให้ใครนอนไม่หลับ', example: 'Phones and homework keep many teenagers awake.' },
    ],
    passage: [
      'Many teenagers go to bed late and find it hard to wake up in the morning. Parents often say this is laziness, but scientists have a different explanation. During the teenage years, the body clock changes. Young people begin to feel sleepy later in the evening, and their bodies want to sleep later in the morning.',
      'Most teenagers need about eight to ten hours of sleep each night. Many get much less, because homework, part-time jobs and phones keep them awake. The blue light from a screen can also make it harder to fall asleep.',
      'Lack of sleep affects more than mood. Tired students find it harder to concentrate and often forget what they have just studied. Some schools in other countries have tried starting lessons later in the morning, and a number of them report that students are more alert and miss fewer days of school.',
      'Experts give simple advice. Switch off screens an hour before bed, keep the bedroom dark and quiet, and try to go to bed at the same time every night, even at the weekend.',
    ],
    questions: [
      { id: 'q1', tag: 'main', stem: 'What is the main idea of the passage?', options: ['Teenagers sleep late mainly because they are lazy.', 'Teenagers need more sleep than many of them get.', 'Phones are the main reason teenagers feel tired.', 'Schools should start lessons earlier in the day.'], answer: 1, explanation: 'บทอ่านอธิบายว่านาฬิกาชีวิตเปลี่ยนไปและวัยรุ่นต้องการนอนมาก แต่มักได้นอนไม่พอ' },
      { id: 'q2', tag: 'detail', stem: 'According to the passage, why do teenagers feel sleepy later in the evening?', options: ['They drink too much coffee.', 'Their body clock changes.', 'They study too hard.', 'They go to school late.'], answer: 1, explanation: 'ย่อหน้าแรก: during the teenage years, the body clock changes' },
      { id: 'q3', tag: 'tfng', stem: 'Most teenagers need about six hours of sleep a night.', options: TFNG, answer: 1, explanation: 'บทอ่านบอกว่าประมาณ 8–10 ชั่วโมง' },
      { id: 'q4', tag: 'tfng', stem: 'Some schools have started lessons later in the morning.', options: TFNG, answer: 0, explanation: 'ย่อหน้า 3: some schools ... have tried starting lessons later' },
      { id: 'q5', tag: 'tfng', stem: 'Teenagers who sleep more get higher exam marks.', options: TFNG, answer: 2, explanation: 'บทอ่านพูดถึงสมาธิและการขาดเรียน แต่ไม่ได้พูดถึงคะแนนสอบ' },
      { id: 'q6', tag: 'vocab', stem: 'The word "alert" in paragraph 3 is closest in meaning to', options: ['angry and ready to argue', 'awake and ready to think', 'hungry after a long day', 'quiet and unwilling to talk'], answer: 1, explanation: 'alert = ตื่นตัว พร้อมคิดและตอบสนอง' },
    ] },

  { id: 'r-b1-03', level: 'B1', title: 'Learning to ride a bicycle at forty', minutes: 10,
    phrases: [
      { chunk: 'feel embarrassed that', cue: 'รู้สึกอายที่…', example: 'I felt a little embarrassed that I could not follow her.' },
      { chunk: 'a useful tip', cue: 'เคล็ดลับที่เป็นประโยชน์', example: 'A jogger gave me one useful tip.' },
      { chunk: 'feel like a beginner again', cue: 'รู้สึกเหมือนเป็นมือใหม่อีกครั้ง', example: 'You already know a lot, but you feel like a beginner again.' },
    ],
    passage: [
      'I learned to ride a bicycle when I was forty years old. As a child, I lived in a busy city where nobody had a bike, and later I was always too busy. Then my daughter started cycling to school, and I felt a little embarrassed that I could not follow her.',
      'My first lesson was in an empty car park early on a Sunday morning. I fell three times in ten minutes. A young man who was jogging past stopped and gave me one useful tip: look where you want to go, not at the ground. It sounds simple, but it worked. After an hour I could ride in a straight line, and after a week I could turn corners.',
      'Learning something new as an adult is strange. You already know a lot about life, but you feel like a beginner again. It made me more patient with my students, who often feel the same when they start learning English. Now my daughter and I ride together every Saturday. She says I am still slow, and she is right.',
    ],
    questions: [
      { id: 'q1', tag: 'detail', stem: 'Why did the writer decide to learn to cycle?', options: ['Her doctor told her to get more exercise.', 'She felt she should be able to follow her daughter.', 'Her new job required her to cycle to work.', 'She had always wanted to cycle around her busy city.'], answer: 1, explanation: 'ย่อหน้าแรก: my daughter started cycling to school ... I could not follow her' },
      { id: 'q2', tag: 'tfng', stem: 'The writer had her first lesson on a busy road.', options: TFNG, answer: 1, explanation: 'บทเรียนแรกอยู่ที่ลานจอดรถที่ว่างเปล่า (an empty car park)' },
      { id: 'q3', tag: 'tfng', stem: 'A stranger gave the writer some advice.', options: TFNG, answer: 0, explanation: 'ชายหนุ่มที่วิ่งผ่านมาให้เคล็ดลับหนึ่งข้อ' },
      { id: 'q4', tag: 'tfng', stem: 'The writer now rides faster than her daughter.', options: TFNG, answer: 1, explanation: 'ลูกสาวบอกว่าผู้เขียนยังช้าอยู่ และผู้เขียนยอมรับว่าจริง' },
      { id: 'q5', tag: 'inference', stem: 'What did the experience teach the writer?', options: ['That adults learn faster than children do', 'To understand how her students feel', 'That cycling is safer in empty car parks', 'To ask strangers for advice more often'], answer: 1, explanation: 'It made me more patient with my students, who often feel the same' },
      { id: 'q6', tag: 'tone', stem: 'How does the writer feel about learning to cycle as an adult?', options: ['Embarrassed and keen to give up', 'Positive and a little amused', 'Proud and sure she is now fast', 'Nervous and afraid of falling again'], answer: 1, explanation: 'น้ำเสียงเป็นกันเอง ขำตัวเองเล็กน้อย (ล้ม 3 ครั้ง, ยังช้าอยู่) แต่ภูมิใจและเรียนรู้ได้' },
    ] },

  // ───────── B2 ─────────
  { id: 'r-b2-01', level: 'B2', title: 'Homework: how much is enough?', minutes: 10,
    phrases: [
      { chunk: 'far weaker than most people assume', cue: 'อ่อนกว่าที่คนส่วนใหญ่คิดมาก', example: 'The evidence that more homework produces better results is far weaker than most people assume.' },
      { chunk: 'tick something off', cue: 'ทำเครื่องหมายว่าเสร็จ (โดยไม่ได้ใส่ใจจริง)', example: 'A long project that is simply ticked off does less good.' },
      { chunk: 'it is reasonable to ask whether', cue: 'ถามได้อย่างสมเหตุสมผลว่า…', example: 'It is reasonable to ask whether it should be set at all.' },
    ],
    passage: [
      'For decades, homework has been treated as proof that a school takes learning seriously. Parents expect it, teachers assign it, and students complain about it. Yet the evidence that more homework produces better results is far weaker than most people assume.',
      'Studies that compare students within the same school generally find a modest benefit for older learners, particularly when tasks ask them to practise something they have just been taught. For younger children, however, the link between time spent on homework and achievement almost disappears. What seems to matter is not the number of hours but the quality of the task and the feedback that follows it. A short exercise that a teacher actually reads and responds to appears to do more good than a long project that is simply ticked off.',
      'There is also a question of fairness. Homework assumes a quiet place to work, an adult who can help, and a reliable internet connection. Students who lack these things do not just find homework harder; they may conclude that school is not designed for people like them.',
      'None of this means homework should be abolished. It does suggest that schools should be able to explain what each task is for. If a teacher cannot say what students will learn from an assignment, it is reasonable to ask whether it should be set at all.',
    ],
    questions: [
      { id: 'q1', tag: 'purpose', stem: 'What is the main point of the first paragraph?', options: ['Students complain about homework more than ever.', 'A popular belief about homework lacks evidence.', 'Parents expect schools to set more homework.', 'Schools should take homework more seriously.'], answer: 1, explanation: 'ประโยคสุดท้ายของย่อหน้าบอกว่าหลักฐาน "far weaker than most people assume"' },
      { id: 'q2', tag: 'detail', stem: 'According to the second paragraph, homework is most likely to help when it', options: ['takes many hours to complete at home.', 'is set regularly for children of every age.', 'practises recent lessons and gets feedback.', 'takes the form of a long research project.'], answer: 2, explanation: 'ผู้เขียนเน้น "quality of the task and the feedback that follows it"' },
      { id: 'q3', tag: 'vocab', stem: 'A project that is "simply ticked off" is one that the teacher', options: ['is angry about and returns to the student.', 'notes as finished without really reading.', 'marks very strictly against a clear list.', 'returns late, after the term has ended.'], answer: 1, explanation: 'tick off = ทำเครื่องหมายว่าเสร็จแล้ว โดยไม่ได้อ่านหรือให้ feedback จริง' },
      { id: 'q4', tag: 'purpose', stem: 'Why does the writer mention an internet connection?', options: ['To show that technology improves homework.', 'To show that homework can disadvantage some students.', 'To argue that schools should provide laptops.', 'To suggest students waste time online.'], answer: 1, explanation: 'เป็นตัวอย่างประกอบประเด็น "a question of fairness"' },
      { id: 'q5', tag: 'tone', stem: 'Which statement best reflects the writer\'s overall position?', options: ['Homework should be abolished in all schools.', 'More homework reliably leads to better exam results.', 'Homework is acceptable when its purpose is clear.', 'Teachers set homework mainly to satisfy parents.'], answer: 2, explanation: 'ย่อหน้าสุดท้าย: ไม่ควรยกเลิก แต่โรงเรียนต้องอธิบายได้ว่าแต่ละงานมีไว้เพื่ออะไร' },
    ] },
  { id: 'r-b2-02', level: 'B2', title: 'The quiet return of the paper map', minutes: 13,
    phrases: [
      { chunk: 'carry a hidden cost', cue: 'มีต้นทุนแอบแฝง', example: 'Convenience carries a hidden cost.' },
      { chunk: 'in that respect', cue: 'ในแง่นั้น', example: 'In that respect, the map offers something a blue dot does not.' },
      { chunk: 'the question is not X but Y', cue: 'ประเด็นไม่ใช่ X แต่คือ Y', example: 'What readers want is not efficiency but orientation.' },
      { chunk: 'should not be exaggerated', cue: 'ไม่ควรพูดเกินจริง', example: 'None of this should be exaggerated.' },
    ],
    passage: [
      'Few people under thirty can remember a time when finding a new address meant unfolding a map on the kitchen table. Satellite navigation has made the paper map seem as outdated as the telephone directory. Yet printed maps have refused to disappear, and the reasons are more interesting than simple nostalgia.',
      'Part of the appeal is practical. A phone screen shows only a small part of the world at once, and it asks you to trust a route you did not choose. A paper map does the opposite: it shows the whole region, and it lets you see where you could have gone instead. Walkers and cyclists in particular value this, because a battery that fails in the hills is a more serious matter than a spoiled afternoon in a city.',
      'There is also a psychological dimension. Researchers who study spatial memory suggest that people who follow turn-by-turn instructions tend to remember routes less well than those who plan them for themselves. The device does the thinking, and the traveller merely obeys. This does not mean that navigation apps are harmful, but it does suggest that convenience carries a hidden cost.',
      'None of this should be exaggerated. Most map buyers still use their phones for most journeys, and few would give up real-time traffic updates. What they seem to want from a paper map is not efficiency but orientation: a sense of where they are in relation to everything else. In that respect, the map offers something that a glowing blue dot, however accurate, does not.',
    ],
    questions: [
      { id: 'q1', tag: 'purpose', stem: 'What is the writer\'s main purpose in the passage?', options: ['To persuade readers to stop using navigation apps', 'To explain why paper maps still appeal to people', 'To compare the cost of maps and apps', 'To describe the history of mapmaking'], answer: 1, explanation: 'ผู้เขียนอธิบายเหตุผลที่แผนที่กระดาษยังมีเสน่ห์ ไม่ได้โน้มน้าวให้เลิกใช้แอป' },
      { id: 'q2', tag: 'detail', stem: 'According to paragraph 2, why do walkers and cyclists value paper maps?', options: ['They are cheaper than buying a navigation app.', 'They show the whole area and need no battery.', 'They are more accurate than phones in the hills.', 'They are lighter and easier to carry on a bike.'], answer: 1, explanation: 'แผนที่แสดงทั้งภูมิภาค และแบตเตอรี่หมดกลางภูเขาเป็นเรื่องร้ายแรงกว่า' },
      { id: 'q3', tag: 'inference', stem: 'What does "the device does the thinking" suggest?', options: ['People who follow directions may remember routes less well.', 'Phones now make better decisions about routes than people.', 'Paper maps demand more effort than most travellers want.', 'Researchers believe navigation apps are harmful to users.'], answer: 0, explanation: 'ประโยคก่อนหน้าบอกว่าผู้ใช้จำเส้นทางได้น้อยกว่าเมื่อทำตามคำสั่ง' },
      { id: 'q4', tag: 'tfng', stem: 'The writer believes that paper maps have completely disappeared.', options: TFNG, answer: 1, explanation: 'ย่อหน้าแรก: printed maps have refused to disappear' },
      { id: 'q5', tag: 'tfng', stem: 'Most map buyers have stopped using their phones for navigation.', options: TFNG, answer: 1, explanation: 'ย่อหน้าสุดท้าย: most map buyers still use their phones for most journeys' },
      { id: 'q6', tag: 'tone', stem: 'The writer\'s attitude to navigation apps is', options: ['hostile, warning readers to stop using them', 'balanced, seeing both benefits and costs', 'enthusiastic, praising their convenience', 'indifferent, showing little interest'], answer: 1, explanation: 'ผู้เขียนยอมรับว่าแอปไม่ได้เป็นอันตราย แต่ชี้ต้นทุนแอบแฝงของความสะดวก' },
      { id: 'q7', tag: 'vocab', stem: 'The word "orientation" in the final paragraph is closest in meaning to', options: ['a sense of where you are', 'a short training course', 'the speed of a journey', 'a printed guide to a region'], answer: 0, explanation: 'ในบริบทคือ a sense of where they are in relation to everything else' },
    ] },

  { id: 'r-b2-03', level: 'B2', title: 'Working from home: freedom or isolation?', minutes: 13,
    phrases: [
      { chunk: 'the boundary between X and Y dissolves', cue: 'เส้นแบ่งระหว่าง X กับ Y เลือนหาย', example: 'The boundary between work and home dissolved.' },
      { chunk: 'for their part', cue: 'ส่วนฝั่งของพวกเขา', example: 'Employers, for their part, can recruit from a wider area.' },
      { chunk: 'be overlooked', cue: 'ถูกมองข้าม', example: 'Those who are not seen may be overlooked when promotions are discussed.' },
      { chunk: 'settle on', cue: 'ลงเอยที่ (ทางเลือกหนึ่ง)', example: 'Many organisations have settled on a hybrid arrangement.' },
    ],
    passage: [
      'When millions of employees were sent home to work during the pandemic, many companies expected productivity to fall. In practice, results were mixed. Some workers thrived without the daily commute and the interruptions of an open office; others found that the boundary between work and home dissolved, and that they were never really off duty.',
      'The most commonly cited benefit is flexibility. A parent can collect a child from school; a person with a long commute gains hours that were previously spent on a train. Employers, for their part, can recruit from a wider area and may spend less on office space. Yet flexibility is not equally distributed. A senior manager with a spare room and a fast connection is in a very different position from a junior employee sharing a flat.',
      'The costs are subtler. Casual conversations by the coffee machine, which seem a waste of time, are often where colleagues share problems and ideas. Newcomers lose the chance to learn by watching how experienced people work, and those who are not seen may find themselves overlooked when promotions are discussed.',
      'Many organisations have therefore settled on a hybrid arrangement, with some days at home and some in the office. This is not a perfect solution, since it can leave the office half empty and the schedule hard to coordinate. But it reflects a growing recognition that the question is not where work should happen, but what each kind of work actually needs.',
    ],
    questions: [
      { id: 'q1', tag: 'main', stem: 'Which statement best summarises the passage?', options: ['Working from home is clearly better than the office.', 'Remote work brings real benefits but also hidden costs.', 'Offices will soon disappear as remote work spreads.', 'Managers generally distrust employees who work at home.'], answer: 1, explanation: 'ผู้เขียนชั่งทั้งข้อดี (ความยืดหยุ่น) และต้นทุนที่ซ่อนอยู่ (การสื่อสาร การเรียนรู้ การเลื่อนตำแหน่ง)' },
      { id: 'q2', tag: 'purpose', stem: 'Why does the writer mention a senior manager with a spare room?', options: ['To show that managers work longer hours at home', 'To show that flexibility is not shared equally', 'To criticise employers who reduce office space', 'To explain why junior staff prefer the office'], answer: 1, explanation: 'ประโยคก่อนหน้า: flexibility is not equally distributed — ตัวอย่างนี้ใช้เปรียบเทียบกับพนักงานระดับล่าง' },
      { id: 'q3', tag: 'tfng', stem: 'Casual conversations at work can be useful.', options: TFNG, answer: 0, explanation: 'ย่อหน้า 3: ... are often where colleagues share problems and ideas' },
      { id: 'q4', tag: 'tfng', stem: 'Hybrid working solves all the problems of remote work.', options: TFNG, answer: 1, explanation: 'ผู้เขียนบอกว่า This is not a perfect solution' },
      { id: 'q5', tag: 'inference', stem: 'What does the writer imply about employees who rarely appear in the office?', options: ['They tend to be more productive.', 'They may be passed over for promotion.', 'They are often paid less than others.', 'They usually prefer to work on their own.'], answer: 1, explanation: 'those who are not seen may find themselves overlooked when promotions are discussed' },
      { id: 'q6', tag: 'purpose', stem: 'The final sentence suggests that', options: ['where people work should depend on the work', 'all workers should be free to choose their place', 'offices are no longer necessary for most jobs', 'remote work is likely to be a temporary trend'], answer: 0, explanation: 'the question is not where work should happen, but what each kind of work actually needs' },
    ] },

  { id: 'r-c1-01', level: 'C1', title: 'The feedback paradox', minutes: 12,
    phrases: [
      { chunk: 'command broad agreement', cue: 'ได้รับการยอมรับอย่างกว้างขวาง', example: 'Few ideas in education command such broad agreement.' },
      { chunk: 'give pause to someone', cue: 'ทำให้ใครต้องหยุดคิด', example: 'A tendency that should give pause to anyone who annotates scripts.' },
      { chunk: 'earn its reputation', cue: 'คู่ควรกับชื่อเสียงที่ได้รับ', example: 'Feedback earns its reputation only when the work is actually done.' },
    ],
    passage: [
      'Few ideas in education command such broad agreement as the claim that feedback improves learning. It is therefore unsettling to discover that, in a substantial minority of controlled studies, feedback has left learners no better off, and in some cases worse off, than if they had received none at all.',
      'The explanation lies less in the feedback itself than in what the learner does with it. Comments that direct attention to the task — what was misunderstood, what to try next — tend to be put to use. Comments that direct attention to the self, whether as praise or as criticism, tend to be absorbed as verdicts. A student told that an essay is "excellent" learns little about essays and a good deal about how she is regarded; a student handed a low grade may simply decide the subject is not for him.',
      'Grades compound the problem. When a mark accompanies written comments, many students read the mark and ignore the rest, a tendency that should give pause to anyone who spends Sunday evenings annotating scripts. Withholding the grade until the student has responded to the comments is one remedy, though hardly one that makes a teacher popular.',
      'What emerges is a rather austere conclusion. Feedback is not a gift that the teacher bestows and the learner passively receives. It is closer to a prompt for further work, and it earns its reputation only when that work is actually done.',
    ],
    questions: [
      { id: 'q1', tag: 'inference', stem: 'Why does the writer call the research findings "unsettling"?', options: ['Feedback has rarely been studied in classrooms.', 'They challenge a belief almost everyone shares.', 'Teachers have little time to give proper feedback.', 'Most of the studies were badly designed and small.'], answer: 1, explanation: 'ประโยคแรกบอกว่าแทบทุกคนเห็นพ้องว่า feedback ช่วยการเรียนรู้ ผลวิจัยจึงขัดกับความเชื่อนั้น' },
      { id: 'q2', tag: 'detail', stem: 'The key distinction drawn in the second paragraph is between feedback', options: ['that is written and feedback that is spoken.', 'about the task and feedback about the person.', 'that praises and feedback that criticises.', 'for strong students and feedback for weak ones.'], answer: 1, explanation: '"attention to the task" เทียบกับ "attention to the self" — คำชมและคำตำหนิอยู่ฝั่งเดียวกัน' },
      { id: 'q3', tag: 'inference', stem: 'The example of the "excellent" essay shows that praise', options: ['motivates students to write longer essays.', 'tells her how she is judged, not what to do.', 'is more harmful to learners than criticism.', 'works best when it is given in private.'], answer: 1, explanation: 'นักเรียน "learns little about essays and a good deal about how she is regarded"' },
      { id: 'q4', tag: 'tone', stem: 'The remark about "Sunday evenings annotating scripts" is best described as', options: ['admiring, praising teachers for their dedication.', 'wryly sympathetic, hinting the effort is wasted.', 'angry, blaming teachers for poor feedback.', 'neutral, simply describing a teacher\'s routine.'], answer: 1, explanation: 'ผู้เขียนเห็นใจครู แต่แฝงว่าความพยายามนั้นอาจสูญเปล่าเมื่อนักเรียนดูแต่คะแนน' },
      { id: 'q5', tag: 'inference', stem: '"Hardly one that makes a teacher popular" implies that withholding grades', options: ['is welcomed by students.', 'may work but is resented.', 'is something teachers refuse to do.', 'has been shown to be ineffective.'], answer: 1, explanation: 'ผู้เขียนเสนอเป็น "remedy" แต่ยอมรับว่านักเรียนไม่ชอบ' },
      { id: 'q6', tag: 'purpose', stem: 'Which statement best sums up the writer\'s conclusion?', options: ['Feedback is overrated and should be reduced.', 'Feedback is valuable only when the learner acts on it.', 'Feedback is a gift from teacher to learner.', 'Grades are the most useful form of feedback.'], answer: 1, explanation: 'feedback "earns its reputation only when that work is actually done"' },
    ] },
];

// v15: รวมคลังเดิม (เติม topic/vocab) กับบทอ่านชุดใหม่ เรียงจาก B1 ถึง C2
// v16: สลับลำดับตัวเลือกทุกบท (รวมบทเดิม) เพื่อไม่ให้คำตอบที่ถูกกองอยู่ตำแหน่งเดียว — ประวัติเก็บแค่คะแนน จึงไม่กระทบ
export const READING_ITEMS = sortByLevel([...withExtra(BASE_ITEMS, BASE_EXTRA), ...READING_MORE_A, ...READING_MORE_B].map(shuffleQuestions));
