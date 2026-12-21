// โจทย์ฝึกโหมด IELTS — เขียนขึ้นเองตามรูปแบบข้อสอบ (ไม่ได้คัดลอกข้อสอบจริง)
// ข้อมูลในกราฟ/ตารางของ Task 1 เป็นข้อมูลสมมติเพื่อการฝึก ไม่ใช่สถิติจริง
// ข้อสอบจริงชุดทางการ (เช่น ชุดตัวอย่างบน ielts.org) ใช้ผ่านตัวเลือก "โจทย์ของฉันเอง"

const T1_RUBRIC = 'Summarise the information by selecting and reporting the main features, and make comparisons where relevant. Write at least 150 words.';

export const TASK1 = [
  { id: 't1-commute', kind: 'line', title: 'How commuters travelled to work in one city, 2000–2025',
    prompt: 'The graph below shows the percentage of commuters in one city who used three main ways of travelling to work between 2000 and 2025.',
    unit: '% of commuters', categories: ['2000', '2005', '2010', '2015', '2020', '2025'],
    series: [
      { name: 'Car', values: [52, 55, 54, 49, 43, 38] },
      { name: 'Bus or train', values: [30, 28, 29, 31, 30, 34] },
      { name: 'Bicycle or walking', values: [18, 17, 17, 20, 27, 28] },
    ] },
  { id: 't1-reading', kind: 'bar', title: 'Adults who read books for pleasure every week, by age group',
    prompt: 'The chart below compares the percentage of adults in one country who read books for pleasure at least once a week, by age group, in 2010 and 2025.',
    unit: '% of adults', categories: ['18–29', '30–44', '45–59', '60+'],
    series: [
      { name: '2010', values: [41, 38, 45, 52] },
      { name: '2025', values: [29, 33, 44, 58] },
    ] },
  { id: 't1-spending', kind: 'table', title: 'Share of household spending in four cities, 2024 (%)',
    prompt: 'The table below shows how households in four cities divided their spending between six categories in 2024.',
    unit: '% of household spending', columns: ['Housing', 'Food', 'Transport', 'Education', 'Leisure', 'Other'],
    rows: [
      { name: 'Northport', values: [38, 22, 12, 9, 11, 8] },
      { name: 'Lakeside', values: [29, 27, 15, 12, 9, 8] },
      { name: 'Hillview', values: [33, 24, 18, 6, 10, 9] },
      { name: 'Rivertown', values: [25, 30, 11, 14, 12, 8] },
    ] },
  { id: 't1-paper', kind: 'process', title: 'How used paper is recycled',
    prompt: 'The diagram below shows the stages in recycling used paper into new paper products.',
    steps: [
      'Used paper is collected from homes, schools and offices',
      'Paper is sorted by type and quality',
      'Paper is shredded and mixed with water to form pulp',
      'Pulp is screened to remove staples, plastic and glue',
      'Ink is removed by washing',
      'Pulp may be bleached (optional)',
      'Pulp is pressed and rolled into large sheets',
      'Sheets are dried, cut and sent to factories that make boxes, newspapers and tissue',
    ] },
  { id: 't1-energy', kind: 'line', title: 'Electricity generated from three sources in one country, 2010–2025',
    prompt: 'The graph below shows the amount of electricity produced from three sources in one country between 2010 and 2025.',
    unit: 'terawatt-hours (TWh)', categories: ['2010', '2013', '2016', '2019', '2022', '2025'],
    series: [
      { name: 'Coal', values: [62, 64, 58, 50, 41, 33] },
      { name: 'Natural gas', values: [40, 44, 49, 52, 50, 47] },
      { name: 'Solar and wind', values: [3, 6, 12, 21, 33, 46] },
    ] },
  { id: 't1-visitors', kind: 'bar', title: 'Visitors to three attractions in one city, by quarter, 2024',
    prompt: 'The chart below shows the number of visitors to three attractions in one city in each quarter of 2024.',
    unit: 'thousands of visitors', categories: ['Jan–Mar', 'Apr–Jun', 'Jul–Sep', 'Oct–Dec'],
    series: [
      { name: 'Science museum', values: [48, 62, 85, 51] },
      { name: 'Art gallery', values: [35, 33, 40, 44] },
      { name: 'Zoo', values: [52, 78, 96, 47] },
    ] },
].map((x) => ({ ...x, rubric: T1_RUBRIC }));

