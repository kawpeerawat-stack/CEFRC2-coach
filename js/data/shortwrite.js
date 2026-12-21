// คลังโจทย์ "เขียนสั้นรายวัน" — สถานการณ์ในชีวิตครู เขียนขึ้นเอง (ไม่ได้คัดลอกข้อสอบจริง)
// แต่ละข้อ: ผู้รับ ระดับภาษา (formal/neutral/informal) ประเด็นที่ต้องครบ 3 ข้อ และช่วงจำนวนคำ
// ระดับ 1 = 40–60 คำ (เริ่มต้น) · ระดับ 2 = 60–80 คำ

export const REGISTER_TH = { formal: 'ทางการ', neutral: 'สุภาพทั่วไป', informal: 'เป็นกันเอง' };
export const TYPE_TH = { email: 'อีเมล', message: 'ข้อความแชต', note: 'บันทึกสั้น', notice: 'ประกาศ', reply: 'ตอบกลับ', comment: 'ความเห็นสั้น' };

const P = (id, tier, type, register, to, situation, points) => ({
  id, tier, type, register, to, situation, points,
  min: tier === 1 ? 40 : 60, max: tier === 1 ? 60 : 80,
});

export const SHORT_PROMPTS = [
  // ระดับ 1 (40–60 คำ)
  P('s01', 1, 'message', 'neutral', 'a parent', 'A student was absent from your class for three days.', ['say the student has missed three lessons', 'ask if everything is all right', 'offer a way to catch up']),
  P('s02', 1, 'email', 'formal', 'your school director', 'You need a day off next Friday for a family matter.', ['ask for leave on Friday', 'give the reason briefly', 'say who will cover your classes']),
  P('s03', 1, 'message', 'informal', 'a colleague', 'A colleague covered your class yesterday when you were ill.', ['thank them', 'mention one thing they did that helped', 'offer to return the favour']),
  P('s04', 1, 'notice', 'neutral', 'your students', 'The English club meeting has moved to a different room.', ['say the meeting is not in the usual room', 'give the new room and time', 'say what students should bring']),
  P('s05', 1, 'reply', 'formal', 'the head of department', 'She asked whether you can lead a workshop for new teachers.', ['accept or decline politely', 'give one reason', 'suggest a date or another person']),
  P('s06', 1, 'message', 'neutral', 'a parent', 'A student has improved a lot in speaking this term.', ['give the good news', 'describe one specific improvement', 'suggest how the family can support it at home']),
  P('s07', 1, 'note', 'neutral', 'a substitute teacher', 'You will be away tomorrow and someone will teach your Grade 12 class.', ['say what the class should do', 'say where the materials are', 'mention one student who needs extra help']),
  P('s08', 1, 'email', 'formal', 'a bookshop', 'You want to order class sets of an English reader for 40 students.', ['say what you want to order and how many', 'ask about a discount for schools', 'ask when it can be delivered']),
  P('s09', 1, 'message', 'informal', 'a colleague', 'You want to share a teaching idea that worked well today.', ['describe the activity in one or two sentences', 'say why it worked', 'invite them to try it']),
  P('s10', 1, 'reply', 'neutral', 'a student', 'A student emailed asking for more time to finish an essay.', ['agree or refuse', 'give a clear new deadline or reason', 'encourage the student']),
  P('s11', 1, 'notice', 'formal', 'parents', 'There will be a parent meeting about the new exam schedule.', ['give the date, time and place', 'say what will be discussed', 'ask parents to confirm attendance']),
  P('s12', 1, 'comment', 'neutral', 'a student', 'You are writing a short comment at the end of a student\'s essay.', ['praise one strength', 'point out one thing to improve', 'give one concrete next step']),
  P('s13', 1, 'message', 'formal', 'the school director', 'The projector in your classroom has stopped working.', ['describe the problem', 'say how it affects your lessons', 'ask for it to be repaired or replaced']),
  P('s14', 1, 'email', 'neutral', 'a teacher at another school', 'You met at a training course and want to keep in touch.', ['remind them where you met', 'mention something you found useful from them', 'suggest sharing materials']),
  P('s15', 1, 'reply', 'informal', 'a colleague', 'A colleague invited you to join a weekend sports event.', ['thank them for the invitation', 'accept or decline with a reason', 'suggest another time to meet']),
  // ระดับ 2 (60–80 คำ)
  P('s16', 2, 'email', 'formal', 'a parent', 'A student has handed in no homework for two weeks.', ['state the problem clearly and politely', 'give a possible effect on the student\'s grade', 'suggest a meeting or a plan']),
  P('s17', 2, 'email', 'formal', 'the district office', 'You want to apply for a short English training course.', ['say which course you want to join', 'explain how it would help your students', 'ask about the application steps']),
  P('s18', 2, 'note', 'neutral', 'your head of department', 'Your class has finished a project on local tourism.', ['summarise what students did', 'give one result or outcome', 'suggest how the project could continue']),
  P('s19', 2, 'comment', 'neutral', 'a colleague', 'A colleague asked for feedback on a lesson you observed.', ['mention one strength with an example', 'suggest one improvement', 'end positively']),
  P('s20', 2, 'email', 'formal', 'a parent', 'A parent complained that the English exam was too difficult.', ['thank the parent for the message', 'explain briefly why the exam was designed this way', 'offer support for the student']),
  P('s21', 2, 'notice', 'neutral', 'your students', 'Students must choose a topic for their speaking presentation.', ['explain the task', 'give the deadline for choosing a topic', 'give one tip for choosing a good topic']),
  P('s22', 2, 'message', 'neutral', 'your school\'s teacher group chat', 'You are organising an English camp and need volunteers.', ['say what the camp is and when', 'say what help you need', 'say how to sign up']),
  P('s23', 2, 'email', 'formal', 'a university lecturer', 'You would like to invite them to give a talk to your Grade 12 students.', ['introduce yourself and your school', 'explain what the talk could be about and why', 'suggest possible dates']),
  P('s24', 2, 'reply', 'formal', 'your school director', 'The director asked why your class\'s reading scores went down.', ['acknowledge the drop without blaming students', 'give one likely cause', 'describe what you will do about it']),
  P('s25', 2, 'comment', 'neutral', 'an online teacher forum', 'Someone asked: "Should students use AI tools to write essays?"', ['give your position', 'give one reason with an example', 'mention one condition or limit']),
  P('s26', 2, 'email', 'neutral', 'a new teacher', 'A new English teacher is joining your department next week.', ['welcome them', 'give two useful pieces of information', 'offer help in their first week']),
  P('s27', 2, 'note', 'formal', 'the school committee', 'You are proposing a weekly English-only day at school.', ['state the proposal', 'give the main benefit', 'mention one possible problem and a solution']),
  P('s28', 2, 'message', 'neutral', 'a parent', 'A student was involved in an argument with a classmate today.', ['describe what happened factually and briefly', 'say how it was handled', 'suggest how the parent could help']),
  P('s29', 2, 'reply', 'neutral', 'a former student', 'A former student asked for advice on preparing for a university interview in English.', ['congratulate them', 'give two practical tips', 'offer to practise with them']),
  P('s30', 2, 'comment', 'neutral', 'a professional development survey', 'The survey asks what training would help you most next year.', ['name one area of training', 'explain why you need it', 'say how it would benefit students']),
];

export const findShort = (id) => SHORT_PROMPTS.find((p) => p.id === id);
