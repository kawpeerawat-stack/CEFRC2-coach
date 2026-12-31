// บทเรียนการเขียน C1 ทีละบท (v17) — แต่ละบทสอนคำ 6–7 คำในรูปแบบเดียวกัน แล้วฝึกด้วยคำชุดนั้นเท่านั้น
// หลักคิด: รับคำเข้าก่อนแล้วค่อยใช้ · ตัวอย่างกับข้อฝึกเป็นรูปแบบเดียวกันเสมอ · ลดตัวช่วยทีละขั้น (เห็นคลังคำ → ซ่อนคลังคำ → เขียนเอง)
// ข้อฝึก: prompt = ประโยคแบบง่าย · word = คำที่ตั้งใจให้ใช้ · alt = คำอื่นที่ยอมรับ · keep = คำสำคัญที่ต้องคงไว้ (ความหมายเท่าเดิม)
//         avoid = คำ/วลีแบบเดิมที่ควรหายไป · model = ฉบับตัวอย่าง (ต้องผ่านตัวตรวจของแอปเอง — มี unit test)
// บทที่ 5–8 อยู่ใน lessons-write2.js · บทที่ 9–12 อยู่ใน lessons-write3.js (v21)
// คำศัพท์และประโยคทั้งหมดผู้พัฒนาเขียนเอง ระดับคำเป็นค่าประมาณ
import { WRITE_LESSONS_5_8 } from './lessons-write2.js';
import { WRITE_LESSONS_9_12 } from './lessons-write3.js';
import { withTense } from './lessons-tense.js';

