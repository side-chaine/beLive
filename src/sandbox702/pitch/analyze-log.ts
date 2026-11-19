import type { PitchFrameV3, RefState } from './types';
import { PITCH_V2_CONFIG } from './config';

/**
 * 702 · Р4 · анализ экспортированного лога питча (см. metrics.exportPitchLog).
 *
 * Чистый модуль (без DOM/performance) — гоняется и в браузере, и в Node/vitest.
 * Вход: массив V3-кадров mic-роли. Выход: диагностика для калибровки θ_win
 * и оценки до/после правки октавных ошибок.
 */

export interface PitchLogReport {
  total: number;
  /** доли source */
  ref: number;
  blind: number;
  none: number;
  refPct: number;
  blindPct: number;
  nonePct: number;
  /** октавные скачки */
  octUp: number;
  octUpPctOfRef: number;
  /** распределение conf (vmass ядра) */
  confLt005: number;
  confLtFloor: number;
  confGe05: number;
  confAvg: number;
  confMin: number;
  /** гистограмма winDepth (для решения по θ_win) */
  winDepthHist: Array<{ lo: number; hi: number; n: number; pct: number }>;
  /** θ_win из конфига (граница none) */
  thetaWin: number;
  /** разбивка source по refState */
  byRefState: Record<RefState, { total: number; ref: number; blind: number; none: number }>;
  /** 902 · 17.11 · фантом: ref-кадры, где кадра верить нельзя */
  refAtSilence: number;
  refLowConf: number;
  /** 902: blind при нулевой уверенности ядра — та же выдумка, другая метка */
  blindLowConf: number;
  /** «нет пути отказа»: есть тишина, но none = 0 */
  silentZeroNone: boolean;
  /** инварианты приёмки (пусто — всё в порядке) */
  violations: string[];
  /** 902 · 17.11 · сетка измерения (поле паспорта): живёт в кадре, а не «по умолчанию» */
  grid: { sr: number | null; hopSamples: number | null; frameSamples: number | null; tickMs: number | null; lagFrames: number | null; stepMs: number | null };
  /** подсказка калибровки (текст) */
  suggestion: string;
}

// Рев. 2 (902): вся рабочая зона θ (0.05..0.3) раньше падала в одну корзину.
const HIST_EDGES = [0, 0.02, 0.05, 0.1, 0.15, 0.2, 0.3, 0.4, 0.6, 0.8, 1.0, 1.3, 1.6, 2.0, Infinity];

function emptyByRefState(): PitchLogReport['byRefState'] {
  const mk = () => ({ total: 0, ref: 0, blind: 0, none: 0 });
  return { live: mk(), hold: mk(), silent: mk(), absent: mk() };
}

