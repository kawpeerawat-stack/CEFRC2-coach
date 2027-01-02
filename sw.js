// Service worker: network-first (ออนไลน์ได้ไฟล์ล่าสุดเสมอ ออฟไลน์ใช้สำเนาในแคช)
// เมื่อเพิ่ม/ลบไฟล์ ให้เปลี่ยนเลข CACHE เพื่อล้างแคชเก่า
const CACHE = 'c2-coach-v31';
const SHELL = [
  './', './index.html', './css/app.css', './manifest.webmanifest', './icons/icon.svg', './icons/icon-192.png', './icons/icon-512.png',
  './js/main.js', './js/db.js', './js/config.js', './js/router.js', './js/ui.js', './js/dates.js', './js/backup.js', './js/timer.js',
  './js/sessions.js', './js/srs.js', './js/vault-api.js', './js/planner.js', './js/scoring.js', './js/charts.js', './js/feedback.js',
  './js/workbench.js', './js/quiz.js', './js/grammar-engine.js', './js/cambridge-engine.js', './js/report.js',
  './js/ai/index.js', './js/ai/mock.js', './js/ai/claude.js', './js/ai/prompts.js', './js/ai/tier.js',
  './js/data/plan.js', './js/data/rubrics.js', './js/data/tasks.js', './js/data/cando.js', './js/data/reading.js', './js/data/listening.js', './js/data/mocks.js',
  './js/data/grammar-kit.js', './js/data/grammar-a.js', './js/data/grammar-b.js', './js/data/grammar-c.js', './js/data/grammar.js', './js/data/cambridge.js',
  './js/modules/today.js', './js/modules/day.js', './js/modules/hub.js', './js/modules/stats.js', './js/day-ui.js', './js/day-review.js', './js/path-engine.js', './js/step-engine.js', './js/practice-steps.js', './js/data/daily.js', './js/modules/diagnostic.js', './js/modules/writing.js', './js/modules/speaking.js', './js/modules/reading.js',
  './js/modules/listening.js', './js/modules/vault.js', './js/modules/reformulator.js', './js/modules/fixer.js', './js/fixer-engine.js', './js/drill-engine.js', './js/drill-api.js', './js/names-api.js', './js/stress.js', './js/stress-ui.js', './js/data/stress-data.js', './js/listen.js', './js/speak-steps.js', './js/data/thai-names.js', './js/modules/drill.js', './js/frames-engine.js', './js/data/frames.js', './js/modules/frames.js', './js/pron-engine.js', './js/tts.js', './js/modules/pron.js', './js/sync.js', './js/sync-engine.js', './js/modules/mediation.js', './js/modules/mockexam.js', './js/modules/ielts.js', './js/ielts-engine.js', './js/ielts-chart.js', './js/dictation.js', './js/data/ielts.js', './js/modules/c1.js', './js/c1-engine.js', './js/data/c1moves.js', './js/modules/short.js', './js/short-engine.js', './js/data/shortwrite.js', './js/modules/c1s.js', './js/data/c1speak.js', './js/modules/lessons.js', './js/lessons-engine.js', './js/talk.js', './js/data/phrases.js', './js/phrase-engine.js', './js/voice.js', './js/numbers.js', './js/tense-check.js', './js/verb-frame.js', './js/sentence-engine.js', './js/sentence-ui.js', './js/data/lessons-tense.js', './js/talk-prep.js', './js/review-engine.js', './js/review-gate.js', './js/hints.js', './js/hint-ui.js', './js/modules/phrases.js', './js/modules/unit.js', './js/unit-engine.js', './js/unit-steps.js', './js/unit-work.js', './js/data/units.js', './js/data/unit1-texts.js', './js/data/habits.js', './js/habits-engine.js', './js/habits-api.js', './js/self-check.js', './js/fix-ui.js', './js/modules/habits.js', './js/data/lessons-write.js', './js/data/lessons-write2.js', './js/data/lessons-write3.js', './js/data/lessons-speak.js', './js/data/c1hints.js', './js/vocab-engine.js', './js/vocab-ui.js', './js/data/reading-b1.js', './js/data/reading-b2a.js', './js/data/reading-b2b.js', './js/data/reading-c1.js', './js/data/reading-c2.js', './js/data/listening2.js', './js/data/vocab-base.js',
  './js/modules/settings.js', './js/modules/menu.js', './js/modules/grammar.js', './js/modules/cambridge.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // ไม่ยุ่งกับคำขอไป API ภายนอก
  e.respondWith(
    fetch(e.request).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
      return res;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || caches.match('./index.html'))));
});
