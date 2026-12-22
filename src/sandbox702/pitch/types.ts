import type { WorkletMessage } from '../../audio/pitch/types';
import { RefTrack } from './RefTrack';
import type { RefState } from './RefTrack';
export type { RefState };

/**
 * 702 · песок: единый контракт движка питча.
 * Старый PitchEngine удовлетворяет ему структурно, новый адаптер — явно.
 * PitchTab больше не привязан к конкретному классу.
 */
export interface PitchEngineLike {
  subscribe(fn: (msg: WorkletMessage) => void): () => void;
  initFromNode(node: AudioNode): Promise<void>;
  initFromMic(): Promise<void>;
  retarget(node: AudioNode): Promise<void>;
  pause(): void;
  resume(): void;
  destroy(): void;
}

export type PitchSource = 'ref' | 'blind' | 'none';

/** D-25-A + поля «окна v2» (HANDOFF-702-SONNET-WINDOW-V2.md §4). */
export interface PitchFrameV3 {
  /** 0 когда голоса нет */
  f0: number;
  midi: number;
  cents: number;
  conf: number;
  rms: number;
  source: PitchSource;
  octUp: boolean;
  winDepth: number;
  unconfirmed: boolean;
  topK: Array<{ f0: number; mass: number }>;
  entropy: number;
  /** метка центра содержимого кадра, мс (DOMHighResTimeStamp / performance.now) */
  tContentMs: number;
  /** использованная Δ (мс) — из LatencyModel */
  deltaUsedMs: number;
  /** R1b: машинная Δ (мс) = commit + output + input; performer в неё не входит */
  deltaPhysMs: number;
  /** оценочная Δ (мс), если оценщик активен; 0 иначе */
  deltaEstMs: number;
  /** confidence оценщика (0..1) */
  deltaConf: number;
  /** состояние эталона в момент look */
  refState: RefState;
  /** реальный каденс кадра (сэмплов) */
  hopSamples: number;
  /** 902 · 17.11: высота эталона, на которой смотрело окно (null — эталон не дошёл).
   *  Без неё постфактум нельзя отличить «эталон не дошёл» от «эталон соврал». */
  refHzNum?: number | null;
  /** возраст найденной точки эталона, мс */
  refAgeMs?: number;
  /** прошёл ли кадр VAD ядра и по уровню (для аудита вето `ref`) */
  vadPassed?: boolean;
  /** причина вето `ref` (null — вето не было) */
  vetoReason?: 'below-abs-gate' | 'core-unvoiced' | 'low-conf' | 'blind-low-conf' | null;
  /** 902 · 17.11 · ГВЕН: сетка — поле паспорта, а не подразумеваемое.
   *  Живой тракт и офлайн-экспортёр живут на РАЗНЫХ сетках; без этих полей
   *  нельзя ни вывести латентность, ни сравнивать «живое против стема». */
  sr?: number;
  frameSamples?: number;
  tickMs?: number;
  lagFrames?: number;
}

export interface RefPoint {
  /** R1b: секунды AudioContext (content-center из currentFrame), не performance.now */
  t: number;
  hz: number;
}

/**
 * Один контекст на пару vocal / mic. refHistory нужен для t_ref = playhead − Δ
 * (§3.1): эталон берётся не «сейчас», а с задержкой outputLatency + τ_react.
 */
export interface PitchV2Context {
  refHistory: RefPoint[];
  /** типизированное кольцо эталона (MAP-2 §4.3, N1/N4): метки контент-центра + refState */
  refTrack: RefTrack;
  thetaWin: number;
  deltaSec: number;
  tauReactSec: number;
  frame: number;
}

export interface WindowV2Config {
  thetaWin: number;
  tolerance: number;
  halfLagFloor: number;
  halfLagSpan: number;
  /** Р4: октава ВВЕРХ только если полулаг-провал СТРОГО глубже полного лага
   *  минус этот запас. Иначе «полулаг» — 2-я гармоника ⇒ ложный скачок. */
  octMargin: number;
}

export interface WindowV2Result {
  /** 0 когда source === 'none' — это «не знаю», а не «ноль» */
  f0: number;
  source: PitchSource;
  octUp: boolean;
  winDepth: number;
  unconfirmed: boolean;
  pickTau: number;
  edge: boolean;
  halfDepth: number;
  halfTau: number;
  halfF0: number;
  /** Полный лаг до возможной транспозиции — нужен, чтобы откатить удержание. */
  pickedF0: number;
  refHz: number | null;
}

/** Инвариант скоринга T-9: только ref, только raw, без unconfirmed. */
export function isScoreable(f: Pick<PitchFrameV3, 'source' | 'unconfirmed'>): boolean {
  return f.source === 'ref' && !f.unconfirmed;
}
