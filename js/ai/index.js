// ชั้น AI — ทุกโมดูลเรียกผ่าน ai.rate() / ai.generate() เท่านั้น
// เพิ่ม provider ใหม่: สร้างไฟล์ที่ export { rate, generate } แล้วลงทะเบียนใน PROVIDERS
import { loadConfig, DEFAULTS } from '../config.js';
import { finalizeResult } from '../scoring.js';
import * as mock from './mock.js';
import * as claude from './claude.js';

const PROVIDERS = { mock, claude };

const normTier = (t) => (t === 'milestone' ? 'milestone' : 'daily');

/** ค่าตั้งของรุ่นตามระดับ: 'daily' = model/effort ปกติ, 'milestone' = modelMilestone/effortMilestone (ช่องว่างใช้ค่าเริ่มต้น) */
export function tierConfig(cfg, tier) {
  if (normTier(tier) !== 'milestone') return cfg;
  return { ...cfg, model: String(cfg.modelMilestone || '').trim() || DEFAULTS.modelMilestone, effort: cfg.effortMilestone ?? DEFAULTS.effortMilestone };
}

function pick(cfg, tier) {
  const name = cfg.provider in PROVIDERS ? cfg.provider : 'mock';
  if (name === 'claude' && !cfg.apiKey) throw new Error('ยังไม่ได้ใส่ API key — ไปที่หน้าตั้งค่า หรือสลับกลับเป็นโหมดจำลอง');
  const use = tierConfig(cfg, tier);
  return { name, impl: PROVIDERS[name], model: name === 'mock' ? 'mock' : use.model, cfg: use };
}

export const ai = {
  /**
   * ประเมินงานหนึ่งชิ้น
   * @param task   งานจาก data/tasks.js
   * @param input  { text, targetPhrases?: string[], version?: number, turns?: [] }
   * @param rubric จาก data/rubrics.js
   * @param opts   { tier?: 'daily' | 'milestone' } ค่าเริ่มต้น daily
   * @returns rubric result (ดู schemas/rubric-result.schema.json)
   */
  async rate(task, input, rubric, opts = {}) {
    const cfg = await loadConfig();
    const p = pick(cfg, opts.tier);
    const raw = await p.impl.rate({ task, input, rubric, cfg: p.cfg });
    return finalizeResult(raw, rubric, { task, text: input.text, provider: p.name, model: p.model, targetPhrases: input.targetPhrases || [] });
  },

  /** สร้างเนื้อหา: kind = 'reformulate' | 'challenge' */
  async generate(kind, payload, opts = {}) {
    const cfg = await loadConfig();
    const p = pick(cfg, opts.tier);
    const out = await p.impl.generate({ kind, payload, cfg: p.cfg });
    return { ...out, provider: p.name, isMock: p.name === 'mock' };
  },

  async info() {
    const cfg = await loadConfig();
    const m = tierConfig(cfg, 'milestone');
    return {
      provider: cfg.provider, model: cfg.model, effort: cfg.effort,
      milestoneModel: m.model, milestoneEffort: m.effort,
      milestoneSame: m.model === cfg.model && String(m.effort) === String(cfg.effort),
      isMock: cfg.provider !== 'claude', ready: cfg.provider !== 'claude' || !!cfg.apiKey,
    };
  },
};