const WRITE_LESSONS_1_4 = [
  { id: 'w1', no: 1, move: 'precise-verb', title: 'กริยาแม่น ① เพิ่มขึ้น / ลดลง',
    goal: 'บอกการเปลี่ยนแปลงของจำนวน ราคา เวลา งบประมาณ ด้วยกริยาคำเดียว แทน make … bigger / go up / go down',
    pattern: { formula: 'make + X + bigger / smaller · X goes up / down  →  increase / reduce + X · X rises / declines',
      th: 'มีกรรม (ทำให้สิ่งหนึ่งเปลี่ยน): increase, reduce, cut, expand · ไม่มีกรรม (สิ่งนั้นเปลี่ยนเอง): rise, decline · increase และ double ใช้ได้ทั้งสองแบบ' },
    words: [
      { c1: 'increase', plain: 'make … bigger / more', pos: 'v', lv: 'B1', th: 'เพิ่ม ทำให้มากขึ้น', partners: ['increase pressure', 'increase the number of'], example: 'The new timetable has increased teachers\' workload.' },
      { c1: 'reduce', plain: 'make … smaller / less', pos: 'v', lv: 'B1', th: 'ลด ทำให้น้อยลง', partners: ['reduce stress', 'reduce costs'], example: 'Shorter lessons may reduce students\' stress.' },
      { c1: 'rise', plain: 'go up (by itself)', pos: 'v', lv: 'B1', th: 'สูงขึ้น เพิ่มขึ้น (เกิดขึ้นเอง)', partners: ['prices rise', 'rise sharply'], example: 'The cost of school trips has risen this year.' },
      { c1: 'decline', plain: 'go down / become fewer', pos: 'v', lv: 'B2', th: 'ลดลง (เกิดขึ้นเอง)', partners: ['decline steadily', 'numbers decline'], example: 'The number of students in rural schools has declined.' },
      { c1: 'double', plain: 'become two times bigger', pos: 'v', lv: 'B2', th: 'เพิ่มเป็นสองเท่า', partners: ['double in size'], example: 'The number of online lessons doubled last year.' },
      { c1: 'expand', plain: 'make … bigger (size or range)', pos: 'v', lv: 'B2', th: 'ขยาย', partners: ['expand a programme', 'expand access to'], example: 'The school plans to expand its English programme.' },
      { c1: 'cut', plain: 'make … less (money, time)', pos: 'v', lv: 'B1', th: 'ตัด ลด (งบ เวลา)', partners: ['cut costs', 'cut the budget'], example: 'The government has cut funding for school libraries.' },
    ],
    models: [
      { plain: 'The new rule made students\' stress much bigger.', c1: 'The new rule greatly increased students\' stress.' },
      { plain: 'The number of teachers in our area went down.', c1: 'The number of teachers in our area has declined.' },
      { plain: 'The school made the budget for books smaller.', c1: 'The school cut the budget for books.' },
    ],
    guided: [
      { prompt: 'The new canteen made the number of students who eat at school bigger.', word: 'increase', keep: ['canteen', 'number', 'students', 'school'], avoid: ['bigger'], model: 'The new canteen increased the number of students who eat at school.' },
      { prompt: 'Online homework made the amount of paper we use much smaller.', word: 'reduce', alt: ['cut'], keep: ['homework', 'paper'], avoid: ['smaller'], model: 'Online homework greatly reduced the amount of paper we use.' },
      { prompt: 'The price of school uniforms went up last year.', word: 'rise', alt: ['increase'], keep: ['price', 'uniforms', 'year'], avoid: ['went up'], model: 'The price of school uniforms rose last year.' },
      { prompt: 'The number of students who walk to school has gone down.', word: 'decline', alt: ['fall', 'drop'], keep: ['number', 'students', 'walk', 'school'], avoid: ['gone down'], model: 'The number of students who walk to school has declined.' },
      { prompt: 'The school wants to make its reading programme bigger next year.', word: 'expand', alt: ['extend'], keep: ['school', 'reading', 'programme'], avoid: ['bigger'], model: 'The school wants to expand its reading programme next year.' },
      { prompt: 'The number of English clubs became two times bigger.', word: 'double', keep: ['number', 'english', 'clubs'], avoid: ['two times', 'bigger'], model: 'The number of English clubs doubled.' },
    ],
    hidden: [
      { prompt: 'Smartphones have made the time students spend reading much less.', word: 'reduce', alt: ['cut'], keep: ['smartphones', 'time', 'students', 'reading'], avoid: ['less'], model: 'Smartphones have greatly reduced the time students spend reading.' },
      { prompt: 'The cost of electricity at our school went up sharply this year.', word: 'rise', alt: ['increase'], keep: ['cost', 'electricity', 'school'], avoid: ['went up'], model: 'The cost of electricity at our school rose sharply this year.' },
      { prompt: 'The government made the money for rural schools smaller.', word: 'cut', alt: ['reduce'], keep: ['government', 'rural', 'schools'], avoid: ['smaller'], model: 'The government cut the money for rural schools.' },
      { prompt: 'Extra classes have made students\' workload much bigger.', word: 'increase', keep: ['extra', 'classes', 'students', 'workload'], avoid: ['bigger'], model: 'Extra classes have greatly increased students\' workload.' },
      { prompt: 'The number of students who join the camp became two times bigger.', word: 'double', keep: ['number', 'students', 'camp'], avoid: ['two times', 'bigger'], model: 'The number of students who join the camp has doubled.' },
      { prompt: 'Interest in learning Chinese has gone down at our school.', word: 'decline', alt: ['fall', 'drop'], keep: ['interest', 'chinese', 'school'], avoid: ['gone down'], model: 'Interest in learning Chinese has declined at our school.' },
    ],
    task: { th: 'เล่าการเปลี่ยนแปลง 2–3 อย่างที่โรงเรียนของคุณครูในช่วง 2–3 ปีที่ผ่านมา (เช่น จำนวนนักเรียน งบประมาณ ภาระงาน)', en: 'Describe two or three changes at your school in recent years.', min: 40, max: 60, need: 2 } },

  { id: 'w2', no: 2, move: 'precise-verb', title: 'กริยาแม่น ② ดู / คิด / ตรวจ',
    goal: 'บอกว่า "ดู" หรือ "คิด" แบบไหน ด้วยกริยาคำเดียว แทน look at … carefully / think about / check',
    pattern: { formula: 'look at … carefully / again · think about · check … regularly  →  examine / review / consider / monitor',
      th: 'คำขยาย (carefully, again, every day) บอกใบ้ว่าควรใช้คำไหน: ละเอียด → examine · อีกครั้ง → review · ก่อนตัดสินใจ → consider · สม่ำเสมอ → monitor · ตัดสินว่าดีแค่ไหน → assess / evaluate · ลงรายละเอียดเพื่อเข้าใจ → analyse' },
    words: [
      { c1: 'examine', plain: 'look at … carefully', pos: 'v', lv: 'B2', th: 'ตรวจพิจารณาอย่างละเอียด', partners: ['examine the evidence', 'examine the results'], example: 'The committee examined last year\'s exam results.' },
      { c1: 'review', plain: 'look at … again (to check or change)', pos: 'v', lv: 'B2', th: 'ทบทวน ตรวจทานอีกครั้ง', partners: ['review the policy', 'review your notes'], example: 'We review the school timetable every term.' },
      { c1: 'consider', plain: 'think about (before deciding)', pos: 'v', lv: 'B2', th: 'พิจารณา คิดไตร่ตรอง', partners: ['consider the options', 'consider changing'], example: 'The school is considering a four-day week.' },
      { c1: 'monitor', plain: 'check … regularly', pos: 'v', lv: 'B2', th: 'ติดตาม เฝ้าดูอย่างสม่ำเสมอ', partners: ['monitor progress', 'monitor attendance'], example: 'Class teachers monitor attendance every day.' },
      { c1: 'assess', plain: 'decide how good / how much', pos: 'v', lv: 'C1', th: 'ประเมิน (ความสามารถ ระดับ)', partners: ['assess progress', 'assess the impact'], example: 'Teachers assess students\' speaking twice a year.' },
      { c1: 'evaluate', plain: 'decide whether … works', pos: 'v', lv: 'C1', th: 'ประเมินผล (ว่าได้ผลไหม)', partners: ['evaluate a programme', 'evaluate the results'], example: 'We will evaluate the new reading programme in March.' },
      { c1: 'analyse', plain: 'look at … in detail to understand', pos: 'v', lv: 'B2', th: 'วิเคราะห์', partners: ['analyse data', 'analyse the results'], example: 'The team analysed the survey results.' },
    ],
    models: [
      { plain: 'The principal looked at the budget carefully.', c1: 'The principal examined the budget.' },
      { plain: 'We need to think about other options before we decide.', c1: 'We need to consider other options before we decide.' },
      { plain: 'The school checks students\' attendance every day.', c1: 'The school monitors students\' attendance every day.' },
    ],
    guided: [
      { prompt: 'Please look at your essay again before you hand it in.', word: 'review', alt: ['check'], keep: ['essay', 'hand'], avoid: ['look at'], model: 'Please review your essay before you hand it in.' },
      { prompt: 'The teachers looked at the test results carefully.', word: 'examine', alt: ['analyse', 'review'], keep: ['teachers', 'test', 'results'], avoid: ['looked at'], model: 'The teachers examined the test results.' },
      { prompt: 'We should think about the cost before we buy new tablets.', word: 'consider', keep: ['cost', 'tablets'], avoid: ['think about'], model: 'We should consider the cost before we buy new tablets.' },
      { prompt: 'The school checks students\' reading progress every month.', word: 'monitor', alt: ['track'], keep: ['school', 'students', 'reading', 'progress', 'month'], avoid: ['checks'], model: 'The school monitors students\' reading progress every month.' },
      { prompt: 'After one year, we will decide if the new timetable works.', word: 'evaluate', alt: ['assess', 'review'], keep: ['year', 'timetable'], avoid: ['decide if'], model: 'After one year, we will evaluate the new timetable.' },
      { prompt: 'The teacher decided how well each student could speak.', word: 'assess', alt: ['evaluate'], keep: ['teacher', 'student'], avoid: ['decided how'], model: 'The teacher assessed how well each student could speak.' },
    ],
    hidden: [
      { prompt: 'The head of department looked at our lesson plans carefully.', word: 'examine', alt: ['review'], keep: ['department', 'lesson', 'plans'], avoid: ['looked at'], model: 'The head of department examined our lesson plans.' },
      { prompt: 'Parents should think about their children\'s interests when they choose a school.', word: 'consider', keep: ['parents', 'children', 'interests', 'school'], avoid: ['think about'], model: 'Parents should consider their children\'s interests when they choose a school.' },
      { prompt: 'The nurse checks the patient\'s heart rate every hour.', word: 'monitor', alt: ['track'], keep: ['nurse', 'patient', 'heart', 'rate', 'hour'], avoid: ['checks'], model: 'The nurse monitors the patient\'s heart rate every hour.' },
      { prompt: 'Let\'s look at last year\'s plan again before the meeting.', word: 'review', keep: ['plan', 'meeting'], avoid: ['look at'], model: 'Let\'s review last year\'s plan before the meeting.' },
      { prompt: 'The ministry will decide if the project was successful.', word: 'evaluate', alt: ['assess', 'review'], keep: ['ministry', 'project'], avoid: ['decide if'], model: 'The ministry will evaluate the project.' },
      { prompt: 'The researchers looked at the survey data in detail.', word: 'analyse', alt: ['examine'], keep: ['researchers', 'survey', 'data'], avoid: ['looked at'], model: 'The researchers analysed the survey data.' },
    ],
    task: { th: 'เล่าว่าโรงเรียนหรือคุณครูติดตามและประเมินความก้าวหน้าของนักเรียนอย่างไร', en: 'How does your school check and evaluate students\' progress?', min: 40, max: 60, need: 2 } },

  { id: 'w3', no: 3, move: 'precise-verb', title: 'กริยาแม่น ③ ช่วย / ทำให้ดีขึ้น',
    goal: 'บอกว่า "ช่วย" แบบไหน ด้วยกริยาที่แม่น แทน help / make … better / give money to / make … able to',
    pattern: { formula: 'help … become better · make … want to · make … able to · give money to  →  improve / encourage / enable / fund',
      th: 'ระวังโครงสร้างหลังกริยา: encourage + คน + to do · enable + คน + to do · benefit + คน (ไม่มี for) · improve + สิ่งที่ดีขึ้น' },
    words: [
      { c1: 'improve', plain: 'make … better', pos: 'v', lv: 'B1', th: 'ทำให้ดีขึ้น พัฒนา', partners: ['improve skills', 'improve the quality of'], example: 'Regular feedback improves students\' writing.' },
      { c1: 'support', plain: 'help (with help or encouragement)', pos: 'v', lv: 'B1', th: 'สนับสนุน ช่วยเหลือ', partners: ['support students', 'support a decision'], example: 'The school supports students who need extra help.' },
      { c1: 'encourage', plain: 'make someone want to do', pos: 'v', lv: 'B1', th: 'ส่งเสริม กระตุ้นให้ทำ', partners: ['encourage students to', 'encourage reading'], example: 'Teachers encourage students to ask questions.' },
      { c1: 'enable', plain: 'make someone able to', pos: 'v', lv: 'B2', th: 'ทำให้…สามารถ', partners: ['enable students to'], example: 'The new laptops enable students to work online.' },
      { c1: 'fund', plain: 'give money to (officially)', pos: 'v', lv: 'B2', th: 'ให้ทุน สนับสนุนงบประมาณ', partners: ['fund a project', 'fully funded'], example: 'The local council funds two school buses.' },
      { c1: 'enhance', plain: 'make … even better', pos: 'v', lv: 'C1', th: 'เสริมให้ดียิ่งขึ้น (ทางการ)', partners: ['enhance learning', 'enhance the experience'], example: 'Good lighting can enhance a classroom.' },
      { c1: 'benefit', plain: 'be good for', pos: 'v', lv: 'B2', th: 'เป็นประโยชน์ต่อ', partners: ['benefit students', 'benefit from'], example: 'Smaller classes benefit weaker students.' },
    ],
    models: [
      { plain: 'The club helped students become better at writing.', c1: 'The club improved students\' writing.' },
      { plain: 'A company gives money to our science camp.', c1: 'A company funds our science camp.' },
      { plain: 'The app makes students able to practise at home.', c1: 'The app enables students to practise at home.' },
    ],
    guided: [
      { prompt: 'The new library helped students become better readers.', word: 'improve', alt: ['enhance'], keep: ['library', 'students'], avoid: ['become better'], model: 'The new library improved students\' reading.' },
      { prompt: 'Teachers try to make students want to read more books.', word: 'encourage', keep: ['teachers', 'students', 'read', 'books'], avoid: ['want to'], model: 'Teachers try to encourage students to read more books.' },
      { prompt: 'The foundation gives money to ten rural schools.', word: 'fund', alt: ['support'], keep: ['foundation', 'rural', 'schools'], avoid: ['gives money'], model: 'The foundation funds ten rural schools.' },
      { prompt: 'Online lessons make students able to learn at their own pace.', word: 'enable', alt: ['allow'], keep: ['online', 'lessons', 'students', 'learn', 'pace'], avoid: ['able to'], model: 'Online lessons enable students to learn at their own pace.' },
      { prompt: 'The school helps new teachers in their first year.', word: 'support', keep: ['school', 'teachers', 'year'], avoid: ['helps'], model: 'The school supports new teachers in their first year.' },
      { prompt: 'Smaller classes are good for students who need extra help.', word: 'benefit', keep: ['smaller', 'classes', 'students', 'help'], avoid: ['are good for'], model: 'Smaller classes benefit students who need extra help.' },
    ],
    hidden: [
      { prompt: 'The coach helped the team become better at passing the ball.', word: 'improve', keep: ['coach', 'team', 'passing'], avoid: ['become better'], model: 'The coach improved the team\'s passing.' },
      { prompt: 'The new projector makes our lessons even better.', word: 'enhance', alt: ['improve'], keep: ['projector', 'lessons'], avoid: ['even better'], model: 'The new projector enhances our lessons.' },
      { prompt: 'Parents should make their children want to try new things.', word: 'encourage', keep: ['parents', 'children', 'things'], avoid: ['want to'], model: 'Parents should encourage their children to try new things.' },
      { prompt: 'A local bank gives money to the school\'s football club.', word: 'fund', alt: ['support', 'sponsor'], keep: ['bank', 'school', 'football', 'club'], avoid: ['gives money'], model: 'A local bank funds the school\'s football club.' },
      { prompt: 'Free Wi-Fi makes students able to do research at school.', word: 'enable', alt: ['allow'], keep: ['wi-fi', 'students', 'research', 'school'], avoid: ['able to'], model: 'Free Wi-Fi enables students to do research at school.' },
      { prompt: 'Regular exercise is good for both students and teachers.', word: 'benefit', keep: ['regular', 'exercise', 'students', 'teachers'], avoid: ['is good for'], model: 'Regular exercise benefits both students and teachers.' },
    ],
    task: { th: 'เล่าโครงการหรือกิจกรรมหนึ่งที่ช่วยนักเรียนของคุณครู และบอกว่ามันช่วยอย่างไร', en: 'Describe a project that has helped your students.', min: 40, max: 60, need: 2 } },

  { id: 'w4', no: 4, move: 'cause-effect', title: 'เหตุ → ผล ด้วยกริยาเดียว',
    goal: 'บอกเหตุและผลในประโยคเดียว แทนการต่อด้วย so / because of',
    pattern: { formula: 'X, so Y · Because of X, Y  →  X leads to / results in / causes / contributes to Y · X prevents Y · X allows someone to do',
      th: 'หลัง lead to / result in / contribute to ตามด้วยคำนามหรือ -ing (ไม่ใช่ประโยคเต็ม) · cause มักใช้กับผลไม่ดี · contribute to = เป็นสาเหตุหนึ่ง ไม่ใช่สาเหตุเดียว' },
    words: [
      { c1: 'lead to', plain: '…, so … (happens later)', pos: 'phr v', lv: 'B2', th: 'นำไปสู่', partners: ['lead to problems', 'lead to better results'], example: 'Too much homework can lead to stress.' },
      { c1: 'result in', plain: '…, so … (direct result)', pos: 'phr v', lv: 'B2', th: 'ส่งผลให้ เกิดผลเป็น', partners: ['result in fewer', 'result in delays'], example: 'The new bus route resulted in fewer late arrivals.' },
      { c1: 'cause', plain: 'make … happen (usually bad)', pos: 'v', lv: 'B1', th: 'เป็นสาเหตุของ', partners: ['cause problems', 'cause delays'], example: 'Heavy rain caused flooding near the school.' },
      { c1: 'contribute to', plain: 'be one of the reasons for', pos: 'phr v', lv: 'B2', th: 'มีส่วนทำให้', partners: ['contribute to success'], example: 'Good sleep contributes to better concentration.' },
      { c1: 'prevent', plain: 'stop … from happening', pos: 'v', lv: 'B1', th: 'ป้องกัน', partners: ['prevent accidents', 'prevent someone from'], example: 'Clear rules prevent many problems in class.' },
      { c1: 'allow', plain: 'give … the chance / make … possible', pos: 'v', lv: 'B1', th: 'ทำให้…ได้ เปิดโอกาสให้', partners: ['allow students to'], example: 'The extra hour allows teachers to plan lessons.' },
    ],
    models: [
      { plain: 'Students sleep late, so they are tired in class.', c1: 'Sleeping late leads to tiredness in class.' },
      { plain: 'Because of the new canteen, fewer students go out for lunch.', c1: 'The new canteen has resulted in fewer students going out for lunch.' },
      { plain: 'The school has clear rules, so there are fewer fights.', c1: 'Clear rules prevent fights at school.' },
    ],
    guided: [
      { prompt: 'Students spend too much time on screens, so they sleep badly.', word: 'lead to', alt: ['result in', 'cause'], keep: ['screens', 'sleep'], avoid: ['so they'], model: 'Too much screen time leads to poor sleep.' },
      { prompt: 'Because of the heavy rain, the road to school flooded.', word: 'cause', alt: ['lead to', 'result in'], keep: ['heavy', 'rain', 'road', 'school'], avoid: ['because of'], model: 'The heavy rain caused flooding on the road to school.' },
      { prompt: 'Good teamwork is one of the reasons for our success.', word: 'contribute to', alt: ['lead to'], keep: ['teamwork', 'success'], avoid: ['reasons for'], model: 'Good teamwork contributed to our success.' },
      { prompt: 'Wearing helmets stops many injuries from happening.', word: 'prevent', keep: ['helmets', 'injuries'], avoid: ['stops'], model: 'Wearing helmets prevents many injuries.' },
      { prompt: 'The new timetable gives teachers time to plan lessons together.', word: 'allow', alt: ['enable'], keep: ['timetable', 'teachers', 'plan', 'lessons'], avoid: ['gives'], model: 'The new timetable allows teachers to plan lessons together.' },
      { prompt: 'The school changed the lunch menu, so fewer students were sick.', word: 'result in', alt: ['lead to'], keep: ['lunch', 'menu', 'students'], avoid: ['so fewer'], model: 'The new lunch menu resulted in fewer sick students.' },
    ],
    hidden: [
      { prompt: 'Many teachers left the school, so classes became larger.', word: 'lead to', alt: ['result in'], keep: ['teachers', 'school', 'classes'], avoid: ['so classes'], model: 'Many teachers leaving the school led to larger classes.' },
      { prompt: 'Strong winds made the trees fall during the storm.', word: 'cause', keep: ['winds', 'trees', 'storm'], avoid: ['made'], model: 'Strong winds caused trees to fall during the storm.' },
      { prompt: 'Reading every day is one of the reasons for a wider vocabulary.', word: 'contribute to', alt: ['lead to'], keep: ['reading', 'vocabulary'], avoid: ['reasons for'], model: 'Reading every day contributes to a wider vocabulary.' },
      { prompt: 'Clear instructions stop mistakes from happening.', word: 'prevent', keep: ['instructions', 'mistakes'], avoid: ['stop'], model: 'Clear instructions prevent mistakes.' },
      { prompt: 'Because of the new reading corner, students borrowed more books.', word: 'result in', alt: ['lead to'], keep: ['reading', 'corner', 'students', 'books'], avoid: ['because of'], model: 'The new reading corner resulted in students borrowing more books.' },
      { prompt: 'Online forms give parents the chance to register from home.', word: 'allow', alt: ['enable'], keep: ['online', 'forms', 'parents', 'register', 'home'], avoid: ['give', 'chance'], model: 'Online forms allow parents to register from home.' },
    ],
    task: { th: 'เลือกปัญหาหนึ่งในโรงเรียน บอกสาเหตุและผลของมัน', en: 'Choose one problem at your school. Explain its causes and effects.', min: 40, max: 60, need: 2 } },
];

