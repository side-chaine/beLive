import type { PitchSource } from './types';

/**
 * 902 · 17.11 · ВЕТО на `ref`: окно не имеет права объявлять «попал в эталон»,
 * если ядро не слышит голоса.
 *
 * Зачем (замер, лог `s702-pitch-v2-1794923268590.json`): из 8000 кадров 260 были
 * `source='ref'` — и ВСЕ 260 при `rms ≤ 0.0024` (тишина), все с `conf = 0.000`,
 * все проходили в скоринг (`unconfirmed=false`). При этом 5900 кадров, где
 * реально был голос (`rms ≥ 0.05`, `conf = 1.0`), шли как `blind`.
 * То есть метки были перевёрнуты: эталон ставился там, где петь нечего.
 *
 * Причина: `pickWindowV2` ищет минимум CMND только внутри ±300 ¢ вокруг refHz,
 * поэтому в шуме почти всегда находится «неглубокий провал» (winDepth 0.5–0.8,
 * порог θ=0.8 его пропускает) и кадр объявляется `ref`. Ядро при этом честно
 * говорит `conf = 0` — но его никто не спрашивал.
 *
 * Правило: `ref` разрешён только когда кадр действительно озвучен — по ядру
 * (`voiced` + `conf ≥ floor`) И по уровню (`rms ≥ absGate`). Иначе `none`
 * («не знаю»), а не «попал».
 *
 * Функция чистая (ни DOM, ни состояния) — чтобы её можно было закрыть тестами.
 */
export interface SourceGateInput {
  /** что вернуло окно v2: 'ref' | 'blind' | 'none' */
  windowSource: PitchSource;
  coreVoiced: boolean;
  coreConf: number;
  rms: number;
  /** абсолютный гейт уровня (PITCH_V2_CONFIG.absGate) */
  absGate: number;
  /** порог уверенности ядра (PITCH_V2_CONFIG.octConfFloor) */
  confFloor: number;
}

export interface SourceGateResult {
  source: PitchSource;
  /** вето сработало: окно хотело 'ref', но кадра верить нельзя */
  vetoed: boolean;
  /** почему отказали — для лога (null, если вето не сработало) */
  reason: 'below-abs-gate' | 'core-unvoiced' | 'low-conf' | null;
}

export function gateRefSource(i: SourceGateInput): SourceGateResult {
  if (i.windowSource !== 'ref') {
    return { source: i.windowSource, vetoed: false, reason: null };
  }
  if (!(i.rms >= i.absGate)) {
    return { source: 'none', vetoed: true, reason: 'below-abs-gate' };
  }
  if (!i.coreVoiced) {
    return { source: 'none', vetoed: true, reason: 'core-unvoiced' };
  }
  if (!(i.coreConf >= i.confFloor)) {
    return { source: 'none', vetoed: true, reason: 'low-conf' };
  }
  return { source: 'ref', vetoed: false, reason: null };
}

/**
 * 902 · 17.11 · та же болезнь у `blind`: кадр «поёшь без эталона» тоже требует,
 * чтобы ядро слышало голос. Замер по живым логам: 45 и 101 кадр `blind`
 * при `rms < 0.01` и `conf = 0.000` — то есть снова выдуманная высота, просто
 * с меткой «слепой». В скоринг они не шли (`unconfirmed`), но на экране это
 * та же ложь, поэтому закрываем и здесь.
 */
export interface BlindGateResult {
  source: PitchSource;
  vetoed: boolean;
  reason: 'below-abs-gate' | 'blind-low-conf' | null;
}

export function gateBlindSource(i: Omit<SourceGateInput, 'windowSource'> & { coreVoiced: boolean }): BlindGateResult {
  if (!(i.rms >= i.absGate)) {
    return { source: 'none', vetoed: true, reason: 'below-abs-gate' };
  }
  if (!i.coreVoiced || !(i.coreConf >= i.confFloor)) {
    return { source: 'none', vetoed: true, reason: 'blind-low-conf' };
  }
  return { source: 'blind', vetoed: false, reason: null };
}
