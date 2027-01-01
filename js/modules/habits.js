// ไวยากรณ์ของฉัน (v22): จุดเน้นประจำสัปดาห์ · ฝึกจับผิดจากความคิดภาษาไทย · แก้ประโยคที่เคยผิด (1/3/7 วัน) · ข้อผิดต่อ 100 คำ
import { h, card, btn, link, badge, notice, toast, add, fill, uid, fmtNum } from '../ui.js';
import { getAll, put } from '../db.js';
import { refresh } from '../router.js';
import { logSession } from '../sessions.js';
import { todayISO, fmtDate } from '../dates.js';
import { shuffle } from '../grammar-engine.js';
import { topicById } from '../data/grammar.js';
import { HABITS, findHabit, itemsOf } from '../data/habits.js';
import { habitStats, itemOk, REDO_DAYS, CHECKS } from '../habits-engine.js';
import { currentFocus, setFocus, loadWriting, readyQueue, storeExercise } from '../habits-api.js';
import { pickReview, dueList } from '../review-engine.js';
import { reviewBox, saveResult } from '../review-gate.js';
import { makeVoice } from '../voice.js';

export const title = 'ไวยากรณ์ของฉัน';
const BASE = '/habits';
const PRACTICE_PASS = 6;

export async function render(root, params) {
  if (params.mode === 'practice' && findHabit(params.id)) return practice(root, findHabit(params.id));
  if (params.mode === 'redo') return redo(root);
  if (params.mode) { add(root, h('h1', {}, 'ไม่พบหน้านี้'), link('← ไวยากรณ์ของฉัน', '#' + BASE)); return undefined; }
  return home(root);
}

const eg = (x) => h('p', { class: 'en', lang: 'en' }, h('del', {}, x.eg[0]), ' → ', h('ins', {}, x.eg[1]));
function links(x) {
  return h('div', { class: 'row wrap' },
    itemsOf(x.id).length > 0 && link(`ฝึกจับผิด ${itemsOf(x.id).length} ข้อ`, `#${BASE}/practice/${x.id}`, 'btn primary'),
    x.topics.map((t) => link(`ฝึกกฎ: ${topicById(t).th}`, `#/grammar/${t}`, 'btn')), (x.more || []).map(([t, href]) => link(t, href, 'btn')));
}

