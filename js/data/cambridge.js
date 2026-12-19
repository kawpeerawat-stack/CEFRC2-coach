// Cambridge Lab — ข้อสอบฝึกรูปแบบ Cambridge B2 First (Reading and Use of English) เนื้อหาเขียนขึ้นใหม่ทั้งหมด
// ไม่ใช่ข้อสอบจริงและไม่ได้คัดลอกจากข้อสอบใด ๆ — ใช้ฝึกรูปแบบข้อสอบเท่านั้น
// รูปแบบตามคู่มือ B2 First: Part 1 MC cloze · 2 open cloze · 3 word formation · 4 key word transformation
//   (Part 5 = บทอ่านปรนัย อยู่ใน Reading Lab) · 6 gapped text · 7 multiple matching
//
// ช่องว่างในข้อความเขียนเป็น {1} {2} … (เรียงเลขในชุดเดียวกัน)
// ชนิดข้อ:
//   mcCloze       gaps[]  { options[4], answer(index), why, chunk, cue }
//   openCloze     gaps[]  { accept[], why, cat? }       คำเดียวต่อช่อง
//   wordFormation gaps[]  { base, accept[], why }
//   keyWord       items[] { first, key, second (มี ___), accept[] (คำที่เติมในช่อง 2–5 คำ รวม key word), why }
//   gappedText    text, sentences[7] (A–G, เกิน 1), answers[6] (index ของประโยค), whys[6]
//   matching      sections[{id,title,text}], statements[{text, answer(id), why}]

export const CAM_PARTS = {
  1: { id: 1, type: 'mcCloze', name: 'Part 1 · Multiple-choice cloze', skill: 'mixed', cat: 'collocation',
    th: 'เลือกคำ 1 ใน 4 ตัวเลือกเติมช่องว่าง ทดสอบคำศัพท์ คำที่ใช้คู่กัน (collocation) วลีกริยา และความหมายที่ต่างกันเล็กน้อย',
    tip: 'อ่านทั้งประโยคก่อนดูตัวเลือก มองคำที่อยู่ติดช่องว่างทั้งซ้ายและขวา แล้วลองตัดตัวเลือกที่ใช้คู่กับคำข้างเคียงไม่ได้' },
  2: { id: 2, type: 'openCloze', name: 'Part 2 · Open cloze', skill: 'mixed', cat: 'grammar',
    th: 'เติมคำเดียวในแต่ละช่อง ส่วนใหญ่เป็นคำไวยากรณ์ เช่น preposition, auxiliary, pronoun, linking word',
    tip: 'ถามตัวเองว่าช่องนี้ต้องเป็นคำชนิดใด (บุพบท? กริยาช่วย? คำเชื่อม?) แล้วอ่านทวนทั้งประโยคหลังเติม ห้ามเติมเกินหนึ่งคำ' },
  3: { id: 3, type: 'wordFormation', name: 'Part 3 · Word formation', skill: 'mixed', cat: 'grammar',
    th: 'เปลี่ยนรูปคำที่ให้ (ตัวพิมพ์ใหญ่) ให้เข้ากับช่องว่าง ทดสอบ prefix, suffix และชนิดของคำ',
    tip: 'ตัดสินชนิดคำที่ช่องต้องการก่อน (noun / verb / adjective / adverb) แล้วดูว่าต้องเป็นพหูพจน์ ปฏิเสธ หรือรูปกริยาแบบใด' },
  4: { id: 4, type: 'keyWord', name: 'Part 4 · Key word transformation', skill: 'mixed', cat: 'grammar',
    th: 'เขียนประโยคที่สองให้ความหมายเหมือนประโยคแรก โดยใช้ key word (ห้ามเปลี่ยนรูป) เติม 2–5 คำ',
    tip: 'เขียนเฉพาะคำที่เติมในช่อง ไม่ต้องเขียนทั้งประโยค ต้องมี key word ตามรูปเดิม คำย่อ เช่น didn’t นับเป็น 2 คำ ยกเว้น can’t = cannot นับเป็น 1 คำ' },
  6: { id: 6, type: 'gappedText', name: 'Part 6 · Gapped text', skill: 'reading', cat: 'cohesion',
    th: 'เลือกประโยคที่หายไปเติมในบทอ่าน (มีประโยคเกิน 1 ประโยคที่ไม่ใช้) ทดสอบการเชื่อมโยงและโครงสร้างของบทความ',
    tip: 'มองสิ่งที่ชี้กลับ (he, this, such) และคำเชื่อมที่ชี้ไปข้างหน้า (but, however, still) ทั้งก่อนและหลังช่อง แล้วตรวจว่าประโยคเดิมไม่เหลือที่ว่างให้ใช้' },
  7: { id: 7, type: 'matching', name: 'Part 7 · Multiple matching', skill: 'reading', cat: 'other',
    th: 'จับคู่ข้อความ 10 ข้อกับส่วนของบทอ่าน (A–D) บางส่วนอาจใช้ตอบได้หลายข้อ ทดสอบการหาข้อมูลเฉพาะ ความเห็น และทัศนคติ',
    tip: 'อ่านข้อความคำถามก่อนเพื่อรู้ว่าต้องหาอะไร แล้วสแกนหาคำหรือความหมายใกล้เคียง (paraphrase) ในแต่ละส่วน อย่าจับแค่คำที่ตรงกันเป๊ะ' },
};

