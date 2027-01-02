// สรุปการฝึกเป็นข้อความล้วน สำหรับคัดลอกส่งให้ Claude วิจารณ์ — ไม่แตะ DOM / DB (ส่งข้อมูลเข้ามา) จึงทดสอบด้วย Node ได้
// ไม่มี API key และไม่มีงานเขียน/คำพูดฉบับเต็ม (มีจำนวน คะแนน และตัวอย่างข้อผิดพลาดสั้น ๆ ที่ผู้ใช้เก็บไว้ในคลัง)
import { habitStats, dueRedo } from './habits-engine.js';
import { reviewStats } from './review-engine.js';
import { findHabit } from './data/habits.js';
import { doneSteps, lessonDone, nextPhrase } from './phrase-engine.js';
import { PHRASE_LESSONS, PHRASE_STEPS } from './data/phrases.js';
import { topicStats } from './grammar-engine.js';
import { patternStats } from './fixer-engine.js';
import { partStats } from './cambridge-engine.js';
import { addDays } from './dates.js';
import { drillStats, topConfusions } from './drill-engine.js';
import { labStats, overuse } from './frames-engine.js';
import { fnById } from './data/frames.js';
import { pronStats } from './pron-engine.js';
import { ieltsStats, mockStats, causesFor, steadyAt } from './ielts-engine.js';
import { c1Stats } from './c1-engine.js';
import { lessonStatus, speakPosition } from './lessons-engine.js';
import { passes } from './path-engine.js';
import { mainStatus, unitProgress, unitNumbers, coreStats, partFacts } from './unit-engine.js';
import { UNITS } from './data/units.js';
import { WRITE_LESSONS } from './data/lessons-write.js';
import { SPEAK_LESSONS, SPEAK_STEPS, PASS_WORDS, PASS_CHUNKS, PASS_TALKS } from './data/lessons-speak.js';
import { shortStats } from './short-engine.js';
import { findMove } from './data/c1moves.js';
import { SPOKEN_MOVES, findSpoken } from './data/c1speak.js';

export const APP_VERSION = 'v31';
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
const mmss = (sec) => `${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, '0')}`;
const hm = (min) => `${Math.floor(min / 60)} ชม. ${Math.round(min % 60)} นาที`;
const cut = (s, n = 110) => (String(s).length > n ? String(s).slice(0, n - 1) + '…' : String(s));
const day = (iso) => String(iso || '').slice(0, 10);

/**
 * @param d { today, days, sessions, attempts, errors, vault, drills?, framelog?, pronwords?, ieltsTarget?, c1log?, submissions, grammarProgress, grammarFlags,
 *            readingItems, camTasks, camParts, grammarItems, grammarTopics }
 */
