// โมดูล 10 — Settings: AI provider, แผน, เป้าหมาย, สำรอง/กู้คืนข้อมูล
import { h, card, btn, field, select, notice, toast, add, confirmDialog, download } from '../ui.js';
import { getAll, getSetting } from '../db.js';
import { buildReport } from '../report.js';
import { READING_ITEMS } from '../data/reading.js';
import { CAM_TASKS, CAM_PARTS } from '../data/cambridge.js';
import { GRAMMAR_ITEMS, GRAMMAR_TOPICS } from '../data/grammar.js';
import { loadConfig, saveConfig, SKILLS, LEVELS } from '../config.js';
import { downloadBackup, importData, wipeAll } from '../backup.js';
import { fmtDate, todayISO } from '../dates.js';
import { refresh } from '../router.js';
import { ping, getLastRaw } from '../ai/claude.js';
import { planTotalHours } from '../planner.js';
import { getSyncConfig, getStatus, connect, disconnect, syncNow } from '../sync.js';

export const title = 'ตั้งค่า';

const EFFORT_OPTIONS = [['high', 'high — ละเอียด (แนะนำ)'], ['medium', 'medium'], ['xhigh', 'xhigh — ละเอียดมาก ช้าและแพงขึ้น'], ['max', 'max — สูงสุด'], ['low', 'low — เร็วและถูกสุด'], ['off', 'ไม่ส่งค่านี้ (ใช้ค่าเริ่มต้นของโมเดล)']];

/** สรุปการฝึกเป็นข้อความล้วน สำหรับคัดลอกส่งให้ Claude วิจารณ์ (ไม่มี API key / ไม่มีเนื้อหางาน) */
async function makeReport(days) {
  const [sessions, attempts, errors, vault, submissions, drills, framelog, pronwords, grammarProgress, grammarFlags, c1log, thaiNames, restDays, dailyStart, habitFocus] = await Promise.all([
    getAll('sessions'), getAll('attempts'), getAll('errors'), getAll('vault'), getAll('submissions'), getAll('drills'), getAll('framelog'), getAll('pronwords'),
    getSetting('grammarProgress', {}), getSetting('grammarFlags', []), getAll('c1log'), getSetting('thaiNames', []), getSetting('restDays', []), getSetting('dailyStart', null), getSetting('habitFocus', null),
  ]);
  const { ieltsTarget, mainPath } = await loadConfig();
  return buildReport({
    today: todayISO(), days, sessions, attempts, errors, vault, drills, framelog, pronwords, ieltsTarget, c1log, submissions, grammarProgress, grammarFlags, thaiNames, restDays, dailyStart, habitFocus, mainPath,
    readingItems: READING_ITEMS, camTasks: CAM_TASKS, camParts: CAM_PARTS, grammarItems: GRAMMAR_ITEMS, grammarTopics: GRAMMAR_TOPICS,
  });
}

async function copyText(text, area) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* ใช้วิธีสำรองด้านล่าง */ }
  area.focus(); area.select();
  try { return document.execCommand('copy'); } catch { return false; }
}

