// จุดเริ่มแอป: เปิดฐานข้อมูล → ลงทะเบียนเส้นทาง → เริ่ม router
import { openDB } from './db.js';
import { ensureConfig, loadConfig } from './config.js';
import { route, startRouter, buildNav, refresh, currentPath } from './router.js';
import { h, toast } from './ui.js';
import { startAutoSync, getSyncConfig } from './sync.js';
import * as today from './modules/today.js';
import * as day from './modules/day.js';
import * as hub from './modules/hub.js';
import * as stats from './modules/stats.js';
import { startDay } from './day-ui.js';
import * as diagnostic from './modules/diagnostic.js';
import * as writing from './modules/writing.js';
import * as speaking from './modules/speaking.js';
import * as reading from './modules/reading.js';
import * as grammar from './modules/grammar.js';
import * as cambridge from './modules/cambridge.js';
import * as listening from './modules/listening.js';
import * as vault from './modules/vault.js';
import * as reformulator from './modules/reformulator.js';
import * as fixer from './modules/fixer.js';
import * as drill from './modules/drill.js';
import * as frames from './modules/frames.js';
import * as pron from './modules/pron.js';
import * as mediation from './modules/mediation.js';
import * as mockexam from './modules/mockexam.js';
import * as ielts from './modules/ielts.js';
import * as c1 from './modules/c1.js';
import * as short from './modules/short.js';
import * as lessons from './modules/lessons.js';
import * as c1s from './modules/c1s.js';
import * as habits from './modules/habits.js';
import * as phrases from './modules/phrases.js';
import * as unit from './modules/unit.js';
import * as settings from './modules/settings.js';
import * as menu from './modules/menu.js';

async function paintBadge() {
  const cfg = await loadConfig();
  const b = document.getElementById('mode-badge');
  b.textContent = cfg.provider === 'claude' ? 'AI: Claude' : 'AI: จำลอง';
  b.classList.toggle('warn', cfg.provider !== 'claude');
  b.title = 'ไปที่หน้าตั้งค่า AI';
  b.style.cursor = 'pointer';
  b.onclick = () => { location.hash = '#/settings'; };
}

const pad = (n) => String(n).padStart(2, '0');
/** ป้ายสถานะซิงก์ที่แถบบน: ซ่อนถ้ายังไม่ได้เปิดซิงก์ */
async function paintSync(ev) {
  const b = document.getElementById('sync-badge');
  const cfg = await getSyncConfig();
  if (!cfg.enabled) { b.hidden = true; return; }
  const st = ev?.detail || {};
  b.hidden = false;
  b.classList.toggle('warn', !!st.lastError && !st.running);
  if (st.running) b.textContent = '☁ กำลังซิงก์…';
  else if (st.lastError) b.textContent = '☁ ซิงก์ไม่สำเร็จ';
  else if (st.lastAt) { const d = new Date(st.lastAt); b.textContent = `☁ ซิงก์แล้ว ${pad(d.getHours())}:${pad(d.getMinutes())}`; }
  else b.textContent = '☁ รอซิงก์';
  b.title = st.lastError || 'ซิงก์ข้อมูลข้ามเครื่องผ่าน GitHub — ไปหน้าตั้งค่า';
}

async function boot() {
  const main = document.getElementById('main');
  try {
    await openDB();
    await ensureConfig();
  } catch (err) {
    main.replaceChildren(h('h1', {}, 'เปิดฐานข้อมูลไม่ได้'),
      h('div', { class: 'notice bad' }, String(err?.message || err), ' — ลองปิดโหมดไม่ระบุตัวตน (private/incognito) หรือใช้เบราว์เซอร์รุ่นใหม่'));
    return;
  }

  route('/', today);
  route('/day', day);
  route('/day/:date', day);
  route('/hub/:id', hub);
  route('/stats', stats);
  route('/menu', menu);
  route('/diagnostic', diagnostic);
  route('/writing', writing);
  route('/writing/:id', writing);
  route('/speaking', speaking);
  route('/speaking/:id', speaking);
  route('/reading', reading);
  route('/reading/:id', reading);
  route('/reading/:id/:step', reading);
  route('/grammar', grammar);
  route('/grammar/:id', grammar);
  route('/cambridge', cambridge);
  route('/cambridge/:id', cambridge);
  route('/listening', listening);
  route('/listening/:id', listening);
  route('/listening/:id/:step', listening);
  route('/vault', vault);
  route('/reformulator', reformulator);
  route('/fixer', fixer);
  route('/fixer/:id', fixer);
  route('/drill', drill);
  route('/drill/:id', drill);
  route('/frames', frames);
  route('/pron', pron);
  route('/mediation', mediation);
  route('/mediation/:id', mediation);
  route('/lessons', lessons);
  route('/lessons/:track/:id', lessons);
  route('/lessons/:track/:id/:step', lessons);
  route('/phrases', phrases);
  route('/phrases/:id', phrases);
  route('/phrases/:id/:step', phrases);
  route('/unit', unit);
  route('/unit/:id', unit);
  route('/unit/:id/:day/:part', unit);
  route('/habits', habits);
  route('/habits/:mode', habits);
  route('/habits/:mode/:id', habits);
  route('/short', short);
  route('/short/:mode/:id', short);
  route('/c1s', c1s);
  route('/c1s/:mode', c1s);
  route('/c1s/:mode/:id', c1s);
  route('/c1', c1);
  route('/c1/:mode', c1);
  route('/c1/:mode/:id', c1);
  route('/ielts', ielts);
  route('/ielts/:mode', ielts);
  route('/ielts/:mode/:id', ielts);
  route('/mock', mockexam);
  route('/mock/:format/:section', mockexam);
  route('/settings', settings);

  buildNav();
  window.addEventListener('c2:config', paintBadge);
  window.addEventListener('c2:config', () => paintSync());
  window.addEventListener('c2:sync', paintSync);
  window.addEventListener('c2:pulled', (e) => {
    toast(`ดึงข้อมูลใหม่จากเครื่องอื่นแล้ว (${e.detail.pulled} รายการ)`, 4000);
    if (currentPath() === '/') refresh();     // วาดใหม่เฉพาะหน้าวันนี้ เพื่อไม่ทำลายงานที่กำลังทำอยู่ในหน้าอื่น
  });
  await paintBadge();
  await paintSync();
  startDay();
  startRouter(main);
  startAutoSync();

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('./sw.js').catch((e) => console.warn('service worker', e));
  }
}

boot();