export function buildReport(d) {
  const days = d.days || 14;
  const since = addDays(d.today, -(days - 1));
  const inWin = (iso) => day(iso) >= since && day(iso) <= d.today;
  const L = [];
  const section = (t) => { L.push('', `## ${t}`); };

  L.push(
    `# สรุปการฝึก C2 Coach (${APP_VERSION}) — สร้างเมื่อ ${d.today} · ช่วงข้อมูลเวลาฝึก ${days} วันล่าสุด (${since} ถึง ${d.today})`,
    'หมายเหตุ: ไม่มี API key และไม่มีงานเขียน/คำพูดฉบับเต็ม แต่มีตัวอย่างข้อผิดพลาดสั้น ๆ ที่เก็บไว้ในคลัง (อาจเป็นประโยคจากงานของคุณครู) ตัวเลขทั้งหมดมาจากการฝึกในแอป (ไม่ใช่ผลสอบทางการ)',
    '',
    '[คำขอถึง Claude] โปรดวิจารณ์การฝึกของฉันอย่างตรงไปตรงมาจากข้อมูลด้านล่าง ไม่ต้องเอาใจ: (1) จุดอ่อนที่ข้อมูลสนับสนุนจริง (2) สิ่งที่ควรเพิ่ม ลด หรือเปลี่ยนในการฝึกและในแอป (3) สิ่งที่ข้อมูลยังไม่พอจะสรุป — โปรดแยกให้ชัดว่าข้อไหน "ข้อมูลบอกชัด" และข้อไหน "เป็นการเดา"');

  /* 1) เวลาฝึก */
  const sess = d.sessions.filter((s) => s.date >= since && s.date <= d.today);
  const mins = sess.reduce((a, s) => a + s.minutes, 0);
  const daysUsed = new Set(sess.map((s) => s.date)).size;
  const byModule = {};
  sess.forEach((s) => { byModule[s.module] = (byModule[s.module] || 0) + s.minutes; });
  section('1) เวลาฝึก');
  L.push(`- รวม ${hm(mins)} (${sess.length} ครั้ง) · ฝึก ${daysUsed} วันจาก ${days} วัน`);
  L.push(`- แยกโมดูล: ${Object.entries(byModule).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${Math.round(v)} น.`).join(' · ') || 'ไม่มี'}`);

  /* 2) Reading Lab */
  const reading = d.attempts.filter((a) => a.module === 'reading').sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  section('2) Reading Lab (ตั้งแต่เริ่มใช้)');
  if (!reading.length) L.push('- ยังไม่เคยทำ');
  const readIds = [...new Set(reading.map((a) => a.itemId))];
  for (const id of readIds) {
    const runs = reading.filter((a) => a.itemId === id);
    const item = (d.readingItems || []).find((x) => x.id === id);
    const first = runs[0]; const last = runs[runs.length - 1];
    L.push(`- ${id}${item ? ` "${item.title}" (${item.level})` : ''}: ${runs.length} ครั้ง · ครั้งแรก ${first.score}/${first.total} → ล่าสุด ${last.score}/${last.total} · เวลาล่าสุด ${mmss(last.durationSec || 0)}${item ? ` (กำหนด ${item.minutes} น.)` : ''}`);
  }

  /* 3) Cambridge Lab */
  const cam = d.attempts.filter((a) => a.module === 'cambridge').sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  section('3) Cambridge Lab (ตั้งแต่เริ่มใช้)');
  if (!cam.length) L.push('- ยังไม่เคยทำ');
  else {
    for (const s of partStats(cam, d.camTasks)) {
      const rec = d.camTasks.filter((t) => t.part === s.part).map((t) => t.minutes);
      const recSec = Math.round((rec.reduce((x, y) => x + y, 0) / rec.length) * 60);
      L.push(`- ${d.camParts[s.part].name}: ทำ ${s.runs} ครั้ง (${s.tasks} ชุด) · ถูกสะสม ${s.right}/${s.total} (${pct(s.right, s.total)}%) · เวลาเฉลี่ย ${mmss(s.avgSec)} (แนะนำ ${mmss(recSec)})`);
    }
    const lastByTask = new Map();
    cam.forEach((a) => lastByTask.set(a.itemId, a));
    L.push('- ครั้งล่าสุดของแต่ละชุด (ข้อที่ผิด):');
    for (const [id, a] of lastByTask) {
      const wrong = (a.detail || []).filter((x) => !x.ok).map((x) => x.n);
      L.push(`  · ${id} (${day(a.createdAt)}): ${a.score}/${a.total} · ${mmss(a.durationSec || 0)}${wrong.length ? ` · ผิดข้อ ${wrong.join(',')}` : ''}`);
    }
  }

  /* 4) Grammar Lab */
  const gAttempts = d.attempts.filter((a) => a.module === 'grammar').sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const diags = gAttempts.filter((a) => a.itemId === 'diagnostic');
  section('4) Grammar Lab');
  if (diags.length) L.push(`- Diagnostic: ${diags.map((a) => `${day(a.createdAt)} ${a.score}/${a.total}${a.estimate ? ` (${a.estimate})` : ''}`).join(' → ')}`);
  else L.push('- ยังไม่เคยทำ Diagnostic');
  const stats = topicStats(d.grammarItems, d.grammarTopics, d.grammarProgress || {});
  const withData = stats.filter((s) => s.seen > 0).map((s) => ({ ...s, th: d.grammarTopics.find((t) => t.id === s.id).th }));
  if (withData.length) {
    L.push('- ความแม่นยำสะสมรายหัวข้อ (ต่ำ → สูง):');
    withData.sort((a, b) => a.accuracy - b.accuracy).forEach((s) => L.push(`  · ${s.th}: ${pct(s.right, s.seen)}% (ตอบ ${s.seen} ครั้ง, ทำแล้ว ${s.tried}/${s.total} ข้อ, ผิดล่าสุด ${s.wrongNow} ข้อ)`));
  }
  if ((d.grammarFlags || []).length) L.push(`- เฉลยที่แจ้งว่าน่าสงสัย: ${d.grammarFlags.join(', ')}`);

  /* 5) คลังข้อผิดพลาด */
  const errs = d.errors.filter((e) => !e.resolved).sort((a, b) => b.count - a.count || String(b.lastSeen).localeCompare(String(a.lastSeen)));
  section(`5) คลังข้อผิดพลาดที่ยังไม่แก้ (${errs.length} รายการ) — 12 อันดับที่ผิดซ้ำมากสุด`);
  if (!errs.length) L.push('- ไม่มี');
  errs.slice(0, 12).forEach((e) => L.push(`- ×${e.count} [${e.category}] ${cut(e.wrong)} → ${cut(e.correct)}`));
  const cats = {};
  errs.forEach((e) => { cats[e.category] = (cats[e.category] || 0) + e.count; });
  const thaiPat = patternStats(d.submissions.filter((s) => s.module === 'fixer' && !s.output?.isMock));
  if (thaiPat.length) L.push(`- รูปแบบอิทธิพลภาษาไทยที่ AI พบจาก "ประโยคของฉัน": ${thaiPat.map((x) => `${x.label} ${x.count}`).join(' · ')}`);
  if (errs.length) L.push(`- รวมจำนวนครั้งที่ผิดแยกหมวด: ${Object.entries(cats).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(' · ')}`);

  /* 6) คลังวลี */
  const due = d.vault.filter((c) => c.due <= d.today).length;
  const bySrc = {};
  d.vault.forEach((c) => { const k = String(c.source || 'อื่น ๆ').split(':')[0]; bySrc[k] = (bySrc[k] || 0) + 1; });
  section('6) คลังวลี');
  L.push(`- ทั้งหมด ${d.vault.length} วลี · ถึงกำหนดทบทวน ${due} · แหล่งที่มา: ${Object.entries(bySrc).map(([k, v]) => `${k} ${v}`).join(' · ') || '—'}`);

  /* 6.5) ฝึกพูด/พิมพ์ตามจนผ่าน (ไม่ใส่เนื้อประโยค มีแค่จำนวนและคำที่พลาด) */
  if ((d.drills || []).length) {
    const ds = drillStats(d.drills, d.today, d.thaiNames || []);
    const conf = topConfusions(d.drills, 5, d.thaiNames || []);
    section('6.5) ฝึกพูด/พิมพ์ตามจนผ่าน');
    L.push(`- ประโยคทั้งหมด ${ds.total} · ผ่านแล้ว ${ds.passed} · กำลังเรียน ${ds.learning} · ถึงกำหนดวันนี้ ${ds.due}`);
    if (ds.topMisses.length) L.push(`- คำที่พลาดบ่อย: ${ds.topMisses.slice(0, 6).map((m) => `${m.word} ×${m.count}`).join(' · ')}`);
    if (conf.length) L.push(`- คำที่ตั้งใจพูด→ระบบฟังเป็น (ตัวชี้จากเครื่องถอดเสียง ไม่ใช่คะแนนออกเสียง): ${conf.map((c) => `${c.target}→${c.heard} ×${c.count}`).join(' · ')}`);
  }

  /* 6.6) Frame Lab (ไม่ใส่เนื้อประโยค/คำที่เติม มีแค่จำนวน ชื่อโครง และหน้าที่ที่ใช้โครงเดียวซ้ำ) */
  if ((d.framelog || []).length) {
    const fl = labStats(d.framelog);
    const ow = overuse(d.framelog);
    const fOver = ow.filter((w) => w.kind === 'frame');
    const sOver = ow.filter((w) => w.kind === 'slot');
    section('6.6) Frame Lab (จำโครง เติมช่องเอง)');
    L.push(`- ฝึกแล้ว ${fl.rounds} รอบ (${fl.attempts} คำตอบ) · จำโครงได้แล้ว ${fl.learned}/${fl.total} · เคยใช้แต่ยังไม่แม่น ${fl.seen} · ${fl.recentN} คำตอบล่าสุดผ่านด้านโครงสร้าง ${fl.recentOk}`);
    L.push('- หมายเหตุ: "ผ่าน" = ใช้โครงถูกและเติมช่องครบเท่านั้น ไม่ได้ตัดสินว่าคำที่เติมถูกหรือเป็นธรรมชาติ');
    if (fOver.length) L.push(`- ใช้โครงเดียวซ้ำเกินไป: ${fOver.map((w) => `${fnById(w.fn).en} → ${w.frameId} (${w.count}/${w.of})`).join(' · ')}`);
    if (sOver.length) L.push(`- เติมช่องด้วยข้อความเดิมซ้ำ ${sOver.length} แบบ (ไม่แสดงเนื้อหา)`);
  }

    /* 6.7) ห้องฝึกออกเสียง (ไม่ใส่คำหรือประโยค มีแค่จำนวน ผลการทบทวนเป็นการประเมินตัวเอง) */
  if ((d.pronwords || []).length) {
    const ps = pronStats(d.pronwords, d.today);
    section('6.7) ห้องฝึกออกเสียง (คำที่ติดดาวว่ายาก)');
    L.push(`- คำที่ติดดาวไว้ ${ps.total} คำ · ถึงกำหนดทบทวน ${ps.due} · คล่องแล้ว (ทบทวนห่าง ≥ 15 วัน) ${ps.fluent} · ลืมซ้ำ (≥ 2 ครั้ง) ${ps.struggling}`);
    L.push('- หมายเหตุ: ผลทบทวนเป็นการประเมินตัวเองจากการฟังเทียบต้นแบบ ไม่ใช่ผลวิเคราะห์เสียงของจริง');
  }

  /* 6.8) IELTS: ค่าประมาณ band จากโหมด IELTS และผลข้อสอบจำลองแบบตัวเลข (ไม่ใส่งานเขียน/คำพูด) */
  const ist = ieltsStats(d.submissions);
  const mockItems = [['listening', 'Listening'], ['reading', 'Reading'], ['writing', 'Writing'], ['speaking', 'Speaking']]
    .map(([id, name]) => ({ id, name, st: mockStats(d.attempts, `ielts-academic/${id}`) })).filter((x) => x.st.n);
  if (ist.total || mockItems.length) {
    const target = Number(d.ieltsTarget) || 7;
    const b = (v) => (Number.isFinite(v) ? v.toFixed(1) : '—');
    const critTxt = (c) => Object.entries(c).map(([k, v]) => `${k.toUpperCase()} ${v}`).join(' · ');
    section(`6.8) IELTS (เป้าซ้อม ${b(target)} ต่อทักษะ)`);
    L.push('- หมายเหตุ: band จากโหมด IELTS เป็นค่าประมาณของ AI เทียบเกณฑ์สาธารณะ ไม่ใช่คะแนนจริง และไม่นับผลโหมดจำลอง · Speaking ยังไม่รวมการออกเสียง');
    if (ist.writing.n) L.push(`- Writing ค่าประมาณ ${ist.writing.n} ครั้ง · 3 ครั้งล่าสุด: ${ist.writing.last.map(b).join(', ')}${steadyAt(ist.writing.last, target).met ? ' (ถึงเป้าครบ 3 ครั้ง)' : ''} · เฉลี่ยรายเกณฑ์: ${critTxt(ist.writing.crit)}`);
    if (ist.speaking.n) L.push(`- Speaking ค่าประมาณ ${ist.speaking.n} ครั้ง · 3 ครั้งล่าสุด: ${ist.speaking.last.map(b).join(', ')} · เฉลี่ยรายเกณฑ์: ${critTxt(ist.speaking.crit)}`);
    mockItems.forEach(({ id, name, st }) => {
      const last = st.last.map((x) => [x.score != null ? `${x.score}/${x.total ?? 40}` : '', x.band != null ? `band ${b(x.band)}` : ''].filter(Boolean).join(' ')).join(' | ');
      const causes = st.causes.map((c) => `${causesFor(id).find((x) => x.id === c.id)?.th || c.id} ${c.count}`).join(' · ');
      L.push(`- ข้อสอบจำลอง ${name}: บันทึก ${st.n} ครั้ง · 3 ครั้งล่าสุด ${last || '—'}${st.minScore != null ? ` · ต่ำสุด ${st.minScore}/40` : ''}${causes ? ` · สาเหตุข้อผิด (5 ครั้งล่าสุด): ${causes}` : ''}`);
    });
  }

  /* 6.9) ยกระดับเป็น C1: สถานะกลวิธี (ชื่อกลวิธีและจำนวนเท่านั้น ไม่มีประโยค) */
  const c1 = c1Stats(d.c1log || []);
  if (c1.upgrades || c1.transfers || c1.scans) {
    const names = (ids) => ids.map((id) => findMove(id)?.en || id).join(', ') || '—';
    section('6.9) กลวิธีเขียนระดับ C1');
    L.push(`- ใช้เองแล้ว ${c1.summary.used}/${c1.summary.total} · ฝึกแล้ว ${c1.summary.practised} · เห็นแล้ว ${c1.summary.seen} · ยังไม่เคยเห็น ${c1.summary.unseen}`);
    L.push(`- ยกระดับย่อหน้า ${c1.upgrades} ครั้ง · ฝึกกับเรื่องใหม่ ${c1.transfers} ครั้ง ผ่าน ${c1.transferOk} · ตรวจงานเขียน ${c1.scans} ชิ้น (ไม่นับโหมดจำลอง)`);
    L.push(`- ใช้เองในงานเขียนแล้ว: ${names(c1.used)}`);
    L.push(`- ฝึกผ่านแต่ยังไม่พบในงานเขียน: ${names(c1.practised)}`);
  }
  const c1s = c1Stats(d.c1log || [], SPOKEN_MOVES, 'speak');
  if (c1s.upgrades || c1s.transfers || c1s.scans) {
    const sn = (ids) => ids.map((id) => findSpoken(id)?.en || id).join(', ') || '—';
    const recall = (d.c1log || []).filter((r) => r.track === 'speak' && r.kind === 'upgrade' && !r.isMock).flatMap((r) => r.items);
    section('6.9b) กลวิธีพูดระดับ C1 (จาก transcript)');
    L.push(`- ใช้เองแล้ว ${c1s.summary.used}/${c1s.summary.total} · ฝึกแล้ว ${c1s.summary.practised} · เห็นแล้ว ${c1s.summary.seen} · ยังไม่เคยเห็น ${c1s.summary.unseen}`);
    L.push(`- ยกระดับคำพูด ${c1s.upgrades} ครั้ง (${recall.length} จุด, พูดได้โดยไม่ดูสคริปต์ ${recall.filter((i) => i.recallPass).length} จุด) · ฝึกกับคำถามใหม่ ${c1s.transfers} ครั้ง ผ่าน ${c1s.transferOk} · ตรวจ transcript ${c1s.scans} ชิ้น`);
    L.push(`- ใช้เองตอนพูดแล้ว: ${sn(c1s.used)} · ฝึกผ่านแต่ยังไม่พบตอนพูดจริง: ${sn(c1s.practised)}`);
  }

  /* 6.10) เขียนสั้นรายวัน (ตัวเลขเท่านั้น) */
  const sw = shortStats(d.submissions || [], d.today, addDays, d.days || 14);
  if (sw.total) {
    const pc = (v) => (v == null ? '—' : `${v}%`);
    section(`6.10) เขียนสั้นรายวัน (${d.days || 14} วันล่าสุด)`);
    L.push(`- เขียน ${sw.recent} ชิ้นใน ${sw.daysWritten} วัน · ติดกันตอนนี้ ${sw.streak} วัน · ระดับที่เปิด ${sw.tier} · เฉลี่ย ${sw.avgWords ?? '—'} คำ`);
    L.push(`- ตรวจด้วย Claude ${sw.checked} ชิ้น: ผ่าน ${pc(sw.passRate)} · ครบ 3 ประเด็น ${pc(sw.pointsRate)} · น้ำเสียงเหมาะ ${pc(sw.registerRate)} · ข้อผิดรวม ${sw.errors} จุด`);
  }

  /* 6.11) บทเรียน (v17 · ตัวเลขเท่านั้น ไม่มีประโยคของคุณครู) */
  const lr = (d.c1log || []).filter((r) => r.kind === 'lesson');
  if (lr.length) {
    const opts = { minWords: PASS_WORDS, minChunks: PASS_CHUNKS, needTalks: PASS_TALKS };
    const doneW = WRITE_LESSONS.filter((l) => lessonStatus(l, lr, 'write') === 'done').map((l) => l.no);
    const doneS = SPEAK_LESSONS.filter((l) => lessonStatus(l, lr, 'speak', opts) === 'done').map((l) => l.no);
    const hidden = lr.filter((r) => r.step === 'hidden');
    const talks = lr.filter((r) => r.step === 'talk');
    const real = talks.filter((r) => r.check && !r.check.isMock);
    const c1items = real.flatMap((r) => r.check.c1 || []);
    const avgW = talks.length ? Math.round(talks.reduce((a, r) => a + (r.words || 0), 0) / talks.length) : null;
    section('6.11) บทเรียน');
    const pos = speakPosition(lr, SPEAK_LESSONS, SPEAK_STEPS, opts);
    L.push(`- ตำแหน่งสายพูด: ${pos.lesson ? `บท ${pos.lesson.no}/${SPEAK_LESSONS.length} ขั้น ${pos.step.no}/${SPEAK_STEPS.length} (${pos.step.th})` : 'ครบทุกบท'} · ผ่านแล้ว ${pos.doneSteps}/${pos.totalSteps} ขั้น · ข้ามไว้ ${pos.per.reduce((a, x) => a + x.steps.filter((s) => s.state === 'skipped').length, 0)} ขั้น`);
    L.push(`- สายเขียน: ผ่านบท ${doneW.join(', ') || '—'} จาก ${WRITE_LESSONS.length} บท · ฝึกแบบซ่อนคลังคำ ${hidden.length} รอบ${hidden.length ? ` (ล่าสุด ${hidden[hidden.length - 1].score}/${hidden[hidden.length - 1].total})` : ''}`);
    L.push(`- สายพูด: ผ่านบท ${doneS.join(', ') || '—'} จาก ${SPEAK_LESSONS.length} บท · พูดจับเวลา ${talks.length} ครั้ง เฉลี่ย ${avgW ?? '—'} คำ`);
    L.push(`- ตรวจด้วย Claude ${real.length} ครั้ง: ประโยคที่ถูกแก้ ${real.reduce((a, r) => a + (r.check.items || []).length, 0)} · ฉบับ C1 ${c1items.length} ประโยค พูดจากความจำผ่าน ${c1items.filter((i) => i.recallPass).length} · กลวิธี C1 ที่ใช้เอง ${real.reduce((a, r) => a + (r.check.used || []).length, 0)} ครั้ง`);
  }

  /* 6.12) 4 ทักษะรายวัน (v20) */
  {
    const src = { attempts: d.attempts || [], c1log: d.c1log || [], submissions: d.submissions || [] };
    const done = passes(src); const rest = new Set(d.restDays || []);
    const list = Array.from({ length: days }, (_, i) => addDays(d.today, i - days + 1)).filter((x) => !d.dailyStart || x >= d.dailyStart).map((x) => ({ ...mainStatus(src, x, { mode: d.mainPath || 'unit', today: d.today, done }), rest: rest.has(x) }));
    if (list.length) {
      section('6.12) ผ่านครบ 4 ส่วนรายวัน');
      L.push(`- ครบ ${list.filter((x) => x.full).length} จาก ${list.length} วัน · วันพัก ${list.filter((x) => x.rest && !x.full).length} วัน`);
      const four = list.filter((x) => !x.unit); const un = list.filter((x) => x.unit);
      for (const [th, l] of [['เส้นทาง 4 ทักษะ', four], ['หน่วยการเรียน', un]]) if (l.length) L.push(`- ${th} ${l.length} วัน: ${l[0].skills.map((s, k) => `${s.th} ${l.filter((x) => x.skills[k].passed).length}`).join(' · ')}`);
      const focus = (d.c1log || []).filter((r) => r.kind === 'day' && !r.isMock && r.review?.focus).sort((a, b) => a.day.localeCompare(b.day)).slice(-5);
      focus.forEach((r) => L.push(`  · ${r.day} ผ่าน ${r.passed}/4 · เรื่องที่ควรแก้: ${r.review.focus}`));
    }
  }

  /* 6.13) ไวยากรณ์ของฉัน (v22 · ตัวเลขเท่านั้น) */
  {
    const hs = habitStats({ submissions: d.submissions || [], c1log: d.c1log || [] }, d.today, 14);
    const mine = (d.errors || []).filter((e) => e.sentence);
    if (hs.pieces || mine.length || d.habitFocus) {
      section('6.13) ไวยากรณ์ของฉัน (14 วันล่าสุด)');
      if (d.habitFocus?.ids) L.push(`- จุดเน้นสัปดาห์นี้: ${d.habitFocus.ids.map((id) => findHabit(id)?.th || id).join(' · ')}`);
      if (hs.pieces) L.push(`- ข้อผิด ${hs.rate} จุดต่อ 100 คำ (งานฉบับแรก ${hs.pieces} ชิ้น ${hs.words} คำ ตรวจด้วย Claude)${hs.old != null ? ` · ช่วงก่อนหน้า ${hs.old}` : ''}`, `- แยกชนิด (จุดต่อ 100 คำ): ${hs.rows.filter((r) => r.n).map((r) => `${r.th} ${r.rate}`).join(' · ') || 'ไม่มี'}`);
      if (mine.length) L.push(`- ประโยคที่เคยผิด: แก้ได้แล้ว ${mine.filter((e) => e.resolved).length}/${mine.length} · ถึงกำหนดวันนี้ ${dueRedo(mine, d.today).length} · จากการพูด ${mine.filter((e) => e.skill === 'speak').length}`);
      const rs = reviewStats(d.c1log); if (rs.total || rs.skipped) L.push(`- ด่านทบทวนก่อนบทเรียน: ทำครบ ${rs.rounds} ครั้ง ข้าม ${rs.skipped} · ถูก ${rs.ok}/${rs.total} ข้อ`);
    }
  }

  /* 6.14) วลี C1 (v23 · ตัวเลขและชื่อโครงเท่านั้น) */
  {
    const pr = (d.c1log || []).filter((r) => r.kind === 'lesson' && r.track === 'phrase');
    if (pr.length) {
      const nx = nextPhrase(pr); const use = pr.filter((r) => r.step === 'use'); const cnt = {};
      use.forEach((r) => (r.used || []).forEach((f) => { cnt[f] = (cnt[f] || 0) + 1; }));
      section('6.14) วลี C1');
      L.push(`- ผ่านแล้ว ${PHRASE_LESSONS.filter((l) => lessonDone(pr, l.id)).length}/${PHRASE_LESSONS.length} บท · ${PHRASE_LESSONS.reduce((a, l) => a + doneSteps(pr, l.id).size, 0)}/${PHRASE_LESSONS.length * PHRASE_STEPS.length} ขั้น · ${nx ? `ตอนนี้บท ${nx.lesson.no} ขั้น ${nx.step.no}` : 'ครบทุกบทที่เปิด'}`);
      if (use.length) L.push(`- ใช้จริง ${use.length} ชิ้น (เขียน ${use.filter((r) => r.skill === 'write').length} · พูด ${use.filter((r) => r.skill === 'speak').length}) · โครงที่ใช้: ${Object.entries(cnt).sort((a, b) => b[1] - a[1]).map(([f, n]) => `${f} ×${n}`).join(' · ')}`);
    }
  }

  /* 6.15) หน่วยการเรียน (v30 · ตัวเลขเท่านั้น ไม่มีประโยคหรือข้อมูลโรงเรียน) */
  for (const u of UNITS) {
    const rows = (d.c1log || []).filter((r) => r.kind === 'unit' && r.unitId === u.id); if (!rows.length) continue;
    const p = unitProgress(d.c1log, u); const n = unitNumbers(d.c1log, u, p.run); const pc = (x) => (x ? `${x.clean}/${x.total}` : '–'); const st = [...coreStats(d.c1log, u).entries()]; const weak = st.filter(([, s]) => !s.last).map(([id]) => id);
    section(`6.15) หน่วย ${u.no}: ${u.title}`);
    L.push(`- ${p.finished ? 'เรียนครบ 12 วัน' : `วันที่ ${p.day}/12`}${p.run > 1 ? ` (รอบ ${p.run})` : ''} · ช่วงที่เสร็จ ${p.doneParts.reduce((a, b) => a + b, 0)}/48 · ประโยคที่เปลี่ยนเป็นเรื่องของตัวเอง ${new Set(rows.filter((r) => r.part === 'core' && r.ok && !r.same).map((r) => r.item)).size}`);
    if (st.length) L.push(`- ประโยคแกน: นึกเองได้ ${st.reduce((a, [, s]) => a + s.ok, 0)}/${st.reduce((a, [, s]) => a + s.n, 0)} ครั้ง${weak.length ? ` · ครั้งล่าสุดยังไม่ได้: ${weak.join(' ')}` : ''}`);
    L.push(`- ประโยคที่ถูกทั้งประโยค: วันแรก (พูดไม่เตรียม) ${pc(n.before)} · วันจบหน่วย พูด ${pc(n.speak)} เขียน ${pc(n.write)} · ประโยคแกนวันจบหน่วย ${n.core ? `${n.core.ok}/20` : '–'}`);
    rows.filter((r) => r.unitDay && r.done).sort((a, b) => String(a.doneAt).localeCompare(String(b.doneAt))).slice(-8).forEach((r) => L.push(`  · วัน ${r.unitDay} ${r.part}: ${partFacts(r).facts.join(' · ') || 'เสร็จ'}`));
  }

  /* 7) งานเขียน/พูด/ข้อสอบจำลอง */
  const subs = d.submissions.filter((s) => inWin(s.createdAt));
  section(`7) งานเขียน/พูด/Mediation ที่ส่งใน ${days} วัน`);
  if (!subs.length) L.push('- ไม่มี');
  else {
    const bm = {};
    subs.forEach((s) => { bm[s.module] = (bm[s.module] || 0) + 1; });
    L.push(`- จำนวน: ${Object.entries(bm).map(([k, v]) => `${k} ${v}`).join(' · ')}`);
    subs.filter((s) => s.result).slice(-6).forEach((s) => {
      const r = s.result;
      L.push(`  · ${day(s.createdAt)} ${s.module}/${s.taskType || ''} ${s.level || ''} ฉบับที่ ${s.version}: รวม ${r.total ?? 'N/A'}/100 · ระดับ ${r.overallLabel || r.overall || '—'}${r.isMock ? ' · ผู้ประเมินจำลอง (ไม่นับเป็นหลักฐาน)' : ''}`);
    });
  }
  const mocks = d.attempts.filter((a) => a.module === 'mock').slice(-5);
  if (mocks.length) L.push(`- ข้อสอบจำลอง/ข้อสอบตัวอย่างที่บันทึกไว้: ${mocks.map((m) => `${day(m.createdAt)} ${m.formatName || ''} ${m.sectionName || ''} ${m.scoreText || (Number.isFinite(m.band) ? `band ${m.band}` : '—')}`).join(' | ')}`);

  L.push('', '— จบสรุป —');
  return L.join('\n');
}