export function analyzePitchLog(frames: PitchFrameV3[]): PitchLogReport {
  const total = frames.length;
  let ref = 0, blind = 0, none = 0, octUp = 0;
  let confSum = 0, confMin = 1, confLt005 = 0, confLtFloor = 0, confGe05 = 0;
  const hist = HIST_EDGES.slice(0, -1).map((lo, i) => ({
    lo, hi: HIST_EDGES[i + 1], n: 0, pct: 0,
  }));
  const byRefState = emptyByRefState();
  // 902 · 17.11 · аудит фантома: ref не имеет права стоять там, где нет голоса.
  let refAtSilence = 0, refLowConf = 0, silentFrames = 0, blindLowConf = 0;

  for (const f of frames) {
    if (f.source === 'ref') {ref++;} else if (f.source === 'blind') {blind++;} else {none++;}
    if (f.octUp) {octUp++;}
    confSum += f.conf;
    if (f.conf < confMin) {confMin = f.conf;}
    if (f.conf < 0.05) {confLt005++;}
    if (f.conf < PITCH_V2_CONFIG.octConfFloor) {confLtFloor++;}
    if (f.conf >= 0.5) {confGe05++;}
    if (Number.isFinite(f.winDepth)) {
      for (const b of hist) {
        if (f.winDepth >= b.lo && f.winDepth < b.hi) {b.n++; break;}
      }
    }
    if (f.rms < PITCH_V2_CONFIG.absGate) {silentFrames++;}
    if (f.source === 'ref' && f.rms < PITCH_V2_CONFIG.absGate) {refAtSilence++;}
    if (f.source === 'ref' && f.conf < PITCH_V2_CONFIG.octConfFloor) {refLowConf++;}
    if (f.source === 'blind' && f.rms < PITCH_V2_CONFIG.absGate) {blindLowConf++;}
    const rs = (f.refState ?? 'absent') as RefState;
    const slot = byRefState[rs] ?? byRefState.absent;
    slot.total++;
    if (f.source === 'ref') {slot.ref++;}
    else if (f.source === 'blind') {slot.blind++;}
    else {slot.none++;}
  }

  for (const b of hist) {b.pct = total ? (b.n / total) * 100 : 0;}

  const thetaWin = PITCH_V2_CONFIG.thetaWin;
  const refPct = total ? (ref / total) * 100 : 0;
  const nonePct = total ? (none / total) * 100 : 0;
  const blindPct = total ? (blind / total) * 100 : 0;
  const octUpPctOfRef = ref ? (octUp / ref) * 100 : 0;

  // 902 · 17.11 · инварианты: если они нарушены, числа по высоте бессмысленны.
  const violations: string[] = [];
  if (refAtSilence > 0) {
    violations.push(`фантом: ${refAtSilence} ref-кадр(ов) при rms < absGate (${PITCH_V2_CONFIG.absGate}) — эталон выдаёт высоту в тишине`);
  }
  if (refLowConf > 0) {
    violations.push(`слепой ref: ${refLowConf} ref-кадр(ов) с conf < ${PITCH_V2_CONFIG.octConfFloor} — ядро не подтверждает голос`);
  }
  if (blindLowConf > 0) {
    violations.push(`слепой blind: ${blindLowConf} blind-кадр(ов) при rms < absGate — «поёшь без эталона» без голоса`);
  }
  if (silentFrames > 0 && none === 0) {
    violations.push(`нет пути отказа: ${silentFrames} тихих кадров при none = 0 — отказ недостижим (A22)`);
  }
  const silentZeroNone = silentFrames > 0 && none === 0;

  // Эвристика калибровки θ_win:
  let suggestion: string;
  if (violations.length) {
    suggestion = 'ПРИБОР НЕ ГОДЕН: ' + violations.join(' · ');
  } else if (total === 0) {
    suggestion = 'пусто — лог не содержит кадров mic-роли';
  } else if (nonePct > 15) {
    // 902, замер 16.11: none смешивает «нет голоса» и «голос вне окна»,
    // поэтому по none% θ калибровать нельзя; 1.3 к тому же пропускает шум.
    suggestion = `none=${nonePct.toFixed(1)}% > 15% ⇒ НЕ поднимать θ_win: none смешивает тишину и вне-окно. Смотри winDepthHist при refState=live; θ=${thetaWin}`;
  } else if (refPct < 40 && blindPct > 30) {
    suggestion = `ref=${refPct.toFixed(1)}% низкий, blind=${blindPct.toFixed(1)}% высокий ⇒ проверить refState/silent (эталон не доходит)`;
  } else if (octUpPctOfRef > 20) {
    suggestion = `octUp среди ref=${octUpPctOfRef.toFixed(1)}% > 20% ⇒ возможен перебор октав, проверить octMargin`;
  } else {
    suggestion = `θ_win=${thetaWin} выглядит ок: ref=${refPct.toFixed(1)}%, none=${nonePct.toFixed(1)}%, octUp=${octUpPctOfRef.toFixed(1)}%`;
  }

  const f0 = frames[0] as PitchFrameV3 | undefined;
  const sr = f0?.sr ?? null;
  const hopSamples = f0?.hopSamples ?? null;
  const grid = {
    sr,
    hopSamples,
    frameSamples: f0?.frameSamples ?? null,
    tickMs: f0?.tickMs ?? null,
    lagFrames: f0?.lagFrames ?? null,
    stepMs: sr && hopSamples ? +((hopSamples / sr) * 1000).toFixed(2) : null,
  };

  return {
    total,
    grid,
    ref, blind, none,
    refPct, blindPct, nonePct,
    octUp, octUpPctOfRef,
    confLt005, confLtFloor, confGe05,
    confAvg: total ? confSum / total : 0,
    confMin: total ? confMin : 0,
    winDepthHist: hist,
    thetaWin,
    byRefState,
    refAtSilence, refLowConf, blindLowConf, silentZeroNone, violations,
    suggestion,
  };
}