const T2_RUBRIC = 'Give reasons for your answer and include any relevant examples from your own knowledge or experience. Write at least 250 words.';

export const TASK2 = [
  { id: 't2-practical', type: 'opinion', prompt: 'Some people think that secondary schools should spend more time teaching practical skills, such as managing money and cooking, and less time on academic subjects. To what extent do you agree or disagree?' },
  { id: 't2-online', type: 'discussion', prompt: 'Some people believe that students learn best from a teacher in a classroom, while others think that well-designed online courses are just as effective. Discuss both views and give your own opinion.' },
  { id: 't2-homework', type: 'adv-disadv', prompt: 'In many countries, more people now work from home for at least part of the week. Do the advantages of this development outweigh the disadvantages?' },
  { id: 't2-rural', type: 'problem-solution', prompt: 'In many places, young adults move from rural areas to cities to find work, and older people are left behind in the villages. What problems does this cause, and what can be done to reduce them?' },
  { id: 't2-screens', type: 'two-part', prompt: 'Many children now spend several hours a day on smartphones and tablets. Why is this happening? Is it a positive or a negative development?' },
  { id: 't2-transport', type: 'opinion', prompt: 'Governments should spend money on improving public transport rather than on building new roads. To what extent do you agree or disagree?' },
  { id: 't2-exams', type: 'discussion', prompt: 'Some people think that final examinations are the best way to measure what students have learned. Others believe that assessment through projects and coursework is fairer. Discuss both views and give your own opinion.' },
  { id: 't2-teacher', type: 'opinion', prompt: 'It is more important for a teacher to communicate well with students than to have deep knowledge of the subject. To what extent do you agree or disagree?' },
  { id: 't2-tourism', type: 'adv-disadv', prompt: 'Historic towns and sites attract increasing numbers of tourists. Do the benefits of this outweigh the problems?' },
  { id: 't2-ageing', type: 'two-part', prompt: 'In many countries, people are living longer than in the past. What effects does this have on society, and how should governments respond?' },
].map((x) => ({ ...x, rubric: T2_RUBRIC }));

export const T2_TYPES = { opinion: 'แสดงความเห็น', discussion: 'อภิปรายสองมุม', 'adv-disadv': 'ข้อดี-ข้อเสีย', 'problem-solution': 'ปัญหา-ทางแก้', 'two-part': 'คำถามสองส่วน' };

export const PART1 = [
  { id: 'p1-work', topic: 'Your work', questions: ['What do you do?', 'What do you enjoy most about your job?', 'Is there anything you would like to change about your work?', 'Did you always want to do this kind of job?'] },
  { id: 'p1-home', topic: 'Your hometown', questions: ['Where is your hometown?', 'What is it best known for?', 'How has it changed in recent years?', 'Would you like to live there in the future?'] },
  { id: 'p1-reading', topic: 'Reading', questions: ['Do you enjoy reading?', 'What do you read most often?', 'Did you read a lot when you were a child?', 'Do you prefer printed books or e-books? Why?'] },
  { id: 'p1-weather', topic: 'Weather', questions: ['What is the weather usually like where you live?', 'Which season do you like best?', 'Does the weather affect your mood?', 'How often do you check the weather forecast?'] },
  { id: 'p1-food', topic: 'Food', questions: ['What kind of food do you usually eat?', 'Do you like cooking?', 'Is there any food you disliked as a child but like now?', 'Do you prefer eating at home or eating out?'] },
  { id: 'p1-music', topic: 'Music', questions: ['How often do you listen to music?', 'What kind of music do you like?', 'Have you ever learned to play an instrument?', 'Is music important in your culture?'] },
  { id: 'p1-phone', topic: 'Your phone', questions: ['How much time do you spend on your phone each day?', 'What do you use it for most?', 'Could you manage without a smartphone?', 'Have the apps you use changed over the years?'] },
  { id: 'p1-weekend', topic: 'Weekends', questions: ['What do you usually do at weekends?', 'Do you prefer quiet or busy weekends?', 'What did you do last weekend?', 'Is there anything new you would like to try at weekends?'] },
];