async function home(root) {
  const today = todayISO();
  const [data, errors, attempts] = await Promise.all([loadWriting(), getAll('errors'), getAll('attempts')]);
  const focus = await currentFocus(data);
  const st = habitStats(data, today);
  const due = dueList(errors, today, 'write');
  const parked = errors.filter((e) => e.parked && !e.resolved); const mine = errors.filter((e) => e.sentence && !e.parked); const waiting = mine.filter((e) => !e.resolved && e.due > today).sort((a, b) => a.due.localeCompare(b.due));
  const best = (id) => attempts.filter((a) => a.module === 'habits' && a.itemId === id).reduce((a, x) => Math.max(a, x.score), -1);
  const max = Math.max(1, ...st.rows.map((r) => r.rate || 0));
  const picker = h('div', { class: 'opts' }, HABITS.filter((x) => itemsOf(x.id).length).map((x) => h('label', {}, h('input', { type: 'checkbox', value: x.id, checked: focus.ids.includes(x.id), 'data-pick': x.id }), ' ', x.th)));

  add(root,
    h('h1', {}, title),
    h('p', { class: 'muted' }, 'คิดเป็นไทยแล้วแปล มักผิดแบบเดิมไม่กี่ชนิด หน้านี้ช่วยแก้ทีละชนิดจากงานของคุณครูเอง'),
    card('🎯 จุดเน้นสัปดาห์นี้',
      h('p', { class: 'muted' }, focus.from === 'work' ? 'เลือกจากชนิดที่ผิดบ่อยที่สุดในงาน 14 วันล่าสุด' : focus.from === 'manual' ? 'คุณครูเลือกเอง' : 'ค่าเริ่มต้น จะเปลี่ยนตามงานจริงเมื่อมีงานเขียนอย่างน้อย 2 ชิ้น'),
      focus.ids.map(findHabit).map((x) => h('div', { class: 'focus', 'data-focus': x.id }, h('h3', {}, x.th), h('p', {}, x.why), eg(x), h('p', {}, h('strong', {}, 'ก่อนส่งงาน: '), x.ask), links(x))),
      h('details', {}, h('summary', {}, 'เปลี่ยนจุดเน้น (เลือกได้ 1–2 ชนิด)'), picker,
        btn('ใช้ชนิดที่เลือก', async () => {
          const ids = [...picker.querySelectorAll('input:checked')].map((x) => x.value);
          if (!ids.length || ids.length > 2) { toast('เลือก 1–2 ชนิด'); return; }
          await setFocus(ids); toast('เปลี่ยนแล้ว ใช้ถึงวันอาทิตย์นี้'); refresh();
        }, 'small', { 'data-setfocus': '' }))),
    card(`🔄 แก้ประโยคที่เคยผิด (${due.length})`,
      due.length ? [h('p', {}, `ถึงกำหนดวันนี้ ${due.length} ประโยค ใช้เวลาราว ${Math.max(1, Math.round(due.length * 0.7))} นาที`), link('เริ่มแก้', `#${BASE}/redo`, 'btn primary')]
        : h('p', { class: 'muted' }, waiting.length ? `วันนี้ไม่มี · รอบถัดไป ${fmtDate(waiting[0].due)} (${waiting.length} ประโยคที่รออยู่)` : 'ยังไม่มี · ข้อผิดจาก "เขียนสั้น" และ "เขียนจริง" ท้ายบทเรียนจะเข้ามาเองเมื่อตรวจด้วย Claude'),
      mine.length > 0 && h('p', { class: 'muted' }, `แก้ได้แล้ว ${mine.filter((e) => e.resolved).length} จาก ${mine.length} ประโยค (แก้ถูกครบ ${REDO_DAYS.length} รอบ)`),
      parked.length > 0 && h('details', { 'data-parked': String(parked.length) }, h('summary', {}, `พักไว้ ${parked.length} ข้อ (ประโยคยาวเกินจำ หรือไม่แน่ใจว่าผิดจริง)`), h('p', { class: 'muted' }, 'ไม่ขึ้นในรอบทบทวน แต่ยังเก็บไว้'), h('ul', { class: 'list' }, parked.map((e) => h('li', { lang: 'en' }, h('del', {}, e.wrong), ' → ', h('ins', {}, e.correct)))))),
    card('📉 ข้อผิดต่อ 100 คำ',
      st.pieces ? [
        h('p', { 'data-rate': String(st.rate) }, h('strong', {}, `รวม ${fmtNum(st.rate, 1)} จุดต่อ 100 คำ`), ` จากงาน ${st.pieces} ชิ้น (${fmtNum(st.words)} คำ) ใน ${st.days} วันล่าสุด`, st.old != null && ` · ช่วงก่อนหน้า ${fmtNum(st.old, 1)}`),
        h('ul', { class: 'rates' }, st.rows.filter((r) => r.n || r.old).map((r) => h('li', { 'data-row': r.id }, h('span', {}, r.th), h('span', { class: 'bar', role: 'presentation' }, h('span', { style: `width:${Math.round(((r.rate || 0) / max) * 100)}%` })),
          h('span', {}, `${fmtNum(r.rate, 1)} `, r.old != null && h('small', { class: r.rate < r.old ? 'good-t' : 'muted' }, r.rate < r.old ? `ลดจาก ${fmtNum(r.old, 1)}` : r.rate > r.old ? `เพิ่มจาก ${fmtNum(r.old, 1)}` : 'เท่าเดิม'))))),
        h('p', { class: 'muted' }, 'นับเฉพาะฉบับแรกที่ Claude ตรวจจริง ไม่นับฉบับแก้ งานสั้นทำให้ตัวเลขแกว่ง ให้ดูแนวโน้มมากกว่าค่าของวันเดียว')]
        : h('p', { class: 'muted' }, 'ยังไม่มีงานที่ Claude ตรวจแบบแยกชนิด เริ่มนับจากงาน "เขียนสั้น" หรือ "เขียนจริง" ชิ้นถัดไป')),
    card('🧐 ฝึกจับผิด: คิดเป็นไทย เขียนเป็นอังกฤษ',
      h('p', { class: 'muted' }, 'ตรวจในเครื่อง ไม่ใช้เครดิต'),
      h('ul', { class: 'list' }, HABITS.filter((x) => itemsOf(x.id).length).map((x) => h('li', { 'data-habit': x.id }, h('strong', {}, x.th), ' ', focus.ids.includes(x.id) && badge('จุดเน้น', 'warn'), ' ', best(x.id) >= 0 && badge(`ดีที่สุด ${best(x.id)}/${itemsOf(x.id).length}`, best(x.id) >= PRACTICE_PASS ? 'good' : ''),
        eg(x), link('ฝึก', `#${BASE}/practice/${x.id}`, 'btn small'))))),
    card('วิธีเขียนโดยไม่แปลทีละคำ', h('ol', {},
      h('li', {}, 'ตอบ 3 ข้อก่อนเขียน: ใครเป็นประธาน ทำอะไร เมื่อไร'), h('li', {}, 'เลือกโครงประโยคที่เคยเรียน แล้วเติมคำ'), h('li', {}, 'เขียนรอบแรกให้จบ ยังไม่ต้องแก้'),
      h('li', {}, `ตรวจเอง ${CHECKS.length} จุดทีละเรื่อง: ${CHECKS.map((x) => x.th).join(' → ')}`), h('li', {}, 'แก้เองก่อนดูเฉลย'))));
}