let syncFlash = null;   // ข้อความผลซิงก์ที่ต้องแสดงหลังวาดหน้าใหม่
/** การ์ด "ซิงก์ข้ามเครื่อง" — ผูกกับที่เก็บ GitHub แบบ Private ของผู้ใช้เอง */
async function syncCard() {
  const sc = await getSyncConfig();
  const lastErr = await getSetting('syncLastError', '');
  const repo = h('input', { type: 'text', spellcheck: 'false', autocomplete: 'off', autocapitalize: 'none', value: sc.repo, placeholder: 'kawpeerawat-stack/c2-coach-data' });
  const token = h('input', { type: 'password', autocomplete: 'off', spellcheck: 'false', value: '', placeholder: sc.enabled ? '(บันทึกไว้แล้ว — เว้นว่างเพื่อใช้ token เดิม)' : 'github_pat_…' });
  const out = h('div', { class: 'notice', role: 'status', hidden: true });
  const show = (cls, msg) => { out.hidden = false; out.className = 'notice ' + cls; out.textContent = msg; };
  const when = (iso) => { const d = new Date(iso); return `${fmtDate(iso)} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
  const st = getStatus();
  const lastAt = st.lastAt || (await getSetting('syncLastAt', ''));
  if (sc.enabled) {
    if (lastErr) show('bad', `ซิงก์ครั้งล่าสุดไม่สำเร็จ: ${lastErr}`);
    else show(lastAt ? 'good' : '', lastAt ? `เปิดซิงก์กับ ${sc.repo} · ซิงก์ล่าสุด ${when(lastAt)}` : `เปิดซิงก์กับ ${sc.repo} · ยังไม่ได้ซิงก์`);
  }
  if (syncFlash) { show('good', syncFlash); syncFlash = null; }
  const summarize = (r) => (r ? `ซิงก์สำเร็จ · ดึงจากเครื่องอื่น ${r.pulled} รายการ · ส่งขึ้นที่เก็บ ${r.pushed} ไฟล์` : 'ซิงก์สำเร็จ');
  async function run(fn, busy) {
    show('', busy);
    try { const r = await fn(); syncFlash = summarize(r); refresh(); }
    catch (e) { show('bad', String(e.message || e)); }
  }
  return card('ซิงก์ข้ามเครื่อง (iPad ↔ พีซี)',
    h('p', {}, 'ข้อมูลฝึกอยู่ในเบราว์เซอร์ของแต่ละเครื่อง จึงไม่เห็นกันเอง เปิดซิงก์เพื่อให้ผลฝึกจากเครื่องหนึ่งไปปรากฏอีกเครื่อง ข้อมูลเก็บในที่เก็บ GitHub แบบ Private ของคุณครูเอง (ไม่ผ่านเซิร์ฟเวอร์ของผู้พัฒนา)'),
    h('h3', {}, 'ตั้งค่าครั้งเดียว (ทำครั้งแรกที่เครื่องใดเครื่องหนึ่ง)'),
    h('ol', { class: 'sync-steps' },
      h('li', {}, 'ที่ github.com กด New repository ตั้งชื่อเช่น ', h('code', {}, 'c2-coach-data'), ' เลือก ', h('strong', {}, 'Private'), ' และติ๊ก Add a README file'),
      h('li', {}, 'Settings (รูปโปรไฟล์) → Developer settings → Personal access tokens → ', h('strong', {}, 'Fine-grained tokens'), ' → Generate new token'),
      h('li', {}, 'Repository access: ', h('strong', {}, 'Only select repositories'), ' → เลือก c2-coach-data · Permissions → Repository permissions → ', h('strong', {}, 'Contents: Read and write'), ' · ตั้งวันหมดอายุตามต้องการ (หมดอายุแล้วต้องสร้างใหม่)'),
      h('li', {}, 'คัดลอก token มาวางในช่องด้านล่างของ', h('strong', {}, 'แต่ละเครื่อง'), ' (ใช้ token ตัวเดียวกันได้) แล้วกดบันทึก')),
    notice('bad', 'ห้ามส่ง token ในแชต ไม่ว่ากับใคร และห้ามใส่ในไฟล์โค้ดหรือที่เก็บสาธารณะ ถ้าหลุด ให้ลบที่ GitHub แล้วสร้างใหม่ แอปจะไม่ซิงก์ถ้าที่เก็บเป็น Public'),
    field('ที่เก็บ GitHub (owner/repo)', repo),
    field('Token', token, 'เก็บในเบราว์เซอร์นี้เท่านั้น ไม่ซิงก์ และไม่รวมในไฟล์สำรอง'),
    h('div', { class: 'row' },
      btn(sc.enabled ? 'บันทึกและซิงก์ตอนนี้' : 'เชื่อมต่อและซิงก์ครั้งแรก', () => {
        const tk = token.value.trim() || sc.token;
        return run(() => connect(repo.value, tk), 'กำลังตรวจที่เก็บและซิงก์…');
      }, 'primary', { id: 'sync-connect' }),
      sc.enabled && btn('ซิงก์ตอนนี้', () => run(() => syncNow(), 'กำลังซิงก์…'), '', { id: 'sync-now' }),
      sc.enabled && btn('ปิดการซิงก์ในเครื่องนี้', async () => {
        if (!(await confirmDialog('ปิดซิงก์ในเครื่องนี้และลบ token ออกจากเครื่อง? ข้อมูลในเครื่องและในที่เก็บยังอยู่ครบ', 'ปิดซิงก์'))) return;
        await disconnect(); toast('ปิดซิงก์แล้ว'); refresh();
      }, 'danger')),
    out,
    h('h3', {}, 'ซิงก์อะไรบ้าง'),
    h('ul', {}, h('li', {}, 'ซิงก์: บันทึกเวลาฝึก, งานเขียน/พูด/Mediation พร้อมผลประเมินและ transcript, คลังวลี, คลังข้อผิดพลาด, ผลวัดระดับ, คะแนนข้อสอบ, ความคืบหน้า Grammar, แผนและเป้าหมาย'),
      h('li', {}, 'ไม่ซิงก์: API key และการตั้งค่า AI (แยกตามเครื่อง), ร่างงานเขียนที่ยังไม่ส่ง'),
      h('li', {}, 'ไฟล์เสียงไม่ถูกเก็บ: แอปเก็บเฉพาะ transcript ที่คุณครูตรวจแก้แล้ว ไม่เก็บตัวไฟล์เสียง')),
    h('p', { class: 'muted' }, 'ซิงก์อัตโนมัติตอนเปิดแอป หลังบันทึกข้อมูลสักครู่ และเมื่อกลับมาที่แท็บนี้ การซิงก์ครั้งแรกจะรวมข้อมูลสองเครื่องเข้าด้วยกัน ไม่ลบข้อมูลฝั่งใด ถ้าแก้รายการเดียวกันสองเครื่อง ฉบับที่แก้ทีหลังจะถูกเก็บ ควรดาวน์โหลดไฟล์สำรองไว้ก่อนซิงก์ครั้งแรก'));
}

export async function render(root) {
  const cfg = await loadConfig();

  // --- AI ---
  const provider = select([['mock', 'โหมดจำลอง (ไม่ใช้ AI จริง)'], ['claude', 'Claude API']], cfg.provider);
  const apiKey = h('input', { type: 'password', autocomplete: 'off', spellcheck: 'false', value: cfg.apiKey, placeholder: 'sk-ant-…' });
  const model = h('input', { type: 'text', spellcheck: 'false', value: cfg.model });
  const effort = select(EFFORT_OPTIONS, cfg.effort || 'high');
  const modelMs = h('input', { type: 'text', spellcheck: 'false', value: cfg.modelMilestone });
  const effortMs = select(EFFORT_OPTIONS, cfg.effortMilestone || 'high');
  // เลือก Claude API ให้อัตโนมัติเมื่อกรอก key (ลดความผิดพลาดที่ลืมสลับจากโหมดจำลอง)
  apiKey.addEventListener('input', () => { if (apiKey.value.trim() && provider.value === 'mock') provider.value = 'claude'; });
  const aiStatus = h('div', { class: 'notice', role: 'status' });
  const paintStatus = () => {
    const on = cfg2().provider === 'claude';
    aiStatus.className = 'notice ' + (on ? 'good' : 'warn');
    aiStatus.textContent = on ? `สถานะที่บันทึกไว้: ใช้ Claude API · ประจำวัน ${cfg2().model} · หลักไมล์ ${cfg2().modelMilestone}` : 'สถานะที่บันทึกไว้: โหมดจำลอง — คะแนนยังไม่ใช่การประเมินจริง เลือก "Claude API" ใส่ key แล้วกดบันทึก';
  };
  let saved = { provider: cfg.provider, model: cfg.model, modelMilestone: cfg.modelMilestone };
  const cfg2 = () => saved;
  paintStatus();
  const testOut = h('div', { class: 'notice', role: 'status', hidden: true });
  /** ทดสอบรุ่นหนึ่งด้วยคำขอสั้นมาก คืนข้อความหนึ่งบรรทัดและสถานะ (ไม่โยนข้อผิดพลาดออกไป เพื่อให้ทดสอบอีกรุ่นต่อได้) */
  async function testOne(label, key, mdl, eff) {
    try {
      const r = await ping({ apiKey: key, model: mdl, effort: eff });
      const dropped = r.effort === 'dropped';
      const ef = dropped ? ' · ⚠ API ไม่รับค่า effort จึงทดสอบโดยไม่ส่ง (ผลประเมินจริงจะใช้ค่าเริ่มต้นของโมเดล ไม่ใช่ที่ตั้งไว้)' : r.effort && r.effort !== 'off' ? ` · effort: ${r.effort}` : '';
      return { ok: !dropped, line: `${label}: ${mdl} ตอบกลับ "${r.reply}"${ef}` };
    } catch (e) { return { ok: false, bad: true, line: `${label}: ${mdl} ใช้ไม่ได้ — ${String(e.message || e)}` }; }
  }
  async function testConnection() {
    const key = apiKey.value.trim();
    const m1 = model.value.trim() || cfg.model; const e1 = effort.value;
    const m2 = modelMs.value.trim() || cfg.modelMilestone; const e2 = effortMs.value;
    testOut.hidden = false; testOut.className = 'notice'; testOut.textContent = 'กำลังทดสอบ…';
    const rs = [await testOne('ประจำวัน', key, m1, e1)];
    if (m2 !== m1 || e2 !== e1) rs.push(await testOne('หลักไมล์', key, m2, e2));   // ถ้าเหมือนกันทุกอย่าง ทดสอบครั้งเดียวพอ
    const anyBad = rs.some((r) => r.bad); const anyWarn = rs.some((r) => !r.ok);
    testOut.className = 'notice ' + (anyBad ? 'bad' : anyWarn ? 'warn' : 'good');
    testOut.replaceChildren(h('strong', {}, anyBad ? 'ทดสอบไม่ผ่านบางรุ่น' : 'เชื่อมต่อสำเร็จ'), ...rs.map((r) => h('div', {}, r.line)), h('div', {}, 'ถ้ายังเห็นโหมดจำลอง ให้กด "บันทึกการตั้งค่า AI"'));
  }
  // คำตอบดิบล่าสุดจาก AI (ไว้ไล่หาสาเหตุเมื่ออ่านผลไม่ได้) — อยู่ในแท็บนี้เท่านั้น ไม่เข้าไฟล์สำรอง
  function rawCard() {
    const r = getLastRaw();
    if (!r) return card('ข้อผิดพลาดล่าสุดของ AI', h('p', { class: 'muted' }, 'ยังไม่มีคำตอบจาก AI ในแท็บนี้'));
    const area = h('textarea', { readonly: true, rows: 8, 'aria-label': 'คำตอบดิบจาก AI' });
    area.value = r.text;
    const u = r.usage ? ` · token เข้า ${r.usage.input_tokens ?? '?'} / ออก ${r.usage.output_tokens ?? '?'}` : '';
    return card('ข้อผิดพลาดล่าสุดของ AI',
      h('p', { class: 'muted' }, `คำตอบล่าสุดเมื่อ ${r.at.slice(11, 19)} UTC · โมเดล ${r.model}${r.effort ? ` · effort: ${r.effort === 'dropped' ? 'ไม่ได้ส่ง (API ปฏิเสธ)' : r.effort === 'off' ? 'ปิด' : r.effort}` : ''} · หยุดเพราะ: ${r.stop || '—'}${u} · ยาว ${r.text.length} ตัวอักษร`),
      h('p', { class: 'muted' }, 'ถ้าผลประเมินอ่านไม่ได้ กดคัดลอกแล้วส่งให้ Claude ดูสาเหตุ (ข้อความนี้มีงานเขียนของคุณครู ไม่มี API key)'),
      area,
      btn('คัดลอกคำตอบดิบ', async () => { try { await navigator.clipboard.writeText(r.text); toast('คัดลอกแล้ว'); } catch { area.select(); toast('กด Ctrl+C เพื่อคัดลอก'); } }, ''));
  }
  const speechLang = select([['en-GB', 'English (UK)'], ['en-US', 'English (US)'], ['en-AU', 'English (Australia)']], cfg.speechLang);

  // --- แผน ---
  const force = h('input', { type: 'checkbox', checked: cfg.forceDaily !== false, id: 'force-daily' });
  force.addEventListener('change', async () => { await saveConfig({ forceDaily: force.checked }); toast(force.checked ? 'เปิดโหมดบังคับแล้ว' : 'ปิดโหมดบังคับแล้ว'); });
  const review = select([['3', '3 ข้อ (ราว 3 นาที)'], ['5', '5 ข้อ'], ['0', 'ปิด']], String(cfg.reviewCount ?? 3)); review.id = 'review-count';
  review.addEventListener('change', async () => { await saveConfig({ reviewCount: Number(review.value) }); toast('บันทึกแล้ว'); });
  const mainPath = select([['unit', 'หน่วยการเรียน: เรื่องเดียว 12 วัน (แนะนำ)'], ['four', '4 ทักษะแบบเดิม']], cfg.mainPath || 'unit'); mainPath.id = 'main-path';
  mainPath.addEventListener('change', async () => { await saveConfig({ mainPath: mainPath.value }); toast(mainPath.value === 'unit' ? 'เส้นทางหลัก: หน่วยการเรียน' : 'เส้นทางหลัก: 4 ทักษะ'); });
  const planStart = h('input', { type: 'date', value: cfg.planStart || todayISO() });
  const weeklyHours = h('input', { type: 'number', min: '1', max: '40', step: '0.5', inputmode: 'decimal', value: String(cfg.weeklyHours) });
  const startLevel = select(['A2', ...LEVELS], cfg.startLevel);
  const ieltsTarget = select(['5.5', '6.0', '6.5', '7.0', '7.5', '8.0', '8.5', '9.0'].map((v) => [v, v]), Number(cfg.ieltsTarget || 7).toFixed(1));
  const targets = SKILLS.map((x) => ({ id: x.id, th: x.th, input: select(LEVELS, cfg.targets[x.id] || 'C2') }));

  const file = h('input', { type: 'file', accept: 'application/json,.json' });

  // --- สรุปการฝึกสำหรับส่งให้ Claude ---
  const repDays = select([['7', '7 วันล่าสุด'], ['14', '14 วันล่าสุด'], ['30', '30 วันล่าสุด']], '14');
  const repArea = h('textarea', { readonly: true, style: 'min-height:14rem', lang: 'th', 'aria-label': 'สรุปการฝึก', hidden: true });
  const repButtons = h('div', { class: 'row', hidden: true });
  const repMake = btn('สร้างสรุป', async () => {
    repArea.value = await makeReport(Number(repDays.value));
    repArea.hidden = false; repButtons.hidden = false;
    toast('สร้างสรุปแล้ว กด "คัดลอก" แล้ววางในแชตกับ Claude');
  }, 'primary', { id: 'rep-make' });
  repButtons.append(
    btn('คัดลอก', async () => { toast((await copyText(repArea.value, repArea)) ? 'คัดลอกแล้ว — วางในแชตกับ Claude ได้เลย' : 'คัดลอกไม่สำเร็จ ให้เลือกข้อความแล้วคัดลอกเอง', 4500); }, '', { id: 'rep-copy' }),
    btn('ดาวน์โหลดเป็นไฟล์ .txt', () => download(`c2-coach-summary-${todayISO()}.txt`, repArea.value, 'text/plain'), ''));

  add(root,
    h('h1', {}, 'ตั้งค่า'),

    card('ต้องผ่านครบ 4 ส่วนทุกวัน', h('label', { class: 'choice' }, force, h('span', {}, h('strong', {}, 'โหมดบังคับ: '), 'กั้นหน้าฝึกเสริม (IELTS, Cambridge, ข้อสอบจำลอง, C1, งานเต็มรูปแบบ ฯลฯ) จนกว่าจะผ่าน ฟัง พูด อ่าน เขียน ของวันนั้น')),
      h('p', { class: 'muted' }, 'ปิดแล้วหน้าวันนี้ยังนับและประเมินเหมือนเดิม แค่ไม่กั้นหน้าอื่น')),

    card('ผู้ประเมิน (AI)',
      field('ผู้ให้บริการ', provider),
      field('API key', apiKey, 'เก็บไว้ในเบราว์เซอร์นี้เท่านั้น และไม่ถูกรวมในไฟล์สำรอง'),
      h('h3', {}, 'รุ่นประจำวัน (ใช้ตรวจทุกครั้งที่ไม่ได้ติ๊ก "ตรวจแบบหลักไมล์")'),
      field('ชื่อโมเดล', model, 'แนะนำ claude-sonnet-5-5 เปลี่ยนได้เมื่อมีโมเดลรุ่นใหม่'),
      field('ระดับ effort ของ AI', effort, 'ใช้กับโมเดลรุ่น 5 ขึ้นไป ยิ่งสูงยิ่งละเอียดแต่ช้าและใช้ token มากขึ้น ถ้าไม่ส่ง Opus 5.5 จะทำงานที่ระดับ medium'),
      h('h3', {}, 'รุ่นหลักไมล์ (ใช้เฉพาะครั้งที่ติ๊กตอนส่งงานเขียน/พูด/แก้ประโยค)'),
      field('ชื่อโมเดลหลักไมล์', modelMs, 'แนะนำ claude-opus-5-5 สำหรับงานสำคัญ เช่น งานที่จะเทียบความก้าวหน้า ถ้าตั้งเหมือนรุ่นประจำวันทุกอย่าง ตัวเลือกนี้จะไม่แสดงตอนส่งงาน'),
      field('ระดับ effort ของรุ่นหลักไมล์', effortMs),
      h('p', { class: 'muted' }, 'ราคาต่อ 1 ล้าน token ตามหน้าราคาของ Anthropic เมื่อ 21 ธ.ค. 2569: Sonnet 5.5 = $2 (เข้า) / $10 (ออก), Opus 5.5 = $4 / $20 ราคาอาจเปลี่ยน ตรวจล่าสุดที่ Console ของ Anthropic'),
      field('สำเนียงสำหรับระบบถอดเสียงและเสียงอ่าน', speechLang),
      aiStatus,
      notice('', 'ผู้ที่เข้าถึงอุปกรณ์นี้ได้จะอ่าน API key ได้ ควรใช้ key ที่ตั้งวงเงินจำกัดไว้ และอย่าใช้แอปนี้บนเครื่องสาธารณะ ค่าใช้จ่ายคิดตามการใช้งานจริงของ key นั้น'),
      h('div', { class: 'row' },
        btn('บันทึกการตั้งค่า AI', async () => {
          if (provider.value === 'claude' && !apiKey.value.trim()) { toast('ใส่ API key ก่อนเลือก Claude API'); return; }
          const mdl = model.value.trim() || cfg.model; const mdlMs = modelMs.value.trim() || cfg.modelMilestone;
          await saveConfig({ provider: provider.value, apiKey: apiKey.value.trim(), model: mdl, effort: effort.value, modelMilestone: mdlMs, effortMilestone: effortMs.value, speechLang: speechLang.value });
          saved = { provider: provider.value, model: mdl, modelMilestone: mdlMs };
          paintStatus();
          toast(provider.value === 'claude' ? 'บันทึกแล้ว — ตอนนี้ใช้ Claude API' : 'บันทึกแล้ว — ยังเป็นโหมดจำลอง');
        }, 'primary'),
        btn('ทดสอบการเชื่อมต่อ', testConnection, '')),
      testOut),

    await syncCard(),

    rawCard(),

    card('ทบทวนข้อผิดก่อนบทเรียน', field('จำนวนข้อก่อนบทเขียนและบทพูดครั้งแรกของวัน', review), h('p', { class: 'muted' }, 'ใช้ข้อผิดของคุณครูที่ถึงกำหนดก่อน ไม่พอจึงเติมข้อฝึกในแอป · ตรวจในเครื่อง ไม่ใช้เครดิต')),
    card('เส้นทางหลักของวัน', field('เส้นทาง', mainPath, 'หน่วยการเรียน = วันละ 4 ช่วง (ทวน รับเข้า เขียน พูด) เรื่องเดียวกัน · เปลี่ยนกลับได้ ผลที่ทำไว้ไม่หาย')),

    card('แผน 24 เดือน',
      h('div', { class: 'grid' }, field('วันเริ่มแผน', planStart), field('ชั่วโมงต่อสัปดาห์', weeklyHours), field('ระดับเริ่มต้น', startLevel)),
      h('p', { class: 'muted' }, `แผนปัจจุบัน: ${cfg.weeklyHours} ชม./สัปดาห์ × 48 สัปดาห์ × 2 ปี = ${planTotalHours(cfg)} ชั่วโมง`),
      h('h3', {}, 'ระดับเป้าหมายรายทักษะ'),
      h('div', { class: 'grid' }, targets.map((t) => field(t.th, t.input))),
      h('div', { class: 'grid' }, field('เป้า band IELTS ต่อทักษะ (ใช้ในโหมด IELTS และข้อสอบจำลอง)', ieltsTarget)),
      btn('บันทึกแผน', async () => {
        const w = Number(weeklyHours.value);
        if (!(w > 0) || !planStart.value) { toast('ตรวจสอบวันเริ่มแผนและจำนวนชั่วโมง'); return; }
        await saveConfig({ planStart: planStart.value, weeklyHours: w, startLevel: startLevel.value, ieltsTarget: Number(ieltsTarget.value), targets: Object.fromEntries(targets.map((t) => [t.id, t.input.value])) });
        toast('บันทึกแล้ว');
        refresh();
      }, 'primary')),

    card('สรุปการฝึกสำหรับให้ Claude วิจารณ์',
      h('p', {}, 'สร้างข้อความสรุปจากข้อมูลในเครื่องนี้ (เวลาฝึก คะแนนรายโมดูล ข้อผิดซ้ำ จุดอ่อนไวยากรณ์) แล้วคัดลอกไปวางในแชต เพื่อให้ Claude วิจารณ์ตรง ๆ ว่าควรเพิ่มหรือแก้อะไร'),
      notice('good', 'สรุปนี้ไม่มี API key และไม่มีงานเขียนหรือคำพูดฉบับเต็ม มีจำนวน คะแนน และตัวอย่างข้อผิดพลาดสั้น ๆ ที่เก็บไว้ในคลัง (อาจเป็นประโยคจากงานของคุณครู) ตรวจอ่านก่อนส่งได้ทุกครั้ง'),
      field('ช่วงเวลา (เฉพาะส่วนเวลาฝึก)', repDays),
      h('div', { class: 'row' }, repMake),
      repArea, repButtons),

    card('สำรองและกู้คืนข้อมูล',
      h('p', {}, 'ข้อมูลอยู่ในเบราว์เซอร์ของเครื่องนี้ ถ้าล้างข้อมูลเบราว์เซอร์หรือเปลี่ยนเครื่อง และยังไม่ได้เปิดซิงก์ ข้อมูลจะหาย ควรสำรองอย่างน้อยสัปดาห์ละครั้ง (การซิงก์ไม่ใช่การสำรอง: ถ้าลบรายการใด การลบจะตามไปทุกเครื่อง)'),
      h('p', { class: 'muted' }, cfg.lastBackupAt ? `สำรองล่าสุด: ${fmtDate(cfg.lastBackupAt)}` : 'ยังไม่เคยสำรองข้อมูล'),
      btn('ดาวน์โหลดไฟล์สำรอง (JSON)', async () => { await downloadBackup(); toast('ดาวน์โหลดไฟล์สำรองแล้ว'); refresh(); }, 'primary'),
      h('h3', {}, 'กู้คืนจากไฟล์สำรอง'),
      field('ไฟล์สำรอง (.json)', file, 'ข้อมูลปัจจุบันทั้งหมดจะถูกแทนที่ด้วยข้อมูลในไฟล์'),
      btn('กู้คืนข้อมูล', async () => {
        const f = file.files[0];
        if (!f) { toast('เลือกไฟล์สำรองก่อน'); return; }
        let obj;
        try { obj = JSON.parse(await f.text()); } catch { toast('อ่านไฟล์ไม่ได้ ไฟล์อาจเสียหาย', 5000); return; }
        if (!(await confirmDialog('แทนที่ข้อมูลปัจจุบันทั้งหมดด้วยข้อมูลจากไฟล์นี้?', 'กู้คืน'))) return;
        try {
          const counts = await importData(obj);
          toast(`กู้คืนแล้ว: บันทึกเวลา ${counts.sessions} · งาน ${counts.submissions} · วลี ${counts.vault}`, 5000);
          refresh();
        } catch (err) { toast(err.message, 6000); }
      })),

    card('ล้างข้อมูล',
      h('p', {}, 'ลบข้อมูลทั้งหมดในเบราว์เซอร์นี้ รวมถึง API key และ token ซิงก์ ไม่สามารถกู้คืนได้ถ้าไม่มีไฟล์สำรอง ข้อมูลที่ซิงก์ไว้ในที่เก็บ GitHub จะไม่ถูกลบ และจะกลับมาถ้าเชื่อมต่อซิงก์ใหม่'),
      btn('ลบข้อมูลทั้งหมด', async () => {
        if (!(await confirmDialog('ลบข้อมูลทั้งหมดอย่างถาวร? ควรดาวน์โหลดไฟล์สำรองก่อน', 'ลบทั้งหมด'))) return;
        await wipeAll();
        await saveConfig({ planStart: todayISO() });
        toast('ลบข้อมูลทั้งหมดแล้ว');
        refresh();
      }, 'danger')),

    card('ติดตั้งเป็นแอป',
      h('p', {}, 'บนมือถือ: เปิดเมนูของเบราว์เซอร์แล้วเลือก "เพิ่มไปยังหน้าจอหลัก" แอปจะเปิดได้แม้ไม่มีอินเทอร์เน็ต (ยกเว้นการประเมินด้วย AI)')));
}