export const CAM_FORMAT = {
  exam: 'Cambridge B2 First — Paper 1 Reading and Use of English',
  summary: '1 ชั่วโมง 15 นาที · 7 ส่วน · 52 ข้อ · 70 คะแนน (Part 5 อยู่ใน Reading Lab)',
  source: 'https://www.cambridgeenglish.org/pt/Images/167791-b2-first-handbook.pdf',
};

export const CAM_TASKS = [
  /* ───────────────────────── Part 1 ───────────────────────── */
  { id: 'cam-p1-01', part: 1, level: 'B1+', title: 'Cycling to work', minutes: 8,
    text: 'More and more people in big cities are {1} up cycling as a way to get to work. Some do it to save money, while others want to take more {2} in their daily lives. Cyclists often arrive at the office feeling more awake than people who have {3} an hour on a crowded train. Of course, cycling is not always easy. In bad weather the roads can be dangerous, so it is important to {4} sure that your bike has good lights. Many companies now {5} showers and safe places to leave bikes. {6}, more employees are choosing to cycle. A few employers even {7} their staff for every kilometre they ride. If the idea is new to you, start with a short trip and {8} up slowly.',
    gaps: [
      { options: ['taking', 'making', 'getting', 'putting'], answer: 0, chunk: 'take up (cycling)', cue: 'เริ่มทำกิจกรรม/งานอดิเรกใหม่',
        why: 'take up + กิจกรรม = เริ่มทำสิ่งนั้นเป็นประจำ (take up cycling) ตัวเลือกอื่นไม่ใช้กับ up ในความหมายนี้' },
      { options: ['exercise', 'training', 'practice', 'sport'], answer: 0, chunk: 'take more exercise', cue: 'ออกกำลังกายมากขึ้น',
        why: 'take exercise / get exercise คือคำที่ใช้คู่กัน ส่วน take sport / take practice ไม่ใช้' },
      { options: ['spent', 'made', 'held', 'kept'], answer: 0, chunk: 'spend an hour on a train', cue: 'ใช้เวลาหนึ่งชั่วโมงบนรถไฟ',
        why: 'spend + ช่วงเวลา + on/doing ใช้บอกว่าใช้เวลาไปกับอะไร (have spent เพราะตามหลัง have)' },
      { options: ['make', 'do', 'keep', 'have'], answer: 0, chunk: 'make sure (that)', cue: 'ตรวจให้แน่ใจว่า',
        why: 'make sure (that) = ให้แน่ใจว่า เป็นวลีตายตัว' },
      { options: ['provide', 'present', 'allow', 'permit'], answer: 0, chunk: 'provide showers', cue: 'จัดเตรียมสิ่งอำนวยความสะดวกให้',
        why: 'provide + สิ่งของ/บริการ ถูกต้องที่สุด allow/permit ตามด้วยคนหรือการกระทำ ไม่ใช่ showers' },
      { options: ['As a result', 'In addition', 'On the other hand', 'For example'], answer: 0, chunk: 'As a result, …', cue: 'ผลที่ตามมาคือ',
        why: 'ประโยคหน้าเป็นเหตุ (บริษัทจัดห้องอาบน้ำ) ประโยคนี้เป็นผล (คนปั่นมากขึ้น) จึงใช้ As a result' },
      { options: ['pay', 'earn', 'win', 'gain'], answer: 0, chunk: 'pay staff for …', cue: 'จ่ายเงินให้พนักงานสำหรับ …',
        why: 'employers pay staff for … เป็นการใช้ pay + คน + for ส่วน earn/win/gain ใช้กับเงินหรือรางวัลที่ผู้รับได้' },
      { options: ['build', 'put', 'set', 'take'], answer: 0, chunk: 'build up slowly', cue: 'ค่อย ๆ เพิ่มขึ้นทีละน้อย',
        why: 'build up = ค่อย ๆ เพิ่มความแข็งแรงหรือระยะทาง เหมาะกับการเริ่มปั่นระยะสั้น' },
    ] },

  { id: 'cam-p1-02', part: 1, level: 'B2', title: 'The value of failure', minutes: 8,
    text: 'Most of us are afraid of failing, yet many successful people say that their biggest mistakes were also their best teachers. When a project falls {1} of expectations, it forces us to look again at our assumptions. Researchers who have {2} the careers of entrepreneurs report that those who recovered from early setbacks often became more {3} in later years. This does not mean that we should go {4} of our way to fail. Instead, we should be ready to {5} the blame when things go wrong and then ask what can be learnt. Schools could play a part by {6} pupils that mistakes are a normal part of learning. Unfortunately, many students are so {7} with marks that they avoid challenges altogether. As a result, they miss the {8} to grow.',
    gaps: [
      { options: ['short', 'low', 'down', 'behind'], answer: 0, chunk: 'fall short of (expectations)', cue: 'ไม่ถึงความคาดหวัง',
        why: 'fall short of = ไม่ถึงระดับที่คาดไว้ (fall short of expectations) fall behind ใช้กับกำหนดเวลาหรือคนอื่น' },
      { options: ['studied', 'learned', 'taught', 'trained'], answer: 0, chunk: 'study the careers of …', cue: 'ศึกษาเส้นทางอาชีพของ …',
        why: 'นักวิจัย (researchers) ศึกษา (studied) เส้นทางอาชีพ ส่วน learned/taught/trained ไม่ใช้กับ the careers' },
      { options: ['resilient', 'resistant', 'reluctant', 'resentful'], answer: 0, chunk: 'become more resilient', cue: 'ฟื้นตัวจากอุปสรรคได้ดีขึ้น',
        why: 'resilient = ฟื้นตัวเร็วหลังเจอปัญหา ตรงกับ recovered from early setbacks resistant ต้องตามด้วย to' },
      { options: ['out', 'over', 'off', 'round'], answer: 0, chunk: 'go out of your way to …', cue: 'อุตส่าห์ทำเป็นพิเศษเพื่อ …',
        why: 'go out of one’s way to do something = ตั้งใจพยายามเป็นพิเศษ เป็นสำนวนตายตัว' },
      { options: ['accept', 'confess', 'suffer', 'catch'], answer: 0, chunk: 'accept the blame', cue: 'ยอมรับว่าเป็นความผิดของตน',
        why: 'accept the blame = ยอมรับว่าตนผิด (ใช้ take the blame ได้เช่นกัน) ส่วน confess ต้องตามด้วย to หรือ that และ suffer/catch ไม่เข้ากับ blame' },
      { options: ['reminding', 'remembering', 'recalling', 'repeating'], answer: 0, chunk: 'remind someone that …', cue: 'เตือนให้นึกได้ว่า …',
        why: 'remind + คน + that … ถูกรูปที่สุด remember/recall ไม่มีกรรมที่เป็นคนในโครงสร้างนี้' },
      { options: ['obsessed', 'addicted', 'devoted', 'dedicated'], answer: 0, chunk: 'be obsessed with …', cue: 'ถูกครอบงำด้วย … มากเกินไป',
        why: 'obsessed with = หมกมุ่นกับสิ่งใด ส่วน addicted/devoted/dedicated ใช้กับ to จึงไม่เข้ากับ with' },
      { options: ['opportunity', 'ability', 'occasion', 'event'], answer: 0, chunk: 'miss the opportunity to …', cue: 'พลาดโอกาสที่จะ …',
        why: 'opportunity to + กริยา = โอกาสที่จะทำ ส่วน ability = ความสามารถ (ความหมายไม่เข้ากับ miss) และ occasion/event ไม่ใช่ความหมาย "โอกาสที่จะ"' },
    ] },

  /* ───────────────────────── Part 2 ───────────────────────── */
  { id: 'cam-p2-01', part: 2, level: 'B1+', title: 'A weekend market', minutes: 8,
    text: 'Every Saturday morning, a small market takes place in front {1} the town hall. People come from all over the area to buy fresh vegetables, cheese and bread. I have been going there {2} I was a child, and I still love it. My grandmother used to take me, and she always bought a bag of oranges {3} us to share. These days, I go with my friends. We usually have coffee at a stall run {4} an old couple who have made the best coffee in town for thirty years. {5} the weather is bad, fewer people come, but the market never closes. Last month it rained heavily, and {6} was only one customer at our favourite stall — me! The owner was so pleased that he gave me {7} free cake. I think it is the friendly atmosphere that makes the market so special, and I hope it will carry {8} for many more years.',
    gaps: [
      { accept: ['of'], cat: 'preposition', why: 'in front of = ด้านหน้าของ (วลีบุพบทตายตัว)' },
      { accept: ['since'], cat: 'grammar', why: 'have been going ... since + จุดเวลาในอดีต (since I was a child) ใช้กับ present perfect' },
      { accept: ['for'], cat: 'preposition', why: 'a bag of oranges for us to share = ถุงส้มสำหรับพวกเรา for + คน + to + กริยา' },
      { accept: ['by'], cat: 'preposition', why: 'run by = ดำเนินกิจการโดย (ประโยค passive แบบย่อ: a stall (which is) run by …)' },
      { accept: ['when', 'if', 'whenever'], cat: 'cohesion', why: 'ขึ้นต้นอนุประโยคเงื่อนไข/เวลา: When / If / Whenever the weather is bad … ใช้ได้ทั้งสามคำ' },
      { accept: ['there'], cat: 'grammar', why: 'there was only one customer = มีลูกค้าเพียงคนเดียว (there + be) เป็นประธานเทียม' },
      { accept: ['a', 'some', 'one'], cat: 'article', why: 'gave me a free cake / some free cake / one free cake ใช้ได้ (cake นับได้และนับไม่ได้ตามความหมาย)' },
      { accept: ['on'], cat: 'grammar', why: 'carry on = ดำเนินต่อไป (วลีกริยา) ในที่นี้คือตลาดยังคงเปิดต่อไปอีกหลายปี' },
    ] },

  { id: 'cam-p2-02', part: 2, level: 'B2', title: 'Working from home', minutes: 8,
    text: 'Since the pandemic, working from home {1} become a normal option for many employees. Some people say they are more productive at home, {2} others complain that they miss the chance to chat with colleagues. According to one survey, workers who spend {3} least two days a week in the office report the highest levels of satisfaction. Managers, {4} the other hand, often worry about how to keep a team together when its members rarely meet. {5} though video calls help, they cannot completely replace face-to-face conversation. Companies are therefore trying to find a balance, {6} that employees can enjoy flexibility without losing contact with one another. It remains to be {7} whether this compromise will last. What is certain is that the way we think about work will never be {8} same again.',
    gaps: [
      { accept: ['has'], cat: 'grammar', why: 'working from home (เอกพจน์) + has become ใช้ present perfect เพราะมี since the pandemic' },
      { accept: ['while', 'whereas', 'but', 'although', 'though'], cat: 'cohesion', why: 'เปรียบเทียบสองฝ่ายที่ตรงข้ามกัน: some people … while/whereas others … (but, although, though ก็ใช้ได้)' },
      { accept: ['at'], cat: 'preposition', why: 'at least = อย่างน้อย (วลีตายตัว)' },
      { accept: ['on'], cat: 'preposition', why: 'on the other hand = ในอีกด้านหนึ่ง (วลีเชื่อมตายตัว)' },
      { accept: ['even'], cat: 'cohesion', why: 'even though = ถึงแม้ว่า (ใช้ even นำหน้า though เพื่อเน้นความขัดแย้ง)' },
      { accept: ['so', 'such'], cat: 'cohesion', why: 'so that + ประโยค = เพื่อที่ว่า … (บอกจุดประสงค์) ส่วน such that ใช้ได้แต่เป็นทางการและพบน้อยกว่า' },
      { accept: ['seen'], cat: 'grammar', why: 'It remains to be seen whether … = ยังต้องดูต่อไปว่า … (สำนวนตายตัว)' },
      { accept: ['the'], cat: 'article', why: 'the same = เหมือนเดิม ต้องมี the เสมอ (never be the same again)' },
    ] },

  /* ───────────────────────── Part 3 ───────────────────────── */
  { id: 'cam-p3-01', part: 3, level: 'B1+', title: 'A young inventor', minutes: 8,
    text: 'Last year, a fifteen-year-old girl from our city won a national prize for her {1}, a simple device that helps blind people cross the road safely. She says the idea came to her after a friend was nearly hit by a car in her {2}. The device is {3} cheap to make, and it is also very {4} because it works in all kinds of weather. A local company was so {5} that it offered her a place on a training scheme. She is now {6} planning how to bring her product to the market. Many people have praised her {7}, but she says she could never have succeeded without the {8} of her teachers.',
    gaps: [
      { base: 'INVENT', accept: ['invention'], why: 'หลัง her ต้องเป็นคำนาม: invent → invention (สิ่งประดิษฐ์)' },
      { base: 'NEIGHBOUR', accept: ['neighbourhood', 'neighborhood'], why: 'in her ___ = ในย่านที่เธออยู่ → neighbourhood (neighbour + hood)' },
      { base: 'SURPRISE', accept: ['surprisingly'], why: 'ขยายคำคุณศัพท์ cheap ต้องใช้คำวิเศษณ์: surprisingly cheap' },
      { base: 'RELY', accept: ['reliable'], why: 'very ___ ต้องการคำคุณศัพท์: rely → reliable (พึ่งพาได้)' },
      { base: 'IMPRESS', accept: ['impressed'], why: 'was so ___ that … = ประทับใจมาก (ความรู้สึกของบริษัท) ใช้ impressed ไม่ใช่ impressive' },
      { base: 'CARE', accept: ['carefully'], why: 'ขยายกริยา planning ต้องใช้คำวิเศษณ์: carefully planning' },
      { base: 'IMAGINE', accept: ['imagination'], why: 'หลัง her ต้องเป็นคำนาม: imagine → imagination (จินตนาการ)' },
      { base: 'ENCOURAGE', accept: ['encouragement'], why: 'หลัง the ต้องเป็นคำนาม: encourage → encouragement (กำลังใจ)' },
    ] },

  { id: 'cam-p3-02', part: 3, level: 'B2', title: 'The rise of online shopping', minutes: 8,
    text: 'The {1} of online shopping has grown rapidly over the past decade. Many traditional shops find it hard to remain {2} with websites that can sell goods at lower prices. Customers can compare prices in seconds and are often {3} by the opinions of people they have never met. However, the {4} of home delivery has a hidden cost. Packaging waste has become a serious {5} problem, and some experts argue that companies should be legally {6} to reduce the amount of plastic they use. Others believe that the {7} of shoppers care more about price than about the planet. Whatever happens, online shopping is likely to remain a {8} part of our lives.',
    gaps: [
      { base: 'POPULAR', accept: ['popularity'], why: 'หลัง The ต้องเป็นคำนาม: popular → popularity' },
      { base: 'COMPETE', accept: ['competitive'], why: 'remain ___ with … ต้องการคำคุณศัพท์: compete → competitive (แข่งขันได้)' },
      { base: 'INFLUENCE', accept: ['influenced'], why: 'are often ___ by … เป็นรูป passive ต้องใช้ past participle: influenced' },
      { base: 'CONVENIENT', accept: ['convenience'], why: 'หลัง the ต้องเป็นคำนาม: convenient → convenience (ความสะดวก)' },
      { base: 'ENVIRONMENT', accept: ['environmental'], why: 'ขยายคำนาม problem ต้องใช้คำคุณศัพท์: environment → environmental' },
      { base: 'REQUIRE', accept: ['required'], why: 'legally ___ to … = ถูกกฎหมายบังคับให้ … ใช้ past participle: required' },
      { base: 'MAJOR', accept: ['majority'], why: 'the ___ of shoppers = คนส่วนใหญ่ ต้องเป็นคำนาม: major → majority' },
      { base: 'SIGNIFY', accept: ['significant'], why: 'a ___ part = ส่วนที่สำคัญ ต้องการคำคุณศัพท์: signify → significant' },
    ] },

  /* ───────────────────────── Part 4 ───────────────────────── */
  { id: 'cam-p4-01', part: 4, level: 'B1+', title: 'Key word transformations — set 1', minutes: 12,
    items: [
      { first: 'I haven’t seen Tom for three years.', key: 'LAST', second: 'The ___ Tom was three years ago.',
        accept: ['last time I saw', 'last time that I saw'], why: 'The last time I saw Tom = ครั้งสุดท้ายที่เห็นทอม ใช้ past simple (saw) เพราะบอกเวลาในอดีต (three years ago)' },
      { first: 'Although it was raining, we went for a walk.', key: 'DESPITE', second: 'We went for a walk ___ rain.',
        accept: ['despite the'], why: 'despite + คำนาม (the rain) ต่างจาก although ที่ตามด้วยประโยค' },
      { first: '"Shall I carry your bag?" he asked me.', key: 'OFFERED', second: 'He ___ my bag.',
        accept: ['offered to carry'], why: 'offer to + กริยา = เสนอที่จะทำ (offered to carry)' },
      { first: 'I last played tennis five years ago.', key: 'NOT', second: 'I ___ tennis for five years.',
        accept: ['have not played', 'haven’t played'], why: 'last … five years ago → ผ่านมา 5 ปีแล้วที่ไม่ได้เล่น ใช้ present perfect ปฏิเสธ + for: have not played (haven’t นับ 2 คำ)' },
      { first: 'I have never taken a more difficult exam than this one.', key: 'MOST', second: 'This is ___ exam I have ever taken.',
        accept: ['the most difficult'], why: 'ขั้นสุดกับคำคุณศัพท์ยาว: the most difficult + ... I have ever taken' },
      { first: 'You must not use your phone during the test.', key: 'ALLOWED', second: 'You ___ your phone during the test.',
        accept: ['are not allowed to use', 'aren’t allowed to use'], why: 'must not = ไม่ได้รับอนุญาต → are not allowed to + กริยา (aren’t นับเป็น 2 คำ)' },
    ] },

  { id: 'cam-p4-02', part: 4, level: 'B2', title: 'Key word transformations — set 2', minutes: 12,
    items: [
      { first: '"I didn’t break the window," said Emma.', key: 'DENIED', second: 'Emma ___ the window.',
        accept: ['denied breaking', 'denied having broken', 'denied she broke', 'denied that she broke'], why: 'deny + V-ing (หรือ having + V3) หรือ deny + (that) + ประโยค = ปฏิเสธว่าไม่ได้ทำ' },
      { first: 'It’s possible that she missed the train.', key: 'MIGHT', second: 'She ___ the train.',
        accept: ['might have missed'], why: 'might have + V3 = อาจจะ (เดาเรื่องในอดีต)' },
      { first: 'They say the manager is going to resign.', key: 'SAID', second: 'The manager ___ going to resign.',
        accept: ['is said to be'], why: 'โครงสร้าง passive รายงาน: is said to be + …' },
      { first: 'I regret not studying harder at school.', key: 'WISH', second: 'I ___ harder at school.',
        accept: ['wish I had studied', 'wish I’d studied'], why: 'wish + past perfect = เสียดายเรื่องในอดีต (I’d = I had นับ 2 คำ)' },
      { first: 'Despite the heavy traffic, we arrived on time.', key: 'ALTHOUGH', second: 'We arrived on time ___ was heavy.',
        accept: ['although the traffic'], why: 'although + ประโยค (the traffic was heavy) ต่างจาก despite ที่ตามด้วยคำนาม' },
      { first: 'Tom is not accustomed to getting up early.', key: 'USED', second: 'Tom ___ up early.',
        accept: ['is not used to getting', 'isn’t used to getting'],
        why: 'be accustomed to = be used to + V-ing ปฏิเสธ: is not used to getting (5 คำ) ถ้าเขียน isn’t used to getting นับ 4 คำ' },
    ] },

  /* ───────────────────────── Part 6 ───────────────────────── */
  { id: 'cam-p6-01', part: 6, level: 'B2', title: 'The last bakery', minutes: 10,
    text: 'When the old bakery in Alderford closed in 2015, nobody expected it to open again. Its owner, Mr Davies, had baked bread there for forty years, but his hands had become too stiff for kneading dough, and none of his children wanted to take over the business. {1} For months, villagers had to drive twelve kilometres to the nearest town to buy a simple loaf of bread.\n\nThen, last spring, a young woman called Hannah Price happened to walk past the empty building. {2} Within a week, she had phoned the estate agent, and within a month she had signed the papers.\n\nThe first weeks were exhausting. Hannah got up at three every morning to light the ovens, and she often fell asleep on a flour sack in the afternoon. {3} But gradually, the smell of fresh bread began to draw people back into the street.\n\nThe turning point came when Mr Davies himself walked in one Saturday morning. {4} He stayed for an hour, showing her tricks that he had learnt over four decades: how to judge the heat of an oven with the back of the hand, and when to leave a dough alone.\n\nToday, the bakery is the busiest place in Alderford. {5} Hannah has even begun to run weekend courses for children, and she has hired two local teenagers to help in the shop.\n\nNot everyone is happy about the changes in the village. {6} Still, most residents agree that the bakery has given Alderford something that money could not buy.',
    sentences: [
      'Hannah was nervous, expecting him to criticise the changes she had made to his old shop.',
      'Few customers came at first, and some villagers doubted that the shop could survive.',
      'The shop’s windows were soon covered with brown paper, and a “For Sale” sign appeared above the door.',
      'People queue out of the door before it opens at seven, and the bread often sells out by ten o’clock.',
      'She had trained as a baker in France, but until that moment she had never thought of running a shop of her own.',
      'Mr Davies, meanwhile, spends most of his mornings fishing at the river.',
      'A few neighbours complain about the noise of the delivery van early in the morning.',
    ],
    answers: [2, 4, 1, 0, 3, 6],
    whys: [
      'หลังจากร้านปิดเพราะไม่มีคนสืบทอด ประโยค C บอกผลต่อเนื่อง (หน้าต่างติดกระดาษ ป้ายขาย) แล้วจึงต่อด้วย "For months, villagers had to drive…"',
      'ประโยค E บอกประวัติของ Hannah ("She had trained as a baker… until that moment") ต่อจากการที่เธอเดินผ่านร้าน และต่อด้วย "Within a week, she had phoned…" ที่แสดงการตัดสินใจเปลี่ยนไป',
      'ประโยค B อธิบายว่าทำไมเธอเหนื่อยจนหลับตอนบ่าย (ลูกค้ามาน้อย) และเชื่อมกับ "But gradually…" ที่ตามมา',
      'ประโยค A ใช้ him / his old shop ชี้กลับไปที่ Mr Davies ที่เพิ่งเดินเข้ามา และ "He stayed for an hour" ต่อได้ทันที',
      'ประโยค D อธิบายว่า "busiest place" หมายถึงอะไร และ "Hannah has even begun…" ใช้ even เพื่อเพิ่มความสำเร็จต่อจากนั้น',
      'ประโยค G เป็นข้อเสียของการเปลี่ยนแปลง และ "Still, most residents agree…" แย้งกลับในแง่บวก ส่วนประโยค F (Mr Davies ตกปลา) ไม่ต่อกับช่องใดเลย',
    ] },

  /* ───────────────────────── Part 7 ───────────────────────── */
  { id: 'cam-p7-01', part: 7, level: 'B2', title: 'Volunteering abroad: four experiences', minutes: 10,
    lead: 'Which volunteer',
    sections: [
      { id: 'A', title: 'Marta', text: 'I spent six months teaching English at a village school in Nepal. The classrooms had no heating, and in winter the children wore their coats all day. I had expected the work to be tiring, but what really surprised me was how much I learnt from them: they taught me to cook local dishes and to be patient. I came home with less money than I left with, but I wouldn’t change a thing. I still write to two of my pupils every month.' },
      { id: 'B', title: 'Jon', text: 'I joined a turtle protection project in Costa Rica because I wanted a break from my office job. Our days started at four, when we walked along the beach looking for nests. Honestly, I found the routine boring after the first week, and I nearly left. Then one night we watched hundreds of baby turtles reach the sea, and I changed my mind completely. I’m now saving up to go back next year, this time for a full year.' },
      { id: 'C', title: 'Priya', text: 'My company lets staff spend two weeks a year working for a charity, so I helped to build a playground at an orphanage in Peru. I’m no builder, so I mostly carried bricks and made tea! The language barrier was the hardest part: I had learnt some Spanish, but I couldn’t understand the local accent. Even so, the manager has asked me to return, and I’m thinking about it. What I valued most was seeing a finished playground on the last day.' },
      { id: 'D', title: 'Tomás', text: 'After retiring, I wanted to use my skills, so I spent three months as an accountant for a small charity in Kenya. They had never had anyone who could organise their finances properly. I stayed with a local family, which was a wonderful way to understand the culture, although I missed my own bed at first. The charity has since started paying me to keep working for them online, which I never expected. I would recommend volunteering to anyone with the time.' },
    ],
    statements: [
      { text: 'was glad to see something they had helped to build', answer: 'C', why: 'Priya: "seeing a finished playground on the last day" = เห็นสิ่งที่ช่วยกันสร้างเสร็จแล้ว' },
      { text: 'nearly gave up early in the project', answer: 'B', why: 'Jon: "I found the routine boring after the first week, and I nearly left"' },
      { text: 'found it difficult to understand the people they met', answer: 'C', why: 'Priya: "I couldn’t understand the local accent"' },
      { text: 'has been offered paid work to continue after leaving', answer: 'D', why: 'Tomás: "The charity has since started paying me to keep working for them online"' },
      { text: 'has been invited back by the organisation', answer: 'C', why: 'Priya: "the manager has asked me to return"' },
      { text: 'plans to stay longer on a future trip', answer: 'B', why: 'Jon: "saving up to go back next year, this time for a full year"' },
      { text: 'lived with a local family', answer: 'D', why: 'Tomás: "I stayed with a local family"' },
      { text: 'had to put up with cold conditions', answer: 'A', why: 'Marta: "no heating… the children wore their coats all day"' },
      { text: 'is still in touch with people from the project', answer: 'A', why: 'Marta: "I still write to two of my pupils every month"' },
      { text: 'was taught new skills by the people they had come to help', answer: 'A', why: 'Marta: "they taught me to cook local dishes and to be patient" = ได้รับการสอนทักษะใหม่จากคนที่ไปช่วย' },
    ] },
];