/* ───────── ฝึกจับผิด ───────── */
function practice(root, x) {
  const t0 = Date.now(); const items = shuffle(itemsOf(x.id)); const state = items.map(() => null);
  const score = h('p', { class: 'score', role: 'status' }); const out = h('div'); let saved = false;
  const update = async () => {
    const done = state.filter((v) => v !== null).length; const ok = state.filter(Boolean).length;
    score.textContent = `ทำแล้ว ${done}/${items.length} · ถูก ${ok}`;
    if (done < items.length || saved) return;
    saved = true;
    await put('attempts', { id: uid(), module: 'habits', itemId: x.id, level: '', score: ok, total: items.length, answers: [], durationSec: Math.round((Date.now() - t0) / 1000), createdAt: new Date().toISOString(), detail: items.map((it, i) => ({ id: it.id, ok: !!state[i] })) });
    await logSession({ minutes: Math.max(1, Math.min(20, (Date.now() - t0) / 60000)), skill: 'writing', module: 'habits', kind: 'loop', note: `จับผิด: ${x.th}` });
    fill(out, notice(ok >= PRACTICE_PASS ? 'good' : 'warn', h('strong', {}, `ถูก ${ok}/${items.length} `), ok >= PRACTICE_PASS ? 'ใช้กฎนี้กับงานเขียนชิ้นถัดไปได้เลย' : 'อ่านเหตุผลของข้อที่ผิด แล้วลองใหม่อีกรอบ'),
      h('div', { class: 'row wrap' }, btn('ฝึกใหม่', () => { window.scrollTo(0, 0); refresh(); }), x.topics[0] && link(`ฝึกกฎเพิ่ม: ${topicById(x.topics[0]).th}`, `#/grammar/${x.topics[0]}`, 'btn'), link('กลับ', '#' + BASE, 'btn')));
  };
  add(root, h('p', {}, link('← ไวยากรณ์ของฉัน', '#' + BASE)), h('h1', {}, `จับผิด: ${x.th}`), notice('', x.why, h('br'), h('strong', {}, 'ดูอะไร: '), x.ask), score,
    h('ol', { class: 'practice' }, items.map((it, i) => {
      const ta = h('textarea', { lang: 'en', rows: 2, spellcheck: 'false', autocapitalize: 'off', value: it.wrong, 'aria-label': 'แก้ประโยคนี้' });
      const fb = h('div', { class: 'fb', role: 'status' }); let tries = 0;
      const end = (ok) => { if (!ok || tries > 1) storeExercise({ ex: { src: 'bank', i: it.id }, habit: x.id, prompt: it.wrong, answer: ta.value, right: it.right[0], why: it.why, self: ok });
        state[i] = ok; ta.readOnly = true; go.disabled = true; show.disabled = true; fill(fb, ok ? badge('ถูก', 'good') : badge('เฉลย'), ' ', h('ins', { lang: 'en' }, it.right[0]), h('p', { class: 'muted' }, it.why), it.right.length > 1 && h('details', {}, h('summary', {}, 'แบบอื่นที่ถูก'), h('ul', { lang: 'en' }, it.right.slice(1, 5).map((r) => h('li', {}, r))))); update(); };
      const go = btn('ตรวจ', () => {
        tries += 1; if (itemOk(it, ta.value)) { end(true); return; }
        fill(fb, badge('ยังไม่ถูก', 'warn'), ' ', ta.value.trim() === it.wrong ? 'ยังไม่ได้แก้ประโยค' : tries >= 2 ? 'ลองอีกครั้งหรือดูเฉลย' : 'แก้เฉพาะจุดที่ผิด ไม่ต้องเปลี่ยนคำอื่น');
      }, 'small primary', { 'data-check': '' });
      const show = btn('ดูเฉลย', () => end(false), 'small', { 'data-show': '' });
      return h('li', { 'data-item': it.id }, h('p', { class: 'thai-thought' }, '💭 ', it.th), ta, h('div', { class: 'row' }, go, show), fb);
    })), out);
  update();
}