export const WRITE_LESSONS = [...WRITE_LESSONS_1_4, ...WRITE_LESSONS_5_8, ...WRITE_LESSONS_9_12].map(withTense);      // บท 1–8 มีตัวบอก Tense (v27)

/** แผนบทเรียนทั้งชุด (บทที่ยังไม่มีเนื้อหาแสดงเป็น "กำลังจัดทำ") */
export const WRITE_PLAN = [
  'กริยาแม่น ① เพิ่มขึ้น / ลดลง', 'กริยาแม่น ② ดู / คิด / ตรวจ', 'กริยาแม่น ③ ช่วย / ทำให้ดีขึ้น', 'เหตุ → ผล ด้วยกริยาเดียว',
  'คำที่ใช้คู่กับ make / do / take / pay', 'คำคุณศัพท์ + คำนามที่มักไปด้วยกัน', 'เปลี่ยนเป็นคำนาม ① การเปลี่ยนแปลง', 'เปลี่ยนเป็นคำนาม ② การกระทำ',
  'ลดน้ำหนักคำยืนยัน', 'ยอมรับอีกฝ่ายก่อนแย้ง', 'เชื่อมด้วยการอ้างถึงสิ่งที่พูดไปแล้ว', 'แสดงจุดยืนอย่างแม่นยำ',
];
export const findWriteLesson = (id) => WRITE_LESSONS.find((l) => l.id === id) || null;