export const PART2 = [
  { id: 'p2-teacher', cue: 'Describe a teacher who has influenced you.', bullets: ['who this teacher was', 'what subject he or she taught', 'what he or she was like', 'and explain how this teacher influenced you.'],
    part3: ['What makes a good teacher?', 'Is the role of teachers changing because of technology?', 'Should teachers be paid more than they are now? Why or why not?', 'Do students today respect teachers as much as students did in the past?'] },
  { id: 'p2-skill', cue: 'Describe a skill that took you a long time to learn.', bullets: ['what the skill is', 'when you started learning it', 'how you learned it', 'and explain why it took a long time.'],
    part3: ['Which skills are most useful for young people today?', 'Is it better to learn a skill from a teacher or on your own?', 'Why do some people give up when they learn something new?', 'Will people need to keep learning throughout their lives in the future?'] },
  { id: 'p2-place', cue: 'Describe a place you have visited that you would like to go back to.', bullets: ['where it is', 'when you went there', 'what you did there', 'and explain why you would like to go back.'],
    part3: ['Why do people enjoy travelling?', 'How has tourism changed your country?', 'Do you think people will travel more or less in the future?', 'What can be done to protect popular places from damage?'] },
  { id: 'p2-help', cue: 'Describe a time when you helped someone.', bullets: ['who you helped', 'what the situation was', 'how you helped', 'and explain how you felt about it.'],
    part3: ['Do people help their neighbours less than they used to?', 'Should schools encourage children to do volunteer work?', 'Why do some people find it hard to ask for help?', 'Is helping people in need mainly the job of the government or of individuals?'] },
  { id: 'p2-book', cue: 'Describe a book or film that made you think.', bullets: ['what it was', 'when you read or watched it', 'what it was about', 'and explain why it made you think.'],
    part3: ['Do people read less than they did in the past?', 'What can films teach us that books cannot?', 'Should parents control what their children read or watch?', 'How might technology change the way stories are told?'] },
  { id: 'p2-decision', cue: 'Describe an important decision you made.', bullets: ['what the decision was', 'when you made it', 'how you made it', 'and explain how it changed your life.'],
    part3: ['Do young people make decisions differently from older people?', 'Should parents make important decisions for their children?', 'Why do some people find it difficult to make decisions?', 'Is it better to decide quickly or to take a long time?'] },
  { id: 'p2-tech', cue: 'Describe a piece of technology that you use often.', bullets: ['what it is', 'when you started using it', 'what you use it for', 'and explain how your life would be different without it.'],
    part3: ['Has technology made daily life simpler or more complicated?', 'Why do some older people find new technology difficult, and how could they be helped?', 'Which jobs might disappear because of technology?', 'Should all children learn to code at school?'] },
  { id: 'p2-event', cue: 'Describe a local event that you enjoyed.', bullets: ['what the event was', 'where and when it took place', 'who you went with', 'and explain why you enjoyed it.'],
    part3: ['Why are local festivals important to a community?', 'Are traditional events becoming less popular?', 'Who should pay for public events: the government or the people who attend?', 'How do shared events bring people together?'] },
];

export const findT1 = (id) => TASK1.find((x) => x.id === id);
export const findT2 = (id) => TASK2.find((x) => x.id === id);
export const findP1 = (id) => PART1.find((x) => x.id === id);
export const findP2 = (id) => PART2.find((x) => x.id === id);

/** ข้อมูลของ Task 1 เป็นข้อความ (ส่งให้ AI ใช้ตรวจความถูกต้องของตัวเลข และแสดงเป็นตาราง) */
export function t1DataText(t) {
  if (!t) return '';
  if (t.kind === 'process') return t.steps.map((s, i) => `${i + 1}. ${s}`).join('\n');
  if (t.kind === 'table') return [`(${t.unit})`, ['', ...t.columns].join(' | '), ...t.rows.map((r) => [r.name, ...r.values].join(' | '))].join('\n');
  return [`(${t.unit})`, ['', ...t.categories].join(' | '), ...t.series.map((s) => [s.name, ...s.values].join(' | '))].join('\n');
}