/* ───────── แก้ประโยคที่เคยผิด ───────── */
async function redo(root) {
  const today = todayISO(); await readyQueue(today);
  const next = async () => { const errors = await getAll('errors'); return { list: pickReview({ errors, today, skill: 'write', size: 10, filler: false }), due: dueList(errors, today, 'write').length }; };
  const first = await next(); const cleanups = [];
  add(root, h('p', {}, link('← ไวยากรณ์ของฉัน', '#' + BASE)), h('h1', {}, 'แก้ประโยคที่เคยผิด'));
  if (!first.list.length) { add(root, h('p', { class: 'empty' }, 'วันนี้ไม่มีประโยคที่ต้องแก้')); return undefined; }
  const v = await makeVoice((fn) => cleanups.push(fn)); const box = h('div');
  add(root, h('p', { class: 'muted' }, `รอบ 1 ประโยคเดิม → รอบ 2 ประโยคใหม่ผิดแบบเดียวกัน → รอบ 3 หาจุดผิดเอง · ถูกครบ ${REDO_DAYS.length} รอบ (${REDO_DAYS.join(', ')} วัน) = จำได้แล้ว`), box);
  const show = ({ list, due }) => {
    const t0 = Date.now(); const out = h('div'); let left = list.length; let ok = 0;
    fill(box, due > list.length && h('p', { class: 'muted', 'data-due': String(due) }, `ถึงกำหนด ${due} ข้อ ชุดนี้ ${list.length} ข้อ`),
      h('ol', { class: 'practice' }, list.map((it) => reviewBox(it, { v, tag: 'li', attrs: { 'data-redo': it.id },
        onDone: async (res) => {
          await saveResult(it, res, today); left -= 1; ok += res === 'ok' ? 1 : 0; if (left) return;
          await logSession({ minutes: Math.max(1, Math.min(20, (Date.now() - t0) / 60000)), skill: 'writing', module: 'habits', kind: 'loop', note: 'แก้ประโยคที่เคยผิด' });
          const more = await next();
          fill(out, notice(ok === list.length ? 'good' : '', h('strong', {}, `นึกเองได้ ${ok}/${list.length} `), ok < list.length && 'ข้อที่ยังนึกเองไม่ได้จะกลับมาพรุ่งนี้ก่อนข้ออื่น'),
            h('div', { class: 'row wrap' }, more.list.length > 0 && btn(`ทำต่ออีก ${more.list.length} ข้อ`, () => { show(more); box.scrollIntoView({ block: 'start' }); }, '', { 'data-more': '' }), link('กลับหน้าวันนี้', '#/', 'btn')));
        } }))), out);
  };
  show(first);
  return () => cleanups.forEach((f) => f());
}
