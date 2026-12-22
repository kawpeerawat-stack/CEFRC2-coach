// ชื่อเฉพาะภาษาไทยที่ระบบถอดเสียงภาษาอังกฤษไม่รู้จัก (v18) — ใช้เพื่อ "ไม่หักคะแนน" ตอนฝึกพูด
// หลัก: ชื่อไทยออกเสียงแบบไทยถือว่าถูก ไม่ต้องดัดเสียงให้เครื่องฟังออก
// ชื่อที่ไม่อยู่ในรายการนี้ ผู้ใช้กดเพิ่มเองได้จากหน้าผลการฝึก (เก็บในค่าตั้ง thaiNames ไม่อยู่ในไฟล์นี้)

/** จังหวัด ภูมิภาค เทศกาล และคำไทยที่ใช้ทับศัพท์บ่อย (ตัวพิมพ์เล็ก เว้นวรรคตามที่เขียนจริง) */
export const THAI_NAMES = `
amnat charoen|ang thong|ayutthaya|phra nakhon si ayutthaya|bangkok|bueng kan|buriram|buri ram|chachoengsao|chai nat|chainat|chaiyaphum|chanthaburi|chiang mai|chiang rai|chonburi|chon buri|chumphon
kalasin|kamphaeng phet|kanchanaburi|khon kaen|krabi|lampang|lamphun|loei|lopburi|lop buri|mae hong son|maha sarakham|mahasarakham|mukdahan
nakhon nayok|nakhon pathom|nakhon phanom|nakhon ratchasima|nakhon sawan|nakhon si thammarat|nan|narathiwat|nong bua lamphu|nong bua lam phu|nong khai|nonthaburi
pathum thani|pattani|phang nga|phatthalung|phayao|phetchabun|phetchaburi|phichit|phitsanulok|phrae|phuket|prachinburi|prachin buri|prachuap khiri khan|ranong|ratchaburi|rayong|roi et
sa kaeo|sakon nakhon|samut prakan|samut sakhon|samut songkhram|saraburi|satun|sing buri|singburi|sisaket|si sa ket|songkhla|sukhothai|suphan buri|suphanburi|surat thani|surin
tak|trang|trat|ubon|ubon ratchathani|udon|udon thani|uthai thani|uttaradit|yala|yasothon|korat|hat yai|pattaya|hua hin
isan|isaan|esan|lanna|songkran|loy krathong|loi krathong|makha bucha|visakha bucha|wai khru|wai kru|khao phansa|ok phansa|bun bang fai
`.trim().split(/[|\n]/).map((s) => s.trim()).filter(Boolean);

/** ลงท้ายแบบชื่อโรงเรียน/สถานที่/ชื่อคนไทย ใช้กับคำที่ขึ้นต้นด้วยตัวพิมพ์ใหญ่และยาว 6 ตัวอักษรขึ้นไปเท่านั้น */
export const THAI_ENDINGS = /(?:nar[ei]e|naree|nari|wit+h?aya[a-z]*|ph?it+h?ayas[a-z]*|ph?it+h?ayak[a-z]*|suksa|buri|thani|chai|sak|porn|phon|pong|phong|korn|wat)$/;

/** คำขึ้นต้นตัวพิมพ์ใหญ่ที่ไม่ใช่ชื่อไทย: ไม่เสนอปุ่ม "เป็นชื่อเฉพาะไทย" */
export const NOT_THAI = new Set(`i a an the and but or so if as at in on of to for from by with my your his her its our their we you he she it they this that these those there here
what who whom whose which where when why how is are was were am be been do does did have has had can could will would shall should may might must not no yes please let
english thai thailand asia asian asean britain british america american american's school university college province district city village department ministry education office
teacher director student students grade mr mrs ms miss dr sir madam monday tuesday wednesday thursday friday saturday sunday january february march april may june july august september october november december
cambridge ielts toeic cefr google facebook line youtube internet covid one two three first second third next last today tomorrow yesterday now then after before during although because however while since`.split(/\s+/));
